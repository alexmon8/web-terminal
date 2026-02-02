import express from 'express';
import { createServer } from 'http';
import { WebSocketServer } from './websocket/WebSocketServer.js';

const app = express();
const PORT = process.env.PORT || 8080;

// Serve static files in production
app.use(express.static('../client/dist'));

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

const server = createServer(app);

// Initialize WebSocket server
const wss = new WebSocketServer(server);

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`WebSocket server ready at ws://localhost:${PORT}/ws`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down...');
  wss.close();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down...');
  wss.close();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
