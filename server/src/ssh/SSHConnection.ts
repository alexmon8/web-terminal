import { Client, ClientChannel } from 'ssh2';
import { EventEmitter } from 'events';

export interface SSHConfig {
  host: string;
  port: number;
  username: string;
  password?: string;
  privateKey?: string;
}

export class SSHConnection extends EventEmitter {
  private client: Client;
  private stream: ClientChannel | null = null;
  private config: SSHConfig;
  private connected = false;
  private cols = 80;
  private rows = 24;

  constructor(config: SSHConfig) {
    super();
    this.config = config;
    this.client = new Client();

    this.client.on('ready', () => {
      this.connected = true;
      this.startShell();
    });

    this.client.on('error', (err) => {
      this.emit('error', err);
    });

    this.client.on('close', () => {
      this.connected = false;
      this.emit('close');
    });

    this.client.on('end', () => {
      this.connected = false;
      this.emit('close');
    });
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const connectionConfig: Record<string, unknown> = {
        host: this.config.host,
        port: this.config.port,
        username: this.config.username,
        readyTimeout: 30000,
        keepaliveInterval: 10000,
      };

      if (this.config.privateKey) {
        connectionConfig.privateKey = this.config.privateKey;
      } else if (this.config.password) {
        connectionConfig.password = this.config.password;
      }

      this.client.once('ready', () => resolve());
      this.client.once('error', (err) => reject(err));

      this.client.connect(connectionConfig);
    });
  }

  private startShell() {
    this.client.shell(
      {
        term: 'xterm-256color',
        cols: this.cols,
        rows: this.rows,
      },
      (err, stream) => {
        if (err) {
          this.emit('error', err);
          return;
        }

        this.stream = stream;
        this.emit('ready');

        stream.on('data', (data: Buffer) => {
          this.emit('data', data.toString('utf-8'));
        });

        stream.on('close', () => {
          this.connected = false;
          this.emit('close');
          this.client.end();
        });

        stream.stderr.on('data', (data: Buffer) => {
          this.emit('data', data.toString('utf-8'));
        });
      }
    );
  }

  write(data: string) {
    if (this.stream) {
      this.stream.write(data);
    }
  }

  resize(cols: number, rows: number) {
    this.cols = cols;
    this.rows = rows;
    if (this.stream) {
      this.stream.setWindow(rows, cols, 0, 0);
    }
  }

  isConnected(): boolean {
    return this.connected;
  }

  getClient(): Client {
    return this.client;
  }

  close() {
    if (this.stream) {
      this.stream.close();
    }
    this.client.end();
    this.connected = false;
  }
}
