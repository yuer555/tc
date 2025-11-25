import logger from '../../utils/logger';

/**
 * 性能指标
 */
export interface PerformanceMetrics {
  timestamp: Date;
  requestCount: number;
  averageResponseTime: number; // 毫秒
  p95ResponseTime: number;
  p99ResponseTime: number;
  memoryUsage: {
    heapUsed: number; // 字节
    heapTotal: number;
    external: number;
    rss: number; // 驻留集大小
  };
  cpuUsage: {
    user: number;
    system: number;
  };
  throughput: number; // 请求/秒
  errorRate: number; // 0-1
  uptime: number; // 秒
}

/**
 * 性能监控器
 * 追踪系统性能指标、响应时间、资源使用
 */
export class PerformanceMonitor {
  private requestTimes: number[] = [];
  private totalRequests = 0;
  private totalErrors = 0;
  private startTime: Date;
  private metricsHistory: PerformanceMetrics[] = [];
  private lastCpuUsage: NodeJS.CpuUsage | null = null;
  private static instance: PerformanceMonitor;

  private constructor() {
    this.startTime = new Date();
    this.lastCpuUsage = process.cpuUsage();
    this.startMetricsCollection();
    logger.info('PerformanceMonitor initialized');
  }

  /**
   * 获取单例实例
   */
  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }

  /**
   * 记录请求
   */
  recordRequest(responseTimeMs: number, isError: boolean = false): void {
    this.requestTimes.push(responseTimeMs);
    this.totalRequests++;

    if (isError) {
      this.totalErrors++;
    }

    // 保持最近1000个请求的时间记录
    if (this.requestTimes.length > 1000) {
      this.requestTimes.shift();
    }

    logger.debug(`Request recorded: ${responseTimeMs}ms (Total: ${this.totalRequests})`);
  }

  /**
   * 获取当前性能指标
   */
  getCurrentMetrics(): PerformanceMetrics {
    const memUsage = process.memoryUsage();
    const uptime = (new Date().getTime() - this.startTime.getTime()) / 1000;
    const cpuUsage = process.cpuUsage();

    // 计算响应时间统计
    const sortedTimes = [...this.requestTimes].sort((a, b) => a - b);
    const avgResponseTime = this.requestTimes.length > 0
      ? this.requestTimes.reduce((a, b) => a + b, 0) / this.requestTimes.length
      : 0;

    const p95Index = Math.floor(sortedTimes.length * 0.95);
    const p99Index = Math.floor(sortedTimes.length * 0.99);

    // 计算吞吐量（请求/秒）
    const throughput = uptime > 0 ? this.totalRequests / uptime : 0;

    // 计算CPU使用（微秒转毫秒）
    const cpuDelta = this.lastCpuUsage
      ? {
        user: (cpuUsage.user - this.lastCpuUsage.user) / 1000,
        system: (cpuUsage.system - this.lastCpuUsage.system) / 1000
      }
      : { user: 0, system: 0 };

    this.lastCpuUsage = cpuUsage;

    return {
      timestamp: new Date(),
      requestCount: this.totalRequests,
      averageResponseTime: Math.round(avgResponseTime * 100) / 100,
      p95ResponseTime: sortedTimes[p95Index] || 0,
      p99ResponseTime: sortedTimes[p99Index] || 0,
      memoryUsage: {
        heapUsed: memUsage.heapUsed,
        heapTotal: memUsage.heapTotal,
        external: memUsage.external,
        rss: memUsage.rss
      },
      cpuUsage: cpuDelta,
      throughput: Math.round(throughput * 100) / 100,
      errorRate: this.totalRequests > 0 ? this.totalErrors / this.totalRequests : 0,
      uptime: Math.round(uptime)
    };
  }

  /**
   * 启动定期性能采集
   */
  private startMetricsCollection(): void {
    setInterval(() => {
      const metrics = this.getCurrentMetrics();
      this.metricsHistory.push(metrics);

      // 保持最近1小时的指标（采集间隔60秒，60条记录）
      if (this.metricsHistory.length > 60) {
        this.metricsHistory.shift();
      }

      logger.debug(`Performance metrics collected: Throughput=${metrics.throughput} req/s, Heap=${this.formatBytes(metrics.memoryUsage.heapUsed)}`);

      // 监告告警条件
      if (metrics.memoryUsage.heapUsed > metrics.memoryUsage.heapTotal * 0.9) {
        logger.warn(`[ALERT] High memory usage: ${Math.round((metrics.memoryUsage.heapUsed / metrics.memoryUsage.heapTotal) * 100)}%`);
      }

      if (metrics.errorRate > 0.05) {
        logger.warn(`[ALERT] High error rate: ${Math.round(metrics.errorRate * 100)}%`);
      }

      if (metrics.p99ResponseTime > 5000) {
        logger.warn(`[ALERT] High P99 response time: ${metrics.p99ResponseTime}ms`);
      }
    }, 60000); // 每60秒采集一次
  }

  /**
   * 获取历史指标
   */
  getMetricsHistory(limit: number = 60): PerformanceMetrics[] {
    return this.metricsHistory.slice(-limit);
  }

  /**
   * 获取性能报告
   */
  generatePerformanceReport(): {
    currentMetrics: PerformanceMetrics;
    averages: {
      avgResponseTime: number;
      avgThroughput: number;
      avgMemoryUsage: number;
      avgErrorRate: number;
    };
    peak: {
      peakResponseTime: number;
      peakThroughput: number;
      peakMemoryUsage: number;
    };
    recommendations: string[];
  } {
    const currentMetrics = this.getCurrentMetrics();
    const history = this.metricsHistory;

    if (history.length === 0) {
      return {
        currentMetrics,
        averages: {
          avgResponseTime: 0,
          avgThroughput: 0,
          avgMemoryUsage: 0,
          avgErrorRate: 0
        },
        peak: {
          peakResponseTime: 0,
          peakThroughput: 0,
          peakMemoryUsage: 0
        },
        recommendations: []
      };
    }

    const avgResponseTime = history.reduce((sum, m) => sum + m.averageResponseTime, 0) / history.length;
    const avgThroughput = history.reduce((sum, m) => sum + m.throughput, 0) / history.length;
    const avgMemoryUsage = history.reduce((sum, m) => sum + m.memoryUsage.heapUsed, 0) / history.length;
    const avgErrorRate = history.reduce((sum, m) => sum + m.errorRate, 0) / history.length;

    const peakResponseTime = Math.max(...history.map(m => m.p99ResponseTime));
    const peakThroughput = Math.max(...history.map(m => m.throughput));
    const peakMemoryUsage = Math.max(...history.map(m => m.memoryUsage.heapUsed));

    const recommendations: string[] = [];

    if (avgResponseTime > 1000) {
      recommendations.push(`Response time is high (${Math.round(avgResponseTime)}ms). Consider optimizing slow endpoints or adding caching.`);
    }

    if (avgErrorRate > 0.01) {
      recommendations.push(`Error rate is ${Math.round(avgErrorRate * 100)}%. Investigate error logs and fix root causes.`);
    }

    if (avgMemoryUsage > 300 * 1024 * 1024) {
      recommendations.push(`Memory usage is high (${this.formatBytes(avgMemoryUsage)}). Check for memory leaks or optimize data structures.`);
    }

    if (peakResponseTime > 5000) {
      recommendations.push(`Peak response time is ${Math.round(peakResponseTime)}ms. Optimize hot paths and consider load balancing.`);
    }

    return {
      currentMetrics,
      averages: {
        avgResponseTime: Math.round(avgResponseTime * 100) / 100,
        avgThroughput: Math.round(avgThroughput * 100) / 100,
        avgMemoryUsage: Math.round(avgMemoryUsage),
        avgErrorRate: Math.round(avgErrorRate * 10000) / 10000
      },
      peak: {
        peakResponseTime: Math.round(peakResponseTime),
        peakThroughput: Math.round(peakThroughput * 100) / 100,
        peakMemoryUsage: peakMemoryUsage
      },
      recommendations
    };
  }

  /**
   * 获取系统健康状态
   */
  getHealthStatus(): {
    status: 'healthy' | 'degraded' | 'unhealthy';
    checks: Record<string, {
      status: 'pass' | 'warn' | 'fail';
      message: string;
      value: any;
    }>;
    summary: string;
  } {
    const metrics = this.getCurrentMetrics();
    const memUsagePercent = metrics.memoryUsage.heapUsed / metrics.memoryUsage.heapTotal;

    const checks: Record<string, any> = {
      memory: {
        status: memUsagePercent > 0.9 ? 'fail' : memUsagePercent > 0.7 ? 'warn' : 'pass',
        message: `Memory usage: ${Math.round(memUsagePercent * 100)}%`,
        value: memUsagePercent
      },
      responseTime: {
        status: metrics.p99ResponseTime > 5000 ? 'fail' : metrics.p99ResponseTime > 2000 ? 'warn' : 'pass',
        message: `P99 response time: ${Math.round(metrics.p99ResponseTime)}ms`,
        value: metrics.p99ResponseTime
      },
      errorRate: {
        status: metrics.errorRate > 0.05 ? 'fail' : metrics.errorRate > 0.01 ? 'warn' : 'pass',
        message: `Error rate: ${Math.round(metrics.errorRate * 100)}%`,
        value: metrics.errorRate
      },
      uptime: {
        status: 'pass',
        message: `Uptime: ${this.formatUptime(metrics.uptime)}`,
        value: metrics.uptime
      }
    };

    const failCount = Object.values(checks).filter((c: any) => c.status === 'fail').length;
    const warnCount = Object.values(checks).filter((c: any) => c.status === 'warn').length;

    let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
    if (failCount > 0) {
      status = 'unhealthy';
    } else if (warnCount > 0) {
      status = 'degraded';
    }

    return {
      status,
      checks,
      summary: `System is ${status} (${Object.values(checks).filter((c: any) => c.status === 'pass').length}/${Object.keys(checks).length} checks passing)`
    };
  }

  /**
   * 重置统计信息
   */
  reset(): void {
    this.requestTimes = [];
    this.totalRequests = 0;
    this.totalErrors = 0;
    this.metricsHistory = [];
    logger.info('Performance metrics reset');
  }

  /**
   * 格式化字节
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }

  /**
   * 格式化运行时间
   */
  private formatUptime(seconds: number): string {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  }
}

export const performanceMonitor = PerformanceMonitor.getInstance();
export default performanceMonitor;
