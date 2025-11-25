import { IAIProvider } from './IAIProvider';
import { ClaudeService } from './ClaudeService';
import { OpenAIService } from './OpenAIService';
import { DeepseekService } from './DeepseekService';
import config from '../../config';
import logger from '../../utils/logger';
import { AIModelType } from '../../types';

/**
 * AI Provider Factory
 * Creates and manages AI provider instances
 */
export class AIProviderFactory {
  private static providers: Map<string, IAIProvider> = new Map();

  /**
   * Get AI provider by type
   */
  static getProvider(modelType?: AIModelType | string): IAIProvider {
    const type = modelType || config.ai.defaultModel;

    // Check cache
    if (this.providers.has(type)) {
      return this.providers.get(type)!;
    }

    // Create new provider
    let provider: IAIProvider;

    switch (type) {
      case 'claude':
        provider = new ClaudeService();
        break;
      case 'openai':
        provider = new OpenAIService();
        break;
      case 'deepseek':
        provider = new DeepseekService();
        break;
      default:
        logger.warn(`Unknown AI model type: ${type}, falling back to default`);
        provider = this.getDefaultProvider();
    }

    // Validate provider is available
    if (!provider.isAvailable()) {
      logger.warn(
        `Provider ${provider.getName()} is not configured, trying fallback`
      );
      return this.getFallbackProvider(type);
    }

    // Cache and return
    this.providers.set(type, provider);
    logger.info(`AI Provider created and cached: ${provider.getName()}`);
    return provider;
  }

  /**
   * Get default provider based on config
   */
  private static getDefaultProvider(): IAIProvider {
    const defaultType = config.ai.defaultModel;
    switch (defaultType) {
      case 'claude':
        return new ClaudeService();
      case 'deepseek':
        return new DeepseekService();
      default:
        return new OpenAIService();
    }
  }

  /**
   * Get fallback provider when requested provider is not available
   */
  private static getFallbackProvider(requestedType: string): IAIProvider {
    // Try Deepseek first (most cost-effective)
    try {
      const deepseek = new DeepseekService();
      if (deepseek.isAvailable() && requestedType !== 'deepseek') {
        logger.info('Falling back to Deepseek');
        this.providers.set('deepseek', deepseek);
        return deepseek;
      }
    } catch (error) {
      logger.debug('Deepseek not available for fallback');
    }

    // Try Claude
    try {
      const claude = new ClaudeService();
      if (claude.isAvailable() && requestedType !== 'claude') {
        logger.info('Falling back to Claude');
        this.providers.set('claude', claude);
        return claude;
      }
    } catch (error) {
      logger.debug('Claude not available for fallback');
    }

    // Try OpenAI
    try {
      const openai = new OpenAIService();
      if (openai.isAvailable() && requestedType !== 'openai') {
        logger.info('Falling back to OpenAI');
        this.providers.set('openai', openai);
        return openai;
      }
    } catch (error) {
      logger.debug('OpenAI not available for fallback');
    }

    // No providers available
    throw new Error(
      'No AI providers are configured. Please set CLAUDE_API_KEY, OPENAI_API_KEY, or DEEPSEEK_API_KEY in environment variables.'
    );
  }

  /**
   * Get all available providers
   */
  static getAvailableProviders(): IAIProvider[] {
    const providers: IAIProvider[] = [];

    try {
      const deepseek = new DeepseekService();
      if (deepseek.isAvailable()) {
        providers.push(deepseek);
      }
    } catch (error) {
      logger.debug('Deepseek service not available');
    }

    try {
      const claude = new ClaudeService();
      if (claude.isAvailable()) {
        providers.push(claude);
      }
    } catch (error) {
      logger.debug('Claude service not available');
    }

    try {
      const openai = new OpenAIService();
      if (openai.isAvailable()) {
        providers.push(openai);
      }
    } catch (error) {
      logger.debug('OpenAI service not available');
    }

    return providers;
  }

  /**
   * Check if a specific provider is available
   */
  static isProviderAvailable(modelType: AIModelType | string): boolean {
    try {
      const provider = this.getProvider(modelType);
      return provider.isAvailable();
    } catch {
      return false;
    }
  }

  /**
   * Clear provider cache (useful for testing)
   */
  static clearCache(): void {
    this.providers.clear();
    logger.info('AI Provider cache cleared');
  }
}
