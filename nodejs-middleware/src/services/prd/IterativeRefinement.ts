import logger from '../../utils/logger';

/**
 * Refinement Request
 */
export interface RefinementRequest {
  prdId: number;
  projectId: number;
  userFeedback: string;
  focusAreas?: string[];
  affectedFeatures?: string[];
  priority?: 'high' | 'medium' | 'low';
}

/**
 * Refinement Change
 */
export interface RefinementChange {
  type: 'add' | 'modify' | 'remove' | 'clarify';
  target: string; // feature ID or section name
  oldValue?: string;
  newValue?: string;
  reason: string;
  affectsSDDSpec: boolean;
}

/**
 * Refinement Result
 */
export interface RefinementResult {
  refinementId: string;
  prdId: number;
  timestamp: number;
  changes: RefinementChange[];
  impactAnalysis: {
    directlyAffectedFeatures: string[];
    potentiallyAffectedFeatures: string[];
    sddSpecChanges: boolean;
    breakingChanges: boolean;
  };
  suggestions: string[];
  refinedPRDContent: Record<string, any>;
}

/**
 * Iterative Refinement Engine
 * Manages incremental PRD improvements based on user feedback
 */
export class IterativeRefinement {
  private refinementHistory: Map<number, RefinementResult[]> = new Map(); // prdId -> results
  private MAX_REFINEMENTS_PER_PRD = 20;

  /**
   * Analyze user feedback for refinement instructions
   */
  analyzeFeedback(feedback: string): {
    actions: Array<{ action: string; target: string; details: string }>;
    severity: 'critical' | 'major' | 'minor';
    requiresValidation: boolean;
  } {
    const actions: Array<{ action: string; target: string; details: string }> =
      [];
    let severity: 'critical' | 'major' | 'minor' = 'minor';
    let requiresValidation = false;

    // Analyze keywords for actions
    if (
      feedback.toLowerCase().includes('add') ||
      feedback.toLowerCase().includes('new')
    ) {
      actions.push({
        action: 'add',
        target: 'unknown',
        details: 'Add new feature or requirement',
      });
      severity = 'major';
      requiresValidation = true;
    }

    if (
      feedback.toLowerCase().includes('remove') ||
      feedback.toLowerCase().includes('delete')
    ) {
      actions.push({
        action: 'remove',
        target: 'unknown',
        details: 'Remove existing feature',
      });
      severity = 'critical';
      requiresValidation = true;
    }

    if (
      feedback.toLowerCase().includes('change') ||
      feedback.toLowerCase().includes('modify')
    ) {
      actions.push({
        action: 'modify',
        target: 'unknown',
        details: 'Modify existing specification',
      });
      severity = 'major';
      requiresValidation = true;
    }

    if (
      feedback.toLowerCase().includes('clarify') ||
      feedback.toLowerCase().includes('explain')
    ) {
      actions.push({
        action: 'clarify',
        target: 'unknown',
        details: 'Clarify or expand explanation',
      });
      severity = 'minor';
    }

    return {
      actions,
      severity: actions.length > 2 ? 'critical' : severity,
      requiresValidation,
    };
  }

  /**
   * Generate refinement changes
   */
  generateChanges(
    currentPRD: Record<string, any>,
    feedback: string,
    focusAreas?: string[]
  ): RefinementChange[] {
    const changes: RefinementChange[] = [];

    // Analyze feedback for specific areas
    const lowerFeedback = feedback.toLowerCase();

    // Check features section
    if (
      lowerFeedback.includes('feature') ||
      focusAreas?.includes('features')
    ) {
      if (currentPRD.features?.length) {
        changes.push({
          type: 'modify',
          target: 'features',
          reason: 'User feedback related to features',
          affectsSDDSpec: true,
          newValue: 'Review and update feature specifications',
        });
      }
    }

    // Check data model
    if (lowerFeedback.includes('data') || focusAreas?.includes('dataModel')) {
      if (currentPRD.dataModel) {
        changes.push({
          type: 'modify',
          target: 'dataModel',
          reason: 'User feedback related to data model',
          affectsSDDSpec: true,
          newValue: 'Review and update data model entities',
        });
      }
    }

    // Check workflow/process
    if (
      lowerFeedback.includes('workflow') ||
      lowerFeedback.includes('process') ||
      focusAreas?.includes('workflow')
    ) {
      if (currentPRD.workflows?.length) {
        changes.push({
          type: 'modify',
          target: 'workflows',
          reason: 'User feedback related to workflow',
          affectsSDDSpec: true,
          newValue: 'Review and update state transitions',
        });
      }
    }

    // Check non-functional requirements
    if (lowerFeedback.includes('performance') ||
        lowerFeedback.includes('security') ||
        lowerFeedback.includes('scalability') ||
        focusAreas?.includes('nfr')) {
      changes.push({
        type: 'modify',
        target: 'nonFunctionalRequirements',
        reason: 'User feedback on NFR',
        affectsSDDSpec: false,
        newValue: 'Update non-functional requirements',
      });
    }

    // If no specific changes identified, treat as general clarification
    if (changes.length === 0) {
      changes.push({
        type: 'clarify',
        target: 'overview',
        reason: 'General feedback or clarification request',
        affectsSDDSpec: false,
        newValue: feedback,
      });
    }

    return changes;
  }

