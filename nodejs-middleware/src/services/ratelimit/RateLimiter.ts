import logger from '../../utils/logger';

/**
 * 限流配置
 */
export interface RateLimitConfig {
  maxRequests: number; // 时间窗口内的最大请求数
  windowSizeMs: number; // 时间窗口大小（毫秒）
  maxBurstSize?: number; // 最大突发请求数
  blockDurationMs?: number; // 限流后的阻止时长（毫秒）
}

/**
 * 客户端限流状态
 */
interface ClientState {
  tokens: number;
  lastRefillTime: number;
  blockedUntil: number;
  requestCount: number;
  violationCount: number;
}

/**
 * 限流器
 * 支持令牌桶算法的分布式限流
 */
export class RateLimiter {
  private clientStates: Map<string, ClientState> = new Map();
  private globalConfig: RateLimitConfig;
  private perClientConfigs: Map<string, RateLimitConfig> = new Map();
  private cleanupInterval: NodeJS.Timeout | null = null;
  private static instance: RateLimiter;

  private constructor(globalConfig?: RateLimitConfig) {
    this.globalConfig = globalConfig || {
      maxRequests: 1000,
      windowSizeMs: 60000, // 1分钟
      maxBurstSize: 100,
      blockDurationMs: 60000
    };
    this.startCleanup();
    logger.info('RateLimiter initialized');
  }

  /**
   * 获取单例实例
   */
  static getInstance(config?: RateLimitConfig): RateLimiter {
    if (!RateLimiter.instance) {
      RateLimiter.instance = new RateLimiter(config);
    }
    return RateLimiter.instance;
  }

  /**
   * 为特定客户端设置限流配置
   */
  setClientConfig(clientId: string, config: RateLimitConfig): void {
    this.perClientConfigs.set(clientId, config);
    logger.debug(`Rate limit config set for client ${clientId}: ${config.maxRequests}/${config.windowSizeMs}ms`);
  }

  /**
   * 检查请求是否被限流
   */
  checkLimit(clientId: string): {
    allowed: boolean;
    remaining: number;
    resetTime: number;
    retryAfter?: number;
  } {
    const config = this.perClientConfigs.get(clientId) || this.globalConfig;
    let state = this.clientStates.get(clientId);

    if (!state) {
      state = {
        tokens: config.maxRequests,
        lastRefillTime: Date.now(),
        blockedUntil: 0,
        requestCount: 0,
        violationCount: 0
      };
      this.clientStates.set(clientId, state);
    }

    // 检查是否在阻止期间
    if (state.blockedUntil > Date.now()) {
      const retryAfter = state.blockedUntil - Date.now();
      return {
        allowed: false,
        remaining: 0,
        resetTime: state.blockedUntil,
        retryAfter
      };
    }

    // 令牌补充（令牌桶算法）
    const now = Date.now();
    const timePassed = now - state.lastRefillTime;
    const tokensToAdd = (timePassed / config.windowSizeMs) * config.maxRequests;

    state.tokens = Math.min(config.maxRequests, state.tokens + tokensToAdd);
    state.lastRefillTime = now;

    // 检查是否超过突发大小限制
    const maxBurstSize = config.maxBurstSize || config.maxRequests;
    if (state.tokens > maxBurstSize && state.requestCount === 0) {
      state.tokens = maxBurstSize;
    }

    // 尝试消费令牌
    if (state.tokens >= 1) {
      state.tokens -= 1;
      state.requestCount++;

      const resetTime = now + config.windowSizeMs;
      return {
        allowed: true,
        remaining: Math.floor(state.tokens),
        resetTime
      };
    } else {
      // 限流：记录违规并设置阻止
      state.violationCount++;
      state.blockedUntil = now + (config.blockDurationMs || 60000);

      logger.warn(`Rate limit exceeded for client ${clientId}. Blocked until ${new Date(state.blockedUntil).toISOString()}`);

      return {
        allowed: false,
        remaining: 0,
        resetTime: state.blockedUntil,
        retryAfter: config.blockDurationMs || 60000
      };
    }
  }

