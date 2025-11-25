import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';
import { costController } from '../services/cost/CostController';
import { cacheManager } from '../services/cache/CacheManager';
import { errorHandler } from '../services/error/EnhancedErrorHandler';
import { performanceMonitor } from '../services/performance/PerformanceMonitor';
import { rateLimiter } from '../services/ratelimit/RateLimiter';
import { optimizationConfig } from '../config/OptimizationConfig';

/**
 * 性能监控中间件
 */
export function performanceMonitoringMiddleware(
  _req: Request,
  _res: Response,
  _next: NextFunction
) {
  const startTime = Date.now();

  // 在响应完成时记录性能指标
  _res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    const isError = _res.statusCode >= 400;
    performanceMonitor.recordRequest(responseTime, isError);
  });

  _next();
}

/**
 * 速率限制中间件
 */
export function rateLimitingMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (!optimizationConfig.features.rateLimitingEnabled) {
    return next();
  }

  // 使用客户端IP或用户ID作为标识
  const clientId = req.headers['x-user-id'] as string || req.ip || 'unknown';

  const limitResult = rateLimiter.checkLimit(clientId);

  // 设置限流相关的响应头
  res.setHeader('X-RateLimit-Limit', rateLimiter.getGlobalConfig().maxRequests);
  res.setHeader('X-RateLimit-Remaining', limitResult.remaining);
  res.setHeader('X-RateLimit-Reset', new Date(limitResult.resetTime).toISOString());

  if (!limitResult.allowed) {
    if (limitResult.retryAfter) {
      res.setHeader('Retry-After', Math.ceil(limitResult.retryAfter / 1000));
    }
    return res.status(429).json({
      error: {
        type: 'RATE_LIMIT_ERROR',
        message: 'Too many requests. Please try again later.',
        retryAfter: limitResult.retryAfter
      }
    });
  }

  next();
}

/**
 * 成本控制中间件
 */
export function costControlMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (!optimizationConfig.features.costControlEnabled) {
    return next();
  }

  // 检查是否为AI API调用
  const isAIRequest = req.path.includes('/api/ai') || req.path.includes('/generate') || req.path.includes('/chat');

  if (!isAIRequest) {
    return next();
  }

  // 从请求头获取模型ID
  const modelId = (req.headers['x-model-id'] as string) || 'claude-3-5-sonnet';

  // 估算令牌数（根据请求体大小粗略估算）
  const estimatedTokens = Math.ceil((JSON.stringify(req.body).length || 0) / 4);

  // 检查是否可以进行请求
  const canRequest = costController.canMakeRequest(modelId, estimatedTokens);

  // 设置成本相关的响应头
  if (canRequest.remainingBudget !== undefined) {
    res.setHeader('X-Budget-Remaining', canRequest.remainingBudget.toFixed(4));
  }
  if (canRequest.remainingRequests !== undefined) {
    res.setHeader('X-Requests-Remaining', canRequest.remainingRequests);
  }

  if (!canRequest.allowed) {
    logger.warn(`Cost limit exceeded for model ${modelId}: ${canRequest.reason}`);
    return res.status(402).json({
      error: {
        type: 'COST_LIMIT_ERROR',
        message: canRequest.reason || 'Budget exceeded',
        remainingBudget: canRequest.remainingBudget || 0
      }
    });
  }

  // 将成本信息存储在请求对象中，供后续处理
  (req as any).costInfo = {
    modelId,
    estimatedTokens,
    remainingBudget: canRequest.remainingBudget
  };

  next();
}

/**
 * 缓存中间件（用于GET请求）
 */
export function cacheMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (!optimizationConfig.features.cacheEnabled || req.method !== 'GET') {
    return next();
  }

  // 为某些端点启用缓存
  const cacheablePaths = ['/api/prd', '/api/template', '/api/preset', '/api/team'];
  const shouldCache = cacheablePaths.some(path => req.path.startsWith(path));

  if (!shouldCache) {
    return next();
  }

  // 生成缓存键
  const cacheKey = cacheManager.generateKey('http', req.method, req.path, req.query);

  // 尝试从缓存获取
  const cachedResponse = cacheManager.get(cacheKey);
  if (cachedResponse) {
    logger.debug(`Cache hit: ${req.path}`);
    res.setHeader('X-Cache', 'HIT');
    return res.json(cachedResponse);
  }

  // 缓存未命中，继续处理请求
  res.setHeader('X-Cache', 'MISS');

  // 拦截响应的send方法以缓存结果
  const originalSend = res.send;
  res.send = function(data: any) {
    // 只缓存成功的响应
    if (res.statusCode >= 200 && res.statusCode < 300) {
      try {
        const responseData = typeof data === 'string' ? JSON.parse(data) : data;
        cacheManager.set(cacheKey, responseData, optimizationConfig.cache.ttlDefaultSeconds);
      } catch (_e) {
        // 忽略无法缓存的数据
      }
    }
    return originalSend.call(this, data);
  };

  next();
}

/**
 * 全局错误处理中间件
 */
export function globalErrorHandlingMiddleware(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (!optimizationConfig.features.errorHandlerEnabled) {
    return res.status(500).json({ error: { message: err.message } });
  }

  // 使用增强的错误处理器处理错误
  const appError = errorHandler.handle(err, { path: _req.path, method: _req.method });

  const response = appError.toResponse();
  return res.status(response.statusCode).json(response.error);
}

/**
 * 请求完成后记录成本信息
 */
export function costRecordingMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (!optimizationConfig.features.costControlEnabled) {
    return next();
  }

  // 在响应完成时记录成本
  res.on('finish', () => {
    const costInfo = (req as any).costInfo;
    if (costInfo) {
      const status = res.statusCode >= 200 && res.statusCode < 300 ? 'success' : 'error';

      costController.recordUsage({
        modelId: costInfo.modelId,
        requestId: (req as any).id || `${Date.now()}-${Math.random()}`,
        inputTokens: costInfo.estimatedTokens,
        outputTokens: 0, // 实际应该从API响应获取
        status,
        metadata: {
          path: req.path,
          method: req.method,
          statusCode: res.statusCode
        }
      });
    }
  });

  next();
}

/**
 * 应用所有优化中间件到Express应用
 */
export function applyOptimizationMiddleware(app: any): void {
  // 应用按照优先级顺序
  app.use(performanceMonitoringMiddleware);
  app.use(rateLimitingMiddleware);
  app.use(costControlMiddleware);
  app.use(cacheMiddleware);

  // 错误处理应该是最后一个
  app.use(globalErrorHandlingMiddleware);
  app.use(costRecordingMiddleware);

  logger.info('Optimization middleware applied to Express application');
}

export default {
  performanceMonitoringMiddleware,
  rateLimitingMiddleware,
  costControlMiddleware,
  cacheMiddleware,
  globalErrorHandlingMiddleware,
  costRecordingMiddleware,
  applyOptimizationMiddleware
};
