import logger from '../../utils/logger';

/**
 * Prompt Context Interface
 */
export interface PromptContext {
  [key: string]: any;
}

/**
 * Prompt Template Interface
 */
export interface PromptTemplate {
  name: string;
  description?: string;
  systemPrompt: string;
  userPromptTemplate: string;
  requiredVariables: string[];
  optionalVariables?: string[];
  outputFormat?: string;
  examples?: any[];
}

/**
 * Prompt Builder Service
 * Handles prompt template rendering and variable substitution
 */
export class PromptBuilder {
  /**
   * Build a prompt from template and context
   */
  static build(template: PromptTemplate, context: PromptContext): string {
    logger.debug(`Building prompt: ${template.name}`, { context });

    // Validate required variables
    this.validateContext(template, context);

    // Replace variables in template
    let prompt = template.userPromptTemplate;

    // Replace all variables {{variable}}
    prompt = prompt.replace(/\{\{(\w+)\}\}/g, (match, variable) => {
      if (context.hasOwnProperty(variable)) {
        return String(context[variable]);
      }
      logger.warn(`Variable ${variable} not found in context for template ${template.name}`);
      return match; // Keep placeholder if variable not found
    });

    return prompt;
  }

  /**
   * Build system prompt from template
   */
  static buildSystemPrompt(template: PromptTemplate, context?: PromptContext): string {
    let systemPrompt = template.systemPrompt;

    if (context) {
      systemPrompt = systemPrompt.replace(/\{\{(\w+)\}\}/g, (match, variable) => {
        if (context.hasOwnProperty(variable)) {
          return String(context[variable]);
        }
        return match;
      });
    }

    return systemPrompt;
  }

  /**
   * Validate that all required variables are present in context
   */
  private static validateContext(template: PromptTemplate, context: PromptContext): void {
    const missing = template.requiredVariables.filter(
      (variable) => !context.hasOwnProperty(variable)
    );

    if (missing.length > 0) {
      throw new Error(
        `Missing required variables for prompt ${template.name}: ${missing.join(', ')}`
      );
    }
  }

  /**
   * Extract variables from a template string
   */
  static extractVariables(templateString: string): string[] {
    const matches = templateString.matchAll(/\{\{(\w+)\}\}/g);
    return Array.from(matches, (m) => m[1]);
  }

  /**
   * Check if template has all required variables in context
   */
  static canBuild(template: PromptTemplate, context: PromptContext): boolean {
    try {
      this.validateContext(template, context);
      return true;
    } catch {
      return false;
    }
  }
}
