import logger from '../../utils/logger';
import { AIProviderFactory } from '../ai/AIProviderFactory';
import { IAIProvider } from '../ai/IAIProvider';
import { PromptBuilder, PromptContext } from '../prompt/PromptBuilder';
import { prdTemplate } from '../prompt/templates/prdTemplate';
import { prdStrictTemplate } from '../prompt/templates/prd-strict.template';
import config from '../../config';
import { v4 as uuidv4 } from 'uuid';
import { AIModelType } from '../../types';

/**
 * PRD 生成器 - 负责从 Idea 生成 PRD
 * 支持流式和非流式输出，多个 SDD 级别
 */
export class PRDGenerator {
  private aiProvider: IAIProvider;

  constructor(modelType?: AIModelType) {
    this.aiProvider = AIProviderFactory.getProvider(modelType);
    logger.info('PRDGenerator initialized', {
      provider: this.aiProvider.getName(),
      model: this.aiProvider.getModel()
    });
  }

  /**
   * 获取当前 AI 提供商的最大 token 限制
   */
  private getMaxTokensLimit(): number {
    const providerName = this.aiProvider.getName();
    switch (providerName) {
      case 'deepseek':
        return 8000; // Deepseek 限制为 8192，使用 8000 留有余地
      case 'claude':
        return 25000;
      case 'openai':
        return 16000;
      default:
        return 8000;
    }
  }

  /**
   * 根据 SDD 级别和提供商限制计算合适的 maxTokens
   */
  private calculateMaxTokens(
    sddLevel: 'basic' | 'standard' | 'strict',
    requestedMaxTokens?: number
  ): number {
    const providerLimit = this.getMaxTokensLimit();

    // 如果指定了 maxTokens，使用指定值但不超过提供商限制
    if (requestedMaxTokens) {
      return Math.min(requestedMaxTokens, providerLimit);
    }

    // 根据 SDD 级别设置默认值
    const defaultByLevel = sddLevel === 'strict' ? 8000 : 6000;

    // 确保不超过提供商限制
    return Math.min(defaultByLevel, providerLimit);
  }

  /**
   * 非流式 PRD 生成
   */
  async generatePRD(params: {
    ideaId: number;
    ideaTitle: string;
    ideaDescription: string;
    projectId: number;
    projectName: string;
    projectDescription: string;
    techStack: string;
    sddLevel: 'basic' | 'standard' | 'strict';
    language: 'zh' | 'en';
    detailLevel?: number;
    maxTokens?: number;
  }): Promise<{
    taskId: string;
    prdContent: Record<string, any>;
    tokensUsed: {
      prompt: number;
      completion: number;
      total: number;
    };
    generationTime: number;
    cost: number;
    model: string;
  }> {
    const taskId = uuidv4();
    const startTime = Date.now();

    try {
      logger.info('Starting PRD generation', {
        taskId,
        ideaId: params.ideaId,
        sddLevel: params.sddLevel,
      });

      // 选择合适的模板
      const template =
        params.sddLevel === 'strict' ? prdStrictTemplate : prdTemplate;

      // 构建提示词上下文
      const context: PromptContext = {
        projectName: params.projectName,
        projectDescription: params.projectDescription,
        ideaTitle: params.ideaTitle,
        ideaDescription: params.ideaDescription,
        techStack: params.techStack,
        sddLevel: params.sddLevel,
        detailLevel: params.detailLevel || 7,
        language: params.language,
      };

      // 构建系统提示词和用户提示词
      const systemPrompt = PromptBuilder.buildSystemPrompt(template);
      const userPrompt = PromptBuilder.build(template, context);

      logger.debug('Prompts built', {
        taskId,
        systemPromptLength: systemPrompt.length,
        userPromptLength: userPrompt.length,
      });

      // 调用 AI API
      const maxTokens = this.calculateMaxTokens(params.sddLevel, params.maxTokens);
      logger.info('Calculated maxTokens', {
        provider: this.aiProvider.getName(),
        sddLevel: params.sddLevel,
        maxTokens,
      });

      const response = await this.aiProvider.complete({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature:
          params.sddLevel === 'strict'
            ? 0.5 // 严格级别使用更低的温度以确保一致性
            : 0.7,
        maxTokens,
      });

      // 解析 JSON 响应
      let prdContent: Record<string, any>;
      try {
        // 尝试从 markdown 代码块中提取 JSON
        const jsonMatch = response.content.match(/```json\n([\s\S]*?)\n```/);
        const jsonStr = jsonMatch ? jsonMatch[1] : response.content;
        prdContent = JSON.parse(jsonStr);
      } catch (parseError) {
        logger.error('Failed to parse PRD JSON', { taskId, error: parseError });
        throw new Error(
          `Invalid JSON in PRD response: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`
        );
      }

      // 计算成本 (仅适用于 Claude，其他模型返回 0)
      let cost = 0;
      if (this.aiProvider.getName() === 'claude') {
        const modelKey = this.aiProvider.getModel().includes('4-5')
          ? 'claude-sonnet-4-5'
          : 'claude-3-5-sonnet';
        const costs = config.prdGeneration.costs[modelKey as keyof typeof config.prdGeneration.costs];
        cost =
          (response.tokensUsed.prompt * costs.input +
            response.tokensUsed.completion * costs.output) /
          1000;
      }

      const generationTime = Date.now() - startTime;

      logger.info('PRD generation completed', {
        taskId,
        tokensUsed: response.tokensUsed.total,
        generationTime,
        cost: cost.toFixed(4),
      });

      return {
        taskId,
        prdContent,
        tokensUsed: response.tokensUsed,
        generationTime,
        cost,
        model: response.model,
      };
    } catch (error) {
      logger.error('PRD generation failed', {
        taskId,
        error,
      });
      throw error;
    }
  }

