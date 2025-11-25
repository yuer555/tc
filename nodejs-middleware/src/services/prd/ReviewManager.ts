import { v4 as uuidv4 } from 'uuid';
import logger from '../../utils/logger';

/**
 * 评审人员信息
 */
export interface Reviewer {
  userId: number;
  username: string;
  email: string;
  role: 'author' | 'reviewer' | 'approver';
  avatar?: string;
  department?: string;
}

/**
 * 评审意见
 */
export interface ReviewComment {
  commentId: string;
  reviewerId: number;
  reviewerName: string;
  content: string;
  type: 'suggestion' | 'issue' | 'approved' | 'rejected';
  severity?: 'low' | 'medium' | 'high';
  section?: string;
  createdAt: Date;
  updatedAt?: Date;
  replies?: ReviewComment[];
}

/**
 * 评审周期
 */
export interface ReviewRound {
  roundId: string;
  prdId: number;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  reviewers: Reviewer[];
  comments: ReviewComment[];
  statistics: {
    totalComments: number;
    approvedCount: number;
    rejectedCount: number;
    pendingReviewers: string[];
  };
  startedAt: Date;
  completedAt?: Date;
  deadline?: Date;
}

/**
 * 评审历史
 */
export interface ReviewHistory {
  historyId: string;
  prdId: number;
  action: 'created' | 'reviewed' | 'approved' | 'rejected' | 'updated' | 'resubmitted';
  actor: Reviewer;
  details: any;
  timestamp: Date;
}

/**
 * 评审管理器
 * 管理PRD的评审流程、评论、版本控制和批准工作流
 */
export class ReviewManager {
  private reviews: Map<number, ReviewRound[]> = new Map();
  private reviewHistory: Map<number, ReviewHistory[]> = new Map();
  private static instance: ReviewManager;

  private constructor() {
    logger.info('ReviewManager initialized');
  }

  /**
   * 获取单例实例
   */
  static getInstance(): ReviewManager {
    if (!ReviewManager.instance) {
      ReviewManager.instance = new ReviewManager();
    }
    return ReviewManager.instance;
  }

  /**
   * 创建新的评审周期
   */
  createReviewRound(params: {
    prdId: number;
    reviewers: Reviewer[];
    deadline?: Date;
  }): ReviewRound {
    const roundId = uuidv4();
    const round: ReviewRound = {
      roundId,
      prdId: params.prdId,
      status: 'pending',
      reviewers: params.reviewers,
      comments: [],
      statistics: {
        totalComments: 0,
        approvedCount: 0,
        rejectedCount: 0,
        pendingReviewers: params.reviewers
          .filter(r => r.role !== 'author')
          .map(r => r.username),
      },
      startedAt: new Date(),
      deadline: params.deadline,
    };

    if (!this.reviews.has(params.prdId)) {
      this.reviews.set(params.prdId, []);
    }
    this.reviews.get(params.prdId)!.push(round);

    logger.debug(`Review round created: ${roundId} for PRD ${params.prdId}`, {
      reviewersCount: params.reviewers.length,
    });

    return round;
  }

  /**
   * 添加评论
   */
  addComment(params: {
    roundId: string;
    prdId: number;
    reviewer: Reviewer;
    content: string;
    type: 'suggestion' | 'issue' | 'approved' | 'rejected';
    severity?: 'low' | 'medium' | 'high';
    section?: string;
    parentCommentId?: string;
  }): ReviewComment {
    const comment: ReviewComment = {
      commentId: uuidv4(),
      reviewerId: params.reviewer.userId,
      reviewerName: params.reviewer.username,
      content: params.content,
      type: params.type,
      severity: params.severity || 'medium',
      section: params.section,
      createdAt: new Date(),
    };

    // 获取评审周期
    const round = this.getReviewRound(params.prdId, params.roundId);
    if (!round) {
      throw new Error(`Review round ${params.roundId} not found`);
    }

    // 处理回复
    if (params.parentCommentId) {
      const parentComment = this.findComment(round.comments, params.parentCommentId);
      if (parentComment) {
        if (!parentComment.replies) {
          parentComment.replies = [];
        }
        parentComment.replies.push(comment);
      }
    } else {
      round.comments.push(comment);
    }

    // 更新统计信息
    round.statistics.totalComments++;
    if (params.type === 'approved') {
      round.statistics.approvedCount++;
      round.statistics.pendingReviewers = round.statistics.pendingReviewers.filter(
        r => r !== params.reviewer.username
      );
    } else if (params.type === 'rejected') {
      round.statistics.rejectedCount++;
    }

    logger.debug(`Comment added to review ${params.roundId}`, {
      commentType: params.type,
      reviewer: params.reviewer.username,
    });

    return comment;
  }

  /**
   * 获取评审周期
   */
  getReviewRound(prdId: number, roundId: string): ReviewRound | undefined {
    const rounds = this.reviews.get(prdId);
    return rounds?.find(r => r.roundId === roundId);
  }

  /**
   * 获取PRD的所有评审周期
   */
  getPRDReviewRounds(prdId: number): ReviewRound[] {
    return this.reviews.get(prdId) || [];
  }

