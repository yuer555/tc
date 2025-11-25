import axios from 'axios';
import config from '../config';
import logger from '../utils/logger';
import { AIProviderFactory } from './ai/AIProviderFactory';
import { AIMessage } from './ai/IAIProvider';
import { PromptBuilder, PromptContext } from './prompt/PromptBuilder';
import {
  techDesignTemplate,
  taskBreakdownTemplate,
  testCaseTemplate,
  codeGenTemplate,
} from './prompt/templates';
import { AIModelType } from '../types';
import { PRDGenerator } from './prd/PRDGenerator';
import { PRDValidator } from './prd/PRDValidator';
import { SDDSpecGenerator } from './prd/SDDSpecGenerator';
import { SDDFormalSpecifier } from './prd/SDDFormalSpecifier';
import { conversationManager, ConversationSession } from './prd/ConversationManager';
import { iterativeRefinement } from './prd/IterativeRefinement';
import { templateLibrary, PRDTemplate } from './prd/TemplateLibrary';
import { presetManager, PresetItem } from './prd/PresetManager';
import { quickstartGuide } from './prd/QuickstartGuide';
import { reviewManager, Reviewer } from './prd/ReviewManager';
import { commentSystem, CommentLocation } from './prd/CommentSystem';
import { versionHistory } from './prd/VersionHistory';
import { approvalWorkflow, Approver } from './prd/ApprovalWorkflow';
import { teamPermissions } from './prd/TeamPermissions';

/**
 * AI Service
 * High-level service for AI-powered generation
 */
export class AIService {
  private backendUrl = config.backendApi.baseUrl;
  private prdGenerator: PRDGenerator;
  private prdValidator: PRDValidator;
  private sddSpecGenerator: SDDSpecGenerator;
  private sddFormalSpecifier: SDDFormalSpecifier;

  constructor() {
    this.prdGenerator = new PRDGenerator();
    this.prdValidator = new PRDValidator();
    this.sddSpecGenerator = new SDDSpecGenerator();
    this.sddFormalSpecifier = new SDDFormalSpecifier();
  }

  /**
   * Generate PRD from Idea with AI
   * Enhanced version using PRDGenerator
   */
  async generatePRD(params: {
    ideaId: number;
    projectId: number;
    modelType?: 'claude-3-5-sonnet' | 'claude-sonnet-4-5';
    sddLevel?: 'basic' | 'standard' | 'strict';
    language?: 'zh' | 'en';
    detailLevel?: number;
  }): Promise<any> {
    try {
      logger.info('Generating PRD with AI', params);

      // Fetch idea and project from backend
      const [ideaRes, projectRes] = await Promise.all([
        axios.get(`${this.backendUrl}/ideas/${params.ideaId}`),
        axios.get(`${this.backendUrl}/projects/${params.projectId}`),
      ]);

      const idea = ideaRes.data.data;
      const project = projectRes.data.data;

      // Use PRDGenerator for generation
      const prdGenResult = await this.prdGenerator.generatePRD({
        ideaId: params.ideaId,
        ideaTitle: idea.title,
        ideaDescription: idea.description,
        projectId: params.projectId,
        projectName: project.name,
        projectDescription: project.description || '',
        techStack: project.techStack || 'Not specified',
        sddLevel: params.sddLevel || 'standard',
        language: params.language || 'zh',
        detailLevel: params.detailLevel || 7,
        maxTokens: params.sddLevel === 'strict' ? 25000 : 20000,
      });

      // Validate PRD structure
      const validationResult = this.prdValidator.validateStructure(
        prdGenResult.prdContent
      );
      logger.info('PRD validation completed', {
        taskId: prdGenResult.taskId,
        isValid: validationResult.valid,
        errors: validationResult.errors.length,
      });

      // Extract SDD specs
      const sddSpecs = this.sddSpecGenerator.extractSDDFromPRD(
        prdGenResult.prdContent
      );
      const sddCoverage = this.sddSpecGenerator.calculateSDDCoverage(
        prdGenResult.prdContent
      );

      // Score quality
      const qualityScore = this.prdValidator.scoreQuality(
        prdGenResult.prdContent
      );

      // Save PRD to backend
      const prdData = {
        projectId: params.projectId,
        ideaId: params.ideaId,
        title: prdGenResult.prdContent.title || `PRD for ${project.name}`,
        contentJson: JSON.stringify(prdGenResult.prdContent),
        sddFormalSpec: JSON.stringify(sddSpecs.features),
        aiModelId: 1,
        generatedBy: 'ai',
        version: '1.0.0',
        createdBy: 1,
      };

      const savedPrd = await axios.post(`${this.backendUrl}/prds`, prdData);

      // Extract only serializable data from the response
      const prdResponseData = savedPrd.data?.data;
      const cleanPrdData = prdResponseData ? {
        id: prdResponseData.id,
        projectId: prdResponseData.projectId,
        title: prdResponseData.title,
        contentJson: prdResponseData.contentJson,
        status: prdResponseData.status,
        createdAt: prdResponseData.createdAt,
        updatedAt: prdResponseData.updatedAt,
      } : null;

      return {
        prd: cleanPrdData,
        taskId: prdGenResult.taskId,
        prdContent: prdGenResult.prdContent,
        aiResponse: {
          model: prdGenResult.model,
          tokensUsed: {
            prompt: prdGenResult.tokensUsed.prompt,
            completion: prdGenResult.tokensUsed.completion,
            total: prdGenResult.tokensUsed.total,
          },
          cost: prdGenResult.cost,
          generationTime: prdGenResult.generationTime,
        },
        validation: {
          valid: validationResult.valid,
          errors: validationResult.errors || [],
        },
        sddCoverage: {
          overall: sddCoverage?.overall || 0,
          byFeature: sddCoverage?.byFeature || [],
          issues: sddCoverage?.issues || [],
        },
        qualityScore: {
          overall: qualityScore?.overall || 0,
          completeness: qualityScore?.completeness || 0,
          consistency: qualityScore?.consistency || 0,
          readability: qualityScore?.readability || 0,
        },
      };
    } catch (error) {
      logger.error('Error generating PRD:', error);
      throw error;
    }
  }

