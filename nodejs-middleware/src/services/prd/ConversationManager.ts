import logger from '../../utils/logger';

/**
 * Conversation History Entry
 */
export interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  type: 'refinement' | 'validation' | 'question' | 'feedback';
  metadata?: {
    sddLevel?: string;
    focusArea?: string;
    affectedFeatures?: string[];
  };
}

/**
 * Conversation Session
 */
export interface ConversationSession {
  id: string;
  prdId: number;
  projectId: number;
  createdAt: number;
  lastActivity: number;
  messages: ConversationMessage[];
  status: 'active' | 'completed' | 'abandoned';
}

/**
 * Conversation Manager
 * Manages multi-round dialogue and conversation history
 */
export class ConversationManager {
  private sessions: Map<string, ConversationSession> = new Map();
  private MAX_HISTORY = 50;
  private SESSION_TIMEOUT = 24 * 60 * 60 * 1000; // 24 hours

  constructor() {
    this.startCleanupTimer();
  }

  /**
   * Create new conversation session
   */
  createSession(prdId: number, projectId: number): ConversationSession {
    const sessionId = this.generateSessionId();
    const now = Date.now();

    const session: ConversationSession = {
      id: sessionId,
      prdId,
      projectId,
      createdAt: now,
      lastActivity: now,
      messages: [],
      status: 'active',
    };

    this.sessions.set(sessionId, session);

    logger.info('Conversation session created', {
      sessionId,
      prdId,
      projectId,
    });

    return session;
  }

  /**
   * Add message to conversation
   */
  addMessage(
    sessionId: string,
    message: Omit<ConversationMessage, 'id' | 'timestamp'>
  ): ConversationMessage {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    const messageWithMeta: ConversationMessage = {
      ...message,
      id: this.generateMessageId(),
      timestamp: Date.now(),
    };

    session.messages.push(messageWithMeta);
    session.lastActivity = Date.now();

    // Keep only recent messages to avoid memory bloat
    if (session.messages.length > this.MAX_HISTORY) {
      session.messages = session.messages.slice(-this.MAX_HISTORY);
    }

    logger.debug('Message added to session', {
      sessionId,
      messageId: messageWithMeta.id,
      role: message.role,
      type: message.type,
    });

    return messageWithMeta;
  }

  /**
   * Get conversation session
   */
  getSession(sessionId: string): ConversationSession | undefined {
    return this.sessions.get(sessionId);
  }

  /**
   * Get conversation history
   */
  getHistory(
    sessionId: string,
    limit: number = 20
  ): ConversationMessage[] {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return [];
    }

