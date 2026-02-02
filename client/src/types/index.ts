export interface ConnectionConfig {
  host: string;
  port: number;
  username: string;
  password?: string;
  privateKey?: string;
  name?: string;
}

export interface Session {
  id: string;
  name: string;
  connected: boolean;
  config: ConnectionConfig;
}

export interface FileInfo {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  modifiedAt: Date;
  permissions: string;
}

export interface ClientMessage {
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

export interface ServerMessage {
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

export interface TerminalTheme {
  name: string;
  background: string;
  foreground: string;
  cursor: string;
  cursorAccent: string;
  selection: string;
  black: string;
  red: string;
  green: string;
  yellow: string;
  blue: string;
  magenta: string;
  cyan: string;
  white: string;
  brightBlack: string;
  brightRed: string;
  brightGreen: string;
  brightYellow: string;
  brightBlue: string;
  brightMagenta: string;
  brightCyan: string;
  brightWhite: string;
}

export interface SavedConnection {
  id: string;
  name: string;
  host: string;
  port: number;
  username: string;
  usePrivateKey: boolean;
}