  /**
   * 流式 PRD 生成 - 返回异步生成器
   */
  async *generatePRDStream(params: {
    ideaId: number;
    ideaTitle: string;
    ideaDescription: string;
    projectId: number;
    projectName: string;
    projectDescription: string;
    techStack: string;
    sddLevel: 'basic' | 'standard' | 'strict';
    language: 'zh' | 'en';
    detailLevel?: number;
    maxTokens?: number;
  }): AsyncGenerator<
    {
      phase: string;
      progress: number;
      content: string;
      isComplete: boolean;
      tokensUsed?: {
        prompt: number;
        completion: number;
        total: number;
      };
      generationTime?: number;
      cost?: number;
    },
    void,
    unknown
  > {
    const taskId = uuidv4();
    const startTime = Date.now();

    try {
      logger.info('Starting streaming PRD generation', {
        taskId,
        ideaId: params.ideaId,
      });

      // 选择合适的模板
      const template =
        params.sddLevel === 'strict' ? prdStrictTemplate : prdTemplate;

      // 构建提示词
      const context: PromptContext = {
        projectName: params.projectName,
        projectDescription: params.projectDescription,
        ideaTitle: params.ideaTitle,
        ideaDescription: params.ideaDescription,
        techStack: params.techStack,
        sddLevel: params.sddLevel,
        detailLevel: params.detailLevel || 7,
        language: params.language,
      };

      const systemPrompt = PromptBuilder.buildSystemPrompt(template);
      const userPrompt = PromptBuilder.build(template, context);

      // 流式调用 AI
      const maxTokens = this.calculateMaxTokens(params.sddLevel, params.maxTokens);
      logger.info('Calculated maxTokens for streaming', {
        provider: this.aiProvider.getName(),
        sddLevel: params.sddLevel,
        maxTokens,
      });

      let fullContent = '';
      let phaseProgress = 0;
      const phases = ['初始化', '生成概览', '生成用户角色', '生成功能', '生成数据模型', '生成SDD规范', '完成验证'];

      for await (const chunk of this.aiProvider.completeStream({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: params.sddLevel === 'strict' ? 0.5 : 0.7,
        maxTokens,
      })) {
        fullContent += chunk.content;

        // 更新进度
        phaseProgress = Math.min(
          phaseProgress + Math.random() * 10,
          chunk.isComplete ? 100 : 90
        );

        const currentPhaseIndex = Math.floor((phaseProgress / 100) * phases.length);
        const currentPhase =
          phases[Math.min(currentPhaseIndex, phases.length - 1)];

        // 发送进度更新
        if (chunk.isComplete) {
          // 解析最终的 JSON
          let prdContent: Record<string, any>;
          try {
            const jsonMatch = fullContent.match(/```json\n([\s\S]*?)\n```/);
            const jsonStr = jsonMatch ? jsonMatch[1] : fullContent;
            prdContent = JSON.parse(jsonStr);
          } catch (parseError) {
            logger.error('Failed to parse streamed PRD JSON', {
              taskId,
              error: parseError,
            });
            throw new Error(
              `Invalid JSON in streamed PRD: ${parseError instanceof Error ? parseError.message : 'Unknown'}`
            );
          }

          // 计算成本 (仅适用于 Claude，其他模型返回 0)
          let cost = 0;
          if (this.aiProvider.getName() === 'claude') {
            const modelKey = this.aiProvider.getModel().includes('4-5')
              ? 'claude-sonnet-4-5'
              : 'claude-3-5-sonnet';
            const costs = config.prdGeneration.costs[modelKey as keyof typeof config.prdGeneration.costs];
            cost =
              (chunk.tokensUsed!.prompt * costs.input +
                chunk.tokensUsed!.completion * costs.output) /
              1000;
          }

          const generationTime = Date.now() - startTime;

          yield {
            phase: '完成',
            progress: 100,
            content: JSON.stringify(prdContent),
            isComplete: true,
            tokensUsed: chunk.tokensUsed,
            generationTime,
            cost,
          };

          logger.info('Streaming PRD generation completed', {
            taskId,
            tokensUsed: chunk.tokensUsed!.total,
            generationTime,
            cost: cost.toFixed(4),
          });
        } else {
          yield {
            phase: currentPhase,
            progress: Math.round(phaseProgress),
            content: chunk.content,
            isComplete: false,
          };
        }
      }
    } catch (error) {
      logger.error('Streaming PRD generation failed', {
        taskId,
        error,
      });
      throw error;
    }
  }

  /**
   * 获取模型名称
   */
  getModel(): string {
    return this.aiProvider.getModel();
  }

  /**
   * 获取提供商名称
   */
  getProviderName(): string {
    return this.aiProvider.getName();
  }

  /**
   * 检查服务是否可用
   */
  isAvailable(): boolean {
    return this.aiProvider.isAvailable();
  }
}
