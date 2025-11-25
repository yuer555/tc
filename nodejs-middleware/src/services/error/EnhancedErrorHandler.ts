import logger from '../../utils/logger';

/**
 * 错误类型
 */
export enum ErrorType {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
  AUTHORIZATION_ERROR = 'AUTHORIZATION_ERROR',
  NOT_FOUND_ERROR = 'NOT_FOUND_ERROR',
  CONFLICT_ERROR = 'CONFLICT_ERROR',
  RATE_LIMIT_ERROR = 'RATE_LIMIT_ERROR',
  TIMEOUT_ERROR = 'TIMEOUT_ERROR',
  AI_API_ERROR = 'AI_API_ERROR',
  DATABASE_ERROR = 'DATABASE_ERROR',
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR',
  EXTERNAL_SERVICE_ERROR = 'EXTERNAL_SERVICE_ERROR',
  COST_LIMIT_ERROR = 'COST_LIMIT_ERROR'
}

/**
 * 错误级别
 */
export enum ErrorLevel {
  INFO = 'INFO',
  WARNING = 'WARNING',
  ERROR = 'ERROR',
  CRITICAL = 'CRITICAL'
}

/**
 * 应用错误
 */
export class AppError extends Error {
  constructor(
    public type: ErrorType,
    public statusCode: number,
    public message: string,
    public level: ErrorLevel = ErrorLevel.ERROR,
    public details?: any,
    public originalError?: Error
  ) {
    super(message);
    this.name = 'AppError';
    Object.setPrototypeOf(this, AppError.prototype);
  }

  /**
   * 转换为响应格式
   */
  toResponse(): {
    error: {
      type: string;
      message: string;
      details?: any;
      requestId?: string;
    };
    statusCode: number;
  } {
    return {
      statusCode: this.statusCode,
      error: {
        type: this.type,
        message: this.message,
        details: this.details
      }
    };
  }
}

/**
 * 错误处理器
 */
export class EnhancedErrorHandler {
  private errorCounts: Map<ErrorType, number> = new Map();
  private errorLog: Array<{
    type: ErrorType;
    message: string;
    timestamp: Date;
    level: ErrorLevel;
  }> = [];
  private static instance: EnhancedErrorHandler;

  private constructor() {
    logger.info('EnhancedErrorHandler initialized');
  }

  /**
   * 获取单例实例
   */
  static getInstance(): EnhancedErrorHandler {
    if (!EnhancedErrorHandler.instance) {
      EnhancedErrorHandler.instance = new EnhancedErrorHandler();
    }
    return EnhancedErrorHandler.instance;
  }

  /**
   * 处理错误
   */
  handle(error: Error | AppError, context?: any): AppError {
    let appError: AppError;

    if (error instanceof AppError) {
      appError = error;
    } else {
      appError = this.classifyError(error);
    }

    // 记录错误
    this.logError(appError, context);

    // 更新错误计数
    this.updateErrorCount(appError.type);

    return appError;
  }

  /**
   * 分类错误
   */
  private classifyError(error: Error): AppError {
    const message = error.message.toLowerCase();

    // AI API相关错误
    if (message.includes('api') || message.includes('anthropic') || message.includes('openai')) {
      if (message.includes('rate limit') || message.includes('429')) {
        return new AppError(
          ErrorType.RATE_LIMIT_ERROR,
          429,
          'API rate limit exceeded. Please try again later.',
          ErrorLevel.WARNING,
          { originalMessage: error.message },
          error
        );
      }
      if (message.includes('timeout') || message.includes('connection')) {
        return new AppError(
          ErrorType.TIMEOUT_ERROR,
          504,
          'API request timeout. Please try again.',
          ErrorLevel.WARNING,
          { originalMessage: error.message },
          error
        );
      }
      return new AppError(
        ErrorType.AI_API_ERROR,
        502,
        'AI service error. Please try again later.',
        ErrorLevel.ERROR,
        { originalMessage: error.message },
        error
      );
    }

    // 数据库相关错误
    if (message.includes('database') || message.includes('mysql') || message.includes('connection')) {
      return new AppError(
        ErrorType.DATABASE_ERROR,
        500,
        'Database operation failed. Please try again.',
        ErrorLevel.ERROR,
        { originalMessage: error.message },
        error
      );
    }

    // 验证相关错误
    if (message.includes('validation') || message.includes('invalid')) {
      return new AppError(
        ErrorType.VALIDATION_ERROR,
        400,
        'Invalid input. Please check your request.',
        ErrorLevel.INFO,
        { originalMessage: error.message },
        error
      );
    }

    // 认证相关错误
    if (message.includes('auth') || message.includes('token') || message.includes('unauthorized')) {
      return new AppError(
        ErrorType.AUTHENTICATION_ERROR,
        401,
        'Authentication failed. Please login again.',
        ErrorLevel.WARNING,
        { originalMessage: error.message },
        error
      );
    }

    // 默认为内部服务器错误
    return new AppError(
      ErrorType.INTERNAL_SERVER_ERROR,
      500,
      'An unexpected error occurred. Please try again.',
      ErrorLevel.CRITICAL,
      { originalMessage: error.message },
      error
    );
  }

  /**
   * 创建验证错误
   */
  createValidationError(message: string, details?: any): AppError {
    return new AppError(
      ErrorType.VALIDATION_ERROR,
      400,
      message,
      ErrorLevel.INFO,
      details
    );
  }

  /**
   * 创建认证错误
   */
  createAuthError(message: string = 'Authentication failed'): AppError {
    return new AppError(
      ErrorType.AUTHENTICATION_ERROR,
      401,
      message,
      ErrorLevel.WARNING
    );
  }

