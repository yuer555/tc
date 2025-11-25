import { IncomingMessage } from 'http';
import { parse } from 'url';
import logger from '../utils/logger';
import WebSocketManager from '../services/WebSocketManager';
import { aiService } from '../services/AIService';

/**
 * WebSocket Controller
 * Handles WebSocket-based AI generation requests with streaming support
 */
export class WSController {
  private wsManager = WebSocketManager;

  /**
   * Handle WebSocket connection upgrade
   */
  handleUpgrade(req: IncomingMessage, connectionId: string): void {
    const { pathname, query } = parse(req.url || '', true);

    logger.info(`WebSocket upgrade requested`, {
      pathname,
      query,
      connectionId,
    });

    // Route to appropriate handler based on path
    if (pathname === '/ws/ai/prd/stream') {
      // PRD generation will be triggered by client message
      logger.info(`WebSocket ready for PRD streaming: ${connectionId}`);
    } else if (pathname === '/ws/ai/tech-design/stream') {
      logger.info(`WebSocket ready for Tech Design streaming: ${connectionId}`);
    } else if (pathname === '/ws/ai/tasks/stream') {
      logger.info(`WebSocket ready for Tasks streaming: ${connectionId}`);
    }
  }

  /**
   * Handle PRD generation stream with enhanced parameters
   */
  async handlePRDStream(
    connectionId: string,
    params: {
      ideaId: number;
      projectId: number;
      modelType?: 'claude-3-5-sonnet' | 'claude-sonnet-4-5';
      sddLevel?: 'basic' | 'standard' | 'strict';
      language?: 'zh' | 'en';
      detailLevel?: number;
      requestId?: string;
    }
  ): Promise<void> {
    try {
      logger.info(`Starting PRD stream generation`, {
        connectionId,
        ideaId: params.ideaId,
        projectId: params.projectId,
        sddLevel: params.sddLevel || 'standard',
        modelType: params.modelType || 'claude-sonnet-4-5',
      });

      // Send start message
      this.wsManager.sendMessage(connectionId, {
        type: 'stream',
        data: {
          status: 'started',
          message: 'PRD generation started',
          requestId: params.requestId,
        },
        timestamp: Date.now(),
        requestId: params.requestId,
      });

      // Generate PRD with streaming
      const generator = aiService.generatePRDStream({
        ideaId: params.ideaId,
        projectId: params.projectId,
        modelType: params.modelType || 'claude-sonnet-4-5',
        sddLevel: params.sddLevel || 'standard',
        language: params.language || 'zh',
        detailLevel: params.detailLevel || 7,
      });

      // Stream to client
      await this.wsManager.streamToConnection(
        connectionId,
        generator,
        params.requestId
      );

      logger.info(`PRD stream completed for ${connectionId}`);
    } catch (error) {
      logger.error(`Error in PRD streaming for ${connectionId}:`, error);

      this.wsManager.sendMessage(connectionId, {
        type: 'error',
        data: {
          error: error instanceof Error ? error.message : 'PRD generation failed',
          requestId: params.requestId,
        },
        timestamp: Date.now(),
        requestId: params.requestId,
      });
    }
  }

  /**
   * Handle Tech Design generation stream
   */
  async handleTechDesignStream(
    connectionId: string,
    params: {
      prdId: number;
      projectId: number;
      requestId?: string;
    }
  ): Promise<void> {
    try {
      logger.info(`Starting Tech Design stream generation`, {
        connectionId,
        ...params,
      });

      this.wsManager.sendMessage(connectionId, {
        type: 'stream',
        data: {
          status: 'started',
          message: 'Tech Design generation started',
          requestId: params.requestId,
        },
        timestamp: Date.now(),
        requestId: params.requestId,
      });

      // Note: Currently AIService doesn't have streaming for tech design
      // This is a placeholder for future implementation
      this.wsManager.sendMessage(connectionId, {
        type: 'error',
        data: {
          error: 'Tech Design streaming not yet implemented',
          requestId: params.requestId,
        },
        timestamp: Date.now(),
        requestId: params.requestId,
      });

      logger.info(`Tech Design stream completed for ${connectionId}`);
    } catch (error) {
      logger.error(`Error in Tech Design streaming for ${connectionId}:`, error);

      this.wsManager.sendMessage(connectionId, {
        type: 'error',
        data: {
          error:
            error instanceof Error
              ? error.message
              : 'Tech Design generation failed',
          requestId: params.requestId,
        },
        timestamp: Date.now(),
        requestId: params.requestId,
      });
    }
  }