  /**
   * 完成评审周期
   */
  completeReviewRound(prdId: number, roundId: string): ReviewRound | undefined {
    const round = this.getReviewRound(prdId, roundId);
    if (round) {
      round.status = 'completed';
      round.completedAt = new Date();
      logger.info(`Review round completed: ${roundId}`, {
        totalComments: round.statistics.totalComments,
      });
    }
    return round;
  }

  /**
   * 取消评审周期
   */
  cancelReviewRound(prdId: number, roundId: string): ReviewRound | undefined {
    const round = this.getReviewRound(prdId, roundId);
    if (round) {
      round.status = 'cancelled';
      logger.info(`Review round cancelled: ${roundId}`);
    }
    return round;
  }

  /**
   * 启动评审周期
   */
  startReviewRound(prdId: number, roundId: string): ReviewRound | undefined {
    const round = this.getReviewRound(prdId, roundId);
    if (round) {
      round.status = 'in_progress';
      logger.info(`Review round started: ${roundId}`, {
        reviewersCount: round.reviewers.length,
      });
    }
    return round;
  }

  /**
   * 获取待处理的评审项
   */
  getPendingReviews(prdId: number): ReviewRound[] {
    const rounds = this.getPRDReviewRounds(prdId);
    return rounds.filter(r => r.status === 'pending' || r.status === 'in_progress');
  }

  /**
   * 检查评审是否通过
   */
  isReviewApproved(prdId: number, roundId: string): boolean {
    const round = this.getReviewRound(prdId, roundId);
    if (!round) return false;

    const approvers = round.reviewers.filter(r => r.role === 'approver');
    const approvedByCount = round.statistics.approvedCount;

    return approvedByCount >= approvers.length;
  }

  /**
   * 获取评审统计
   */
  getReviewStatistics(prdId: number): any {
    const rounds = this.getPRDReviewRounds(prdId);
    const completed = rounds.filter(r => r.status === 'completed');
    const inProgress = rounds.filter(r => r.status === 'in_progress');

    return {
      totalReviews: rounds.length,
      completedReviews: completed.length,
      inProgressReviews: inProgress.length,
      averageComments: completed.length > 0
        ? Math.round(completed.reduce((sum, r) => sum + r.statistics.totalComments, 0) / completed.length)
        : 0,
      averageApprovalRate: completed.length > 0
        ? Math.round((completed.reduce((sum, r) => sum + r.statistics.approvedCount, 0) /
          completed.reduce((sum, r) => sum + r.reviewers.length, 0)) * 100)
        : 0,
    };
  }

  /**
   * 记录评审历史
   */
  recordHistory(params: {
    prdId: number;
    action: 'created' | 'reviewed' | 'approved' | 'rejected' | 'updated' | 'resubmitted';
    actor: Reviewer;
    details?: any;
  }): ReviewHistory {
    const history: ReviewHistory = {
      historyId: uuidv4(),
      prdId: params.prdId,
      action: params.action,
      actor: params.actor,
      details: params.details,
      timestamp: new Date(),
    };

    if (!this.reviewHistory.has(params.prdId)) {
      this.reviewHistory.set(params.prdId, []);
    }
    this.reviewHistory.get(params.prdId)!.push(history);

    logger.debug(`Review history recorded: ${params.action} by ${params.actor.username}`);
    return history;
  }

  /**
   * 获取PRD的审查历史
   */
  getPRDHistory(prdId: number): ReviewHistory[] {
    return this.reviewHistory.get(prdId) || [];
  }

  /**
   * 生成评审报告
   */
  generateReviewReport(prdId: number, roundId: string): any {
    const round = this.getReviewRound(prdId, roundId);
    if (!round) return null;

    const issuesBySection = new Map<string, ReviewComment[]>();
    const allComments = this.getAllComments(round.comments);

    allComments.forEach(comment => {
      if (comment.section) {
        if (!issuesBySection.has(comment.section)) {
          issuesBySection.set(comment.section, []);
        }
        issuesBySection.get(comment.section)!.push(comment);
      }
    });

    return {
      roundId: round.roundId,
      prdId: round.prdId,
      status: round.status,
      summary: {
        totalComments: round.statistics.totalComments,
        approved: round.statistics.approvedCount,
        rejected: round.statistics.rejectedCount,
        pendingReviewers: round.statistics.pendingReviewers,
      },
      issuesBySection: Object.fromEntries(issuesBySection),
      reviewers: round.reviewers.map(r => ({
        username: r.username,
        role: r.role,
      })),
      timeline: {
        startedAt: round.startedAt,
        completedAt: round.completedAt,
        deadline: round.deadline,
      },
    };
  }

  /**
   * 查找评论（递归搜索包括回复）
   */
  private findComment(comments: ReviewComment[], commentId: string): ReviewComment | undefined {
    for (const comment of comments) {
      if (comment.commentId === commentId) {
        return comment;
      }
      if (comment.replies) {
        const found = this.findComment(comment.replies, commentId);
        if (found) return found;
      }
    }
    return undefined;
  }

  /**
   * 获取所有评论（包括嵌套的回复）
   */
  private getAllComments(comments: ReviewComment[]): ReviewComment[] {
    let result: ReviewComment[] = [];
    comments.forEach(comment => {
      result.push(comment);
      if (comment.replies) {
        result = result.concat(this.getAllComments(comment.replies));
      }
    });
    return result;
  }
}

export const reviewManager = ReviewManager.getInstance();
export default reviewManager;
