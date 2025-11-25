import _logger from '../../utils/logger';

/**
 * SDD 形式化规范生成器
 * 从 PRD 中提取和生成 SDD 规范
 */
export class SDDSpecGenerator {
  /**
   * 从 PRD 提取 SDD 规范
   */
  extractSDDFromPRD(prd: Record<string, any>): {
    features: Array<{
      id: string;
      name: string;
      sddSpec: Record<string, any>;
    }>;
    dataModel: {
      entities: Array<{
        name: string;
        invariants: string[];
        businessRules: string[];
      }>;
      globalInvariants: string[];
    };
    workflows: Array<{
      id: string;
      name: string;
      states: string[];
      transitions: Array<{
        from: string;
        to: string;
        trigger: string;
        conditions: string[];
      }>;
    }>;
  } {
    const features: Array<{
      id: string;
      name: string;
      sddSpec: Record<string, any>;
    }> = [];

    // 提取功能的 SDD 规范
    prd.features?.forEach((feature: Record<string, any>) => {
      const userStories = feature.userStories || [];
      const combinedSDD: Record<string, any> = {
        preconditions: new Set(),
        postconditions: new Set(),
        invariants: new Set(),
        errorHandling: new Set(),
        stateTransitions: [],
      };

      userStories.forEach((us: Record<string, any>) => {
        const sddSpec = us.sddSpec || {};
        (sddSpec.preconditions || []).forEach((pc: string) =>
          combinedSDD.preconditions.add(pc)
        );
        (sddSpec.postconditions || []).forEach((pc: string) =>
          combinedSDD.postconditions.add(pc)
        );
        (sddSpec.invariants || []).forEach((inv: string) =>
          combinedSDD.invariants.add(inv)
        );
        (sddSpec.errorHandling || []).forEach((eh: string) =>
          combinedSDD.errorHandling.add(eh)
        );
        if (sddSpec.stateTransitions) {
          combinedSDD.stateTransitions.push(sddSpec.stateTransitions);
        }
      });

      features.push({
        id: feature.id,
        name: feature.name,
        sddSpec: {
          preconditions: Array.from(combinedSDD.preconditions),
          postconditions: Array.from(combinedSDD.postconditions),
          invariants: Array.from(combinedSDD.invariants),
          errorHandling: Array.from(combinedSDD.errorHandling),
          stateTransitions: combinedSDD.stateTransitions,
        },
      });
    });

    // 提取数据模型的 SDD 规范
    const dataModelSpec = {
      entities: (prd.dataModel?.entities || []).map((entity: Record<string, any>) => ({
        name: entity.name,
        invariants: entity.invariants || [],
        businessRules: entity.businessRules || [],
      })),
      globalInvariants: prd.dataModel?.globalInvariants || [],
    };

    // 提取工作流的状态转换
    const workflows = (prd.workflows || []).map((workflow: Record<string, any>) => ({
      id: workflow.id,
      name: workflow.name,
      states: this.extractStatesFromWorkflow(workflow),
      transitions: this.extractTransitionsFromWorkflow(workflow),
    }));

    return {
      features,
      dataModel: dataModelSpec,
      workflows,
    };
  }

  /**
   * 验证 SDD 规范的一致性
   */
  validateSDDConsistency(
    sddSpec: Record<string, any>
  ): {
    consistent: boolean;
    conflicts: string[];
    warnings: string[];
  } {
    const conflicts: string[] = [];
    const warnings: string[] = [];

    // 检查前置条件和不变量是否矛盾
    const preconditions = new Set(sddSpec.preconditions || []);
    const invariants = new Set(sddSpec.invariants || []);

    if (preconditions.size === 0 && invariants.size > 0) {
      warnings.push('存在不变量但缺少前置条件，可能导致规范不完整');
    }

    // 检查后置条件是否包含足够的信息
    if (sddSpec.postconditions?.length === 0) {
      warnings.push('缺少后置条件定义，无法验证执行结果');
    }

    // 检查错误处理
    if (preconditions.size > 0 && !sddSpec.errorHandling?.length) {
      warnings.push('存在前置条件但缺少错误处理，可能无法应对违反前置条件的情况');
    }

    // 检查状态转换的有效性
    if (sddSpec.stateTransitions) {
      const states = new Set();
      sddSpec.stateTransitions.forEach(
        (transition: Record<string, any>) => {
          states.add(transition.from);
          states.add(transition.to);
        }
      );

      // 检查是否存在孤立的状态
      if (states.size === 0) {
        warnings.push('未定义有效的状态转换');
      }
    }

    return {
      consistent: conflicts.length === 0,
      conflicts,
      warnings,
    };
  }

