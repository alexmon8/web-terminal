# Web Terminal

A full-featured browser-based SSH terminal emulator built with TypeScript, React, and Node.js.

## Features

- **SSH Connection** - Connect to remote servers with username/password or SSH key
- **Interactive Terminal** - Full PTY support, colors, resize handling via xterm.js
- **Multiple Tabs** - Open multiple SSH sessions in tabs
- **Session Persistence** - Reconnect sessions on page refresh
- **SFTP File Transfer** - Browse remote files, upload/download
- **Themes** - Multiple color schemes (Dracula, Monokai, Solarized, Nord, etc.)
- **Saved Connections** - Store connection profiles in localStorage

## Tech Stack

### Frontend
- React 18 with TypeScript
- xterm.js for terminal emulation
- Tailwind CSS for styling
- Vite for development and building

### Backend
- Node.js with TypeScript
- Express for HTTP server
- ws for WebSocket server
- ssh2 for SSH connections

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Docker (optional, for test SSH server)

### Installation

1. Install server dependencies:
```bash
cd server
npm install
```

2. Install client dependencies:
```bash
cd client
npm install
```

### Running the Application

1. Start the server:
```bash
cd server
npm run dev
```

2. In a new terminal, start the client:
```bash
cd client
npm run dev
```

3. Open http://localhost:3000 in your browser

### Test SSH Server (Docker)

To test without a remote server, use the included Docker configuration:

```bash
cd docker
docker-compose up -d
```

This starts an SSH server at `localhost:2222` with:
- Username: `testuser`
- Password: `testpass`

## Project Structure

```
web-terminal/
├── client/                     # React frontend
│   ├── src/
│   │   ├── components/         # React components
│   │   ├── hooks/              # Custom React hooks
│   │   ├── context/            # React context providers
│   │   ├── types/              # TypeScript type definitions
│   │   ├── themes/             # Terminal color schemes
│   │   ├── App.tsx             # Main application
│   │   └── main.tsx            # Entry point
│   └── package.json
├── server/                     # Node.js backend
│   ├── src/
│   │   ├── websocket/          # WebSocket server
│   │   ├── ssh/                # SSH connection handling
│   │   ├── sessions/           # Session management
│   │   └── index.ts            # Entry point
│   └── package.json
└── docker/                     # Test environment
    └── docker-compose.yml
```

## WebSocket Protocol

### Client → Server Messages

```typescript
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
  };
}
```

### Server → Client Messages

```typescript
interface ServerMessage {
  type: 'data' | 'connected' | 'disconnected' | 'error' | 'sftp' | 'session-restored';
  sessionId: string;
  payload: {
    data?: string;
    error?: string;
    files?: FileInfo[];
  };
}
```

## Available Themes

- Dracula
- Monokai
- Solarized Dark
- Solarized Light
- Nord
- One Dark
- Gruvbox Dark
- Tokyo Night

## Security Considerations

- SSH credentials are transmitted over WebSocket (use HTTPS in production)
- Private keys are handled in memory only
- Session IDs are stored in localStorage
- Consider adding rate limiting and authentication for production use

## License

MIT
