import { v4 as uuidv4 } from 'uuid';
import logger from '../../utils/logger';

/**
 * 权限定义
 */
export type Permission =
  | 'view' | 'comment' | 'edit' | 'approve' | 'reject'
  | 'submit' | 'review' | 'manage_team' | 'delete'
  | 'export' | 'share' | 'create_version' | 'rollback_version';

/**
 * 用户角色
 */
export interface UserRole {
  roleId: string;
  name: string;
  description: string;
  permissions: Permission[];
  level: number; // 0=viewer, 1=contributor, 2=reviewer, 3=approver, 4=admin
}

/**
 * 团队成员
 */
export interface TeamMember {
  memberId: string;
  userId: number;
  username: string;
  email: string;
  avatar?: string;
  department: string;
  roles: UserRole[];
  joinedAt: Date;
  status: 'active' | 'inactive' | 'pending';
  metadata?: {
    expertise?: string[];
    approvalLevel?: number;
    assignedTasks?: number;
  };
}

/**
 * 项目团队
 */
export interface ProjectTeam {
  teamId: string;
  projectId: number;
  name: string;
  description?: string;
  lead: TeamMember;
  members: TeamMember[];
  roles: UserRole[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 权限检查结果
 */
export interface PermissionCheck {
  hasPermission: boolean;
  reason?: string;
  requiredLevel?: number;
  userLevel?: number;
}

/**
 * 团队权限管理器
 * 管理项目团队、角色和权限
 */
export class TeamPermissions {
  private teams: Map<number, ProjectTeam> = new Map();
  private members: Map<string, TeamMember> = new Map();
  private roles: Map<string, UserRole> = new Map();
  private static instance: TeamPermissions;

  private constructor() {
    this.initializeDefaultRoles();
    logger.info('TeamPermissions initialized');
  }

  /**
   * 获取单例实例
   */
  static getInstance(): TeamPermissions {
    if (!TeamPermissions.instance) {
      TeamPermissions.instance = new TeamPermissions();
    }
    return TeamPermissions.instance;
  }

  /**
   * 初始化默认角色
   */
  private initializeDefaultRoles(): void {
    const defaultRoles: UserRole[] = [
      {
        roleId: 'viewer',
        name: 'Viewer',
        description: 'Can only view PRD content',
        level: 0,
        permissions: ['view'],
      },
      {
        roleId: 'contributor',
        name: 'Contributor',
        description: 'Can view and edit PRD content',
        level: 1,
        permissions: ['view', 'comment', 'edit', 'create_version'],
      },
      {
        roleId: 'reviewer',
        name: 'Reviewer',
        description: 'Can review and approve PRDs',
        level: 2,
        permissions: ['view', 'comment', 'review', 'approve', 'export'],
      },
      {
        roleId: 'approver',
        name: 'Approver',
        description: 'Can make final approval decisions',
        level: 3,
        permissions: ['view', 'comment', 'review', 'approve', 'reject', 'export', 'rollback_version'],
      },
      {
        roleId: 'admin',
        name: 'Admin',
        description: 'Full access to all features',
        level: 4,
        permissions: [
          'view', 'comment', 'edit', 'approve', 'reject', 'submit', 'review',
          'manage_team', 'delete', 'export', 'share', 'create_version', 'rollback_version',
        ],
      },
    ];

    defaultRoles.forEach(role => {
      this.roles.set(role.roleId, role);
    });
  }

  /**
   * 创建项目团队
   */
  createTeam(params: {
    projectId: number;
    name: string;
    description?: string;
    lead: {
      userId: number;
      username: string;
      email: string;
      department: string;
      avatar?: string;
    };
  }): ProjectTeam {
    const teamId = uuidv4();
    const leadMemberId = uuidv4();

    const lead: TeamMember = {
      memberId: leadMemberId,
      userId: params.lead.userId,
      username: params.lead.username,
      email: params.lead.email,
      avatar: params.lead.avatar,
      department: params.lead.department,
      roles: [this.getRole('admin')!],
      joinedAt: new Date(),
      status: 'active',
    };

    const team: ProjectTeam = {
      teamId,
      projectId: params.projectId,
      name: params.name,
      description: params.description,
      lead,
      members: [lead],
      roles: Array.from(this.roles.values()),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.teams.set(params.projectId, team);
    this.members.set(leadMemberId, lead);

    logger.info(`Team created: ${teamId} for project ${params.projectId}`, {
      lead: params.lead.username,
    });

    return team;
  }

  /**
   * 添加团队成员
   */
  addTeamMember(params: {
    projectId: number;
    userId: number;
    username: string;
    email: string;
    department: string;
    roles: string[]; // role IDs
    avatar?: string;
  }): TeamMember | undefined {
    const team = this.teams.get(params.projectId);
    if (!team) return undefined;

    // 检查成员是否已存在
    const existing = team.members.find(m => m.userId === params.userId);
    if (existing) {
      logger.warn(`User ${params.username} is already a member of this team`);
      return existing;
    }

    const memberId = uuidv4();
    const roleObjects = params.roles
      .map(roleId => this.getRole(roleId))
      .filter((role): role is UserRole => role !== undefined);

    const member: TeamMember = {
      memberId,
      userId: params.userId,
      username: params.username,
      email: params.email,
      avatar: params.avatar,
      department: params.department,
      roles: roleObjects,
      joinedAt: new Date(),
      status: 'active',
    };

    team.members.push(member);
    this.members.set(memberId, member);
    team.updatedAt = new Date();

    logger.debug(`Team member added: ${params.username}`, {
      projectId: params.projectId,
      roles: params.roles,
    });

    return member;
  }

  /**
   * 更新成员角色
   */
  updateMemberRoles(
    projectId: number,
    memberId: string,
    roleIds: string[]
  ): TeamMember | undefined {
    const team = this.teams.get(projectId);
    if (!team) return undefined;

    const member = team.members.find(m => m.memberId === memberId);
    if (!member) return undefined;

    const roles = roleIds
      .map(roleId => this.getRole(roleId))
      .filter((role): role is UserRole => role !== undefined);

    member.roles = roles;
    team.updatedAt = new Date();

    logger.debug(`Member roles updated: ${member.username}`, {
      projectId,
      roles: roleIds,
    });

    return member;
  }

  /**
   * 移除团队成员
   */
  removeTeamMember(projectId: number, memberId: string): boolean {
    const team = this.teams.get(projectId);
    if (!team) return false;

    const index = team.members.findIndex(m => m.memberId === memberId);
    if (index === -1) return false;

    const member = team.members[index];
    team.members.splice(index, 1);
    this.members.delete(memberId);
    team.updatedAt = new Date();

    logger.info(`Team member removed: ${member.username}`, {
      projectId,
    });

    return true;
  }

  /**
   * 检查权限
   */
  checkPermission(params: {
    projectId: number;
    userId: number;
    permission: Permission;
    minLevel?: number;
  }): PermissionCheck {
    const team = this.teams.get(params.projectId);
    if (!team) {
      return {
        hasPermission: false,
        reason: 'Team not found',
      };
    }

    const member = team.members.find(m => m.userId === params.userId);
    if (!member || member.status !== 'active') {
      return {
        hasPermission: false,
        reason: 'User is not an active member of this team',
      };
    }

    const userMaxLevel = Math.max(...member.roles.map(r => r.level));
    if (params.minLevel && userMaxLevel < params.minLevel) {
      return {
        hasPermission: false,
        reason: `User level ${userMaxLevel} is below required level ${params.minLevel}`,
        userLevel: userMaxLevel,
        requiredLevel: params.minLevel,
      };
    }

    const hasPermission = member.roles.some(role => role.permissions.includes(params.permission));
    return {
      hasPermission,
      reason: hasPermission ? undefined : `User does not have '${params.permission}' permission`,
    };
  }

  /**
   * 获取用户的所有权限
   */
  getUserPermissions(projectId: number, userId: number): Permission[] {
    const team = this.teams.get(projectId);
    if (!team) return [];

    const member = team.members.find(m => m.userId === userId);
    if (!member) return [];

    const permissions = new Set<Permission>();
    member.roles.forEach(role => {
      role.permissions.forEach(p => permissions.add(p));
    });

    return Array.from(permissions);
  }

  /**
   * 获取用户的最高权限级别
   */
  getUserPermissionLevel(projectId: number, userId: number): number {
    const team = this.teams.get(projectId);
    if (!team) return -1;

    const member = team.members.find(m => m.userId === userId);
    if (!member) return -1;

    return Math.max(...member.roles.map(r => r.level), -1);
  }

  /**
   * 获取项目团队
   */
  getTeam(projectId: number): ProjectTeam | undefined {
    return this.teams.get(projectId);
  }

  /**
   * 获取团队成员
   */
  getTeamMembers(projectId: number, status?: 'active' | 'inactive' | 'pending'): TeamMember[] {
    const team = this.teams.get(projectId);
    if (!team) return [];

    let members = team.members;
    if (status) {
      members = members.filter(m => m.status === status);
    }
    return members;
  }

  /**
   * 获取具有特定权限的成员
   */
  getMembersWithPermission(projectId: number, permission: Permission): TeamMember[] {
    const team = this.teams.get(projectId);
    if (!team) return [];

    return team.members.filter(member =>
      member.status === 'active' &&
      member.roles.some(role => role.permissions.includes(permission))
    );
  }

  /**
   * 获取批准者列表
   */
  getApprovers(projectId: number): TeamMember[] {
    return this.getMembersWithPermission(projectId, 'approve');
  }

  /**
   * 获取审阅者列表
   */
  getReviewers(projectId: number): TeamMember[] {
    return this.getMembersWithPermission(projectId, 'review');
  }

  /**
   * 获取角色
   */
  getRole(roleId: string): UserRole | undefined {
    return this.roles.get(roleId);
  }

  /**
   * 创建自定义角色
   */
  createCustomRole(params: {
    name: string;
    description: string;
    level: number;
    permissions: Permission[];
  }): UserRole {
    const roleId = `custom-${uuidv4()}`;
    const role: UserRole = {
      roleId,
      name: params.name,
      description: params.description,
      level: params.level,
      permissions: params.permissions,
    };

    this.roles.set(roleId, role);
    logger.debug(`Custom role created: ${params.name}`);
    return role;
  }

  /**
   * 生成团队报告
   */
  generateTeamReport(projectId: number): any {
    const team = this.teams.get(projectId);
    if (!team) return null;

    const membersByRole = new Map<string, TeamMember[]>();
    team.members.forEach(member => {
      member.roles.forEach(role => {
        if (!membersByRole.has(role.roleId)) {
          membersByRole.set(role.roleId, []);
        }
        membersByRole.get(role.roleId)!.push(member);
      });
    });

    return {
      teamId: team.teamId,
      projectId: team.projectId,
      name: team.name,
      totalMembers: team.members.length,
      activeMembers: team.members.filter(m => m.status === 'active').length,
      lead: {
        username: team.lead.username,
        email: team.lead.email,
      },
      membersByRole: Object.fromEntries(
        Array.from(membersByRole.entries()).map(([roleId, members]) => [
          roleId,
          members.map(m => ({
            username: m.username,
            email: m.email,
            department: m.department,
            joinedAt: m.joinedAt,
          })),
        ])
      ),
      timeline: {
        createdAt: team.createdAt,
        updatedAt: team.updatedAt,
      },
    };
  }
}

export const teamPermissions = TeamPermissions.getInstance();
export default teamPermissions;
