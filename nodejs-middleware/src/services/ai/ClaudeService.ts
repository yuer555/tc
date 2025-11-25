import Anthropic from '@anthropic-ai/sdk';
import config from '../../config';
import logger from '../../utils/logger';
import {
  IAIProvider,
  AICompletionRequest,
  AICompletionResponse,
  AIStreamChunk,
} from './IAIProvider';

/**
 * Claude AI Service
 * Anthropic Claude API integration
 */
export class ClaudeService implements IAIProvider {
  private client: Anthropic;
  private model: string;

  constructor(modelType?: 'claude-3-5-sonnet' | 'claude-sonnet-4-5') {
    // Validate API key before initialization
    if (!config.ai.claude.apiKey) {
      logger.warn('Claude API key not configured. Set CLAUDE_API_KEY environment variable.');
      throw new Error('Claude API key is required. Please set CLAUDE_API_KEY environment variable.');
    }

    this.client = new Anthropic({
      apiKey: config.ai.claude.apiKey,
    });

    // Select model based on parameter
    if (modelType === 'claude-sonnet-4-5') {
      this.model = config.ai.claude.models['claude-sonnet-4-5'];
    } else if (modelType === 'claude-3-5-sonnet') {
      this.model = config.ai.claude.models['claude-3-5-sonnet'];
    } else {
      this.model = config.ai.claude.model;
    }

    logger.info('ClaudeService initialized', { model: this.model, modelType });
  }

  getName(): string {
    return 'claude';
  }

  getModel(): string {
    return this.model;
  }

  isAvailable(): boolean {
    return !!config.ai.claude.apiKey;
  }

  /**
   * Complete a chat conversation (non-streaming)
   */
  async complete(request: AICompletionRequest): Promise<AICompletionResponse> {
    try {
      logger.info('Claude completion request', {
        messageCount: request.messages.length,
        temperature: request.temperature,
        maxTokens: request.maxTokens,
      });

      // Extract system message if present
      const systemMessage = request.messages.find((m) => m.role === 'system');
      const conversationMessages = request.messages.filter(
        (m) => m.role !== 'system'
      );

      const response = await (this.client as any).messages.create({
        model: this.model,
        max_tokens: request.maxTokens || config.ai.claude.maxTokens,
        temperature: request.temperature ?? config.ai.claude.temperature,
        system: systemMessage?.content,
        messages: conversationMessages.map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        })),
      });

      // Extract text content from response
      const textContent = response.content
        .filter((block: any) => block.type === 'text')
        .map((block: any) => ('text' in block ? block.text : ''))
        .join('');

      const result: AICompletionResponse = {
        content: textContent,
        model: response.model,
        tokensUsed: {
          prompt: response.usage.input_tokens,
          completion: response.usage.output_tokens,
          total: response.usage.input_tokens + response.usage.output_tokens,
        },
        finishReason: response.stop_reason || 'end_turn',
      };

      logger.info('Claude completion success', {
        tokensUsed: result.tokensUsed.total,
        contentLength: result.content.length,
      });

      return result;
    } catch (error) {
      logger.error('Claude completion error:', error);
      throw new Error(
        `Claude API error: ${error instanceof Error ? error.message : 'Unknown error'}`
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
      logger.info('Claude streaming request', {
        messageCount: request.messages.length,
      });

      // Extract system message if present
      const systemMessage = request.messages.find((m) => m.role === 'system');
      const conversationMessages = request.messages.filter(
        (m) => m.role !== 'system'
      );

      const stream = await (this.client as any).messages.create({
        model: this.model,
        max_tokens: request.maxTokens || config.ai.claude.maxTokens,
        temperature: request.temperature ?? config.ai.claude.temperature,
        system: systemMessage?.content,
        messages: conversationMessages.map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        })),
        stream: true,
      });

      let totalTokens = { prompt: 0, completion: 0, total: 0 };

      for await (const event of stream) {
        if (event.type === 'content_block_delta') {
          if (event.delta.type === 'text_delta') {
            yield {
              content: event.delta.text,
              isComplete: false,
            };
          }
        } else if (event.type === 'message_delta') {
          if (event.usage) {
            totalTokens.completion += event.usage.output_tokens;
          }
        } else if (event.type === 'message_start') {
          if (event.message.usage) {
            totalTokens.prompt = event.message.usage.input_tokens;
            totalTokens.completion = event.message.usage.output_tokens;
          }
        }
      }

      // Final chunk with completion info
      totalTokens.total = totalTokens.prompt + totalTokens.completion;
      yield {
        content: '',
        isComplete: true,
        model: this.model,
        tokensUsed: totalTokens,
      };

      logger.info('Claude streaming complete', { tokensUsed: totalTokens });
    } catch (error) {
      logger.error('Claude streaming error:', error);
      throw new Error(
        `Claude streaming error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
}
