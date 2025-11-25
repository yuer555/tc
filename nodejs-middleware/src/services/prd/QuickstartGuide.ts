import { templateLibrary, PRDTemplate } from './TemplateLibrary';
import { presetManager, PresetItem } from './PresetManager';

/**
 * Quickstart Config
 */
export interface QuickstartConfig {
  industry: string;
  projectType: 'web' | 'mobile' | 'desktop' | 'api';
  scale: 'startup' | 'smb' | 'enterprise';
  features: string[];
  customizations?: Record<string, any>;
}

/**
 * Quickstart Guide
 * Provides quick PRD generation using templates and presets
 */
export class QuickstartGuide {
  /**
   * Get available industries
   */
  getAvailableIndustries(): string[] {
    const industries = new Set<string>();

    templateLibrary.getAllTemplates().forEach((t) => {
      if (t.industry) {
        industries.add(t.industry);
      }
    });

    presetManager.getAllPresets().forEach((p) => {
      if (p.metadata?.industry) {
        industries.add(p.metadata.industry);
      }
    });

    return Array.from(industries);
  }

  /**
   * Get templates for industry
   */
  getIndustryTemplates(industry: string): PRDTemplate[] {
    return templateLibrary.getTemplatesByIndustry(industry);
  }

  /**
   * Get recommended templates for config
   */
  getRecommendedTemplates(config: QuickstartConfig): {
    baseTemplate: PRDTemplate | null;
    complementaryTemplates: PRDTemplate[];
  } {
    // Find industry template
    const industryTemplates = templateLibrary.getTemplatesByIndustry(
      config.industry
    );
    const baseTemplate = industryTemplates.length > 0 ? industryTemplates[0] : null;

    // Find complementary templates
    const complementaryTemplates = templateLibrary
      .getAllTemplates()
      .filter(
        (t) =>
          t.category === 'feature' &&
          config.features.some((f) =>
            t.tags.some((tag) => f.toLowerCase().includes(tag))
          )
      )
      .slice(0, 3);

    return { baseTemplate, complementaryTemplates };
  }

  /**
   * Get recommended presets for config
   */
  getRecommendedPresets(config: QuickstartConfig): PresetItem[] {
    const presets: PresetItem[] = [];

    // Get NFR presets based on scale
    const nfrCategory = config.scale === 'enterprise' ? 'nfr-enterprise' : 'nfr-startup';
    const nfrPreset = presetManager.getPreset(nfrCategory);
    if (nfrPreset) {
      presets.push(nfrPreset);
    }

    // Get feature presets
    const featurePresets = presetManager
      .getPresetsByCategory('feature')
      .filter((p) =>
        config.features.some((f) =>
          p.tags.some((tag) => f.toLowerCase().includes(tag))
        )
      )
      .slice(0, 3);
    presets.push(...featurePresets);

    return presets;
  }

  /**
   * Generate PRD structure from config
   */
  generatePRDStructure(config: QuickstartConfig): Record<string, any> {
    // Get recommended templates and presets
    const { baseTemplate } = this.getRecommendedTemplates(config);
    const presets = this.getRecommendedPresets(config);

    // Build PRD structure
    const prd: Record<string, any> = {
      title: `${config.industry} Application`,
      version: '1.0.0',
      createdAt: new Date().toISOString(),
      projectType: config.projectType,
      scale: config.scale,
      features: [],
      dataModel: { entities: [], globalInvariants: [] },
      workflows: [],
      nonFunctionalRequirements: {},
      risks: [],
    };

    // Merge base template
    if (baseTemplate?.content) {
      Object.assign(prd, {
        ...prd,
        overview: baseTemplate.content.overview || prd.title,
        features: [...prd.features, ...(baseTemplate.content.features || [])],
        dataModel: {
          entities: [
            ...prd.dataModel.entities,
            ...(baseTemplate.content.dataModel?.entities || []),
          ],
          globalInvariants: [
            ...prd.dataModel.globalInvariants,
            ...(baseTemplate.content.dataModel?.globalInvariants || []),
          ],
        },
        workflows: [...prd.workflows, ...(baseTemplate.content.workflows || [])],
      });

      if (baseTemplate.content.nonFunctionalRequirements) {
        Object.assign(prd.nonFunctionalRequirements, baseTemplate.content.nonFunctionalRequirements);
      }
    }

    // Merge presets
    presets.forEach((preset) => {
      switch (preset.category) {
        case 'feature':
          prd.features.push(preset.content);
          break;
        case 'dataModel':
          if (preset.content.entities) {
            prd.dataModel.entities.push(...preset.content.entities);
          }
          break;
        case 'workflow':
          prd.workflows.push(preset.content);
          break;
        case 'nfr':
          Object.assign(prd.nonFunctionalRequirements, preset.content);
          break;
        case 'risk':
          prd.risks.push(preset.content);
          break;
      }
    });

    // Apply customizations
    if (config.customizations) {
      Object.assign(prd, config.customizations);
    }

    return prd;
  }

