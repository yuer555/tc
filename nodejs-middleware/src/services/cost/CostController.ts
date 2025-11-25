import logger from '../../utils/logger';
import { v4 as uuidv4 } from 'uuid';

/**
 * API成本配置
 */
export interface ModelCostConfig {
  modelId: string;
  modelName: string;
  inputCostPer1kTokens: number; // 每1000个输入token的成本（美元）
  outputCostPer1kTokens: number; // 每1000个输出token的成本（美元）
  maxTokensPerRequest: number;
  maxRequestsPerDay: number;
  dailyBudget: number; // 每日预算（美元）
}

/**
 * API使用记录
 */
export interface ApiUsageRecord {
  id: string;
  modelId: string;
  modelName: string;
  requestId: string;
  timestamp: Date;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cost: number;
  status: 'success' | 'error' | 'throttled';
  metadata?: any;
}

/**
 * 每日成本统计
 */
export interface DailyCostStats {
  date: string;
  totalRequests: number;
  totalTokens: number;
  totalCost: number;
  byModel: Record<string, {
    requests: number;
    tokens: number;
    cost: number;
  }>;
  hourlyBreakdown: Record<string, {
    requests: number;
    tokens: number;
    cost: number;
  }>;
}

/**
 * 成本控制器
 * 管理API调用成本、限流、预算控制
 */
export class CostController {
  private modelConfigs: Map<string, ModelCostConfig> = new Map();
  private usageRecords: ApiUsageRecord[] = [];
  private dailyStats: Map<string, DailyCostStats> = new Map();
  private requestCounts: Map<string, number> = new Map(); // 模型ID -> 今日请求数
  private dailySpent: Map<string, number> = new Map(); // 日期 -> 总支出
  private static instance: CostController;

  private constructor() {
    this.initializeModelConfigs();
    this.initializeDailyLimits();
    logger.info('CostController initialized');
  }

  /**
   * 获取单例实例
   */
  static getInstance(): CostController {
    if (!CostController.instance) {
      CostController.instance = new CostController();
    }
    return CostController.instance;
  }

  /**
   * 初始化模型成本配置
   */
  private initializeModelConfigs(): void {
    // Claude 3.5 Sonnet配置
    this.registerModel({
      modelId: 'claude-3-5-sonnet',
      modelName: 'Claude 3.5 Sonnet',
      inputCostPer1kTokens: 0.003,
      outputCostPer1kTokens: 0.015,
      maxTokensPerRequest: 4096,
      maxRequestsPerDay: 1000,
      dailyBudget: 50 // 每天最多$50
    });

    // Claude Sonnet 4.5配置
    this.registerModel({
      modelId: 'claude-sonnet-4-5',
      modelName: 'Claude Sonnet 4.5',
      inputCostPer1kTokens: 0.0025,
      outputCostPer1kTokens: 0.01,
      maxTokensPerRequest: 8192,
      maxRequestsPerDay: 500,
      dailyBudget: 30 // 每天最多$30
    });

    // OpenAI GPT-4配置
    this.registerModel({
      modelId: 'gpt-4',
      modelName: 'OpenAI GPT-4',
      inputCostPer1kTokens: 0.03,
      outputCostPer1kTokens: 0.06,
      maxTokensPerRequest: 8192,
      maxRequestsPerDay: 500,
      dailyBudget: 100
    });

    // OpenAI GPT-3.5配置
    this.registerModel({
      modelId: 'gpt-3.5-turbo',
      modelName: 'OpenAI GPT-3.5 Turbo',
      inputCostPer1kTokens: 0.0015,
      outputCostPer1kTokens: 0.002,
      maxTokensPerRequest: 4096,
      maxRequestsPerDay: 2000,
      dailyBudget: 20
    });
  }

  /**
   * 初始化每日限制
   */
  private initializeDailyLimits(): void {
    const today = new Date().toISOString().split('T')[0];
    this.requestCounts.set('claude-3-5-sonnet', 0);
    this.requestCounts.set('claude-sonnet-4-5', 0);
    this.requestCounts.set('gpt-4', 0);
    this.requestCounts.set('gpt-3.5-turbo', 0);
    this.dailySpent.set(today, 0);
  }

  /**
   * 注册新模型配置
   */
  registerModel(config: ModelCostConfig): void {
    this.modelConfigs.set(config.modelId, config);
    logger.debug(`Model registered: ${config.modelName}`);
  }

