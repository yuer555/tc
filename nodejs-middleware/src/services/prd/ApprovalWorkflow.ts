import { v4 as uuidv4 } from 'uuid';
import logger from '../../utils/logger';

/**
 * 审批者信息
 */
export interface Approver {
  userId: number;
  username: string;
  email: string;
  department: string;
  role: 'reviewer' | 'approver' | 'stakeholder';
  approvalLevel: number; // 1=junior, 2=senior, 3=director
}

/**
 * 审批步骤
 */
export interface ApprovalStep {
  stepId: string;
  stepNumber: number;
  name: string;
  description?: string;
  approvers: Approver[];
  requiredApprovals: number; // 需要多少个批准才能通过
  currentApprovals: number;
  status: 'pending' | 'in_progress' | 'approved' | 'rejected' | 'skipped';
  approvalRecords: ApprovalRecord[];
  startedAt?: Date;
  completedAt?: Date;
  deadline?: Date;
  autoApprove?: boolean; // 自动批准条件
}

/**
 * 审批记录
 */
export interface ApprovalRecord {
  recordId: string;
  approverId: number;
  approverName: string;
  decision: 'approve' | 'reject' | 'request_changes';
  comments: string;
  attachments?: string[];
  decidedAt: Date;
  timestamp: Date;
}

/**
 * 审批工作流
 */
export interface ApprovalWorkflowInstance {
  workflowId: string;
  prdId: number;
  projectId: number;
  status: 'draft' | 'submitted' | 'in_review' | 'approved' | 'rejected' | 'changes_requested';
  steps: ApprovalStep[];
  currentStep: number; // Index of current step
  initiator: {
    userId: number;
    username: string;
  };
  submittedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  metadata?: {
    sddLevel?: string;
    complexity?: string;
    riskLevel?: string;
    tags?: string[];
  };
}

/**
 * 审批历史
 */
export interface ApprovalHistory {
  historyId: string;
  workflowId: string;
  event: 'submitted' | 'approved_step' | 'rejected' | 'changes_requested' | 'resubmitted' | 'completed';
  actor: {
    userId: number;
    username: string;
  };
  details: any;
  timestamp: Date;
}

/**
 * 审批工作流管理器
 * 管理多层级的PRD审批流程
 */
export class ApprovalWorkflow {
  private workflows: Map<number, ApprovalWorkflowInstance[]> = new Map();
  private workflowIndex: Map<string, ApprovalWorkflowInstance> = new Map();
  private history: Map<string, ApprovalHistory[]> = new Map();
  private static instance: ApprovalWorkflow;

  private constructor() {
    logger.info('ApprovalWorkflow initialized');
  }

  /**
   * 获取单例实例
   */
  static getInstance(): ApprovalWorkflow {
    if (!ApprovalWorkflow.instance) {
      ApprovalWorkflow.instance = new ApprovalWorkflow();
    }
    return ApprovalWorkflow.instance;
  }

  /**
   * 创建审批工作流
   */
  createWorkflow(params: {
    prdId: number;
    projectId: number;
    steps: Array<{
      name: string;
      approvers: Approver[];
      requiredApprovals?: number;
      deadline?: Date;
    }>;
    initiator: {
      userId: number;
      username: string;
    };
    priority?: 'low' | 'normal' | 'high' | 'urgent';
    metadata?: any;
  }): ApprovalWorkflowInstance {
    const workflowId = uuidv4();

    const steps: ApprovalStep[] = params.steps.map((step, index) => ({
      stepId: uuidv4(),
      stepNumber: index + 1,
      name: step.name,
      approvers: step.approvers,
      requiredApprovals: step.requiredApprovals || step.approvers.length,
      currentApprovals: 0,
      status: 'pending',
      approvalRecords: [],
      deadline: step.deadline,
    }));

    const workflow: ApprovalWorkflowInstance = {
      workflowId,
      prdId: params.prdId,
      projectId: params.projectId,
      status: 'draft',
      steps,
      currentStep: 0,
      initiator: params.initiator,
      createdAt: new Date(),
      priority: params.priority || 'normal',
      metadata: params.metadata,
    };

    if (!this.workflows.has(params.prdId)) {
      this.workflows.set(params.prdId, []);
    }
    this.workflows.get(params.prdId)!.push(workflow);
    this.workflowIndex.set(workflowId, workflow);
    this.history.set(workflowId, []);

    logger.info(`Approval workflow created: ${workflowId}`, {
      stepCount: steps.length,
      initiator: params.initiator.username,
    });

    return workflow;
  }

