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
 * OpenAI Service
 * OpenAI API integration
 */
export class OpenAIService implements IAIProvider {
  private client: OpenAI;
  private model: string;

  constructor() {
    this.client = new OpenAI({
      apiKey: config.ai.openai.apiKey,
    });
    this.model = config.ai.openai.model;
    logger.info('OpenAIService initialized', { model: this.model });
  }

  getName(): string {
    return 'openai';
  }

  getModel(): string {
    return this.model;
  }

  isAvailable(): boolean {
    return !!config.ai.openai.apiKey;
  }

  /**
   * Complete a chat conversation (non-streaming)
   */
  async complete(request: AICompletionRequest): Promise<AICompletionResponse> {
    try {
      logger.info('OpenAI completion request', {
        messageCount: request.messages.length,
        temperature: request.temperature,
        maxTokens: request.maxTokens,
      });

      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: request.messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        temperature: request.temperature ?? config.ai.openai.temperature,
        max_tokens: request.maxTokens || config.ai.openai.maxTokens,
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

      logger.info('OpenAI completion success', {
        tokensUsed: result.tokensUsed.total,
        contentLength: result.content.length,
      });

      return result;
    } catch (error) {
      logger.error('OpenAI completion error:', error);
      throw new Error(
        `OpenAI API error: ${error instanceof Error ? error.message : 'Unknown error'}`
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
      logger.info('OpenAI streaming request', {
        messageCount: request.messages.length,
      });

      const stream = await this.client.chat.completions.create({
        model: this.model,
        messages: request.messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        temperature: request.temperature ?? config.ai.openai.temperature,
        max_tokens: request.maxTokens || config.ai.openai.maxTokens,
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

        // OpenAI doesn't provide token usage in streaming mode
        // We'll estimate or leave it for the final chunk
      }

      // Final chunk with completion info
      yield {
        content: '',
        isComplete: true,
        model: this.model,
        tokensUsed: totalTokens,
      };

      logger.info('OpenAI streaming complete');
    } catch (error) {
      logger.error('OpenAI streaming error:', error);
      throw new Error(
        `OpenAI streaming error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
}