    return session.messages.slice(-limit);
  }

  /**
   * Get conversation context for refinement
   */
  getContext(sessionId: string): {
    recentMessages: ConversationMessage[];
    affectedAreas: Set<string>;
    refinementHistory: Array<{ type: string; details: string }>;
  } {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return {
        recentMessages: [],
        affectedAreas: new Set(),
        refinementHistory: [],
      };
    }

    const recentMessages = session.messages.slice(-10);
    const affectedAreas = new Set<string>();
    const refinementHistory: Array<{ type: string; details: string }> = [];

    session.messages.forEach((msg) => {
      if (msg.metadata?.focusArea) {
        affectedAreas.add(msg.metadata.focusArea);
      }
      if (msg.metadata?.affectedFeatures) {
        msg.metadata.affectedFeatures.forEach((f) => affectedAreas.add(f));
      }
      if (msg.type === 'refinement') {
        refinementHistory.push({
          type: 'refinement',
          details: msg.content.substring(0, 100),
        });
      }
    });

    return {
      recentMessages,
      affectedAreas,
      refinementHistory,
    };
  }

  /**
   * Build prompt from conversation history
   */
  buildRefinementPrompt(
    sessionId: string,
    userFeedback: string
  ): {
    systemPrompt: string;
    userPrompt: string;
  } {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    const context = this.getContext(sessionId);

    // Build system prompt
    const systemPrompt = `You are an expert PRD (Product Requirements Document) refinement assistant.
You maintain context from previous refinement rounds and iteratively improve the PRD based on user feedback.
Focus on:
- Maintaining consistency with existing specifications
- Avoiding breaking changes to already-agreed features
- Incrementally improving only affected areas
- Preserving SDD formal specifications when applicable`;

    // Build user prompt with conversation context
    const conversationSummary =
      context.recentMessages.length > 0
        ? `Previous refinement rounds (${context.recentMessages.length} messages):\n` +
          context.recentMessages
            .map((m) => `- ${m.role}: ${m.content.substring(0, 80)}...`)
            .join('\n')
        : 'This is the first refinement round.';

    const affectedAreasList =
      context.affectedAreas.size > 0
        ? `Previously refined areas: ${Array.from(context.affectedAreas).join(', ')}`
        : 'No previous refinements yet.';

    const userPrompt = `Current refinement request:
${userFeedback}

${conversationSummary}

${affectedAreasList}

Please provide a refined version of the PRD that:
1. Addresses the specific feedback above
2. Maintains all previously agreed specifications
3. Only modifies the affected areas
4. Preserves SDD formal specifications`;

    return { systemPrompt, userPrompt };
  }

  /**
   * Extract refinement instructions from user message
   */
  extractRefinementInstructions(userMessage: string): {
    instructions: string[];
    focusAreas: string[];
    priority: 'high' | 'medium' | 'low';
  } {
    const instructions: string[] = [];
    const focusAreas: string[] = [];
    let priority: 'high' | 'medium' | 'low' = 'medium';

    // Extract priority
    if (
      userMessage.includes('urgent') ||
      userMessage.includes('critical') ||
      userMessage.includes('ASAP')
    ) {
      priority = 'high';
    } else if (
      userMessage.includes('later') ||
      userMessage.includes('eventually')
    ) {
      priority = 'low';
    }

    // Extract focus areas by keywords
    const keywords = {
      features: ['feature', 'functionality', 'requirement'],
      dataModel: ['data', 'entity', 'database', 'schema'],
      workflow: ['workflow', 'process', 'state', 'transition'],
      nfr: ['performance', 'security', 'scalability', 'availability'],
      api: ['api', 'endpoint', 'request', 'response'],
      ui: ['ui', 'interface', 'screen', 'interaction'],
    };

    Object.entries(keywords).forEach(([area, terms]) => {
      if (terms.some((term) => userMessage.toLowerCase().includes(term))) {
        focusAreas.push(area);
      }
    });

    // Simple instruction extraction by splitting sentences
    const sentences = userMessage.split(/[.!?]+/).filter((s) => s.trim());
    sentences.forEach((sentence) => {
      const trimmed = sentence.trim();
      if (trimmed.length > 0) {
        instructions.push(trimmed);
      }
    });

    return {
      instructions,
      focusAreas: focusAreas.length > 0 ? focusAreas : ['general'],
      priority,
    };
  }

  /**
   * Mark session as completed
   */
  completeSession(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.status = 'completed';
      session.lastActivity = Date.now();

      logger.info('Conversation session completed', {
        sessionId,
        messageCount: session.messages.length,
        duration: Date.now() - session.createdAt,
      });
    }
  }

  /**
   * Get session statistics
   */
  getSessionStats(sessionId: string): {
    messageCount: number;
    userMessages: number;
    assistantMessages: number;
    refinementRounds: number;
    duration: number;
    affectedFeatures: number;
  } | null {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return null;
    }

    const stats = {
      messageCount: session.messages.length,
      userMessages: session.messages.filter((m) => m.role === 'user').length,
      assistantMessages: session.messages.filter(
        (m) => m.role === 'assistant'
      ).length,
      refinementRounds: session.messages.filter(
        (m) => m.type === 'refinement'
      ).length,
      duration: session.lastActivity - session.createdAt,
      affectedFeatures: new Set(
        session.messages
          .flatMap((m) => m.metadata?.affectedFeatures || [])
      ).size,
    };

    return stats;
  }

  /**
   * Export conversation as document
   */
  exportConversation(sessionId: string): string {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return '';
    }

    const lines: string[] = [];

    lines.push('=== CONVERSATION TRANSCRIPT ===');
    lines.push(`Session ID: ${session.id}`);
    lines.push(`PRD ID: ${session.prdId}`);
    lines.push(`Created: ${new Date(session.createdAt).toISOString()}`);
    lines.push(`Status: ${session.status}`);
    lines.push('');

    lines.push('CONVERSATION HISTORY');
    lines.push('─'.repeat(50));

    session.messages.forEach((msg, idx) => {
      lines.push(`[${idx + 1}] ${msg.role.toUpperCase()} (${msg.type})`);
      lines.push(`Time: ${new Date(msg.timestamp).toISOString()}`);
      if (msg.metadata?.focusArea) {
        lines.push(`Focus: ${msg.metadata.focusArea}`);
      }
      lines.push(`Message: ${msg.content}`);
      lines.push('');
    });

    const stats = this.getSessionStats(sessionId);
    if (stats) {
      lines.push('CONVERSATION STATISTICS');
      lines.push('─'.repeat(50));
      lines.push(`Total Messages: ${stats.messageCount}`);
      lines.push(`User Messages: ${stats.userMessages}`);
      lines.push(`Assistant Responses: ${stats.assistantMessages}`);
      lines.push(`Refinement Rounds: ${stats.refinementRounds}`);
      lines.push(
        `Duration: ${Math.round(stats.duration / 1000 / 60)} minutes`
      );
      lines.push(`Affected Features: ${stats.affectedFeatures}`);
    }

    return lines.join('\n');
  }

  /**
   * Clean up expired sessions
   */
  private startCleanupTimer(): void {
    setInterval(() => {
      const now = Date.now();
      let cleanedCount = 0;

      this.sessions.forEach((session, sessionId) => {
        if (now - session.lastActivity > this.SESSION_TIMEOUT) {
          this.sessions.delete(sessionId);
          cleanedCount++;
        }
      });

      if (cleanedCount > 0) {
        logger.info('Cleaned up expired sessions', { count: cleanedCount });
      }
    }, 60 * 60 * 1000); // Clean up every hour
  }

  /**
   * Generate session ID
   */
  private generateSessionId(): string {
    return `sess_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Generate message ID
   */
  private generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Singleton instance
export const conversationManager = new ConversationManager();