  /**
   * Analyze impact of proposed changes
   */
  analyzeImpact(
    currentPRD: Record<string, any>,
    changes: RefinementChange[]
  ): {
    directlyAffectedFeatures: string[];
    potentiallyAffectedFeatures: string[];
    sddSpecChanges: boolean;
    breakingChanges: boolean;
  } {
    const directlyAffectedFeatures: Set<string> = new Set();
    const potentiallyAffectedFeatures: Set<string> = new Set();
    let sddSpecChanges = false;
    let breakingChanges = false;

    changes.forEach((change) => {
      // Identify directly affected features
      if (change.target === 'features') {
        currentPRD.features?.forEach((f: any) => {
          directlyAffectedFeatures.add(f.id || f.name);
        });
      }

      // Check if data model changes affect features
      if (change.target === 'dataModel' && currentPRD.features?.length) {
        currentPRD.features.forEach((f: any) => {
          if (f.dataModel || f.dataEntities) {
            directlyAffectedFeatures.add(f.id || f.name);
          }
        });
      }

      // Check workflow changes
      if (change.target === 'workflows') {
        currentPRD.features?.forEach((f: any) => {
          if (f.workflows || f.states) {
            directlyAffectedFeatures.add(f.id || f.name);
          }
        });
      }

      // Track SDD spec changes
      if (change.affectsSDDSpec) {
        sddSpecChanges = true;
      }

      // Identify breaking changes
      if (change.type === 'remove') {
        breakingChanges = true;
      }
    });

    // Identify potentially affected features (features that depend on changed features)
    directlyAffectedFeatures.forEach((featureId) => {
      currentPRD.features?.forEach((f: any) => {
        if (f.dependencies?.includes(featureId)) {
          potentiallyAffectedFeatures.add(f.id || f.name);
        }
      });
    });

    return {
      directlyAffectedFeatures: Array.from(directlyAffectedFeatures),
      potentiallyAffectedFeatures: Array.from(potentiallyAffectedFeatures),
      sddSpecChanges,
      breakingChanges,
    };
  }

  /**
   * Apply refinement changes to PRD
   */
  applyRefinement(
    prdId: number,
    currentPRD: Record<string, any>,
    refinedContent: Record<string, any>,
    changes: RefinementChange[]
  ): RefinementResult {
    const refinementId = this.generateRefinementId();
    const now = Date.now();

    const impactAnalysis = this.analyzeImpact(currentPRD, changes);

    // Generate suggestions for further improvements
    const suggestions = this.generateSuggestions(
      refinedContent,
      changes,
      impactAnalysis
    );

    const result: RefinementResult = {
      refinementId,
      prdId,
      timestamp: now,
      changes,
      impactAnalysis,
      suggestions,
      refinedPRDContent: refinedContent,
    };

    // Store refinement history
    if (!this.refinementHistory.has(prdId)) {
      this.refinementHistory.set(prdId, []);
    }

    const history = this.refinementHistory.get(prdId)!;
    if (history.length >= this.MAX_REFINEMENTS_PER_PRD) {
      history.shift(); // Remove oldest refinement
    }
    history.push(result);

    logger.info('Refinement applied', {
      refinementId,
      prdId,
      changeCount: changes.length,
      affectedFeatures: impactAnalysis.directlyAffectedFeatures.length,
    });

    return result;
  }