  /**
   * 获取客户端限流状态
   */
  getClientStatus(clientId: string): {
    allowed: boolean;
    remaining: number;
    limit: number;
    windowSizeMs: number;
    requestCount: number;
    violationCount: number;
    blockedUntil?: number;
  } {
    const config = this.perClientConfigs.get(clientId) || this.globalConfig;
    const state = this.clientStates.get(clientId);

    if (!state) {
      return {
        allowed: true,
        remaining: config.maxRequests,
        limit: config.maxRequests,
        windowSizeMs: config.windowSizeMs,
        requestCount: 0,
        violationCount: 0
      };
    }

    return {
      allowed: state.blockedUntil <= Date.now(),
      remaining: Math.max(0, Math.floor(state.tokens)),
      limit: config.maxRequests,
      windowSizeMs: config.windowSizeMs,
      requestCount: state.requestCount,
      violationCount: state.violationCount,
      blockedUntil: state.blockedUntil > Date.now() ? state.blockedUntil : undefined
    };
  }

  /**
   * 获取所有客户端的限流统计
   */
  getAllClientStats(): Array<{
    clientId: string;
    status: ReturnType<RateLimiter['getClientStatus']>;
  }> {
    const stats = [];
    for (const [clientId, _state] of this.clientStates.entries()) {
      stats.push({
        clientId,
        status: this.getClientStatus(clientId)
      });
    }
    return stats;
  }

  /**
   * 重置客户端限流状态
   */
  resetClient(clientId: string): void {
    const config = this.perClientConfigs.get(clientId) || this.globalConfig;
    this.clientStates.set(clientId, {
      tokens: config.maxRequests,
      lastRefillTime: Date.now(),
      blockedUntil: 0,
      requestCount: 0,
      violationCount: 0
    });
    logger.info(`Rate limit state reset for client ${clientId}`);
  }

  /**
   * 重置所有客户端状态
   */
  resetAll(): void {
    this.clientStates.clear();
    logger.info('All rate limit states reset');
  }

  /**
   * 获取限流统计报告
   */
  generateReport(): {
    timestamp: Date;
    totalClients: number;
    blockedClients: number;
    averageViolations: number;
    topViolators: Array<{
      clientId: string;
      violations: number;
      requests: number;
    }>;
  } {
    const states = Array.from(this.clientStates.entries());
    const blockedClients = states.filter(([_, state]) => state.blockedUntil > Date.now()).length;
    const totalViolations = states.reduce((sum, [_, state]) => sum + state.violationCount, 0);
    const averageViolations = states.length > 0 ? totalViolations / states.length : 0;

    const topViolators = states
      .sort(([_, a], [__, b]) => b.violationCount - a.violationCount)
      .slice(0, 10)
      .map(([clientId, state]) => ({
        clientId,
        violations: state.violationCount,
        requests: state.requestCount
      }));

    return {
      timestamp: new Date(),
      totalClients: states.length,
      blockedClients,
      averageViolations: Math.round(averageViolations * 100) / 100,
      topViolators
    };
  }

  /**
   * 启动定期清理
   */
  private startCleanup(): void {
    this.cleanupInterval = setInterval(() => {
      const now = Date.now();
      let cleanedCount = 0;

      for (const [clientId, state] of this.clientStates.entries()) {
        // 清理1小时内没有活动的客户端
        if (now - state.lastRefillTime > 3600000 && state.requestCount === 0) {
          this.clientStates.delete(clientId);
          cleanedCount++;
        }
      }

      if (cleanedCount > 0) {
        logger.debug(`Cleaned up ${cleanedCount} inactive client states`);
      }
    }, 600000); // 每10分钟清理一次
  }

  /**
   * 停止清理
   */
  stopCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  /**
   * 获取全局配置
   */
  getGlobalConfig(): RateLimitConfig {
    return { ...this.globalConfig };
  }

  /**
   * 更新全局配置
   */
  setGlobalConfig(config: Partial<RateLimitConfig>): void {
    this.globalConfig = { ...this.globalConfig, ...config };
    logger.info(`Global rate limit config updated: ${this.globalConfig.maxRequests}/${this.globalConfig.windowSizeMs}ms`);
  }
}

export const rateLimiter = RateLimiter.getInstance();
export default rateLimiter;