  /**
   * 提交审批
   */
  submitForApproval(workflowId: string): ApprovalWorkflowInstance | undefined {
    const workflow = this.workflowIndex.get(workflowId);
    if (!workflow) return undefined;

    workflow.status = 'submitted';
    workflow.submittedAt = new Date();

    if (workflow.steps.length > 0) {
      workflow.steps[0].status = 'in_progress';
      workflow.steps[0].startedAt = new Date();
      workflow.currentStep = 0;
    }

    this.recordHistory(workflowId, {
      event: 'submitted',
      actor: workflow.initiator,
      details: { stepCount: workflow.steps.length },
    });

    logger.info(`Workflow submitted for approval: ${workflowId}`);
    return workflow;
  }

  /**
   * 批准当前步骤
   */
  approveStep(params: {
    workflowId: string;
    approverId: number;
    approverName: string;
    comments?: string;
  }): ApprovalWorkflowInstance | undefined {
    const workflow = this.workflowIndex.get(params.workflowId);
    if (!workflow) return undefined;

    const currentStep = workflow.steps[workflow.currentStep];
    if (!currentStep) return undefined;

    // 检查该用户是否是当前步骤的批准者
    const approver = currentStep.approvers.find(a => a.userId === params.approverId);
    if (!approver) {
      logger.warn(`User ${params.approverId} is not an approver for this step`);
      return undefined;
    }

    // 检查是否已批准过
    const alreadyApproved = currentStep.approvalRecords.some(
      r => r.approverId === params.approverId && r.decision === 'approve'
    );
    if (alreadyApproved) {
      logger.warn(`Approver ${params.approverName} has already approved this step`);
      return undefined;
    }

    const record: ApprovalRecord = {
      recordId: uuidv4(),
      approverId: params.approverId,
      approverName: params.approverName,
      decision: 'approve',
      comments: params.comments || '',
      decidedAt: new Date(),
      timestamp: new Date(),
    };

    currentStep.approvalRecords.push(record);
    currentStep.currentApprovals++;

    // 检查是否所有必要的批准都已获得
    if (currentStep.currentApprovals >= currentStep.requiredApprovals) {
      currentStep.status = 'approved';
      currentStep.completedAt = new Date();

      // 移动到下一步
      if (workflow.currentStep < workflow.steps.length - 1) {
        workflow.currentStep++;
        const nextStep = workflow.steps[workflow.currentStep];
        nextStep.status = 'in_progress';
        nextStep.startedAt = new Date();
        workflow.status = 'in_review';

        this.recordHistory(params.workflowId, {
          event: 'approved_step',
          actor: { userId: params.approverId, username: params.approverName },
          details: { completedStep: currentStep.stepNumber },
        });
      } else {
        // 所有步骤都完成
        workflow.status = 'approved';
        workflow.completedAt = new Date();

        this.recordHistory(params.workflowId, {
          event: 'completed',
          actor: { userId: params.approverId, username: params.approverName },
          details: { allStepsApproved: true },
        });
      }
    }

    return workflow;
  }

  /**
   * 拒绝当前步骤
   */
  rejectStep(params: {
    workflowId: string;
    approverId: number;
    approverName: string;
    comments: string;
  }): ApprovalWorkflowInstance | undefined {
    const workflow = this.workflowIndex.get(params.workflowId);
    if (!workflow) return undefined;

    const currentStep = workflow.steps[workflow.currentStep];
    if (!currentStep) return undefined;

    const record: ApprovalRecord = {
      recordId: uuidv4(),
      approverId: params.approverId,
      approverName: params.approverName,
      decision: 'reject',
      comments: params.comments,
      decidedAt: new Date(),
      timestamp: new Date(),
    };

    currentStep.approvalRecords.push(record);
    currentStep.status = 'rejected';
    currentStep.completedAt = new Date();

    workflow.status = 'rejected';
    workflow.completedAt = new Date();

    this.recordHistory(params.workflowId, {
      event: 'rejected',
      actor: { userId: params.approverId, username: params.approverName },
      details: { reason: params.comments },
    });

    logger.info(`Workflow rejected at step ${currentStep.stepNumber}: ${params.workflowId}`);
    return workflow;
  }

  /**
   * 请求变更
   */
  requestChanges(params: {
    workflowId: string;
    approverId: number;
    approverName: string;
    requiredChanges: string;
  }): ApprovalWorkflowInstance | undefined {
    const workflow = this.workflowIndex.get(params.workflowId);
    if (!workflow) return undefined;

    const currentStep = workflow.steps[workflow.currentStep];
    if (!currentStep) return undefined;

    const record: ApprovalRecord = {
      recordId: uuidv4(),
      approverId: params.approverId,
      approverName: params.approverName,
      decision: 'request_changes',
      comments: params.requiredChanges,
      decidedAt: new Date(),
      timestamp: new Date(),
    };

    currentStep.approvalRecords.push(record);
    workflow.status = 'changes_requested';

    this.recordHistory(params.workflowId, {
      event: 'changes_requested',
      actor: { userId: params.approverId, username: params.approverName },
      details: { changes: params.requiredChanges },
    });

    logger.info(`Changes requested for workflow: ${params.workflowId}`);
    return workflow;
  }