  /**
   * 检查是否可以进行API调用
   */
  canMakeRequest(modelId: string, estimatedTokens?: number): {
    allowed: boolean;
    reason?: string;
    remainingBudget?: number;
    remainingRequests?: number;
  } {
    const config = this.modelConfigs.get(modelId);
    if (!config) {
      return {
        allowed: false,
        reason: `Unknown model: ${modelId}`
      };
    }

    // 检查每日请求限制
    const todayRequests = this.requestCounts.get(modelId) || 0;
    if (todayRequests >= config.maxRequestsPerDay) {
      return {
        allowed: false,
        reason: `Daily request limit reached for ${config.modelName}`,
        remainingRequests: 0
      };
    }

    // 检查每日预算
    const today = new Date().toISOString().split('T')[0];
    const todaySpent = this.dailySpent.get(today) || 0;
    const remainingBudget = config.dailyBudget - todaySpent;

    if (remainingBudget <= 0) {
      return {
        allowed: false,
        reason: `Daily budget exhausted for ${config.modelName}`,
        remainingBudget: 0
      };
    }

    // 检查预估成本
    if (estimatedTokens) {
      const estimatedCost = this.calculateCost(modelId, estimatedTokens, estimatedTokens);
      if (estimatedCost > remainingBudget) {
        return {
          allowed: false,
          reason: `Insufficient budget. Required: $${estimatedCost.toFixed(4)}, Available: $${remainingBudget.toFixed(4)}`,
          remainingBudget
        };
      }
    }

    return {
      allowed: true,
      remainingBudget: remainingBudget - (estimatedTokens ? this.calculateCost(modelId, estimatedTokens, estimatedTokens) : 0),
      remainingRequests: config.maxRequestsPerDay - todayRequests
    };
  }

  /**
   * 计算成本
   */
  calculateCost(modelId: string, inputTokens: number, outputTokens: number): number {
    const config = this.modelConfigs.get(modelId);
    if (!config) return 0;

    const inputCost = (inputTokens / 1000) * config.inputCostPer1kTokens;
    const outputCost = (outputTokens / 1000) * config.outputCostPer1kTokens;
    return inputCost + outputCost;
  }

  /**
   * 记录API使用
   */
  recordUsage(params: {
    modelId: string;
    requestId: string;
    inputTokens: number;
    outputTokens: number;
    status: 'success' | 'error' | 'throttled';
    metadata?: any;
  }): ApiUsageRecord {
    const config = this.modelConfigs.get(params.modelId);
    if (!config) {
      logger.warn(`Unknown model: ${params.modelId}`);
      return {} as ApiUsageRecord;
    }

    const cost = this.calculateCost(params.modelId, params.inputTokens, params.outputTokens);
    const today = new Date().toISOString().split('T')[0];

    const record: ApiUsageRecord = {
      id: uuidv4(),
      modelId: params.modelId,
      modelName: config.modelName,
      requestId: params.requestId,
      timestamp: new Date(),
      inputTokens: params.inputTokens,
      outputTokens: params.outputTokens,
      totalTokens: params.inputTokens + params.outputTokens,
      cost,
      status: params.status,
      metadata: params.metadata
    };

    // 只在成功时更新统计
    if (params.status === 'success') {
      this.requestCounts.set(params.modelId, (this.requestCounts.get(params.modelId) || 0) + 1);
      this.dailySpent.set(today, (this.dailySpent.get(today) || 0) + cost);
    }

    this.usageRecords.push(record);
    this.updateDailyStats(record, today);

    logger.debug(`API usage recorded: ${params.modelId} - Cost: $${cost.toFixed(4)}`);

    return record;
  }

  /**
   * 更新每日统计
   */
  private updateDailyStats(record: ApiUsageRecord, date: string): void {
    if (!this.dailyStats.has(date)) {
      this.dailyStats.set(date, {
        date,
        totalRequests: 0,
        totalTokens: 0,
        totalCost: 0,
        byModel: {},
        hourlyBreakdown: {}
      });
    }

    const stats = this.dailyStats.get(date)!;
    stats.totalRequests++;
    stats.totalTokens += record.totalTokens;
    stats.totalCost += record.cost;

    if (!stats.byModel[record.modelId]) {
      stats.byModel[record.modelId] = {
        requests: 0,
        tokens: 0,
        cost: 0
      };
    }
    stats.byModel[record.modelId].requests++;
    stats.byModel[record.modelId].tokens += record.totalTokens;
    stats.byModel[record.modelId].cost += record.cost;

    const hour = record.timestamp.getHours().toString().padStart(2, '0') + ':00';
    if (!stats.hourlyBreakdown[hour]) {
      stats.hourlyBreakdown[hour] = {
        requests: 0,
        tokens: 0,
        cost: 0
      };
    }
    stats.hourlyBreakdown[hour].requests++;
    stats.hourlyBreakdown[hour].tokens += record.totalTokens;
    stats.hourlyBreakdown[hour].cost += record.cost;
  }

  /**
   * 获取每日成本统计
   */
  getDailyCostStats(date?: string): DailyCostStats | null {
    const targetDate = date || new Date().toISOString().split('T')[0];
    return this.dailyStats.get(targetDate) || null;
  }

