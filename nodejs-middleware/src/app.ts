import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import config from './config';
import { requestLogger, requestId } from './middleware/requestLogger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import healthRouter from './routes/health';
import aiRouter from './routes/ai';
import projectRouter from './routes/project';
import logger from './utils/logger';

/**
 * Create and configure Express application
 */
export function createApp(): Application {
  const app = express();

  // Security middleware
  app.use(helmet({
    contentSecurityPolicy: false, // Disable CSP for WebSocket test page
  }));

  // CORS
  app.use(
    cors({
      origin: config.cors.origin,
      credentials: config.cors.credentials,
    })
  );

  // Body parsing
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Static files
  app.use('/public', express.static(path.join(__dirname, '../public')));

  // Request ID
  app.use(requestId);

  // Request logging
  app.use(requestLogger);

  // Routes
  app.use('/health', healthRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api/projects', projectRouter);

  // 404 handler
  app.use(notFoundHandler);

  // Error handler (must be last)
  app.use(errorHandler);

  logger.info('Express app created and configured');

  return app;
}

export default createApp;
