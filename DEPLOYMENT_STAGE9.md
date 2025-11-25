# Stage 9 部署指南：集成与优化

## 概述

Stage 9 实现了完整的系统优化，包括：
- **成本控制**：API成本追踪和预算管理
- **性能监控**：系统指标收集和健康检查
- **限流管理**：令牌桶算法的分布式限流
- **缓存管理**：高效的内存缓存和LRU淘汰
- **错误处理**：统一的错误分类和报告

## 环境配置

### 1. 更新环境变量

复制并编辑 `.env` 文件：

```bash
cp nodejs-middleware/.env.example nodejs-middleware/.env
```

关键配置项：

```bash
# 成本控制
DAILY_BUDGET_CLAUDE_SONNET=50        # Claude Sonnet 日预算 ($)
DAILY_BUDGET_GPT4=100                # GPT-4 日预算 ($)
COST_ALERT_THRESHOLD_PERCENT=80      # 成本告警阈值 (%)

# 限流设置
RATE_LIMIT_MAX_REQUESTS=1000         # 时间窗口内的最大请求数
RATE_LIMIT_WINDOW_SIZE_MS=60000      # 时间窗口大小 (1分钟)
RATE_LIMIT_MAX_BURST_SIZE=100        # 最大突发请求数
RATE_LIMIT_BLOCK_DURATION_MS=60000   # 被限流后的阻止时长 (1分钟)

# 缓存配置
CACHE_MAX_SIZE_MB=100                # 最大缓存大小 (MB)
CACHE_TTL_DEFAULT_SECONDS=3600       # 默认TTL (1小时)
CACHE_CLEANUP_INTERVAL_MS=60000      # 清理间隔 (1分钟)

# 性能监控
METRICS_COLLECTION_INTERVAL_MS=60000 # 指标采集间隔 (1分钟)
METRICS_HISTORY_LIMIT=60             # 保留历史记录数 (1小时)
PERFORMANCE_ALERT_THRESHOLD_P99_MS=5000    # P99响应时间告警阈值 (ms)
PERFORMANCE_ALERT_THRESHOLD_ERROR_RATE=0.05 # 错误率告警阈值 (5%)
PERFORMANCE_ALERT_THRESHOLD_MEMORY_PERCENT=90 # 内存使用告警阈值 (90%)

# 功能开关
FEATURE_CACHE_ENABLED=true
FEATURE_COST_CONTROL_ENABLED=true
FEATURE_ERROR_HANDLER_ENABLED=true
FEATURE_PERFORMANCE_MONITOR_ENABLED=true
FEATURE_RATE_LIMITING_ENABLED=true
```

## 集成步骤

### 2. 更新 Express 应用

在 `src/index.ts` 中集成优化中间件：

```typescript
import { applyOptimizationMiddleware } from './middleware/OptimizationMiddleware';
import MonitoringController from './controller/MonitoringController';

// 在路由设置之前应用中间件
applyOptimizationMiddleware(app);

// 添加监控端点
app.use('/api/monitoring', MonitoringController);

// 其他路由...
```

### 3. 集成成本控制到 ClaudeService

在 `src/services/ai/ClaudeService.ts` 中：

```typescript
import { costController } from '../cost/CostController';

async sendMessage(prompt: string): Promise<string> {
  const modelId = 'claude-3-5-sonnet';

  // 检查成本限制
  const canRequest = costController.canMakeRequest(modelId);
  if (!canRequest.allowed) {
    throw new Error(canRequest.reason);
  }

  try {
    const response = await this.client.messages.create({...});

    // 记录使用
    costController.recordUsage({
      modelId,
      requestId: response.id,
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      status: 'success'
    });

    return response.content[0].text;
  } catch (error) {
    costController.recordUsage({
      modelId,
      requestId: `error-${Date.now()}`,
      inputTokens: 0,
      outputTokens: 0,
      status: 'error'
    });
    throw error;
  }
}
```

### 4. 集成缓存到关键服务

在 `src/services/prd/PRDGenerator.ts` 中：

```typescript
import { cacheManager } from '../cache/CacheManager';

async generatePRD(projectId: string, content: string): Promise<any> {
  const cacheKey = cacheManager.generateKey('prd', projectId, content);

  // 尝试从缓存获取
  const cached = await cacheManager.getOrSet(
    cacheKey,
    async () => {
      // 实际生成逻辑
      return await this.actuallyGeneratePRD(projectId, content);
    },
    3600 // 1小时TTL
  );

  return cached;
}
```

## API 端点

### 监控端点

#### 1. 健康检查
```
GET /api/monitoring/health
```

响应示例：
```json
{
  "status": "healthy",
  "timestamp": "2024-11-25T10:30:00Z",
  "checks": {
    "memory": {"status": "pass", "value": 0.45},
    "responseTime": {"status": "pass", "value": 250},
    "errorRate": {"status": "pass", "value": 0.001},
    "uptime": {"status": "pass", "value": 3600}
  },
  "uptime": 3600
}
```

#### 2. 性能指标
```
GET /api/monitoring/metrics/performance
```

返回当前性能指标、平均值、峰值和优化建议。

#### 3. 成本统计
```
GET /api/monitoring/metrics/cost
```

返回今日成本、7天趋势、模型对比。

#### 4. 缓存统计
```
GET /api/monitoring/metrics/cache
```

