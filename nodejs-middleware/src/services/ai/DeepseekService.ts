import OpenAI from 'openai';
import config from '../../config';
import logger from '../../utils/logger';
import {
  IAIProvider,
  AICompletionRequest,
  AICompletionResponse,
  AIStreamChunk,
} from './IAIProvider';

/**
 * Deepseek AI Service
 * Deepseek API integration (OpenAI-compatible)
 */
export class DeepseekService implements IAIProvider {
  private client: OpenAI;
  private model: string;

  constructor(modelType?: 'deepseek-chat' | 'deepseek-coder') {
    // Validate API key before initialization
    if (!config.ai.deepseek.apiKey) {
      logger.warn('Deepseek API key not configured. Set DEEPSEEK_API_KEY environment variable.');
      throw new Error('Deepseek API key is required. Please set DEEPSEEK_API_KEY environment variable.');
    }

    this.client = new OpenAI({
      apiKey: config.ai.deepseek.apiKey,
      baseURL: config.ai.deepseek.baseUrl || 'https://api.deepseek.com',
    });

    // Select model based on parameter
    if (modelType === 'deepseek-coder') {
      this.model = config.ai.deepseek.models['deepseek-coder'];
    } else {
      this.model = config.ai.deepseek.model;
    }

    logger.info('DeepseekService initialized', { model: this.model, modelType });
  }

  getName(): string {
    return 'deepseek';
  }

  getModel(): string {
    return this.model;
  }

  isAvailable(): boolean {
    return !!config.ai.deepseek.apiKey;
  }

  /**
   * Complete a chat conversation (non-streaming)
   */
  async complete(request: AICompletionRequest): Promise<AICompletionResponse> {
    try {
      logger.info('Deepseek completion request', {
        messageCount: request.messages.length,
        temperature: request.temperature,
        maxTokens: request.maxTokens,
      });

      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: request.messages.map((m) => ({
          role: m.role as 'system' | 'user' | 'assistant',
          content: m.content,
        })),
        temperature: request.temperature ?? config.ai.deepseek.temperature,
        max_tokens: request.maxTokens || config.ai.deepseek.maxTokens,
      });

      const choice = response.choices[0];
      const content = choice.message.content || '';

      const result: AICompletionResponse = {
        content,
        model: response.model,
        tokensUsed: {
          prompt: response.usage?.prompt_tokens || 0,
          completion: response.usage?.completion_tokens || 0,
          total: response.usage?.total_tokens || 0,
        },
        finishReason: choice.finish_reason || 'stop',
      };

      logger.info('Deepseek completion success', {
        tokensUsed: result.tokensUsed.total,
        contentLength: result.content.length,
      });

      return result;
    } catch (error) {
      logger.error('Deepseek completion error:', error);
      throw new Error(
        `Deepseek API error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Complete a chat conversation (streaming)
   */
  async *completeStream(
    request: AICompletionRequest
  ): AsyncGenerator<AIStreamChunk, void, unknown> {
    try {
      logger.info('Deepseek streaming request', {
        messageCount: request.messages.length,
      });

      const stream = await this.client.chat.completions.create({
        model: this.model,
        messages: request.messages.map((m) => ({
          role: m.role as 'system' | 'user' | 'assistant',
          content: m.content,
        })),
        temperature: request.temperature ?? config.ai.deepseek.temperature,
        max_tokens: request.maxTokens || config.ai.deepseek.maxTokens,
        stream: true,
      });

      let totalTokens = { prompt: 0, completion: 0, total: 0 };

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;
        const content = delta?.content || '';

        if (content) {
          yield {
            content,
            isComplete: false,
          };
        }

        // Deepseek may provide usage info in the final chunk
        if (chunk.usage) {
          totalTokens = {
            prompt: chunk.usage.prompt_tokens || 0,
            completion: chunk.usage.completion_tokens || 0,
            total: chunk.usage.total_tokens || 0,
          };
        }
      }

      // Final chunk with completion info
      yield {
        content: '',
        isComplete: true,
        model: this.model,
        tokensUsed: totalTokens,
      };

      logger.info('Deepseek streaming complete', { tokensUsed: totalTokens });
    } catch (error) {
      logger.error('Deepseek streaming error:', error);
      throw new Error(
        `Deepseek streaming error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
}
