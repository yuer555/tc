/**
 * Common type definitions for the middleware
 */

// API Response types
export interface ApiResponse<T = any> {
  code: number;
  message: string;
  data?: T;
  timestamp: number;
}

// AI Model types
export enum AIModelType {
  CLAUDE = 'claude',
  OPENAI = 'openai',
  DEEPSEEK = 'deepseek',
  CUSTOM = 'custom'
}

export interface AIModelConfig {
  id: number;
  modelType: AIModelType;
  modelName: string;
  apiKey: string;
  apiUrl?: string;
  maxTokens: number;
  temperature: number;
  enabled: boolean;
}

export interface AIRequest {
  prompt: string;
  modelType?: AIModelType;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
  stream?: boolean;
}

export interface AIResponse {
  content: string;
  modelUsed: string;
  tokensUsed: number;
  finishReason: string;
}

// Project types
export interface Project {
  id: number;
  name: string;
  description?: string;
  techStack?: string;
  sddLevel: 'basic' | 'standard' | 'strict';
  status: 'planning' | 'developing' | 'testing' | 'delivered' | 'archived';
  createdAt: Date;
  updatedAt: Date;
}

export interface Idea {
  id: number;
  projectId: number;
  title: string;
  description?: string;
  source: 'manual' | 'ai_generated' | 'imported';
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
}

export interface PRD {
  id: number;
  projectId: number;
  title: string;
  contentJson: any;
  sddFormalSpec?: any;
  status: 'draft' | 'reviewing' | 'approved' | 'rejected';
  aiModelId?: number;
  generatedBy?: 'ai' | 'manual';
  createdAt: Date;
  updatedAt: Date;
}

// Prompt types
export interface PromptTemplate {
  name: string;
  description?: string;
  systemPrompt: string;
  userPromptTemplate: string;
  variables: string[];
}

export interface PromptContext {
  [key: string]: any;
}

// WebSocket types
export interface WSMessage {
  type: 'stream' | 'complete' | 'error';
  data: any;
  timestamp: number;
}

// Error types
export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public code?: string
  ) {
    super(message);
    this.name = 'AppError';
  }
}
