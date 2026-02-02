import { SFTPWrapper } from 'ssh2';
import { SSHConnection } from './SSHConnection.js';

export interface FileInfo {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  modifiedAt: Date;
  permissions: string;
}

export class SFTPHandler {
  private sshConnection: SSHConnection;

  constructor(sshConnection: SSHConnection) {
    this.sshConnection = sshConnection;
  }

  private getSFTP(): Promise<SFTPWrapper> {
    return new Promise((resolve, reject) => {
      this.sshConnection.getClient().sftp((err, sftp) => {
        if (err) {
          reject(err);
        } else {
          resolve(sftp);
        }
      });
    });
  }

  async listDirectory(path: string): Promise<FileInfo[]> {
    const sftp = await this.getSFTP();

    return new Promise((resolve, reject) => {
      sftp.readdir(path, (err, list) => {
        if (err) {
          reject(err);
          return;
        }

        const files: FileInfo[] = list.map((item) => ({
          name: item.filename,
          path: path === '/' ? `/${item.filename}` : `${path}/${item.filename}`,
          isDirectory: item.attrs.isDirectory(),
          size: item.attrs.size,
          modifiedAt: new Date(item.attrs.mtime * 1000),
          permissions: this.formatPermissions(item.attrs.mode),
        }));

        // Sort: directories first, then alphabetically
        files.sort((a, b) => {
          if (a.isDirectory && !b.isDirectory) return -1;
          if (!a.isDirectory && b.isDirectory) return 1;
          return a.name.localeCompare(b.name);
        });

        resolve(files);
      });
    });
  }

  async downloadFile(remotePath: string): Promise<Buffer> {
    const sftp = await this.getSFTP();

    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      const readStream = sftp.createReadStream(remotePath);

      readStream.on('data', (chunk: Buffer) => {
        chunks.push(chunk);
      });

      readStream.on('end', () => {
        resolve(Buffer.concat(chunks));
      });

      readStream.on('error', (err) => {
        reject(err);
      });
    });
  }

  async uploadFile(remotePath: string, content: Buffer): Promise<void> {
    const sftp = await this.getSFTP();

    return new Promise((resolve, reject) => {
      const writeStream = sftp.createWriteStream(remotePath);

      writeStream.on('finish', () => {
        resolve();
      });

      writeStream.on('error', (err) => {
        reject(err);
      });

      writeStream.write(content);
      writeStream.end();
    });
  }

  async deleteFile(remotePath: string): Promise<void> {
    const sftp = await this.getSFTP();

    return new Promise((resolve, reject) => {
      sftp.unlink(remotePath, (err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }

  async createDirectory(remotePath: string): Promise<void> {
    const sftp = await this.getSFTP();

    return new Promise((resolve, reject) => {
      sftp.mkdir(remotePath, (err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }

  async deleteDirectory(remotePath: string): Promise<void> {
    const sftp = await this.getSFTP();

    return new Promise((resolve, reject) => {
      sftp.rmdir(remotePath, (err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }

  private formatPermissions(mode: number): string {
    const perms = ['---', '--x', '-w-', '-wx', 'r--', 'r-x', 'rw-', 'rwx'];
    const owner = perms[(mode >> 6) & 7];
    const group = perms[(mode >> 3) & 7];
    const others = perms[mode & 7];
    return owner + group + others;
  }
}