  /**
   * 重新提交（变更后）
   */
  resubmit(workflowId: string, initiator: { userId: number; username: string }): ApprovalWorkflowInstance | undefined {
    const workflow = this.workflowIndex.get(workflowId);
    if (!workflow) return undefined;

    // 重置当前步骤
    workflow.steps.forEach(step => {
      step.status = 'pending';
      step.currentApprovals = 0;
      step.approvalRecords = [];
    });

    workflow.status = 'submitted';
    workflow.currentStep = 0;
    if (workflow.steps.length > 0) {
      workflow.steps[0].status = 'in_progress';
      workflow.steps[0].startedAt = new Date();
    }

    this.recordHistory(workflowId, {
      event: 'resubmitted',
      actor: initiator,
      details: { stepsReset: workflow.steps.length },
    });

    logger.info(`Workflow resubmitted: ${workflowId}`);
    return workflow;
  }

  /**
   * 获取工作流
   */
  getWorkflow(workflowId: string): ApprovalWorkflowInstance | undefined {
    return this.workflowIndex.get(workflowId);
  }

  /**
   * 获取PRD的所有工作流
   */
  getPRDWorkflows(prdId: number): ApprovalWorkflowInstance[] {
    return this.workflows.get(prdId) || [];
  }

  /**
   * 获取待批准的工作流
   */
  getPendingWorkflows(prdId: number): ApprovalWorkflowInstance[] {
    const workflows = this.getPRDWorkflows(prdId);
    return workflows.filter(w => w.status === 'in_review' || w.status === 'changes_requested');
  }

  /**
   * 获取审批者的待处理任务
   */
  getPendingTasksForApprover(approverId: number): Array<{
    workflowId: string;
    prdId: number;
    stepName: string;
    priority: string;
    submittedAt: Date;
  }> {
    const tasks: Array<{
      workflowId: string;
      prdId: number;
      stepName: string;
      priority: string;
      submittedAt: Date;
    }> = [];

    this.workflowIndex.forEach((workflow, _workflowId) => {
      if (workflow.status === 'in_review' || workflow.status === 'changes_requested') {
        const currentStep = workflow.steps[workflow.currentStep];
        if (currentStep && currentStep.approvers.some(a => a.userId === approverId)) {
          const alreadyApproved = currentStep.approvalRecords.some(
            r => r.approverId === approverId && r.decision === 'approve'
          );
          if (!alreadyApproved) {
            tasks.push({
              workflowId: workflow.workflowId,
              prdId: workflow.prdId,
              stepName: currentStep.name,
              priority: workflow.priority,
              submittedAt: workflow.submittedAt || workflow.createdAt,
            });
          }
        }
      }
    });

    return tasks;
  }

  /**
   * 生成审批报告
   */
  generateApprovalReport(workflowId: string): any {
    const workflow = this.getWorkflow(workflowId);
    if (!workflow) return null;

    const stepReports = workflow.steps.map(step => ({
      stepNumber: step.stepNumber,
      name: step.name,
      status: step.status,
      requiredApprovals: step.requiredApprovals,
      currentApprovals: step.currentApprovals,
      approvals: step.approvalRecords.filter(r => r.decision === 'approve').map(r => ({
        approver: r.approverName,
        decidedAt: r.decidedAt,
      })),
      rejections: step.approvalRecords.filter(r => r.decision === 'reject').map(r => ({
        approver: r.approverName,
        reason: r.comments,
        decidedAt: r.decidedAt,
      })),
      timeline: {
        startedAt: step.startedAt,
        completedAt: step.completedAt,
      },
    }));

    return {
      workflowId,
      prdId: workflow.prdId,
      status: workflow.status,
      priority: workflow.priority,
      initiator: workflow.initiator,
      steps: stepReports,
      timeline: {
        createdAt: workflow.createdAt,
        submittedAt: workflow.submittedAt,
        completedAt: workflow.completedAt,
      },
    };
  }

  /**
   * 记录历史
   */
  private recordHistory(
    workflowId: string,
    params: {
      event: 'submitted' | 'approved_step' | 'rejected' | 'changes_requested' | 'resubmitted' | 'completed';
      actor: { userId: number; username: string };
      details: any;
    }
  ): void {
    const history: ApprovalHistory = {
      historyId: uuidv4(),
      workflowId,
      event: params.event,
      actor: params.actor,
      details: params.details,
      timestamp: new Date(),
    };

    if (!this.history.has(workflowId)) {
      this.history.set(workflowId, []);
    }
    this.history.get(workflowId)!.push(history);
  }

  /**
   * 获取工作流历史
   */
  getWorkflowHistory(workflowId: string): ApprovalHistory[] {
    return this.history.get(workflowId) || [];
  }
}

export const approvalWorkflow = ApprovalWorkflow.getInstance();
export default approvalWorkflow;
