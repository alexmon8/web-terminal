import { SSHConnection } from '../ssh/SSHConnection.js';

export class SessionManager {
  private sessions: Map<string, SSHConnection> = new Map();

  addSession(sessionId: string, connection: SSHConnection): void {
    this.sessions.set(sessionId, connection);
    console.log(`Session added: ${sessionId}. Total sessions: ${this.sessions.size}`);
  }

  getSession(sessionId: string): SSHConnection | undefined {
    return this.sessions.get(sessionId);
  }

  removeSession(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.close();
      this.sessions.delete(sessionId);
      console.log(`Session removed: ${sessionId}. Total sessions: ${this.sessions.size}`);
    }
  }

  hasSession(sessionId: string): boolean {
    return this.sessions.has(sessionId);
  }

  getAllSessionIds(): string[] {
    return Array.from(this.sessions.keys());
  }

  getSessionCount(): number {
    return this.sessions.size;
  }

  closeAll(): void {
    console.log(`Closing all ${this.sessions.size} sessions...`);
    for (const [sessionId, session] of this.sessions) {
      console.log(`Closing session: ${sessionId}`);
      session.close();
    }
    this.sessions.clear();
  }
}
