import { Request, Response } from 'express';
import axios from 'axios';
import config from '../config';
import logger from '../utils/logger';
import WebSocketManager from '../services/WebSocketManager';

/**
 * Health check controller
 */
class HealthController {
  /**
   * Basic health check
   */
  async check(_req: Request, res: Response) {
    try {
      const health = {
        status: 'UP',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: config.nodeEnv,
        version: process.env.npm_package_version || '1.0.0',
      };

      res.json(health);
    } catch (error) {
      logger.error('Health check failed:', error);
      res.status(503).json({
        status: 'DOWN',
        timestamp: new Date().toISOString(),
      });
    }
  }

  /**
   * Readiness probe - checks if the service is ready to handle requests
   */
  async readiness(_req: Request, res: Response) {
    try {
      // Check backend connectivity
      const backendUrl = `${config.backendApi.baseUrl}/actuator/health`;
      const backendResponse = await axios.get(backendUrl, {
        timeout: 5000,
      });

      const ready = {
        status: 'READY',
        timestamp: new Date().toISOString(),
        checks: {
          backend: backendResponse.status === 200 ? 'UP' : 'DOWN',
          ai: {
            claude: config.ai.claude.apiKey ? 'CONFIGURED' : 'NOT_CONFIGURED',
            openai: config.ai.openai.apiKey ? 'CONFIGURED' : 'NOT_CONFIGURED',
          },
          websocket: {
            enabled: config.ws.enabled,
            connections: WebSocketManager.getConnectionCount(),
          },
        },
      };

      res.json(ready);
    } catch (error) {
      logger.error('Readiness check failed:', error);
      res.status(503).json({
        status: 'NOT_READY',
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  /**
   * Liveness probe - checks if the service is alive
   */
  async liveness(_req: Request, res: Response) {
    res.json({
      status: 'ALIVE',
      timestamp: new Date().toISOString(),
    });
  }
}

export const healthController = new HealthController();