  /**
   * Generate refinement suggestions
   */
  private generateSuggestions(
    refinedPRD: Record<string, any>,
    changes: RefinementChange[],
    impact: {
      directlyAffectedFeatures: string[];
      potentiallyAffectedFeatures: string[];
      sddSpecChanges: boolean;
      breakingChanges: boolean;
    }
  ): string[] {
    const suggestions: string[] = [];

    // Suggest validation for SDD spec changes
    if (impact.sddSpecChanges) {
      suggestions.push(
        'Consider re-validating SDD formal specifications due to specification changes'
      );
    }

    // Suggest compatibility check for breaking changes
    if (impact.breakingChanges) {
      suggestions.push(
        'Review potentially affected features for compatibility with removed elements'
      );
      suggestions.push(
        'Update documentation and API contracts if applicable'
      );
    }

    // Suggest testing for data model changes
    if (
      changes.some((c) => c.target === 'dataModel')
    ) {
      suggestions.push(
        'Create/update test cases for data model entity validation'
      );
    }

    // Suggest workflow update for state changes
    if (changes.some((c) => c.target === 'workflows')) {
      suggestions.push(
        'Review state transition diagrams and deadlock-freedom properties'
      );
    }

    // Check for incomplete specifications
    if (!refinedPRD.nonFunctionalRequirements?.length) {
      suggestions.push(
        'Consider adding non-functional requirements (performance, security, scalability)'
      );
    }

    if (!refinedPRD.riskAnalysis?.length) {
      suggestions.push('Consider identifying and documenting potential risks');
    }

    return suggestions;
  }

  /**
   * Get refinement history for PRD
   */
  getRefinementHistory(prdId: number): RefinementResult[] {
    return this.refinementHistory.get(prdId) || [];
  }

  /**
   * Get refinement summary
   */
  getRefinementSummary(prdId: number): {
    totalRefinements: number;
    totalChanges: number;
    affectedFeatures: Set<string>;
    sddModifications: number;
    breakingChanges: number;
  } {
    const history = this.refinementHistory.get(prdId) || [];
    const affectedFeatures = new Set<string>();
    let sddModifications = 0;
    let breakingChanges = 0;

    history.forEach((result) => {
      result.impactAnalysis.directlyAffectedFeatures.forEach((f) =>
        affectedFeatures.add(f)
      );
      if (result.impactAnalysis.sddSpecChanges) {
        sddModifications++;
      }
      if (result.impactAnalysis.breakingChanges) {
        breakingChanges++;
      }
    });

    const totalChanges = history.reduce((sum, r) => sum + r.changes.length, 0);

    return {
      totalRefinements: history.length,
      totalChanges,
      affectedFeatures,
      sddModifications,
      breakingChanges,
    };
  }

  /**
   * Generate refinement report
   */
  generateRefinementReport(prdId: number): string {
    const history = this.refinementHistory.get(prdId) || [];
    const summary = this.getRefinementSummary(prdId);

    const lines: string[] = [];

    lines.push('=== REFINEMENT REPORT ===');
    lines.push(`PRD ID: ${prdId}`);
    lines.push(`Generated: ${new Date().toISOString()}`);
    lines.push('');

    lines.push('SUMMARY');
    lines.push('─'.repeat(50));
    lines.push(`Total Refinements: ${summary.totalRefinements}`);
    lines.push(`Total Changes: ${summary.totalChanges}`);
    lines.push(
      `Affected Features: ${summary.affectedFeatures.size > 0 ? Array.from(summary.affectedFeatures).join(', ') : 'None'}`
    );
    lines.push(`SDD Modifications: ${summary.sddModifications}`);
    lines.push(`Breaking Changes: ${summary.breakingChanges}`);
    lines.push('');

    lines.push('REFINEMENT HISTORY');
    lines.push('─'.repeat(50));

    history.forEach((result, idx) => {
      lines.push(`Refinement #${idx + 1}`);
      lines.push(`ID: ${result.refinementId}`);
      lines.push(`Time: ${new Date(result.timestamp).toISOString()}`);
      lines.push(`Changes: ${result.changes.length}`);

      result.changes.forEach((change) => {
        lines.push(
          `  - ${change.type} ${change.target}: ${change.reason}`
        );
      });

      lines.push('');
    });

    return lines.join('\n');
  }

  /**
   * Generate refinement ID
   */
  private generateRefinementId(): string {
    return `ref_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Singleton instance
export const iterativeRefinement = new IterativeRefinement();
