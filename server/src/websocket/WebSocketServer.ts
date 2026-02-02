import { WebSocketServer as WSServer, WebSocket } from 'ws';
import { Server } from 'http';
import { SessionManager } from '../sessions/SessionManager.js';
import { SSHConnection } from '../ssh/SSHConnection.js';
import { SFTPHandler } from '../ssh/SFTPHandler.js';

interface ClientMessage {
  type: 'connect' | 'data' | 'resize' | 'disconnect' | 'sftp' | 'reconnect';
  sessionId?: string;
  payload: {
    host?: string;
    port?: number;
    username?: string;
    password?: string;
    privateKey?: string;
    data?: string;
    cols?: number;
    rows?: number;
    action?: 'list' | 'upload' | 'download';
    path?: string;
    content?: string;
  };
}

interface ServerMessage {
  type: 'data' | 'connected' | 'disconnected' | 'error' | 'sftp' | 'session-restored';
  sessionId: string;
  payload: {
    data?: string;
    error?: string;
    files?: FileInfo[];
    fileName?: string;
    content?: string;
  };
}

interface FileInfo {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  modifiedAt: Date;
  permissions: string;
}

export class WebSocketServer {
  private wss: WSServer;
  private sessionManager: SessionManager;
  private connections: Map<WebSocket, Set<string>> = new Map();

  constructor(server: Server) {
    this.wss = new WSServer({ server, path: '/ws' });
    this.sessionManager = new SessionManager();

    this.wss.on('connection', (ws) => {
      console.log('New WebSocket connection');
      this.connections.set(ws, new Set());

      ws.on('message', (data) => {
        try {
          const message: ClientMessage = JSON.parse(data.toString());
          this.handleMessage(ws, message);
        } catch (error) {
          console.error('Failed to parse message:', error);
        }
      });

      ws.on('close', () => {
        console.log('WebSocket connection closed');
        const sessionIds = this.connections.get(ws);
        if (sessionIds) {
          // Don't close SSH sessions on WebSocket disconnect
          // This allows session persistence
          this.connections.delete(ws);
        }
      });

      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
      });
    });
  }

  private async handleMessage(ws: WebSocket, message: ClientMessage) {
    const { type, sessionId, payload } = message;

    switch (type) {
      case 'connect':
        await this.handleConnect(ws, sessionId!, payload);
        break;
      case 'data':
        this.handleData(sessionId!, payload.data!);
        break;
      case 'resize':
        this.handleResize(sessionId!, payload.cols!, payload.rows!);
        break;
      case 'disconnect':
        this.handleDisconnect(ws, sessionId!);
        break;
      case 'sftp':
        await this.handleSFTP(ws, sessionId!, payload);
        break;
      case 'reconnect':
        this.handleReconnect(ws, sessionId!);
        break;
    }
  }

  private async handleConnect(
    ws: WebSocket,
    sessionId: string,
    payload: ClientMessage['payload']
  ) {
    const { host, port, username, password, privateKey } = payload;

    if (!host || !username) {
      this.send(ws, {
        type: 'error',
        sessionId,
        payload: { error: 'Missing required connection parameters' },
      });
      return;
    }

    try {
      const sshConnection = new SSHConnection({
        host,
        port: port || 22,
        username,
        password,
        privateKey,
      });

      sshConnection.on('ready', () => {
        console.log(`SSH connection ready for session ${sessionId}`);
        this.sessionManager.addSession(sessionId, sshConnection);
        this.connections.get(ws)?.add(sessionId);
        this.send(ws, {
          type: 'connected',
          sessionId,
          payload: {},
        });
      });

      sshConnection.on('data', (data: string) => {
        this.send(ws, {
          type: 'data',
          sessionId,
          payload: { data },
        });
      });

      sshConnection.on('close', () => {
        this.send(ws, {
          type: 'disconnected',
          sessionId,
          payload: {},
        });
        this.sessionManager.removeSession(sessionId);
        this.connections.get(ws)?.delete(sessionId);
      });

      sshConnection.on('error', (error: Error) => {
        this.send(ws, {
          type: 'error',
          sessionId,
          payload: { error: error.message },
        });
      });

      await sshConnection.connect();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.send(ws, {
        type: 'error',
        sessionId,
        payload: { error: errorMessage },
      });
    }
  }

  private handleData(sessionId: string, data: string) {
    const session = this.sessionManager.getSession(sessionId);
    if (session) {
      session.write(data);
    }
  }

  private handleResize(sessionId: string, cols: number, rows: number) {
    const session = this.sessionManager.getSession(sessionId);
    if (session) {
      session.resize(cols, rows);
    }
  }

  private handleDisconnect(ws: WebSocket, sessionId: string) {
    const session = this.sessionManager.getSession(sessionId);
    if (session) {
      session.close();
    }
    this.sessionManager.removeSession(sessionId);
    this.connections.get(ws)?.delete(sessionId);
  }

  private handleReconnect(ws: WebSocket, sessionId: string) {
    const session = this.sessionManager.getSession(sessionId);
    if (session && session.isConnected()) {
      this.connections.get(ws)?.add(sessionId);

      // Re-attach data listener for the new WebSocket
      session.on('data', (data: string) => {
        this.send(ws, {
          type: 'data',
          sessionId,
          payload: { data },
        });
      });

      this.send(ws, {
        type: 'session-restored',
        sessionId,
        payload: {},
      });
    }
  }

  private async handleSFTP(
    ws: WebSocket,
    sessionId: string,
    payload: ClientMessage['payload']
  ) {
    const session = this.sessionManager.getSession(sessionId);
    if (!session) {
      this.send(ws, {
        type: 'error',
        sessionId,
        payload: { error: 'Session not found' },
      });
      return;
    }

    const sftp = new SFTPHandler(session);

    try {
      switch (payload.action) {
        case 'list': {
          const files = await sftp.listDirectory(payload.path || '/');
          this.send(ws, {
            type: 'sftp',
            sessionId,
            payload: { files },
          });
          break;
        }
        case 'download': {
          const content = await sftp.downloadFile(payload.path!);
          this.send(ws, {
            type: 'sftp',
            sessionId,
            payload: {
              fileName: payload.path!.split('/').pop(),
              content: content.toString('base64'),
            },
          });
          break;
        }
        case 'upload': {
          await sftp.uploadFile(payload.path!, Buffer.from(payload.content!, 'base64'));
          const files = await sftp.listDirectory(payload.path!.split('/').slice(0, -1).join('/') || '/');
          this.send(ws, {
            type: 'sftp',
            sessionId,
            payload: { files },
          });
          break;
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'SFTP error';
      this.send(ws, {
        type: 'error',
        sessionId,
        payload: { error: errorMessage },
      });
    }
  }

  private send(ws: WebSocket, message: ServerMessage) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  close() {
    this.sessionManager.closeAll();
    this.wss.close();
  }
}