  /**
   * 获取成本趋势（最近N天）
   */
  getCostTrend(days: number = 7): Array<{
    date: string;
    totalCost: number;
    totalRequests: number;
  }> {
    const trend = [];
    const today = new Date();

    for (let i = 0; i < days; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const stats = this.dailyStats.get(dateStr);

      trend.push({
        date: dateStr,
        totalCost: stats?.totalCost || 0,
        totalRequests: stats?.totalRequests || 0
      });
    }

    return trend.reverse();
  }

  /**
   * 获取模型对比成本
   */
  getModelComparison(): Array<{
    modelId: string;
    modelName: string;
    inputCostPer1kTokens: number;
    outputCostPer1kTokens: number;
    estimatedCostPer10kTokens: number;
    remainingBudget: number;
    dailyRequests: number;
  }> {
    const today = new Date().toISOString().split('T')[0];
    return Array.from(this.modelConfigs.values()).map(config => ({
      modelId: config.modelId,
      modelName: config.modelName,
      inputCostPer1kTokens: config.inputCostPer1kTokens,
      outputCostPer1kTokens: config.outputCostPer1kTokens,
      estimatedCostPer10kTokens: this.calculateCost(config.modelId, 5000, 5000),
      remainingBudget: config.dailyBudget - (this.dailySpent.get(today) || 0),
      dailyRequests: this.requestCounts.get(config.modelId) || 0
    }));
  }

  /**
   * 获取使用记录
   */
  getUsageRecords(params?: {
    modelId?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
  }): ApiUsageRecord[] {
    let records = [...this.usageRecords];

    if (params?.modelId) {
      records = records.filter(r => r.modelId === params.modelId);
    }

    if (params?.startDate) {
      records = records.filter(r => r.timestamp >= params.startDate!);
    }

    if (params?.endDate) {
      records = records.filter(r => r.timestamp <= params.endDate!);
    }

    if (params?.limit) {
      records = records.slice(-params.limit);
    }

    return records;
  }

  /**
   * 获取成本报告
   */
  generateCostReport(startDate: Date, endDate: Date): {
    period: string;
    totalCost: number;
    totalRequests: number;
    totalTokens: number;
    byModel: Record<string, any>;
    averageCostPerRequest: number;
    costBreakdown: string;
  } {
    const records = this.getUsageRecords({ startDate, endDate });

    const byModel: Record<string, any> = {};
    let totalCost = 0;
    let totalTokens = 0;

    records.forEach(record => {
      if (!byModel[record.modelId]) {
        byModel[record.modelId] = {
          modelName: record.modelName,
          requests: 0,
          tokens: 0,
          cost: 0
        };
      }
      byModel[record.modelId].requests++;
      byModel[record.modelId].tokens += record.totalTokens;
      byModel[record.modelId].cost += record.cost;
      totalCost += record.cost;
      totalTokens += record.totalTokens;
    });

    return {
      period: `${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`,
      totalCost: Math.round(totalCost * 10000) / 10000,
      totalRequests: records.length,
      totalTokens,
      byModel,
      averageCostPerRequest: records.length > 0 ? totalCost / records.length : 0,
      costBreakdown: `${Object.entries(byModel)
        .map(([_modelId, data]) => `${data.modelName}: $${(data.cost as number).toFixed(4)}`)
        .join(', ')}`
    };
  }

  /**
   * 优化建议
   */
  getOptimizationSuggestions(): string[] {
    const suggestions: string[] = [];
    const today = new Date().toISOString().split('T')[0];
    const todayStats = this.dailyStats.get(today);

    if (!todayStats) {
      suggestions.push('No data available yet');
      return suggestions;
    }

    // 检查高成本模型的使用
    const modelCosts = Object.entries(todayStats.byModel)
      .map(([modelId, data]) => ({
        modelId,
        costPerRequest: (data as any).cost / (data as any).requests
      }))
      .sort((a, b) => b.costPerRequest - a.costPerRequest);

    if (modelCosts.length > 0 && modelCosts[0].costPerRequest > 0.01) {
      suggestions.push(`Consider using cheaper models. ${modelCosts[0].modelId} costs $${modelCosts[0].costPerRequest.toFixed(4)} per request`);
    }

    // 检查请求频率
    if (todayStats.totalRequests > 100) {
      suggestions.push('High request volume detected. Consider implementing caching or batching');
    }

    // 检查输入输出比例
    const avgInputTokens = todayStats.totalTokens / todayStats.totalRequests / 2;
    if (avgInputTokens > 2000) {
      suggestions.push('Large input prompts detected. Consider prompt optimization or summarization');
    }

    return suggestions;
  }
}

export const costController = CostController.getInstance();
export default costController;