  /**
   * 创建授权错误
   */
  createAuthzError(message: string = 'You do not have permission to access this resource'): AppError {
    return new AppError(
      ErrorType.AUTHORIZATION_ERROR,
      403,
      message,
      ErrorLevel.WARNING
    );
  }

  /**
   * 创建未找到错误
   */
  createNotFoundError(resource: string): AppError {
    return new AppError(
      ErrorType.NOT_FOUND_ERROR,
      404,
      `${resource} not found`,
      ErrorLevel.INFO
    );
  }

  /**
   * 创建速率限制错误
   */
  createRateLimitError(retryAfter?: number): AppError {
    return new AppError(
      ErrorType.RATE_LIMIT_ERROR,
      429,
      'Too many requests. Please try again later.',
      ErrorLevel.WARNING,
      retryAfter ? { retryAfter } : undefined
    );
  }

  /**
   * 创建成本限制错误
   */
  createCostLimitError(message?: string): AppError {
    return new AppError(
      ErrorType.COST_LIMIT_ERROR,
      402,
      message || 'Daily API cost limit exceeded',
      ErrorLevel.WARNING
    );
  }

  /**
   * 创建超时错误
   */
  createTimeoutError(message: string = 'Request timeout'): AppError {
    return new AppError(
      ErrorType.TIMEOUT_ERROR,
      504,
      message,
      ErrorLevel.ERROR
    );
  }

  /**
   * 创建数据库错误
   */
  createDatabaseError(originalError: Error): AppError {
    return new AppError(
      ErrorType.DATABASE_ERROR,
      500,
      'Database operation failed',
      ErrorLevel.ERROR,
      { originalMessage: originalError.message },
      originalError
    );
  }

  /**
   * 记录错误
   */
  private logError(error: AppError, context?: any): void {
    const logData = {
      type: error.type,
      statusCode: error.statusCode,
      message: error.message,
      level: error.level,
      details: error.details,
      context
    };

    switch (error.level) {
      case ErrorLevel.CRITICAL:
        logger.error(`[CRITICAL] ${error.message}`, logData);
        break;
      case ErrorLevel.ERROR:
        logger.error(error.message, logData);
        break;
      case ErrorLevel.WARNING:
        logger.warn(error.message, logData);
        break;
      case ErrorLevel.INFO:
        logger.info(error.message, logData);
        break;
    }

    // 记录到错误日志
    this.errorLog.push({
      type: error.type,
      message: error.message,
      timestamp: new Date(),
      level: error.level
    });

    // 保持最近1000条错误记录
    if (this.errorLog.length > 1000) {
      this.errorLog = this.errorLog.slice(-1000);
    }
  }

  /**
   * 更新错误计数
   */
  private updateErrorCount(type: ErrorType): void {
    this.errorCounts.set(type, (this.errorCounts.get(type) || 0) + 1);
  }

  /**
   * 获取错误统计
   */
  getErrorStats(): Record<string, number> {
    const stats: Record<string, number> = {};
    for (const [type, count] of this.errorCounts.entries()) {
      stats[type] = count;
    }
    return stats;
  }

  /**
   * 获取最近的错误
   */
  getRecentErrors(limit: number = 50): Array<{
    type: ErrorType;
    message: string;
    timestamp: Date;
    level: ErrorLevel;
  }> {
    return this.errorLog.slice(-limit);
  }

  /**
   * 获取错误率
   */
  getErrorRate(): {
    total: number;
    byType: Record<string, number>;
    criticalCount: number;
  } {
    const total = Array.from(this.errorCounts.values()).reduce((sum, count) => sum + count, 0);
    const criticalCount = this.errorLog.filter(e => e.level === ErrorLevel.CRITICAL).length;

    const byType: Record<string, number> = {};
    for (const [type, count] of this.errorCounts.entries()) {
      byType[type] = count;
    }

    return {
      total,
      byType,
      criticalCount
    };
  }

  /**
   * 清空错误统计
   */
  clearStats(): void {
    this.errorCounts.clear();
    this.errorLog = [];
    logger.info('Error statistics cleared');
  }

  /**
   * 生成错误报告
   */
  generateReport(): {
    timestamp: Date;
    summary: {
      totalErrors: number;
      criticalErrors: number;
      errorsByType: Record<string, number>;
      errorsByLevel: Record<ErrorLevel, number>;
    };
    topErrors: Array<{
      type: ErrorType;
      count: number;
      percentage: number;
    }>;
    recentErrors: Array<{
      type: ErrorType;
      message: string;
      timestamp: Date;
      level: ErrorLevel;
    }>;
  } {
    const totalErrors = Array.from(this.errorCounts.values()).reduce((sum, count) => sum + count, 0);
    const criticalErrors = this.errorLog.filter(e => e.level === ErrorLevel.CRITICAL).length;

    const errorsByType: Record<string, number> = {};
    const errorsByLevel: Record<ErrorLevel, number> = {
      [ErrorLevel.INFO]: 0,
      [ErrorLevel.WARNING]: 0,
      [ErrorLevel.ERROR]: 0,
      [ErrorLevel.CRITICAL]: 0
    };

    for (const [type, count] of this.errorCounts.entries()) {
      errorsByType[type] = count;
    }

    for (const error of this.errorLog) {
      errorsByLevel[error.level]++;
    }

    const topErrors = Array.from(this.errorCounts.entries())
      .map(([type, count]) => ({
        type,
        count,
        percentage: Math.round((count / totalErrors) * 10000) / 100
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      timestamp: new Date(),
      summary: {
        totalErrors,
        criticalErrors,
        errorsByType,
        errorsByLevel
      },
      topErrors,
      recentErrors: this.errorLog.slice(-20)
    };
  }
}

export const errorHandler = EnhancedErrorHandler.getInstance();
export default errorHandler;
