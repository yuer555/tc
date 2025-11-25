import dotenv from 'dotenv';

dotenv.config();

/**
 * Application configuration
 */
export const config = {
  // Server config
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  // Java backend API
  backendApi: {
    baseUrl: process.env.BACKEND_API_URL || 'http://localhost:8080/api',
    timeout: parseInt(process.env.BACKEND_TIMEOUT || '30000', 10),
  },

  // AI Models
  ai: {
    claude: {
      apiKey: process.env.CLAUDE_API_KEY || '',
      model: process.env.CLAUDE_MODEL || 'claude-3-5-sonnet-20241022',
      maxTokens: parseInt(process.env.CLAUDE_MAX_TOKENS || '4096', 10),
      temperature: parseFloat(process.env.CLAUDE_TEMPERATURE || '0.7'),
      // Model variants
      models: {
        'claude-3-5-sonnet': 'claude-3-5-sonnet-20241022',
        'claude-sonnet-4-5': 'claude-sonnet-4-5-20250929',
      },
    },
    openai: {
      apiKey: process.env.OPENAI_API_KEY || '',
      model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
      maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS || '4096', 10),
      temperature: parseFloat(process.env.OPENAI_TEMPERATURE || '0.7'),
    },
    deepseek: {
      apiKey: process.env.DEEPSEEK_API_KEY || '',
      model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
      maxTokens: parseInt(process.env.DEEPSEEK_MAX_TOKENS || '8000', 10),
      temperature: parseFloat(process.env.DEEPSEEK_TEMPERATURE || '0.7'),
      baseUrl: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
      // Model variants
      models: {
        'deepseek-chat': 'deepseek-chat',
        'deepseek-coder': 'deepseek-coder',
      },
    },
    defaultModel: (process.env.DEFAULT_AI_MODEL || 'claude') as 'claude' | 'openai' | 'deepseek',
  },

  // PRD Generation Config
  prdGeneration: {
    defaultMaxTokens: parseInt(process.env.PRD_MAX_TOKENS || '25000', 10),
    defaultTimeout: parseInt(process.env.PRD_TIMEOUT || '90000', 10), // 90 seconds
    defaultTemperature: parseFloat(process.env.PRD_TEMPERATURE || '0.7'),
    enableStreaming: process.env.PRD_STREAMING === 'true' || true,
    enableSddValidation: process.env.PRD_SDD_VALIDATION === 'true' || true,
    enableQualityScore: process.env.PRD_QUALITY_SCORE === 'true' || true,
    enableCache: process.env.PRD_CACHE === 'true' || true,
    cacheTtlMinutes: parseInt(process.env.PRD_CACHE_TTL || '1440', 10), // 24 hours
    // Cost per 1K tokens (USD)
    costs: {
      'claude-3-5-sonnet': { input: 0.003, output: 0.015 },
      'claude-sonnet-4-5': { input: 0.004, output: 0.020 }, // Estimated
    },
  },

  // CORS
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    credentials: process.env.CORS_CREDENTIALS === 'true',
  },

  // Logging
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    format: process.env.LOG_FORMAT || 'combined',
  },

  // WebSocket
  ws: {
    enabled: process.env.WS_ENABLED !== 'false',
    path: process.env.WS_PATH || '/ws',
  },
};

export default config;
