import { createApp } from './app';
import config from './config';
import logger from './utils/logger';
import WebSocketManager from './services/WebSocketManager';
import { IncomingMessage } from 'http';
import { Duplex } from 'stream';

/**
 * Start the Express server with WebSocket support
 */
async function startServer() {
  try {
    const app = createApp();
    const wsManager = WebSocketManager;
    const wss = wsManager.getServer();

    const server = app.listen(config.port, () => {
      logger.info(`🚀 Server started successfully`);
      logger.info(`📍 Environment: ${config.nodeEnv}`);
      logger.info(`🌐 Port: ${config.port}`);
      logger.info(`🔗 Backend API: ${config.backendApi.baseUrl}`);
      logger.info(`🤖 Default AI Model: ${config.ai.defaultModel}`);
      logger.info(`🔌 WebSocket: ${config.ws.enabled ? 'Enabled' : 'Disabled'}`);
    });

    // Setup WebSocket upgrade
    if (config.ws.enabled) {
      server.on('upgrade', (request: IncomingMessage, socket: Duplex, head: Buffer) => {
        const pathname = request.url || '';

        // Only upgrade WebSocket paths
        if (pathname.startsWith('/ws')) {
          wss.handleUpgrade(request, socket, head, (ws) => {
            wss.emit('connection', ws, request);
          });
        } else {
          socket.destroy();
        }
      });

      logger.info('WebSocket upgrade handler registered');
    }

    // Graceful shutdown
    const gracefulShutdown = (signal: string) => {
      logger.info(`${signal} received. Shutting down gracefully...`);

      // Close WebSocket connections
      if (config.ws.enabled) {
        const connectionIds = wsManager.getConnectionIds();
        logger.info(`Closing ${connectionIds.length} WebSocket connections`);
        connectionIds.forEach((id) => wsManager.closeConnection(id));
      }

      server.close(() => {
        logger.info('Server closed');
        process.exit(0);
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        logger.error('Forcing shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
