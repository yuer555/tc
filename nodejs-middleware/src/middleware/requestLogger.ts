import { Request, Response, NextFunction } from 'express';
import morgan from 'morgan';
import logger from '../utils/logger';

/**
 * Morgan stream to Winston
 */
const stream = {
  write: (message: string) => {
    logger.info(message.trim());
  },
};

/**
 * Request logger middleware using Morgan
 */
export const requestLogger = morgan(
  ':remote-addr :method :url :status :res[content-length] - :response-time ms',
  { stream }
);

/**
 * Custom request ID middleware
 */
export const requestId = (req: Request, res: Response, next: NextFunction) => {
  const requestId = `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  req.headers['x-request-id'] = requestId;
  res.setHeader('X-Request-ID', requestId);
  next();
};
