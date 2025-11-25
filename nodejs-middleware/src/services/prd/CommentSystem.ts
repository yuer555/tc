import { v4 as uuidv4 } from 'uuid';
import logger from '../../utils/logger';

/**
 * 评论位置信息
 */
export interface CommentLocation {
  sectionId: string;
  sectionTitle: string;
  lineNumber?: number;
  startOffset?: number;
  endOffset?: number;
  selectedText?: string;
}

/**
 * 建议变更
 */
export interface Suggestion {
  suggestionId: string;
  originalText: string;
  suggestedText: string;
  reason: string;
  createdBy: number;
  status: 'pending' | 'accepted' | 'rejected';
  appliedAt?: Date;
}

/**
 * 讨论线程
 */
export interface DiscussionThread {
  threadId: string;
  prdId: number;
  location: CommentLocation;
  title: string;
  createdBy: number;
  createdByName: string;
  createdAt: Date;
  status: 'open' | 'resolved' | 'deferred';
  priority: 'low' | 'medium' | 'high' | 'critical';
  messages: ThreadMessage[];
  suggestions?: Suggestion[];
  resolvedBy?: number;
  resolvedAt?: Date;
  resolutionNote?: string;
}

/**
 * 讨论信息
 */
export interface ThreadMessage {
  messageId: string;
  sender: {
    userId: number;
    username: string;
    avatar?: string;
  };
  content: string;
  mentions?: string[]; // 提及的用户
  attachments?: Array<{
    id: string;
    name: string;
    url: string;
    type: string;
  }>;
  createdAt: Date;
  edited?: boolean;
  editedAt?: Date;
  reactions?: Map<string, number>; // emoji -> count
}

/**
 * 反馈汇总
 */
export interface FeedbackSummary {
  totalComments: number;
  openThreads: number;
  resolvedThreads: number;
  deferredThreads: number;
  highPriorityIssues: number;
  suggestionsCount: number;
  participantCount: number;
  participants: Array<{
    userId: number;
    username: string;
    commentCount: number;
  }>;
}

/**
 * 评论系统
 * 处理富文本评论、讨论线程、建议变更和反馈追踪
 */
export class CommentSystem {
  private threads: Map<number, DiscussionThread[]> = new Map();
  private threadIndex: Map<string, DiscussionThread> = new Map();
  private static instance: CommentSystem;

  private constructor() {
    logger.info('CommentSystem initialized');
  }

  /**
   * 获取单例实例
   */
  static getInstance(): CommentSystem {
    if (!CommentSystem.instance) {
      CommentSystem.instance = new CommentSystem();
    }
    return CommentSystem.instance;
  }

  /**
   * 创建新的讨论线程
   */
  createDiscussionThread(params: {
    prdId: number;
    location: CommentLocation;
    title: string;
    initialMessage: string;
    createdBy: number;
    createdByName: string;
    priority?: 'low' | 'medium' | 'high' | 'critical';
  }): DiscussionThread {
    const threadId = uuidv4();
    const thread: DiscussionThread = {
      threadId,
      prdId: params.prdId,
      location: params.location,
      title: params.title,
      createdBy: params.createdBy,
      createdByName: params.createdByName,
      createdAt: new Date(),
      status: 'open',
      priority: params.priority || 'medium',
      messages: [
        {
          messageId: uuidv4(),
          sender: {
            userId: params.createdBy,
            username: params.createdByName,
          },
          content: params.initialMessage,
          createdAt: new Date(),
        },
      ],
    };

    if (!this.threads.has(params.prdId)) {
      this.threads.set(params.prdId, []);
    }
    this.threads.get(params.prdId)!.push(thread);
    this.threadIndex.set(threadId, thread);

    logger.debug(`Discussion thread created: ${threadId}`, {
      location: params.location.sectionId,
      priority: params.priority,
    });

    return thread;
  }

  /**
   * 添加回复到讨论线程
   */
  addMessageToThread(params: {
    threadId: string;
    prdId: number;
    sender: {
      userId: number;
      username: string;
      avatar?: string;
    };
    content: string;
    mentions?: string[];
  }): ThreadMessage | undefined {
    const thread = this.threadIndex.get(params.threadId);
    if (!thread) {
      logger.warn(`Thread not found: ${params.threadId}`);
      return undefined;
    }

    const message: ThreadMessage = {
      messageId: uuidv4(),
      sender: params.sender,
      content: params.content,
      mentions: params.mentions,
      createdAt: new Date(),
    };

    thread.messages.push(message);
    logger.debug(`Message added to thread: ${params.threadId}`);

    return message;
  }

  /**
   * 添加反应到消息（emoji reactions）
   */
  addReactionToMessage(
    threadId: string,
    messageId: string,
    emoji: string
  ): boolean {
    const thread = this.threadIndex.get(threadId);
    if (!thread) return false;

    const message = thread.messages.find(m => m.messageId === messageId);
    if (!message) return false;

    if (!message.reactions) {
      message.reactions = new Map();
    }

    const current = message.reactions.get(emoji) || 0;
    message.reactions.set(emoji, current + 1);

    return true;
  }

  /**
   * 编辑消息
   */
  editMessage(
    threadId: string,
    messageId: string,
    newContent: string
  ): ThreadMessage | undefined {
    const thread = this.threadIndex.get(threadId);
    if (!thread) return undefined;

    const message = thread.messages.find(m => m.messageId === messageId);
    if (!message) return undefined;

    message.content = newContent;
    message.edited = true;
    message.editedAt = new Date();

    return message;
  }

