/**
 * 优化配置 - 集中管理所有性能、成本、安全相关配置
 */

export interface CostConfig {
  dailyBudgetClaudeSonnet: number;
  dailyBudgetGPT4: number;
  costAlertThresholdPercent: number;
}

export interface RateLimitConfig {
  maxRequests: number;
  windowSizeMs: number;
  maxBurstSize: number;
  blockDurationMs: number;
}

export interface CacheConfig {
  maxSizeMB: number;
  ttlDefaultSeconds: number;
  cleanupIntervalMs: number;
}

export interface PerformanceConfig {
  metricsCollectionIntervalMs: number;
  metricsHistoryLimit: number;
  alertThresholdP99Ms: number;
  alertThresholdErrorRate: number;
  alertThresholdMemoryPercent: number;
}

export interface OptimizationConfig {
  cost: CostConfig;
  rateLimit: RateLimitConfig;
  cache: CacheConfig;
  performance: PerformanceConfig;
  features: {
    cacheEnabled: boolean;
    costControlEnabled: boolean;
    errorHandlerEnabled: boolean;
    performanceMonitorEnabled: boolean;
    rateLimitingEnabled: boolean;
  };
}

/**
 * 从环境变量加载优化配置
 */
export function loadOptimizationConfig(): OptimizationConfig {
  const config: OptimizationConfig = {
    cost: {
      dailyBudgetClaudeSonnet: parseFloat(process.env.DAILY_BUDGET_CLAUDE_SONNET || '50'),
      dailyBudgetGPT4: parseFloat(process.env.DAILY_BUDGET_GPT4 || '100'),
      costAlertThresholdPercent: parseFloat(process.env.COST_ALERT_THRESHOLD_PERCENT || '80')
    },
    rateLimit: {
      maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000', 10),
      windowSizeMs: parseInt(process.env.RATE_LIMIT_WINDOW_SIZE_MS || '60000', 10),
      maxBurstSize: parseInt(process.env.RATE_LIMIT_MAX_BURST_SIZE || '100', 10),
      blockDurationMs: parseInt(process.env.RATE_LIMIT_BLOCK_DURATION_MS || '60000', 10)
    },
    cache: {
      maxSizeMB: parseInt(process.env.CACHE_MAX_SIZE_MB || '100', 10),
      ttlDefaultSeconds: parseInt(process.env.CACHE_TTL_DEFAULT_SECONDS || '3600', 10),
      cleanupIntervalMs: parseInt(process.env.CACHE_CLEANUP_INTERVAL_MS || '60000', 10)
    },
    performance: {
      metricsCollectionIntervalMs: parseInt(process.env.METRICS_COLLECTION_INTERVAL_MS || '60000', 10),
      metricsHistoryLimit: parseInt(process.env.METRICS_HISTORY_LIMIT || '60', 10),
      alertThresholdP99Ms: parseInt(process.env.PERFORMANCE_ALERT_THRESHOLD_P99_MS || '5000', 10),
      alertThresholdErrorRate: parseFloat(process.env.PERFORMANCE_ALERT_THRESHOLD_ERROR_RATE || '0.05'),
      alertThresholdMemoryPercent: parseFloat(process.env.PERFORMANCE_ALERT_THRESHOLD_MEMORY_PERCENT || '90')
    },
    features: {
      cacheEnabled: process.env.FEATURE_CACHE_ENABLED !== 'false',
      costControlEnabled: process.env.FEATURE_COST_CONTROL_ENABLED !== 'false',
      errorHandlerEnabled: process.env.FEATURE_ERROR_HANDLER_ENABLED !== 'false',
      performanceMonitorEnabled: process.env.FEATURE_PERFORMANCE_MONITOR_ENABLED !== 'false',
      rateLimitingEnabled: process.env.FEATURE_RATE_LIMITING_ENABLED !== 'false'
    }
  };

  return config;
}

/**
 * 验证配置值
 */
export function validateOptimizationConfig(config: OptimizationConfig): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  // 验证成本配置
  if (config.cost.dailyBudgetClaudeSonnet <= 0) {
    errors.push('Daily budget for Claude Sonnet must be greater than 0');
  }
  if (config.cost.dailyBudgetGPT4 <= 0) {
    errors.push('Daily budget for GPT-4 must be greater than 0');
  }
  if (config.cost.costAlertThresholdPercent < 0 || config.cost.costAlertThresholdPercent > 100) {
    errors.push('Cost alert threshold must be between 0 and 100');
  }

  // 验证限流配置
  if (config.rateLimit.maxRequests <= 0) {
    errors.push('Rate limit max requests must be greater than 0');
  }
  if (config.rateLimit.windowSizeMs <= 0) {
    errors.push('Rate limit window size must be greater than 0');
  }
  if (config.rateLimit.maxBurstSize <= 0) {
    errors.push('Rate limit max burst size must be greater than 0');
  }
  if (config.rateLimit.blockDurationMs < 0) {
    errors.push('Rate limit block duration cannot be negative');
  }

  // 验证缓存配置
  if (config.cache.maxSizeMB <= 0) {
    errors.push('Cache max size must be greater than 0');
  }
  if (config.cache.ttlDefaultSeconds <= 0) {
    errors.push('Cache default TTL must be greater than 0');
  }
  if (config.cache.cleanupIntervalMs <= 0) {
    errors.push('Cache cleanup interval must be greater than 0');
  }

  // 验证性能配置
  if (config.performance.metricsCollectionIntervalMs <= 0) {
    errors.push('Metrics collection interval must be greater than 0');
  }
  if (config.performance.metricsHistoryLimit <= 0) {
    errors.push('Metrics history limit must be greater than 0');
  }
  if (config.performance.alertThresholdP99Ms <= 0) {
    errors.push('Performance alert threshold (P99) must be greater than 0');
  }
  if (config.performance.alertThresholdErrorRate < 0 || config.performance.alertThresholdErrorRate > 1) {
    errors.push('Performance alert threshold (error rate) must be between 0 and 1');
  }
  if (config.performance.alertThresholdMemoryPercent < 0 || config.performance.alertThresholdMemoryPercent > 100) {
    errors.push('Performance alert threshold (memory) must be between 0 and 100');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

// 创建单一配置实例
export const optimizationConfig = loadOptimizationConfig();
export const configValidation = validateOptimizationConfig(optimizationConfig);

if (!configValidation.valid) {
  console.error('Optimization configuration validation errors:');
  configValidation.errors.forEach(error => console.error(`  - ${error}`));
}