  /**
   * Generate PRD with streaming
   * Enhanced version using PRDGenerator streaming
   */
  async *generatePRDStream(params: {
    ideaId: number;
    projectId: number;
    modelType?: 'claude-3-5-sonnet' | 'claude-sonnet-4-5';
    sddLevel?: 'basic' | 'standard' | 'strict';
    language?: 'zh' | 'en';
    detailLevel?: number;
  }): AsyncGenerator<any, void, unknown> {
    try {
      logger.info('Generating PRD (streaming)', params);

      // Fetch idea and project
      const [ideaRes, projectRes] = await Promise.all([
        axios.get(`${this.backendUrl}/ideas/${params.ideaId}`),
        axios.get(`${this.backendUrl}/projects/${params.projectId}`),
      ]);

      const idea = ideaRes.data.data;
      const project = projectRes.data.data;

      // Stream using PRDGenerator
      for await (const chunk of this.prdGenerator.generatePRDStream({
        ideaId: params.ideaId,
        ideaTitle: idea.title,
        ideaDescription: idea.description,
        projectId: params.projectId,
        projectName: project.name,
        projectDescription: project.description || '',
        techStack: project.techStack || 'Not specified',
        sddLevel: params.sddLevel || 'standard',
        language: params.language || 'zh',
        detailLevel: params.detailLevel || 7,
        maxTokens: params.sddLevel === 'strict' ? 25000 : 20000,
      })) {
        // Stream progress updates
        yield {
          type: 'progress',
          phase: chunk.phase,
          progress: chunk.progress,
          isComplete: chunk.isComplete,
          content: chunk.content,
        };

        // When generation completes, save to backend
        if (chunk.isComplete && chunk.content) {
          try {
            const prdContent: Record<string, any> = JSON.parse(chunk.content);

            // Validate and score
            const validationResult = this.prdValidator.validateStructure(
              prdContent
            );
            const sddSpecs = this.sddSpecGenerator.extractSDDFromPRD(
              prdContent
            );
            const sddCoverage = this.sddSpecGenerator.calculateSDDCoverage(
              prdContent
            );
            const qualityScore = this.prdValidator.scoreQuality(prdContent);

            // Save PRD to backend
            const prdData = {
              projectId: params.projectId,
              title: prdContent.title || `PRD for ${project.name}`,
              contentJson: JSON.stringify(prdContent),
              sddFormalSpec: JSON.stringify(sddSpecs.features),
              aiModelId: 1,
              generatedBy: 'ai',
            };

            const savedPrd = await axios.post(`${this.backendUrl}/prds`, prdData);

            yield {
              type: 'saved',
              prd: savedPrd.data.data,
              aiResponse: {
                tokensUsed: chunk.tokensUsed,
                generationTime: chunk.generationTime,
                cost: chunk.cost,
                model: 'claude',
              },
              validation: validationResult,
              sddCoverage,
              qualityScore,
            };
          } catch (saveError) {
            logger.error('Error saving PRD:', saveError);
            yield {
              type: 'error',
              error: 'Failed to save PRD',
              details: saveError instanceof Error ? saveError.message : String(saveError),
            };
          }
        }
      }
    } catch (error) {
      logger.error('Error in streaming PRD generation:', error);
      throw error;
    }
  }