  /**
   * Handle PRD validation request
   */
  async handleValidatePRD(
    connectionId: string,
    params: {
      prdId: number;
      sddLevel?: 'basic' | 'standard' | 'strict';
      requestId?: string;
    }
  ): Promise<void> {
    try {
      logger.info(`Starting PRD validation`, {
        connectionId,
        prdId: params.prdId,
        sddLevel: params.sddLevel || 'standard',
      });

      // Validate PRD
      const validationResult = await aiService.validatePRD({
        prdId: params.prdId,
        sddLevel: params.sddLevel || 'standard',
      });

      this.wsManager.sendMessage(connectionId, {
        type: 'complete',
        data: {
          status: 'completed',
          ...validationResult,
          requestId: params.requestId,
        },
        timestamp: Date.now(),
        requestId: params.requestId,
      });

      logger.info(`PRD validation completed for ${connectionId}`);
    } catch (error) {
      logger.error(`Error validating PRD for ${connectionId}:`, error);

      this.wsManager.sendMessage(connectionId, {
        type: 'error',
        data: {
          error: error instanceof Error ? error.message : 'Validation failed',
          requestId: params.requestId,
        },
        timestamp: Date.now(),
        requestId: params.requestId,
      });
    }
  }

  /**
   * Handle SDD spec analysis request
   */
  async handleAnalyzeSDD(
    connectionId: string,
    params: {
      prdId: number;
      requestId?: string;
    }
  ): Promise<void> {
    try {
      logger.info(`Starting SDD analysis`, {
        connectionId,
        prdId: params.prdId,
      });

      // Analyze SDD specs
      const analysisResult = await aiService.analyzeSDDSpecs({
        prdId: params.prdId,
      });

      this.wsManager.sendMessage(connectionId, {
        type: 'complete',
        data: {
          status: 'completed',
          ...analysisResult,
          requestId: params.requestId,
        },
        timestamp: Date.now(),
        requestId: params.requestId,
      });

      logger.info(`SDD analysis completed for ${connectionId}`);
    } catch (error) {
      logger.error(`Error analyzing SDD for ${connectionId}:`, error);

      this.wsManager.sendMessage(connectionId, {
        type: 'error',
        data: {
          error: error instanceof Error ? error.message : 'Analysis failed',
          requestId: params.requestId,
        },
        timestamp: Date.now(),
        requestId: params.requestId,
      });
    }
  }

  /**
   * Handle PRD quality scoring request
   */
  async handleScorePRD(
    connectionId: string,
    params: {
      prdId: number;
      requestId?: string;
    }
  ): Promise<void> {
    try {
      logger.info(`Starting PRD quality scoring`, {
        connectionId,
        prdId: params.prdId,
      });

      // Score PRD quality
      const qualityScore = await aiService.scorePRDQuality({
        prdId: params.prdId,
      });

      this.wsManager.sendMessage(connectionId, {
        type: 'complete',
        data: {
          status: 'completed',
          qualityScore,
          requestId: params.requestId,
        },
        timestamp: Date.now(),
        requestId: params.requestId,
      });

      logger.info(`PRD quality scoring completed for ${connectionId}`);
    } catch (error) {
      logger.error(`Error scoring PRD for ${connectionId}:`, error);

      this.wsManager.sendMessage(connectionId, {
        type: 'error',
        data: {
          error: error instanceof Error ? error.message : 'Scoring failed',
          requestId: params.requestId,
        },
        timestamp: Date.now(),
        requestId: params.requestId,
      });
    }
  }

  /**
   * Get WebSocket stats
   */
  getStats(): any {
    return {
      connections: this.wsManager.getConnectionCount(),
      connectionIds: this.wsManager.getConnectionIds(),
    };
  }
}

export const wsController = new WSController();