  /**
   * 生成 SDD 验证测试用例
   */
  generateTestCases(sddSpec: Record<string, any>): Array<{
    id: string;
    name: string;
    preconditions: string[];
    actions: string[];
    expectedResults: string[];
    type: 'normal' | 'edge' | 'error';
  }> {
    const testCases: Array<{
      id: string;
      name: string;
      preconditions: string[];
      actions: string[];
      expectedResults: string[];
      type: 'normal' | 'edge' | 'error';
    }> = [];

    // 正常流程测试
    testCases.push({
      id: 'TC001',
      name: '正常流程测试',
      preconditions: sddSpec.preconditions || [],
      actions: ['执行主要功能'],
      expectedResults: sddSpec.postconditions || [],
      type: 'normal',
    });

    // 边界情况测试
    if (sddSpec.invariants?.length > 0) {
      testCases.push({
        id: 'TC002',
        name: '不变量检验测试',
        preconditions: sddSpec.preconditions || [],
        actions: ['执行功能并验证不变量'],
        expectedResults: [
          '所有不变量在执行前后都应该成立',
          ...sddSpec.invariants,
        ],
        type: 'edge',
      });
    }

    // 错误处理测试
    if (sddSpec.errorHandling?.length > 0) {
      testCases.push({
        id: 'TC003',
        name: '错误处理测试',
        preconditions: ['前置条件被违反'],
        actions: ['尝试执行功能'],
        expectedResults: sddSpec.errorHandling,
        type: 'error',
      });
    }

    return testCases;
  }

  /**
   * 计算 SDD 规范的覆盖率
   */
  calculateSDDCoverage(prd: Record<string, any>): {
    overall: number;
    byFeature: Array<{
      featureId: string;
      featureName: string;
      coverage: number;
    }>;
    issues: string[];
  } {
    const issues: string[] = [];
    const byFeature: Array<{
      featureId: string;
      featureName: string;
      coverage: number;
    }> = [];

    let totalCoverage = 0;
    let featureCount = 0;

    (prd.features || []).forEach((feature: Record<string, any>) => {
      let featureCoverage = 0;
      let storyCount = 0;

      (feature.userStories || []).forEach((story: Record<string, any>) => {
        storyCount++;
        const sdd = story.sddSpec || {};
        let storyCoverage = 0;

        if (sdd.preconditions?.length > 0) storyCoverage += 25;
        if (sdd.postconditions?.length > 0) storyCoverage += 25;
        if (sdd.invariants?.length > 0) storyCoverage += 25;
        if (sdd.errorHandling?.length > 0) storyCoverage += 25;

        featureCoverage += storyCoverage;
      });

      const avgFeatureCoverage = storyCount > 0 ? featureCoverage / storyCount : 0;
      byFeature.push({
        featureId: feature.id,
        featureName: feature.name,
        coverage: avgFeatureCoverage,
      });

      totalCoverage += avgFeatureCoverage;
      featureCount++;

      if (avgFeatureCoverage < 50) {
        issues.push(
          `功能 "${feature.name}" 的 SDD 覆盖率过低 (${avgFeatureCoverage.toFixed(0)}%)`
        );
      }
    });

    const overall = featureCount > 0 ? totalCoverage / featureCount : 0;

    return {
      overall: Math.round(overall),
      byFeature,
      issues,
    };
  }

  // ============ 私有方法 ============

  private extractStatesFromWorkflow(workflow: Record<string, any>): string[] {
    const states = new Set<string>();

    (workflow.steps || []).forEach((step: Record<string, any>) => {
      if (step.type === 'state' || step.resultStates) {
        if (Array.isArray(step.resultStates)) {
          step.resultStates.forEach((state: string) => states.add(state));
        } else if (step.resultStates) {
          states.add(step.resultStates);
        }
      }
    });

    return Array.from(states);
  }

  private extractTransitionsFromWorkflow(
    workflow: Record<string, any>
  ): Array<{
    from: string;
    to: string;
    trigger: string;
    conditions: string[];
  }> {
    const transitions: Array<{
      from: string;
      to: string;
      trigger: string;
      conditions: string[];
    }> = [];

    let previousState = 'START';

    (workflow.steps || []).forEach((step: Record<string, any>) => {
      if (step.resultStates) {
        const nextState = Array.isArray(step.resultStates)
          ? step.resultStates[0]
          : step.resultStates;

        transitions.push({
          from: previousState,
          to: nextState,
          trigger: step.name || step.type,
          conditions: step.conditions || [],
        });

        previousState = nextState;
      }
    });

    return transitions;
  }
}