  /**
   * 添加建议变更
   */
  addSuggestion(params: {
    threadId: string;
    prdId: number;
    originalText: string;
    suggestedText: string;
    reason: string;
    createdBy: number;
  }): Suggestion | undefined {
    const thread = this.threadIndex.get(params.threadId);
    if (!thread) return undefined;

    const suggestion: Suggestion = {
      suggestionId: uuidv4(),
      originalText: params.originalText,
      suggestedText: params.suggestedText,
      reason: params.reason,
      createdBy: params.createdBy,
      status: 'pending',
    };

    if (!thread.suggestions) {
      thread.suggestions = [];
    }
    thread.suggestions.push(suggestion);

    logger.debug(`Suggestion added to thread: ${params.threadId}`);
    return suggestion;
  }

  /**
   * 接受建议变更
   */
  acceptSuggestion(threadId: string, suggestionId: string): Suggestion | undefined {
    const thread = this.threadIndex.get(threadId);
    if (!thread || !thread.suggestions) return undefined;

    const suggestion = thread.suggestions.find(s => s.suggestionId === suggestionId);
    if (!suggestion) return undefined;

    suggestion.status = 'accepted';
    suggestion.appliedAt = new Date();

    return suggestion;
  }

  /**
   * 拒绝建议变更
   */
  rejectSuggestion(threadId: string, suggestionId: string): Suggestion | undefined {
    const thread = this.threadIndex.get(threadId);
    if (!thread || !thread.suggestions) return undefined;

    const suggestion = thread.suggestions.find(s => s.suggestionId === suggestionId);
    if (!suggestion) return undefined;

    suggestion.status = 'rejected';
    return suggestion;
  }

  /**
   * 解决讨论线程
   */
  resolveThread(params: {
    threadId: string;
    prdId: number;
    resolvedBy: number;
    resolutionNote?: string;
  }): DiscussionThread | undefined {
    const thread = this.threadIndex.get(params.threadId);
    if (!thread) return undefined;

    thread.status = 'resolved';
    thread.resolvedBy = params.resolvedBy;
    thread.resolvedAt = new Date();
    thread.resolutionNote = params.resolutionNote;

    logger.debug(`Thread resolved: ${params.threadId}`);
    return thread;
  }

  /**
   * 延迟讨论线程
   */
  deferThread(threadId: string): DiscussionThread | undefined {
    const thread = this.threadIndex.get(threadId);
    if (!thread) return undefined;

    thread.status = 'deferred';
    return thread;
  }

  /**
   * 获取PRD的所有讨论线程
   */
  getPRDThreads(prdId: number, status?: 'open' | 'resolved' | 'deferred'): DiscussionThread[] {
    let threads = this.threads.get(prdId) || [];
    if (status) {
      threads = threads.filter(t => t.status === status);
    }
    return threads;
  }

  /**
   * 获取特定部分的讨论线程
   */
  getSectionThreads(prdId: number, sectionId: string): DiscussionThread[] {
    const threads = this.getPRDThreads(prdId);
    return threads.filter(t => t.location.sectionId === sectionId);
  }

  /**
   * 获取讨论线程
   */
  getThread(threadId: string): DiscussionThread | undefined {
    return this.threadIndex.get(threadId);
  }

  /**
   * 获取反馈汇总
   */
  getFeedbackSummary(prdId: number): FeedbackSummary {
    const threads = this.getPRDThreads(prdId);
    const openThreads = threads.filter(t => t.status === 'open');
    const resolvedThreads = threads.filter(t => t.status === 'resolved');
    const deferredThreads = threads.filter(t => t.status === 'deferred');
    const highPriorityIssues = threads.filter(
      t => t.status !== 'resolved' && (t.priority === 'high' || t.priority === 'critical')
    );

    // 计算参与者
    const participants = new Map<number, { username: string; count: number }>();
    threads.forEach(thread => {
      thread.messages.forEach(msg => {
        const userId = msg.sender.userId;
        if (!participants.has(userId)) {
          participants.set(userId, { username: msg.sender.username, count: 0 });
        }
        const p = participants.get(userId)!;
        p.count++;
      });
    });

    let suggestionsCount = 0;
    threads.forEach(t => {
      if (t.suggestions) {
        suggestionsCount += t.suggestions.length;
      }
    });

    return {
      totalComments: threads.reduce((sum, t) => sum + t.messages.length, 0),
      openThreads: openThreads.length,
      resolvedThreads: resolvedThreads.length,
      deferredThreads: deferredThreads.length,
      highPriorityIssues: highPriorityIssues.length,
      suggestionsCount,
      participantCount: participants.size,
      participants: Array.from(participants.values()).map((p, _index) => ({
        userId: Array.from(participants.keys())[Array.from(participants.values()).indexOf(p)],
        username: p.username,
        commentCount: p.count,
      })),
    };
  }

  /**
   * 生成评论报告
   */
  generateCommentReport(prdId: number): any {
    const threads = this.getPRDThreads(prdId);
    const summary = this.getFeedbackSummary(prdId);

    const threadsBySection = new Map<string, DiscussionThread[]>();
    threads.forEach(thread => {
      const sectionId = thread.location.sectionId;
      if (!threadsBySection.has(sectionId)) {
        threadsBySection.set(sectionId, []);
      }
      threadsBySection.get(sectionId)!.push(thread);
    });

    return {
      prdId,
      summary,
      threadsBySection: Object.fromEntries(threadsBySection),
      timeline: {
        earliestThread: threads.length > 0 ? Math.min(...threads.map(t => t.createdAt.getTime())) : null,
        latestThread: threads.length > 0 ? Math.max(...threads.map(t => t.createdAt.getTime())) : null,
      },
    };
  }
}

export const commentSystem = CommentSystem.getInstance();
export default commentSystem;
