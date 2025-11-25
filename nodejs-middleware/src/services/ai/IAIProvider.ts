/**
 * AI Provider Interface
 * 所有AI模型适配器必须实现此接口
 */

export interface AIMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface AICompletionRequest {
  messages: AIMessage[];
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
}

export interface AICompletionResponse {
  content: string;
  model: string;
  tokensUsed: {
    prompt: number;
    completion: number;
    total: number;
  };
  finishReason: string;
}

export interface AIStreamChunk {
  content: string;
  isComplete: boolean;
  model?: string;
  tokensUsed?: {
    prompt: number;
    completion: number;
    total: number;
  };
}

/**
 * AI Provider Interface
 */
export interface IAIProvider {
  /**
   * Get provider name
   */
  getName(): string;

  /**
   * Get model name
   */
  getModel(): string;

  /**
   * Complete a chat conversation (non-streaming)
   */
  complete(request: AICompletionRequest): Promise<AICompletionResponse>;

  /**
   * Complete a chat conversation (streaming)
   * Returns an async generator for streaming responses
   */
  completeStream(
    request: AICompletionRequest
  ): AsyncGenerator<AIStreamChunk, void, unknown>;

  /**
   * Check if the provider is available/configured
   */
  isAvailable(): boolean;
}
