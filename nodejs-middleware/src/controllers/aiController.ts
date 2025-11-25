import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';
import { AppError } from '../types';
import { aiService } from '../services/AIService';
import { AIProviderFactory } from '../services/ai/AIProviderFactory';

/**
 * AI controller - handles AI-powered generation requests
 */
class AIController {
  /**
   * Generate PRD from idea
   */
  async generatePRD(req: Request, res: Response, next: NextFunction) {
    try {
      const { ideaId, projectId, modelType } = req.body;
      logger.info(`Generating PRD for idea ${ideaId} in project ${projectId}`);

      // Validate input
      if (!ideaId || !projectId) {
        return next(new AppError(400, 'ideaId and projectId are required'));
      }

      // Generate PRD
      const result = await aiService.generatePRD({
        ideaId,
        projectId,
        modelType,
      });

      res.json({
        code: 200,
        message: 'PRD generated successfully',
        data: result,
      });
    } catch (error) {
      // Log error safely without circular references
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate PRD';
      const errorStack = error instanceof Error ? error.stack : undefined;
      logger.error('Error generating PRD:', { message: errorMessage, stack: errorStack });
      next(new AppError(500, errorMessage));
    }
  }

  /**
   * Generate tech design from PRD
   */
  async generateTechDesign(req: Request, res: Response, next: NextFunction) {
    try {
      const { prdId, projectId, modelType } = req.body;
      logger.info(`Generating tech design for PRD ${prdId}`);

      // Validate input
      if (!prdId || !projectId) {
        return next(new AppError(400, 'prdId and projectId are required'));
      }

      // Generate Tech Design
      const result = await aiService.generateTechDesign({
        prdId,
        projectId,
        modelType,
      });

      res.json({
        code: 200,
        message: 'Tech design generated successfully',
        data: result,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate tech design';
      const errorStack = error instanceof Error ? error.stack : undefined;
      logger.error('Error generating tech design:', { message: errorMessage, stack: errorStack });
      next(new AppError(500, errorMessage));
    }
  }

  /**
   * Generate tasks from tech design
   */
  async generateTasks(req: Request, res: Response, next: NextFunction) {
    try {
      const { techDesignId, projectId, teamSize, modelType } = req.body;
      logger.info(`Generating tasks for tech design ${techDesignId}`);

      // Validate input
      if (!techDesignId || !projectId) {
        return next(new AppError(400, 'techDesignId and projectId are required'));
      }

      // Generate Tasks
      const result = await aiService.generateTasks({
        techDesignId,
        projectId,
        teamSize,
        modelType,
      });

      res.json({
        code: 200,
        message: 'Tasks generated successfully',
        data: result,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate tasks';
      const errorStack = error instanceof Error ? error.stack : undefined;
      logger.error('Error generating tasks:', { message: errorMessage, stack: errorStack });
      next(new AppError(500, errorMessage));
    }
  }

  /**
   * Generate test cases from PRD and tech design
   */
  async generateTestCases(req: Request, res: Response, next: NextFunction) {
    try {
      const { prdId, techDesignId, projectId, modelType } = req.body;
      logger.info(`Generating test cases for PRD ${prdId} and TechDesign ${techDesignId}`);

      // Validate input
      if (!prdId || !techDesignId || !projectId) {
        return next(new AppError(400, 'prdId, techDesignId, and projectId are required'));
      }

      // Generate Test Cases
      const result = await aiService.generateTestCases({
        prdId,
        techDesignId,
        projectId,
        modelType,
      });

      res.json({
        code: 200,
        message: 'Test cases generated successfully',
        data: result,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate test cases';
      const errorStack = error instanceof Error ? error.stack : undefined;
      logger.error('Error generating test cases:', { message: errorMessage, stack: errorStack });
      next(new AppError(500, errorMessage));
    }
  }

  /**
   * Generate code from task
   */
  async generateCode(req: Request, res: Response, next: NextFunction) {
    try {
      const { taskId, techDesignId, projectId, modelType } = req.body;
      logger.info(`Generating code for task ${taskId}`);

      // Validate input
      if (!taskId || !techDesignId || !projectId) {
        return next(new AppError(400, 'taskId, techDesignId, and projectId are required'));
      }

      // Generate Code
      const result = await aiService.generateCode({
        taskId,
        techDesignId,
        projectId,
        modelType,
      });

      res.json({
        code: 200,
        message: 'Code generated successfully',
        data: result,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate code';
      const errorStack = error instanceof Error ? error.stack : undefined;
      logger.error('Error generating code:', { message: errorMessage, stack: errorStack });
      next(new AppError(500, errorMessage));
    }
  }

  /**
   * Generic AI completion
   */
  async complete(req: Request, res: Response, next: NextFunction) {
    try {
      const { prompt, systemPrompt, modelType, temperature, maxTokens } = req.body;
      logger.info('AI completion request:', { modelType, promptLength: prompt?.length });

      // Validate input
      if (!prompt) {
        return next(new AppError(400, 'prompt is required'));
      }

      // Get AI provider
      const provider = AIProviderFactory.getProvider(modelType);

      // Build messages
      const messages: any[] = [];
      if (systemPrompt) {
        messages.push({ role: 'system', content: systemPrompt });
      }
      messages.push({ role: 'user', content: prompt });

      // Call AI
      const response = await provider.complete({
        messages,
        temperature,
        maxTokens,
      });

      res.json({
        code: 200,
        message: 'AI completion successful',
        data: {
          content: response.content,
          model: response.model,
          tokensUsed: response.tokensUsed,
          finishReason: response.finishReason,
        },
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to complete AI request';
      const errorStack = error instanceof Error ? error.stack : undefined;
      logger.error('Error in AI completion:', { message: errorMessage, stack: errorStack });
      next(new AppError(500, errorMessage));
    }
  }
}

export const aiController = new AIController();