  /**
   * Generate quickstart guide document
   */
  generateGuideDocument(config: QuickstartConfig): string {
    const { baseTemplate, complementaryTemplates } =
      this.getRecommendedTemplates(config);
    const presets = this.getRecommendedPresets(config);

    const lines: string[] = [];

    lines.push('=== QUICKSTART GUIDE ===');
    lines.push(`Industry: ${config.industry}`);
    lines.push(`Project Type: ${config.projectType}`);
    lines.push(`Scale: ${config.scale}`);
    lines.push('');

    lines.push('RECOMMENDED TEMPLATES');
    lines.push('─'.repeat(50));
    if (baseTemplate) {
      lines.push(`Base: ${baseTemplate.name}`);
      lines.push(`  Description: ${baseTemplate.description}`);
    }
    complementaryTemplates.forEach((t, idx) => {
      lines.push(`${idx + 1}. ${t.name}`);
      lines.push(`   Description: ${t.description}`);
    });
    lines.push('');

    lines.push('RECOMMENDED PRESETS');
    lines.push('─'.repeat(50));
    presets.forEach((p) => {
      lines.push(`[${p.category.toUpperCase()}] ${p.name}`);
      lines.push(`  Description: ${p.description}`);
    });
    lines.push('');

    lines.push('QUICKSTART STEPS');
    lines.push('─'.repeat(50));
    lines.push('1. Use the base template as foundation');
    lines.push('2. Add complementary templates for additional features');
    lines.push('3. Customize with provided presets');
    lines.push('4. Refine based on specific requirements');
    lines.push('5. Validate and publish');
    lines.push('');

    lines.push('NEXT STEPS');
    lines.push('─'.repeat(50));
    lines.push('- Review and customize the generated PRD');
    lines.push('- Add project-specific details');
    lines.push('- Define detailed acceptance criteria');
    lines.push('- Set up team review and approval workflow');

    return lines.join('\n');
  }

  /**
   * Get quickstart checklist
   */
  getQuickstartChecklist(_config: QuickstartConfig): Array<{
    phase: string;
    tasks: string[];
  }> {
    return [
      {
        phase: 'Foundation',
        tasks: [
          '✓ Select industry template',
          '✓ Choose appropriate scale settings',
          '✓ Review base PRD structure',
        ],
      },
      {
        phase: 'Customization',
        tasks: [
          '✓ Add feature presets',
          '✓ Configure data models',
          '✓ Define workflows',
          '✓ Set non-functional requirements',
        ],
      },
      {
        phase: 'Refinement',
        tasks: [
          '✓ Add detailed descriptions',
          '✓ Define user stories',
          '✓ Create acceptance criteria',
          '✓ Identify risks and mitigations',
        ],
      },
      {
        phase: 'Validation',
        tasks: [
          '✓ Validate PRD completeness',
          '✓ Check SDD compliance',
          '✓ Score quality metrics',
          '✓ Team review',
        ],
      },
      {
        phase: 'Launch',
        tasks: [
          '✓ Get stakeholder approval',
          '✓ Publish final version',
          '✓ Share with team',
          '✓ Create project tracking',
        ],
      },
    ];
  }

  /**
   * Estimate PRD complexity
   */
  estimateComplexity(config: QuickstartConfig): {
    complexity: 'low' | 'medium' | 'high';
    estimatedTime: string;
    recommendation: string;
  } {
    let score = 0;

    // Scale impact
    if (config.scale === 'enterprise') score += 3;
    else if (config.scale === 'smb') score += 2;
    else score += 1;

    // Feature count impact
    score += Math.floor(config.features.length / 2);

    // Project type impact
    if (config.projectType === 'web') score += 1;
    else if (config.projectType === 'mobile') score += 2;
    else if (config.projectType === 'api') score += 1;

    let complexity: 'low' | 'medium' | 'high';
    let estimatedTime: string;
    let recommendation: string;

    if (score <= 2) {
      complexity = 'low';
      estimatedTime = '1-2 days';
      recommendation =
        'Good for MVPs. Focus on core features and basic NFR';
    } else if (score <= 5) {
      complexity = 'medium';
      estimatedTime = '3-5 days';
      recommendation = 'Balanced scope. Plan for thorough testing and review';
    } else {
      complexity = 'high';
      estimatedTime = '1-2 weeks';
      recommendation = 'Complex system. Plan for extensive planning, review, and validation';
    }

    return { complexity, estimatedTime, recommendation };
  }
}

// Singleton instance
export const quickstartGuide = new QuickstartGuide();