  /**
   * Generate Technical Design from PRD
   */
  async generateTechDesign(params: {
    prdId: number;
    projectId: number;
    modelType?: AIModelType;
  }): Promise<any> {
    try {
      logger.info('Generating Tech Design', params);

      // Fetch PRD and project
      const [prdRes, projectRes] = await Promise.all([
        axios.get(`${this.backendUrl}/prds/${params.prdId}`),
        axios.get(`${this.backendUrl}/projects/${params.projectId}`),
      ]);

      const prd = prdRes.data.data;
      const project = projectRes.data.data;

      // Build prompt context
      const context: PromptContext = {
        projectName: project.name,
        techStack: project.techStack || 'Not specified',
        prdContent: prd.contentJson,
        sddLevel: project.sddLevel || 'standard',
      };

      // Build prompts
      const systemPrompt = PromptBuilder.buildSystemPrompt(techDesignTemplate);
      const userPrompt = PromptBuilder.build(techDesignTemplate, context);

      // Get AI provider and generate
      const provider = AIProviderFactory.getProvider(params.modelType);
      const messages: AIMessage[] = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ];

      const response = await provider.complete({
        messages,
        temperature: 0.7,
        maxTokens: 4096,
      });

      logger.info('Tech Design generated', {
        tokensUsed: response.tokensUsed.total,
      });

      // Parse and save
      const jsonMatch = response.content.match(/```json\n([\s\S]*?)\n```/);
      const jsonString = jsonMatch ? jsonMatch[1] : response.content;
      const designContent = JSON.parse(jsonString);

      const designData = {
        projectId: params.projectId,
        prdId: params.prdId,
        title: designContent.title || `Tech Design for ${project.name}`,
        architecture: JSON.stringify(designContent.architecture),
        apiDesign: JSON.stringify(designContent.apiDesign),
        dataModel: JSON.stringify(designContent.databaseDesign),
        sddDesignSpec: JSON.stringify(designContent.apiDesign?.endpoints?.map((e: any) => e.sddSpec) || []),
        aiModelId: 1,
        generatedBy: 'ai',
      };

      const savedDesign = await axios.post(`${this.backendUrl}/tech-designs`, designData);

      return {
        techDesign: savedDesign.data.data,
        aiResponse: {
          model: response.model,
          tokensUsed: response.tokensUsed,
        },
      };
    } catch (error) {
      logger.error('Error generating Tech Design:', error);
      throw error;
    }
  }

  /**
   * Generate tasks from Tech Design
   */
  async generateTasks(params: {
    techDesignId: number;
    projectId: number;
    teamSize?: number;
    modelType?: AIModelType;
  }): Promise<any> {
    try {
      logger.info('Generating Tasks', params);

      // Fetch tech design and project
      const [designRes, projectRes] = await Promise.all([
        axios.get(`${this.backendUrl}/tech-designs/${params.techDesignId}`),
        axios.get(`${this.backendUrl}/projects/${params.projectId}`),
      ]);

      const design = designRes.data.data;
      const project = projectRes.data.data;

      // Build context
      const context: PromptContext = {
        projectName: project.name,
        techDesignContent: JSON.stringify({
          architecture: design.architecture,
          apiDesign: design.apiDesign,
          dataModel: design.dataModel,
        }),
        teamSize: params.teamSize || 3,
        sddLevel: project.sddLevel || 'standard',
      };

      // Build prompts
      const systemPrompt = PromptBuilder.buildSystemPrompt(taskBreakdownTemplate);
      const userPrompt = PromptBuilder.build(taskBreakdownTemplate, context);

      // Generate
      const provider = AIProviderFactory.getProvider(params.modelType);
      const messages: AIMessage[] = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ];

      const response = await provider.complete({
        messages,
        temperature: 0.7,
        maxTokens: 4096,
      });

      logger.info('Tasks generated', { tokensUsed: response.tokensUsed.total });

      // Parse tasks
      const jsonMatch = response.content.match(/```json\n([\s\S]*?)\n```/);
      const jsonString = jsonMatch ? jsonMatch[1] : response.content;
      const tasksData = JSON.parse(jsonString);

      // Save tasks to backend (would need task API endpoint)
      // For now, return the generated tasks
      return {
        tasks: tasksData.tasks,
        summary: tasksData.summary,
        milestones: tasksData.milestones,
        aiResponse: {
          model: response.model,
          tokensUsed: response.tokensUsed,
        },
      };
    } catch (error) {
      logger.error('Error generating tasks:', error);
      throw error;
    }
  }

  /**
   * Generate Test Cases from PRD and Tech Design
   */
  async generateTestCases(params: {
    prdId: number;
    techDesignId: number;
    projectId: number;
    modelType?: AIModelType;
  }): Promise<any> {
    try {
      logger.info('Generating Test Cases', params);

      // Fetch PRD, tech design, and project
      const [prdRes, designRes, projectRes] = await Promise.all([
        axios.get(`${this.backendUrl}/prds/${params.prdId}`),
        axios.get(`${this.backendUrl}/tech-designs/${params.techDesignId}`),
        axios.get(`${this.backendUrl}/projects/${params.projectId}`),
      ]);

      const prd = prdRes.data.data;
      const design = designRes.data.data;
      const project = projectRes.data.data;

      // Build context
      const context: PromptContext = {
        projectName: project.name,
        prdTitle: prd.title,
        prdContent: prd.contentJson,
        techDesign: JSON.stringify({
          architecture: design.architecture,
          apiDesign: design.apiDesign,
        }),
        sddSpec: prd.sddFormalSpec || '{}',
        sddLevel: project.sddLevel || 'standard',
      };

      // Build prompts
      const systemPrompt = PromptBuilder.buildSystemPrompt(testCaseTemplate);
      const userPrompt = PromptBuilder.build(testCaseTemplate, context);

      // Generate
      const provider = AIProviderFactory.getProvider(params.modelType);
      const messages: AIMessage[] = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ];

      const response = await provider.complete({
        messages,
        temperature: 0.7,
        maxTokens: 4096,
      });

      logger.info('Test Cases generated', {
        tokensUsed: response.tokensUsed.total,
      });

      // Parse test cases
      const jsonMatch = response.content.match(/```json\n([\s\S]*?)\n```/);
      const jsonString = jsonMatch ? jsonMatch[1] : response.content;
      const testSuite = JSON.parse(jsonString);

      return {
        testSuite: testSuite.testSuite,
        aiResponse: {
          model: response.model,
          tokensUsed: response.tokensUsed,
        },
      };
    } catch (error) {
      logger.error('Error generating test cases:', error);
      throw error;
    }
  }

  /**
   * Generate Code from Task
   */
  async generateCode(params: {
    taskId: number;
    techDesignId: number;
    projectId: number;
    modelType?: AIModelType;
  }): Promise<any> {
    try {
      logger.info('Generating Code', params);

      // Fetch task, tech design, and project
      const [taskRes, designRes, projectRes] = await Promise.all([
        axios.get(`${this.backendUrl}/tasks/${params.taskId}`),
        axios.get(`${this.backendUrl}/tech-designs/${params.techDesignId}`),
        axios.get(`${this.backendUrl}/projects/${params.projectId}`),
      ]);

      const task = taskRes.data.data;
      const design = designRes.data.data;
      const project = projectRes.data.data;

      // Build context
      const context: PromptContext = {
        projectName: project.name,
        techStack: project.techStack || 'Not specified',
        sddLevel: project.sddLevel || 'standard',
        taskTitle: task.title,
        taskDescription: task.description || '',
        taskType: task.taskType || 'development',
        priority: task.priority || 'medium',
        techDesign: JSON.stringify({
          architecture: design.architecture,
          apiDesign: design.apiDesign,
        }),
        sddSpec: task.sddTestSpec || design.sddFormalSpec || '{}',
        apiDesign: design.apiDesign || '{}',
        databaseDesign: design.databaseDesign || '{}',
      };

      // Build prompts
      const systemPrompt = PromptBuilder.buildSystemPrompt(codeGenTemplate);
      const userPrompt = PromptBuilder.build(codeGenTemplate, context);

      // Generate
      const provider = AIProviderFactory.getProvider(params.modelType);
      const messages: AIMessage[] = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ];

      const response = await provider.complete({
        messages,
        temperature: 0.7,
        maxTokens: 8192, // More tokens for code generation
      });

      logger.info('Code generated', {
        tokensUsed: response.tokensUsed.total,
      });

      // Parse code generation
      const jsonMatch = response.content.match(/```json\n([\s\S]*?)\n```/);
      const jsonString = jsonMatch ? jsonMatch[1] : response.content;
      const codeGen = JSON.parse(jsonString);

      return {
        codeGeneration: codeGen.codeGeneration,
        aiResponse: {
          model: response.model,
          tokensUsed: response.tokensUsed,
        },
      };
    } catch (error) {
      logger.error('Error generating code:', error);
      throw error;
    }
  }

  /**
   * Validate PRD structure and SDD compliance
   */
  async validatePRD(params: {
    prdId: number;
    sddLevel?: 'basic' | 'standard' | 'strict';
  }): Promise<any> {
    try {
      logger.info('Validating PRD', { prdId: params.prdId });

      // Fetch PRD from backend
      const prdRes = await axios.get(`${this.backendUrl}/prds/${params.prdId}`);
      const prd = prdRes.data.data;

      // Parse PRD content
      const prdContent = JSON.parse(prd.contentJson);

      // Validate structure
      const structureValidation = this.prdValidator.validateStructure(
        prdContent
      );

      // Validate SDD compliance
      const sddCompliance = this.prdValidator.validateSDDCompliance(
        prdContent,
        params.sddLevel || 'standard'
      );

      // Score quality
      const qualityScore = this.prdValidator.scoreQuality(prdContent);

      logger.info('PRD validation completed', {
        prdId: params.prdId,
        isStructureValid: structureValidation.valid,
        sddCompliant: sddCompliance.passed,
        qualityScore: qualityScore.overall,
      });

      return {
        structureValidation,
        sddCompliance,
        qualityScore,
      };
    } catch (error) {
      logger.error('Error validating PRD:', error);
      throw error;
    }
  }

  /**
   * Extract and analyze SDD specifications from PRD
   */
  async analyzeSDDSpecs(params: {
    prdId: number;
  }): Promise<any> {
    try {
      logger.info('Analyzing SDD specs', { prdId: params.prdId });

      // Fetch PRD from backend
      const prdRes = await axios.get(`${this.backendUrl}/prds/${params.prdId}`);
      const prd = prdRes.data.data;

      // Parse PRD content
      const prdContent = JSON.parse(prd.contentJson);

      // Extract SDD specifications
      const sddSpecs = this.sddSpecGenerator.extractSDDFromPRD(prdContent);

      // Validate consistency
      const consistencyChecks = {
        features: sddSpecs.features.map((f) =>
          this.sddSpecGenerator.validateSDDConsistency(f.sddSpec)
        ),
        dataModel: this.sddSpecGenerator.validateSDDConsistency(
          sddSpecs.dataModel
        ),
      };

      // Calculate coverage
      const coverage = this.sddSpecGenerator.calculateSDDCoverage(prdContent);

      // Generate test cases for each feature
      const testCases = sddSpecs.features.map((f) => ({
        featureId: f.id,
        featureName: f.name,
        testCases: this.sddSpecGenerator.generateTestCases(f.sddSpec),
      }));

      logger.info('SDD analysis completed', {
        prdId: params.prdId,
        featureCount: sddSpecs.features.length,
        overallCoverage: coverage.overall,
      });

      return {
        sddSpecs,
        consistencyChecks,
        coverage,
        testCases,
      };
    } catch (error) {
      logger.error('Error analyzing SDD specs:', error);
      throw error;
    }
  }

  /**
   * Score PRD quality across multiple dimensions
   */
  async scorePRDQuality(params: {
    prdId: number;
  }): Promise<any> {
    try {
      logger.info('Scoring PRD quality', { prdId: params.prdId });

      // Fetch PRD from backend
      const prdRes = await axios.get(`${this.backendUrl}/prds/${params.prdId}`);
      const prd = prdRes.data.data;

      // Parse PRD content
      const prdContent = JSON.parse(prd.contentJson);

      // Score quality
      const qualityScore = this.prdValidator.scoreQuality(prdContent);

      logger.info('PRD quality score calculated', {
        prdId: params.prdId,
        overallScore: qualityScore.overall,
      });

      return qualityScore;
    } catch (error) {
      logger.error('Error scoring PRD quality:', error);
      throw error;
    }
  }

  /**
   * Generate formal SDD specifications for strict level
   */
  async generateFormalSDDSpecification(params: {
    prdId: number;
    sddLevel?: 'basic' | 'standard' | 'strict';
  }): Promise<any> {
    try {
      logger.info('Generating formal SDD specification', {
        prdId: params.prdId,
        sddLevel: params.sddLevel || 'strict',
      });

      // Fetch PRD from backend
      const prdRes = await axios.get(`${this.backendUrl}/prds/${params.prdId}`);
      const prd = prdRes.data.data;

      // Parse PRD content
      const prdContent = JSON.parse(prd.contentJson);

      // Extract SDD specs
      const sddSpecs = this.sddSpecGenerator.extractSDDFromPRD(prdContent);

      // Generate formal specifications for each feature
      const formalSpecs = sddSpecs.features.map((feature) => {
        const formalSpec = this.sddFormalSpecifier.generateFormalSpec(
          feature,
          params.sddLevel || 'strict'
        );

        // Verify consistency
        const consistency = this.sddFormalSpecifier.verifyConsistency(
          formalSpec.formalSpec
        );

        return {
          featureId: feature.id,
          featureName: feature.name,
          ...formalSpec,
          consistency,
        };
      });

      // Generate dependency graph
      const dependencyGraph = this.sddFormalSpecifier.generateDependencyGraph(
        sddSpecs.features
      );

      logger.info('Formal SDD specification generated', {
        prdId: params.prdId,
        featureCount: formalSpecs.length,
      });

      return {
        formalSpecifications: formalSpecs,
        dependencyGraph,
        sddCoverage: this.sddSpecGenerator.calculateSDDCoverage(prdContent),
      };
    } catch (error) {
      logger.error('Error generating formal SDD specification:', error);
      throw error;
    }
  }

  /**
   * Verify SDD specification compliance for strict level
   */
  async verifySSDCompliance(params: {
    prdId: number;
    sddLevel?: 'basic' | 'standard' | 'strict';
  }): Promise<any> {
    try {
      logger.info('Verifying SDD compliance', { prdId: params.prdId });

      // Fetch PRD from backend
      const prdRes = await axios.get(`${this.backendUrl}/prds/${params.prdId}`);
      const prd = prdRes.data.data;

      // Parse PRD content
      const prdContent = JSON.parse(prd.contentJson);

      // Validate SDD compliance
      const sddCompliance = this.prdValidator.validateSDDCompliance(
        prdContent,
        params.sddLevel || 'strict'
      );

      // Extract and verify formal specs if strict level
      let formalVerification = null;
      if (params.sddLevel === 'strict' || !params.sddLevel) {
        const sddSpecs = this.sddSpecGenerator.extractSDDFromPRD(prdContent);
        const verificationResults = sddSpecs.features.map((feature) => {
          const formalSpec = this.sddFormalSpecifier.generateFormalSpec(
            feature,
            'strict'
          );
          return {
            featureId: feature.id,
            consistency: this.sddFormalSpecifier.verifyConsistency(
              formalSpec.formalSpec
            ),
          };
        });

        formalVerification = {
          results: verificationResults,
          allConsistent: verificationResults.every((r) => r.consistency.consistent),
        };
      }

      logger.info('SDD compliance verification completed', {
        prdId: params.prdId,
        compliant: sddCompliance.passed,
      });

      return {
        sddCompliance,
        formalVerification,
      };
    } catch (error) {
      logger.error('Error verifying SDD compliance:', error);
      throw error;
    }
  }

  /**
   * Start multi-round dialogue session for PRD refinement
   */
  startRefinementSession(params: {
    prdId: number;
    projectId: number;
  }): ConversationSession {
    try {
      logger.info('Starting refinement session', params);

      const session = conversationManager.createSession(
        params.prdId,
        params.projectId
      );

      return session;
    } catch (error) {
      logger.error('Error starting refinement session:', error);
      throw error;
    }
  }

  /**
   * Add message to refinement conversation
   */
  async refineWithFeedback(params: {
    sessionId: string;
    userFeedback: string;
    focusAreas?: string[];
    modelType?: 'claude-3-5-sonnet' | 'claude-sonnet-4-5';
  }): Promise<any> {
    try {
      logger.info('Processing refinement feedback', {
        sessionId: params.sessionId,
        feedbackLength: params.userFeedback.length,
      });

      // Get session and PRD
      const session = conversationManager.getSession(params.sessionId);
      if (!session) {
        throw new Error(`Session not found: ${params.sessionId}`);
      }

      // Fetch current PRD
      const prdRes = await axios.get(`${this.backendUrl}/prds/${session.prdId}`);
      const prd = prdRes.data.data;
      const currentPRDContent = JSON.parse(prd.contentJson);

      // Generate changes
      const proposedChanges = iterativeRefinement.generateChanges(
        currentPRDContent,
        params.userFeedback,
        params.focusAreas
      );

      // Add user message to conversation
      const refinementInstructions =
        conversationManager.extractRefinementInstructions(params.userFeedback);
      conversationManager.addMessage(params.sessionId, {
        role: 'user',
        content: params.userFeedback,
        type: 'refinement',
        metadata: {
          focusArea: params.focusAreas?.[0] || refinementInstructions.focusAreas[0],
          affectedFeatures: refinementInstructions.focusAreas,
        },
      });

      // Build refinement prompt from conversation context
      const { systemPrompt, userPrompt } =
        conversationManager.buildRefinementPrompt(
          params.sessionId,
          params.userFeedback
        );

      // Get AI provider and refine
      const provider = AIProviderFactory.getProvider(
        params.modelType as AIModelType
      );

      const response = await provider.complete({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.6, // Lower temperature for more consistent refinements
        maxTokens: 8192,
      });

      // Parse refined PRD
      let refinedPRDContent: Record<string, any>;
      try {
        const jsonMatch = response.content.match(/```json\n([\s\S]*?)\n```/);
        const jsonStr = jsonMatch ? jsonMatch[1] : response.content;
        refinedPRDContent = JSON.parse(jsonStr);
      } catch (parseError) {
        logger.warn('Failed to parse refined PRD JSON', { sessionId: params.sessionId });
        refinedPRDContent = currentPRDContent; // Fallback to current
      }

      // Apply refinement
      const refinementResult = iterativeRefinement.applyRefinement(
        session.prdId,
        currentPRDContent,
        refinedPRDContent,
        proposedChanges
      );

      // Add assistant message to conversation
      conversationManager.addMessage(params.sessionId, {
        role: 'assistant',
        content: `Refinement applied: ${refinementResult.changes.length} changes made`,
        type: 'refinement',
      });

      // Save refined PRD to backend
      const refinedPrdData = {
        ...prd,
        contentJson: JSON.stringify(refinedPRDContent),
        updatedAt: new Date().toISOString(),
      };

      await axios.put(
        `${this.backendUrl}/prds/${session.prdId}`,
        refinedPrdData
      );

      logger.info('Refinement completed successfully', {
        sessionId: params.sessionId,
        refinementId: refinementResult.refinementId,
        changesCount: refinementResult.changes.length,
      });

      return {
        refinementId: refinementResult.refinementId,
        changes: refinementResult.changes,
        impactAnalysis: refinementResult.impactAnalysis,
        suggestions: refinementResult.suggestions,
        refinedPRD: refinedPRDContent,
        aiResponse: {
          model: response.model,
          tokensUsed: response.tokensUsed,
        },
      };
    } catch (error) {
      logger.error('Error processing refinement feedback:', error);
      throw error;
    }
  }

  /**
   * Get refinement conversation history
   */
  getRefinementHistory(params: {
    sessionId: string;
    limit?: number;
  }): any {
    try {
      logger.info('Fetching refinement history', { sessionId: params.sessionId });

      const history = conversationManager.getHistory(
        params.sessionId,
        params.limit || 20
      );

      const context = conversationManager.getContext(params.sessionId);

      return {
        messages: history,
        context: {
          affectedAreas: Array.from(context.affectedAreas),
          refinementCount: context.refinementHistory.length,
        },
      };
    } catch (error) {
      logger.error('Error fetching refinement history:', error);
      throw error;
    }
  }

  /**
   * Get refinement summary for PRD
   */
  getRefinementSummary(params: {
    prdId: number;
  }): any {
    try {
      logger.info('Fetching refinement summary', { prdId: params.prdId });

      const summary = iterativeRefinement.getRefinementSummary(params.prdId);

      return {
        totalRefinements: summary.totalRefinements,
        totalChanges: summary.totalChanges,
        affectedFeatures: Array.from(summary.affectedFeatures),
        sddModifications: summary.sddModifications,
        breakingChanges: summary.breakingChanges,
      };
    } catch (error) {
      logger.error('Error fetching refinement summary:', error);
      throw error;
    }
  }

  /**
   * Complete refinement session
   */
  completeRefinementSession(params: {
    sessionId: string;
  }): any {
    try {
      logger.info('Completing refinement session', params);

      conversationManager.completeSession(params.sessionId);

      const session = conversationManager.getSession(params.sessionId);
      if (!session) {
        throw new Error(`Session not found: ${params.sessionId}`);
      }

      const stats = conversationManager.getSessionStats(params.sessionId);
      const transcript = conversationManager.exportConversation(
        params.sessionId
      );

      return {
        sessionId: params.sessionId,
        status: session.status,
        stats,
        transcriptPreview: transcript.substring(0, 500),
      };
    } catch (error) {
      logger.error('Error completing refinement session:', error);
      throw error;
    }
  }

  /**
   * Extract refinement instructions from user feedback
   */
  extractRefinementInstructions(userFeedback: string): any {
    const analysis = iterativeRefinement.analyzeFeedback(userFeedback);
    const instructions = conversationManager.extractRefinementInstructions(
      userFeedback
    );

    return {
      actions: analysis.actions,
      severity: analysis.severity,
      requiresValidation: analysis.requiresValidation,
      instructions: instructions.instructions,
      focusAreas: instructions.focusAreas,
      priority: instructions.priority,
    };
  }

  /**
   * Get available templates
   */
  getAvailableTemplates(params?: { category?: string; industry?: string }): any {
    try {
      let templates = templateLibrary.getAllTemplates();

      if (params?.category) {
        templates = templateLibrary.getTemplatesByCategory(
          params.category as any
        );
      } else if (params?.industry) {
        templates = templateLibrary.getTemplatesByIndustry(params.industry);
      }

      return {
        count: templates.length,
        templates: templates.map((t) => ({
          id: t.id,
          name: t.name,
          category: t.category,
          industry: t.industry,
          description: t.description,
          tags: t.tags,
        })),
      };
    } catch (error) {
      logger.error('Error fetching templates:', error);
      throw error;
    }
  }

  /**
   * Get template by ID
   */
  getTemplate(templateId: string): any {
    try {
      const template = templateLibrary.getTemplate(templateId);
      if (!template) {
        throw new Error(`Template not found: ${templateId}`);
      }

      return templateLibrary.getTemplateMetadata(templateId);
    } catch (error) {
      logger.error('Error fetching template:', error);
      throw error;
    }
  }

  /**
   * Get available presets
   */
  getAvailablePresets(params?: { category?: string; industry?: string }): any {
    try {
      let presets = presetManager.getAllPresets();

      if (params?.category) {
        presets = presetManager.getPresetsByCategory(params.category as any);
      } else if (params?.industry) {
        presets = presetManager.getPresetsByIndustry(params.industry);
      }

      return {
        count: presets.length,
        presets: presets.map((p) => ({
          id: p.id,
          category: p.category,
          name: p.name,
          description: p.description,
          tags: p.tags,
          complexity: p.metadata?.complexity,
          usageCount: p.metadata?.usageCount || 0,
        })),
      };
    } catch (error) {
      logger.error('Error fetching presets:', error);
      throw error;
    }
  }

  /**
   * Generate PRD from quickstart
   */
  generateFromQuickstart(params: {
    industry: string;
    projectType: 'web' | 'mobile' | 'desktop' | 'api';
    scale: 'startup' | 'smb' | 'enterprise';
    features: string[];
    customizations?: Record<string, any>;
  }): any {
    try {
      logger.info('Generating PRD from quickstart', params);

      const complexity = quickstartGuide.estimateComplexity(params);
      const prdStructure = quickstartGuide.generatePRDStructure(params);
      const guideDoc = quickstartGuide.generateGuideDocument(params);
      const checklist = quickstartGuide.getQuickstartChecklist(params);

      return {
        prdStructure,
        complexity,
        guide: guideDoc,
        checklist,
      };
    } catch (error) {
      logger.error('Error generating from quickstart:', error);
      throw error;
    }
  }

  /**
   * Get quickstart info
   */
  getQuickstartInfo(params: {
    industry?: string;
  }): any {
    try {
      const industries = quickstartGuide.getAvailableIndustries();
      let templates: PRDTemplate[] = [];
      let presets: PresetItem[] = [];

      if (params?.industry) {
        templates = quickstartGuide.getIndustryTemplates(params.industry);
        presets = presetManager.getPresetsByIndustry(params.industry);
      }

      return {
        industries,
        selectedIndustry: params?.industry,
        templates: templates.map((t) => ({
          id: t.id,
          name: t.name,
          description: t.description,
        })),
        presets: presets.map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
        })),
      };
    } catch (error) {
      logger.error('Error fetching quickstart info:', error);
      throw error;
    }
  }

  /**
   * Merge multiple templates
   */
  mergeTemplates(params: { templateIds: string[] }): any {
    try {
      logger.info('Merging templates', params);

      const merged = templateLibrary.mergeTemplates(params.templateIds);

      return {
        id: merged.id,
        name: merged.name,
        description: merged.description,
        content: merged.content,
        metadata: merged.metadata,
      };
    } catch (error) {
      logger.error('Error merging templates:', error);
      throw error;
    }
  }

  /**
   * Combine presets
   */
  combinePresets(params: { presetIds: string[] }): any {
    try {
      logger.info('Combining presets', params);

      const combined = presetManager.combinePresets(params.presetIds);

      return combined;
    } catch (error) {
      logger.error('Error combining presets:', error);
      throw error;
    }
  }

  /**
   * Create review round for PRD
   */
  async createReviewRound(params: {
    prdId: number;
    reviewers: Reviewer[];
    deadline?: Date;
  }): Promise<any> {
    try {
      logger.info('Creating review round', params);

      const round = reviewManager.createReviewRound({
        prdId: params.prdId,
        reviewers: params.reviewers,
        deadline: params.deadline,
      });

      return {
        roundId: round.roundId,
        status: round.status,
        reviewerCount: round.reviewers.length,
        createdAt: round.startedAt,
      };
    } catch (error) {
      logger.error('Error creating review round:', error);
      throw error;
    }
  }

  /**
   * Submit comment on PRD section
   */
  async submitComment(params: {
    prdId: number;
    location: CommentLocation;
    title: string;
    content: string;
    userId: number;
    username: string;
    priority?: 'low' | 'medium' | 'high' | 'critical';
  }): Promise<any> {
    try {
      logger.info('Submitting comment', { prdId: params.prdId, section: params.location.sectionId });

      const thread = commentSystem.createDiscussionThread({
        prdId: params.prdId,
        location: params.location,
        title: params.title,
        initialMessage: params.content,
        createdBy: params.userId,
        createdByName: params.username,
        priority: params.priority,
      });

      return {
        threadId: thread.threadId,
        status: thread.status,
        priority: thread.priority,
        createdAt: thread.createdAt,
      };
    } catch (error) {
      logger.error('Error submitting comment:', error);
      throw error;
    }
  }

  /**
   * Create version snapshot of PRD
   */
  async createVersion(params: {
    prdId: number;
    content: Record<string, any>;
    author: {
      userId: number;
      username: string;
      email: string;
    };
    message: string;
    tags?: string[];
  }): Promise<any> {
    try {
      logger.info('Creating version', { prdId: params.prdId });

      const version = versionHistory.createVersion({
        prdId: params.prdId,
        content: params.content,
        author: params.author,
        message: params.message,
        tags: params.tags,
      });

      return {
        versionId: version.versionId,
        versionNumber: version.versionNumber,
        author: version.author.username,
        createdAt: version.createdAt,
        tags: version.tags,
      };
    } catch (error) {
      logger.error('Error creating version:', error);
      throw error;
    }
  }

  /**
   * Submit PRD for approval
   */
  async submitForApproval(params: {
    prdId: number;
    projectId: number;
    approvalSteps: Array<{
      name: string;
      approvers: Approver[];
      requiredApprovals?: number;
    }>;
    initiator: {
      userId: number;
      username: string;
    };
    priority?: 'low' | 'normal' | 'high' | 'urgent';
  }): Promise<any> {
    try {
      logger.info('Submitting PRD for approval', { prdId: params.prdId });

      const workflow = approvalWorkflow.createWorkflow({
        prdId: params.prdId,
        projectId: params.projectId,
        steps: params.approvalSteps,
        initiator: params.initiator,
        priority: params.priority,
      });

      const submitted = approvalWorkflow.submitForApproval(workflow.workflowId);

      return {
        workflowId: workflow.workflowId,
        status: submitted?.status,
        currentStep: submitted?.steps[submitted.currentStep].name,
        totalSteps: workflow.steps.length,
        submittedAt: submitted?.submittedAt,
      };
    } catch (error) {
      logger.error('Error submitting for approval:', error);
      throw error;
    }
  }

  /**
   * Approve PRD step
   */
  async approveStep(params: {
    workflowId: string;
    approverId: number;
    approverName: string;
    comments?: string;
  }): Promise<any> {
    try {
      logger.info('Approving step', { workflowId: params.workflowId });

      const updated = approvalWorkflow.approveStep({
        workflowId: params.workflowId,
        approverId: params.approverId,
        approverName: params.approverName,
        comments: params.comments,
      });

      return {
        status: updated?.status,
        currentStep: updated?.currentStep,
        nextStepName: updated && updated.currentStep < updated.steps.length
          ? updated.steps[updated.currentStep].name
          : 'Approval Complete',
      };
    } catch (error) {
      logger.error('Error approving step:', error);
      throw error;
    }
  }

  /**
   * Get feedback summary for PRD
   */
  getFeedbackSummary(prdId: number): any {
    try {
      logger.debug('Getting feedback summary', { prdId });

      const summary = commentSystem.getFeedbackSummary(prdId);
      const reviewRounds = reviewManager.getPRDReviewRounds(prdId);
      const workflows = approvalWorkflow.getPRDWorkflows(prdId);

      return {
        comments: summary,
        reviews: {
          totalRounds: reviewRounds.length,
          inProgress: reviewRounds.filter((r: any) => r.status === 'in_progress').length,
          completed: reviewRounds.filter((r: any) => r.status === 'completed').length,
        },
        approvals: {
          totalWorkflows: workflows.length,
          inReview: workflows.filter((w: any) => w.status === 'in_review').length,
          approved: workflows.filter((w: any) => w.status === 'approved').length,
          rejected: workflows.filter((w: any) => w.status === 'rejected').length,
        },
      };
    } catch (error) {
      logger.error('Error getting feedback summary:', error);
      throw error;
    }
  }

  /**
   * Create project team
   */
  async createTeam(params: {
    projectId: number;
    name: string;
    lead: {
      userId: number;
      username: string;
      email: string;
      department: string;
      avatar?: string;
    };
  }): Promise<any> {
    try {
      logger.info('Creating team', { projectId: params.projectId });

      const team = teamPermissions.createTeam({
        projectId: params.projectId,
        name: params.name,
        lead: params.lead,
      });

      return {
        teamId: team.teamId,
        name: team.name,
        leadName: team.lead.username,
        memberCount: team.members.length,
        createdAt: team.createdAt,
      };
    } catch (error) {
      logger.error('Error creating team:', error);
      throw error;
    }
  }

  /**
   * Add team member
   */
  async addTeamMember(params: {
    projectId: number;
    userId: number;
    username: string;
    email: string;
    department: string;
    roles: string[];
  }): Promise<any> {
    try {
      logger.info('Adding team member', { projectId: params.projectId, username: params.username });

      const member = teamPermissions.addTeamMember({
        projectId: params.projectId,
        userId: params.userId,
        username: params.username,
        email: params.email,
        department: params.department,
        roles: params.roles,
      });

      return {
        memberId: member?.memberId,
        username: member?.username,
        roles: member?.roles.map((r: any) => r.name),
        joinedAt: member?.joinedAt,
      };
    } catch (error) {
      logger.error('Error adding team member:', error);
      throw error;
    }
  }

  /**
   * Check user permission
   */
  checkPermission(params: {
    projectId: number;
    userId: number;
    permission: string;
  }): any {
    try {
      logger.debug('Checking permission', { projectId: params.projectId, userId: params.userId });

      const check = teamPermissions.checkPermission({
        projectId: params.projectId,
        userId: params.userId,
        permission: params.permission as any,
      });

      return {
        hasPermission: check.hasPermission,
        reason: check.reason,
      };
    } catch (error) {
      logger.error('Error checking permission:', error);
      throw error;
    }
  }

  /**
   * Get team members by role
   */
  getTeamMembersForRole(params: {
    projectId: number;
    roleFilter?: 'reviewers' | 'approvers';
  }): any {
    try {
      logger.debug('Getting team members', params);

      let members;
      if (params.roleFilter === 'reviewers') {
        members = teamPermissions.getReviewers(params.projectId);
      } else if (params.roleFilter === 'approvers') {
        members = teamPermissions.getApprovers(params.projectId);
      } else {
        const team = teamPermissions.getTeam(params.projectId);
        members = team?.members || [];
      }

      return members.map((m: any) => ({
        userId: m.userId,
        username: m.username,
        email: m.email,
        department: m.department,
        roles: m.roles.map((r: any) => r.name),
      }));
    } catch (error) {
      logger.error('Error getting team members:', error);
      throw error;
    }
  }

  /**
   * Get version history
   */
  getVersionHistory(params: {
    prdId: number;
    limit?: number;
  }): any {
    try {
      logger.debug('Getting version history', { prdId: params.prdId });

      const versions = versionHistory.getPRDVersions(params.prdId, params.limit);

      return versions.map((v: any) => ({
        versionId: v.versionId,
        versionNumber: v.versionNumber,
        author: v.author.username,
        message: v.message,
        createdAt: v.createdAt,
        tags: v.tags,
        changeCount: v.changes.length,
      }));
    } catch (error) {
      logger.error('Error getting version history:', error);
      throw error;
    }
  }

  /**
   * Get approval status
   */
  getApprovalStatus(workflowId: string): any {
    try {
      logger.debug('Getting approval status', { workflowId });

      const workflow = approvalWorkflow.getWorkflow(workflowId);
      if (!workflow) return null;

      return {
        workflowId: workflow.workflowId,
        status: workflow.status,
        currentStep: workflow.currentStep + 1,
        totalSteps: workflow.steps.length,
        steps: workflow.steps.map((s: any) => ({
          name: s.name,
          status: s.status,
          approvals: s.currentApprovals,
          required: s.requiredApprovals,
        })),
        timeline: {
          submitted: workflow.submittedAt,
          completed: workflow.completedAt,
        },
      };
    } catch (error) {
      logger.error('Error getting approval status:', error);
      throw error;
    }
  }
}

export const aiService = new AIService();