返回缓存命中率、热点数据、内存使用。

#### 5. 错误统计
```
GET /api/monitoring/metrics/errors
```

返回错误类型分布、最近错误、错误率。

#### 6. 限流状态
```
GET /api/monitoring/metrics/ratelimit
```

返回限流配置、各客户端状态、限流报告。

#### 7. 综合系统报告
```
GET /api/monitoring/report/system
```

返回完整的系统报告，包括健康状态、性能、成本、错误、限流等。

## 关键功能

### 成本控制 (CostController)

**模型配置**：
- Claude 3.5 Sonnet: $0.003/$0.015 per 1k tokens, 1000 req/day, $50 budget
- Claude Sonnet 4.5: $0.0025/$0.01 per 1k tokens, 500 req/day, $30 budget
- GPT-4: $0.03/$0.06 per 1k tokens, 500 req/day, $100 budget
- GPT-3.5 Turbo: $0.0015/$0.002 per 1k tokens, 2000 req/day, $20 budget

**检查请求**：
```typescript
const canRequest = costController.canMakeRequest('claude-3-5-sonnet', estimatedTokens);
if (!canRequest.allowed) {
  // 处理预算不足
}
```

**记录使用**：
```typescript
costController.recordUsage({
  modelId: 'claude-3-5-sonnet',
  requestId: 'req-123',
  inputTokens: 500,
  outputTokens: 200,
  status: 'success'
});
```

### 性能监控 (PerformanceMonitor)

**自动采集**：
- 每60秒采集一次系统指标
- 记录最近1000个请求的响应时间
- 计算P95、P99百分位数
- 监控内存使用和CPU使用

**告警条件**：
- 内存使用超过90% ⚠️ ALERT
- 错误率超过5% ⚠️ ALERT
- P99响应时间超过5秒 ⚠️ ALERT

### 限流管理 (RateLimiter)

**令牌桶算法**：
- 基于客户端ID的分布式限流
- 支持突发流量处理
- 超限后自动阻止

**限流响应头**：
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 500
X-RateLimit-Reset: 2024-11-25T11:30:00Z
Retry-After: 60
```

### 缓存管理 (CacheManager)

**自动优化**：
- 100MB最大缓存，超过时使用LRU淘汰
- TTL自动清理（每60秒检查一次）
- 热点数据追踪

**缓存操作**：
```typescript
// 设置
cacheManager.set('key', data, 3600);

// 获取
const data = cacheManager.get('key');

// 条件获取或设置
const data = await cacheManager.getOrSet('key', async () => {
  return await expensiveOperation();
}, 3600);

// 按前缀删除
cacheManager.deleteByPrefix('prd:');
```

## 监控和告警

### 日志文件

- 后端日志: `backend/logs/backend.log`
- 中间件日志: `nodejs-middleware/logs/middleware.log`

### 日志级别

```
INFO   - 信息性消息（服务启动、配置加载）
DEBUG  - 调试信息（缓存命中、请求记录）
WARN   - 警告信息（告警条件触发）
ERROR  - 错误信息（请求失败、异常）
```

### 监控仪表板查询

推荐使用以下端点构建监控仪表板：

```typescript
// 系统健康状态
GET /api/monitoring/health

// 实时性能指标
GET /api/monitoring/metrics/performance

// 成本实时监控
GET /api/monitoring/metrics/cost

// 错误率监控
GET /api/monitoring/metrics/errors
```

## Docker 部署

### 构建镜像

```bash
docker build -t ai-middleware:latest nodejs-middleware/
```

### 运行容器

```bash
docker run -d \
  --name ai-middleware \
  -p 3000:3000 \
  --env-file nodejs-middleware/.env \
  -v $(pwd)/nodejs-middleware/logs:/app/nodejs-middleware/logs \
  ai-middleware:latest
```

### Docker Compose

```bash
docker-compose up -d
```

检查健康状态：
```bash
curl http://localhost:3000/api/monitoring/health
```

## 故障排除

### 成本限制被触发

检查当前支出：
```bash
curl http://localhost:3000/api/monitoring/metrics/cost
```

重置日限制（需要管理员权限）：
```bash
curl -X POST http://localhost:3000/api/admin/reset-stats
```

### 高内存使用

检查缓存状态：
```bash
curl http://localhost:3000/api/monitoring/metrics/cache
```

清空缓存：
```bash
curl -X POST http://localhost:3000/api/monitoring/metrics/cache/clear
```

### 限流触发

获取客户端限流状态：
```bash
curl http://localhost:3000/api/admin/ratelimit/{clientId}
```

重置限流：
```bash
curl -X POST http://localhost:3000/api/admin/ratelimit/{clientId}/reset
```

## 性能优化建议

基于系统生成的建议：

1. **缓存优化**：为频繁访问的端点启用缓存
2. **批量处理**：使用 `mget`/`mset` 进行批量缓存操作
3. **模型选择**：使用成本更低的模型（GPT-3.5）处理简单任务
4. **并发控制**：调整限流配置以匹配系统容量
5. **内存监控**：定期清理过期缓存条目

## 下一步

- [ ] 配置告警规则和通知
- [ ] 集成到监控系统（Prometheus、Grafana）
- [ ] 设置日志收集（ELK Stack）
- [ ] 配置备份和恢复
- [ ] 部署到生产环境

---

**版本**: 1.0
**最后更新**: 2024-11-25
