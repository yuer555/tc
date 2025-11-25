import _logger from '../../utils/logger';

/**
 * PRD 验证器 - 验证 PRD 结构完整性和 SDD 规范符合性
 */
export class PRDValidator {
  /**
   * 验证 PRD 结构完整性
   */
  validateStructure(prd: Record<string, any>): {
    valid: boolean;
    errors: string[];
    warnings: string[];
    score: number;
  } {
    const errors: string[] = [];
    const warnings: string[] = [];
    let score = 100;

    // 验证必填字段
    if (!prd.title) {
      errors.push('缺少必填字段: title');
      score -= 20;
    }
    if (!prd.version) {
      errors.push('缺少必填字段: version');
      score -= 20;
    }
    if (!prd.overview) {
      errors.push('缺少必填字段: overview');
      score -= 15;
    }
    if (!prd.features || !Array.isArray(prd.features)) {
      errors.push('缺少必填字段: features (应为数组)');
      score -= 20;
    }
    if (!prd.dataModel) {
      warnings.push('缺少可选字段: dataModel (建议添加)');
      score -= 5;
    }

    // 验证 overview 结构
    if (prd.overview) {
      const overview = prd.overview;
      if (!overview.background) warnings.push('overview 缺少 background');
      if (!overview.goals || !Array.isArray(overview.goals) || overview.goals.length === 0) {
        warnings.push('overview 缺少 goals 或 goals 为空');
      }
      if (!overview.scope) warnings.push('overview 缺少 scope');
    }

    // 验证 features 结构
    if (prd.features && Array.isArray(prd.features)) {
      if (prd.features.length === 0) {
        errors.push('features 数组为空，应至少包含一个功能');
        score -= 10;
      }

      prd.features.forEach((feature: Record<string, any>, index: number) => {
        if (!feature.id) {
          errors.push(`features[${index}] 缺少 id`);
          score -= 5;
        }
        if (!feature.name) {
          errors.push(`features[${index}] 缺少 name`);
          score -= 5;
        }
        if (!feature.userStories || !Array.isArray(feature.userStories)) {
          errors.push(`features[${index}] 缺少 userStories 或格式错误`);
          score -= 5;
        } else if (feature.userStories.length === 0) {
          warnings.push(`features[${index}] 的 userStories 为空`);
        }
      });
    }

    // 验证数据模型
    if (prd.dataModel) {
      if (!prd.dataModel.entities || !Array.isArray(prd.dataModel.entities)) {
        warnings.push('dataModel 缺少 entities 或格式错误');
      } else if (prd.dataModel.entities.length === 0) {
        warnings.push('dataModel.entities 为空');
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      score: Math.max(0, score),
    };
  }

  /**
   * 验证 SDD 规范完整性
   */
  validateSDDCompliance(
    prd: Record<string, any>,
    sddLevel: 'basic' | 'standard' | 'strict'
  ): {
    passed: boolean;
    score: number;
    checkItems: Array<{
      name: string;
      result: 'pass' | 'fail' | 'warning';
      detail: string;
    }>;
    issues: string[];
  } {
    const checkItems: Array<{
      name: string;
      result: 'pass' | 'fail' | 'warning';
      detail: string;
    }> = [];
    const issues: string[] = [];
    let passCount = 0;
    let totalChecks = 0;

    // 根据 SDD 级别设置检查项
    if (sddLevel === 'basic') {
      // 基础级别：只检查核心功能的前置/后置条件
      passCount += this.checkCriticalFeaturesSDD(prd, checkItems);
      totalChecks += 1;
    } else if (sddLevel === 'standard') {
      // 标准级别：检查主要功能的 SDD
      passCount += this.checkMainFeaturesSDD(prd, checkItems);
      totalChecks += 2;
    } else {
      // 严格级别：检查所有功能的完整 SDD
      passCount += this.checkAllFeaturesSDD(prd, checkItems);
      totalChecks += 3;
      passCount += this.checkGlobalInvariants(prd, checkItems) ? 1 : 0;
      totalChecks += 1;
      passCount += this.checkStateTransitions(prd, checkItems) ? 1 : 0;
      totalChecks += 1;
    }

    // 检查非功能性需求
    passCount += this.checkNonFunctionalRequirements(prd, checkItems) ? 1 : 0;
    totalChecks += 1;

    // 检查数据模型一致性
    passCount += this.checkDataModelConsistency(prd, checkItems) ? 1 : 0;
    totalChecks += 1;

    // 检查风险识别
    passCount += this.checkRiskIdentification(prd, checkItems) ? 1 : 0;
    totalChecks += 1;

    const score = Math.round((passCount / totalChecks) * 100);
    const passed = score >= 80 && issues.length === 0;

    return {
      passed,
      score,
      checkItems,
      issues,
    };
  }

  /**
   * 计算 PRD 质量评分
   */
  scoreQuality(prd: Record<string, any>): {
    overall: number;
    completeness: number;
    consistency: number;
    readability: number;
    sddCompliance: number;
    executability: number;
    issues: string[];
  } {
    let issues: string[] = [];

    // 完整性评分
    const completeness = this.scoreCompleteness(prd);

    // 一致性评分
    const consistency = this.scoreConsistency(prd);

    // 可读性评分
    const readability = this.scoreReadability(prd);

    // SDD 规范评分
    const sddCompliance = this.scoreSDDCompliance(prd);

    // 可执行性评分
    const executability = this.scoreExecutability(prd);

    // 计算总体评分
    const overall = Math.round(
      (completeness * 0.25 +
        consistency * 0.25 +
        readability * 0.15 +
        sddCompliance * 0.2 +
        executability * 0.15) /
        1
    );

    return {
      overall,
      completeness,
      consistency,
      readability,
      sddCompliance,
      executability,
      issues,
    };
  }

  // ============ 私有方法 ============

  private checkCriticalFeaturesSDD(
    prd: Record<string, any>,
    checkItems: Array<{ name: string; result: string; detail: string }>
  ): number {
    if (!prd.features || !Array.isArray(prd.features)) {
      checkItems.push({
        name: '核心功能 SDD 检查',
        result: 'fail',
        detail: '无有效的 features 数组',
      });
      return 0;
    }

    const criticalFeatures = prd.features.filter(
      (f: Record<string, any>) => f.priority === 'critical' || f.priority === 'high'
    );

    if (criticalFeatures.length === 0) {
      checkItems.push({
        name: '核心功能 SDD 检查',
        result: 'warning',
        detail: '未找到优先级为 critical 或 high 的功能',
      });
      return 0;
    }

    const hasValidSDD = criticalFeatures.some((f: Record<string, any>) => {
      const userStories = f.userStories || [];
      return userStories.some((us: Record<string, any>) => {
        const sddSpec = us.sddSpec || {};
        return sddSpec.preconditions && sddSpec.postconditions;
      });
    });

    checkItems.push({
      name: '核心功能 SDD 检查',
      result: hasValidSDD ? 'pass' : 'fail',
      detail: hasValidSDD
        ? `${criticalFeatures.length} 个核心功能有有效的 SDD 规范`
        : '核心功能缺少 SDD 规范',
    });

    return hasValidSDD ? 1 : 0;
  }

  private checkMainFeaturesSDD(
    prd: Record<string, any>,
    checkItems: Array<{ name: string; result: string; detail: string }>
  ): number {
    if (!prd.features || !Array.isArray(prd.features)) {
      return 0;
    }

    const mainFeatures = prd.features.filter(
      (f: Record<string, any>) => f.priority !== 'low'
    );

    let validCount = 0;
    mainFeatures.forEach((f: Record<string, any>) => {
      const userStories = f.userStories || [];
      const validStories = userStories.filter((us: Record<string, any>) => {
        const sddSpec = us.sddSpec || {};
        return sddSpec.preconditions && sddSpec.postconditions && sddSpec.invariants;
      });
      if (validStories.length > 0) validCount++;
    });

    const result = validCount >= mainFeatures.length * 0.8 ? 'pass' : 'warning';
    checkItems.push({
      name: '主要功能 SDD 检查',
      result,
      detail: `${validCount}/${mainFeatures.length} 个主要功能有完整的 SDD 规范`,
    });

    return result === 'pass' ? 1 : 0;
  }

  private checkAllFeaturesSDD(
    prd: Record<string, any>,
    checkItems: Array<{ name: string; result: string; detail: string }>
  ): number {
    if (!prd.features || !Array.isArray(prd.features)) {
      return 0;
    }

    let validCount = 0;
    prd.features.forEach((f: Record<string, any>) => {
      const userStories = f.userStories || [];
      const validStories = userStories.filter((us: Record<string, any>) => {
        const sddSpec = us.sddSpec || {};
        return (
          sddSpec.preconditions &&
          sddSpec.postconditions &&
          sddSpec.invariants &&
          sddSpec.errorHandling
        );
      });
      if (validStories.length === userStories.length && userStories.length > 0) {
        validCount++;
      }
    });

    const result = validCount === prd.features.length ? 'pass' : 'fail';
    checkItems.push({
      name: '所有功能 SDD 检查',
      result,
      detail: `${validCount}/${prd.features.length} 个功能有完整的 SDD 规范`,
    });

    return result === 'pass' ? 1 : 0;
  }

  private checkGlobalInvariants(
    prd: Record<string, any>,
    checkItems: Array<{ name: string; result: string; detail: string }>
  ): boolean {
    const hasGlobalInvariants = prd.dataModel?.globalInvariants && Array.isArray(prd.dataModel.globalInvariants) && prd.dataModel.globalInvariants.length > 0;

    checkItems.push({
      name: '全局不变量检查',
      result: hasGlobalInvariants ? 'pass' : 'warning',
      detail: hasGlobalInvariants
        ? `定义了 ${prd.dataModel.globalInvariants.length} 个全局不变量`
        : '未定义全局不变量',
    });

    return !!hasGlobalInvariants;
  }

  private checkStateTransitions(
    prd: Record<string, any>,
    checkItems: Array<{ name: string; result: string; detail: string }>
  ): boolean {
    const hasStateTransitions = prd.dataModel?.globalStateTransitions || prd.workflows?.some((w: Record<string, any>) => w.steps && w.steps.length > 0);

    checkItems.push({
      name: '状态转换检查',
      result: hasStateTransitions ? 'pass' : 'warning',
      detail: hasStateTransitions ? '定义了状态转换' : '未定义状态转换',
    });

    return !!hasStateTransitions;
  }

  private checkNonFunctionalRequirements(
    prd: Record<string, any>,
    checkItems: Array<{ name: string; result: string; detail: string }>
  ): boolean {
    const nfr = prd.nonFunctionalRequirements || {};
    const hasRequirements = Object.keys(nfr).length > 0;

    checkItems.push({
      name: '非功能性需求检查',
      result: hasRequirements ? 'pass' : 'warning',
      detail: hasRequirements
        ? `定义了 ${Object.keys(nfr).length} 类非功能性需求`
        : '未定义非功能性需求',
    });

    return !!hasRequirements;
  }

  private checkDataModelConsistency(
    prd: Record<string, any>,
    checkItems: Array<{ name: string; result: string; detail: string }>
  ): boolean {
    const entities = prd.dataModel?.entities || [];
    const isConsistent = entities.length > 0 && entities.every((e: Record<string, any>) => e.name && e.attributes);

    checkItems.push({
      name: '数据模型一致性检查',
      result: isConsistent ? 'pass' : 'warning',
      detail: isConsistent
        ? `${entities.length} 个实体定义一致`
        : '数据模型定义不完整或不一致',
    });

    return !!isConsistent;
  }

  private checkRiskIdentification(
    prd: Record<string, any>,
    checkItems: Array<{ name: string; result: string; detail: string }>
  ): boolean {
    const risks = prd.risks || [];
    const hasRisks = Array.isArray(risks) && risks.length > 0;

    checkItems.push({
      name: '风险识别检查',
      result: hasRisks ? 'pass' : 'warning',
      detail: hasRisks ? `识别了 ${risks.length} 个风险` : '未识别任何风险',
    });

    return !!hasRisks;
  }

  private scoreCompleteness(prd: Record<string, any>): number {
    const checks = [
      !!prd.title,
      !!prd.version,
      !!prd.overview,
      !!prd.userPersonas?.length,
      !!prd.features?.length,
      !!prd.dataModel,
      !!prd.nonFunctionalRequirements,
      !!prd.risks?.length,
    ];
    return Math.round((checks.filter((c) => c).length / checks.length) * 100);
  }

  private scoreConsistency(prd: Record<string, any>): number {
    // 检查功能 ID 的唯一性
    const featureIds = new Set();
    let duplicates = 0;
    prd.features?.forEach((f: Record<string, any>) => {
      if (featureIds.has(f.id)) duplicates++;
      featureIds.add(f.id);
    });

    // 检查数据模型中的关系一致性
    let relationshipIssues = 0;
    prd.dataModel?.entities?.forEach((e: Record<string, any>) => {
      e.relationships?.forEach((r: Record<string, any>) => {
        if (!prd.dataModel.entities.some((e2: Record<string, any>) => e2.name === r.target)) {
          relationshipIssues++;
        }
      });
    });

    const issues = duplicates + relationshipIssues;
    return Math.max(0, 100 - issues * 10);
  }

  private scoreReadability(prd: Record<string, any>): number {
    let score = 100;

    // 检查描述的详细程度
    const avgDescriptionLength =
      (prd.features || []).reduce(
        (sum: number, f: Record<string, any>) => sum + (f.description?.length || 0),
        0
      ) / Math.max((prd.features || []).length, 1);

    if (avgDescriptionLength < 50) score -= 20;
    if (avgDescriptionLength < 100) score -= 10;

    // 检查是否有示例
    const hasExamples = prd.dataModel?.entities?.some(
      (e: Record<string, any>) =>
        e.attributes?.some((a: Record<string, any>) => a.example)
    );
    if (!hasExamples) score -= 10;

    return Math.max(0, score);
  }

  private scoreSDDCompliance(prd: Record<string, any>): number {
    let score = 0;
    let totalChecks = 0;

    prd.features?.forEach((f: Record<string, any>) => {
      f.userStories?.forEach((us: Record<string, any>) => {
        totalChecks++;
        const sdd = us.sddSpec || {};
        if (sdd.preconditions) score += 25;
        if (sdd.postconditions) score += 25;
        if (sdd.invariants) score += 25;
        if (sdd.errorHandling) score += 25;
      });
    });

    return totalChecks > 0 ? Math.round((score / (totalChecks * 100)) * 100) : 0;
  }

  private scoreExecutability(prd: Record<string, any>): number {
    let score = 100;

    // 检查验收标准的具体程度
    const acceptanceCount = (prd.features || []).reduce(
      (sum: number, f: Record<string, any>) =>
        sum +
        (f.userStories || []).reduce(
          (subSum: number, us: Record<string, any>) =>
            subSum + (us.acceptanceCriteria?.length || 0),
          0
        ),
      0
    );

    if (acceptanceCount === 0) score -= 50;
    else if (acceptanceCount < (prd.features?.length || 0) * 2) score -= 20;

    // 检查是否有优先级定义
    const hasAllPriorities = (prd.features || []).every(
      (f: Record<string, any>) => f.priority
    );
    if (!hasAllPriorities) score -= 10;

    return Math.max(0, score);
  }
}
