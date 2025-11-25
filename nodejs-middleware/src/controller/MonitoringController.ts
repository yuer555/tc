import { Router, Request, Response } from 'express';
import { performanceMonitor } from '../services/performance/PerformanceMonitor';
import { costController } from '../services/cost/CostController';
import { cacheManager } from '../services/cache/CacheManager';
import { errorHandler } from '../services/error/EnhancedErrorHandler';
import { rateLimiter } from '../services/ratelimit/RateLimiter';

const router = Router();

/**
 * 健康检查端点
 */
router.get('/health', (_req: Request, res: Response) => {
  const health = performanceMonitor.getHealthStatus();
  const statusCode = health.status === 'healthy' ? 200 : health.status === 'degraded' ? 202 : 503;

  res.status(statusCode).json({
    status: health.status,
    timestamp: new Date(),
    checks: health.checks,
    summary: health.summary,
    uptime: performanceMonitor.getCurrentMetrics().uptime
  });
});

/**
 * 性能指标端点
 */
router.get('/metrics/performance', (_req: Request, res: Response) => {
  const metrics = performanceMonitor.getCurrentMetrics();
  const report = performanceMonitor.generatePerformanceReport();

  res.json({
    current: metrics,
    averages: report.averages,
    peak: report.peak,
    recommendations: report.recommendations
  });
});

/**
 * 成本统计端点
 */
router.get('/metrics/cost', (_req: Request, res: Response) => {
  const today = new Date().toISOString().split('T')[0];
  const dailyStats = costController.getDailyCostStats(today);
  const trend = costController.getCostTrend(7);
  const comparison = costController.getModelComparison();

  res.json({
    daily: dailyStats,
    trend,
    modelComparison: comparison
  });
});

/**
 * 缓存统计端点
 */
router.get('/metrics/cache', (_req: Request, res: Response) => {
  const stats = cacheManager.getStats();
  const hotData = cacheManager.getHotData(10);

  res.json({
    stats,
    hotData
  });
});

/**
 * 错误统计端点
 */
router.get('/metrics/errors', (_req: Request, res: Response) => {
  const errorStats = errorHandler.getErrorStats();
  const recentErrors = errorHandler.getRecentErrors(20);
  const errorRate = errorHandler.getErrorRate();

  res.json({
    stats: errorStats,
    recentErrors,
    errorRate
  });
});

/**
 * 限流状态端点
 */
router.get('/metrics/ratelimit', (_req: Request, res: Response) => {
  const clientStats = rateLimiter.getAllClientStats();
  const report = rateLimiter.generateReport();

  res.json({
    config: rateLimiter.getGlobalConfig(),
    clientStats,
    report
  });
});

/**
 * 综合系统报告端点
 */
router.get('/report/system', (_req: Request, res: Response) => {
  const health = performanceMonitor.getHealthStatus();
  const performance = performanceMonitor.generatePerformanceReport();
  const costReport = costController.generateCostReport(
    new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    new Date()
  );
  const errorReport = errorHandler.generateReport();
  const rateLimitReport = rateLimiter.generateReport();
  const cacheStats = cacheManager.getStats();

  res.json({
    timestamp: new Date(),
    systemHealth: health,
    performance,
    cost: costReport,
    errors: errorReport,
    rateLimit: rateLimitReport,
    cache: cacheStats,
    recommendations: [
      ...performance.recommendations,
      ...costController.getOptimizationSuggestions()
    ]
  });
});

/**
 * 错误报告端点
 */
router.get('/report/errors', (_req: Request, res: Response) => {
  const report = errorHandler.generateReport();
  res.json(report);
});

/**
 * 成本报告端点
 */
router.get('/report/cost', (req: Request, res: Response) => {
  const startDate = req.query.startDate
    ? new Date(req.query.startDate as string)
    : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const endDate = req.query.endDate ? new Date(req.query.endDate as string) : new Date();

  const report = costController.generateCostReport(startDate, endDate);
  res.json(report);
});

/**
 * 性能报告端点
 */
router.get('/report/performance', (_req: Request, res: Response) => {
  const report = performanceMonitor.generatePerformanceReport();
  const history = performanceMonitor.getMetricsHistory(60);

  res.json({
    current: performanceMonitor.getCurrentMetrics(),
    report,
    history
  });
});

/**
 * 重置统计信息（管理员用）
 */
router.post('/admin/reset-stats', (_req: Request, res: Response) => {
  performanceMonitor.reset();
  errorHandler.clearStats();
  rateLimiter.resetAll();
  cacheManager.clear();

  res.json({
    message: 'All statistics have been reset',
    timestamp: new Date()
  });
});

/**
 * 获取客户端限流状态
 */
router.get('/admin/ratelimit/:clientId', (req: Request, res: Response) => {
  const clientId = req.params.clientId;
  const status = rateLimiter.getClientStatus(clientId);

  res.json({
    clientId,
    status
  });
});

/**
 * 重置特定客户端的限流状态
 */
router.post('/admin/ratelimit/:clientId/reset', (req: Request, res: Response) => {
  const clientId = req.params.clientId;
  rateLimiter.resetClient(clientId);

  res.json({
    message: `Rate limit state reset for client ${clientId}`,
    clientId
  });
});

export default router;
