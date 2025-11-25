import { v4 as uuidv4 } from 'uuid';
import logger from '../../utils/logger';

/**
 * 版本变更信息
 */
export interface VersionChange {
  changeId: string;
  type: 'add' | 'modify' | 'delete' | 'restructure';
  path: string; // JSON path to changed field
  oldValue?: any;
  newValue?: any;
  description: string;
}

/**
 * PRD 版本
 */
export interface PRDVersion {
  versionId: string;
  prdId: number;
  versionNumber: number;
  content: Record<string, any>;
  changes: VersionChange[];
  author: {
    userId: number;
    username: string;
    email: string;
  };
  message: string;
  tags?: string[]; // 'stable', 'review', 'draft', 'approved'
  createdAt: Date;
  parentVersionId?: string; // Reference to previous version
  metadata?: {
    status?: 'draft' | 'reviewing' | 'approved' | 'rejected';
    reviews?: number;
    approvals?: number;
    rejections?: number;
  };
}

/**
 * 版本比较结果
 */
export interface VersionComparison {
  versionA: string;
  versionB: string;
  changes: VersionChange[];
  similarity: number; // 0-100 percent
  summary: {
    added: number;
    modified: number;
    deleted: number;
    total: number;
  };
}

/**
 * 版本历史管理器
 * 追踪PRD的每个版本，支持版本比较和回滚
 */
export class VersionHistory {
  private versions: Map<number, PRDVersion[]> = new Map();
  private versionIndex: Map<string, PRDVersion> = new Map();
  private static instance: VersionHistory;

  private constructor() {
    logger.info('VersionHistory initialized');
  }

  /**
   * 获取单例实例
   */
  static getInstance(): VersionHistory {
    if (!VersionHistory.instance) {
      VersionHistory.instance = new VersionHistory();
    }
    return VersionHistory.instance;
  }

  /**
   * 创建新版本
   */
  createVersion(params: {
    prdId: number;
    content: Record<string, any>;
    author: {
      userId: number;
      username: string;
      email: string;
    };
    message: string;
    changes?: VersionChange[];
    tags?: string[];
    parentVersionId?: string;
  }): PRDVersion {
    if (!this.versions.has(params.prdId)) {
      this.versions.set(params.prdId, []);
    }

    const versions = this.versions.get(params.prdId)!;
    const versionNumber = versions.length + 1;
    const versionId = `v${versionNumber}-${uuidv4()}`;

    const version: PRDVersion = {
      versionId,
      prdId: params.prdId,
      versionNumber,
      content: JSON.parse(JSON.stringify(params.content)), // Deep copy
      changes: params.changes || [],
      author: params.author,
      message: params.message,
      tags: params.tags || [],
      createdAt: new Date(),
      parentVersionId: params.parentVersionId,
      metadata: {
        status: 'draft',
        reviews: 0,
        approvals: 0,
        rejections: 0,
      },
    };

    versions.push(version);
    this.versionIndex.set(versionId, version);

    logger.info(`PRD version created: ${versionId}`, {
      versionNumber,
      author: params.author.username,
    });

    return version;
  }

  /**
   * 获取版本
   */
  getVersion(versionId: string): PRDVersion | undefined {
    return this.versionIndex.get(versionId);
  }

  /**
   * 获取特定版本号的版本
   */
  getVersionByNumber(prdId: number, versionNumber: number): PRDVersion | undefined {
    const versions = this.versions.get(prdId);
    return versions?.find(v => v.versionNumber === versionNumber);
  }

  /**
   * 获取PRD的所有版本
   */
  getPRDVersions(prdId: number, limit?: number, offset?: number): PRDVersion[] {
    let versions = this.versions.get(prdId) || [];
    versions = versions.sort((a, b) => b.versionNumber - a.versionNumber);

    if (limit) {
      const start = offset || 0;
      versions = versions.slice(start, start + limit);
    }

    return versions;
  }

  /**
   * 获取最新版本
   */
  getLatestVersion(prdId: number): PRDVersion | undefined {
    const versions = this.versions.get(prdId);
    if (!versions || versions.length === 0) return undefined;
    return versions[versions.length - 1];
  }

  /**
   * 添加标签到版本
   */
  addTagToVersion(versionId: string, tag: string): PRDVersion | undefined {
    const version = this.getVersion(versionId);
    if (!version) return undefined;

    if (!version.tags) {
      version.tags = [];
    }
    if (!version.tags.includes(tag)) {
      version.tags.push(tag);
    }

    return version;
  }

  /**
   * 移除标签
   */
  removeTagFromVersion(versionId: string, tag: string): PRDVersion | undefined {
    const version = this.getVersion(versionId);
    if (!version || !version.tags) return undefined;

    version.tags = version.tags.filter(t => t !== tag);
    return version;
  }

  /**
   * 比较两个版本
   */
  compareVersions(versionIdA: string, versionIdB: string): VersionComparison | undefined {
    const versionA = this.getVersion(versionIdA);
    const versionB = this.getVersion(versionIdB);

    if (!versionA || !versionB) return undefined;

    const changes: VersionChange[] = [];
    const {
      added,
      modified,
      deleted,
    } = this.calculateDifferences(versionA.content, versionB.content, '', changes);

    return {
      versionA: versionIdA,
      versionB: versionIdB,
      changes,
      similarity: Math.round(
        ((1 - (added + modified + deleted) / (Object.keys(versionB.content).length || 1)) * 100)
      ),
      summary: {
        added,
        modified,
        deleted,
        total: added + modified + deleted,
      },
    };
  }

  /**
   * 获取版本历史时间线
   */
  getVersionTimeline(prdId: number): Array<{
    versionId: string;
    versionNumber: number;
    author: string;
    message: string;
    createdAt: Date;
    tags: string[];
  }> {
    const versions = this.getPRDVersions(prdId);
    return versions.map(v => ({
      versionId: v.versionId,
      versionNumber: v.versionNumber,
      author: v.author.username,
      message: v.message,
      createdAt: v.createdAt,
      tags: v.tags || [],
    }));
  }

  /**
   * 生成版本变更摘要
   */
  generateVersionSummary(versionId: string): any {
    const version = this.getVersion(versionId);
    if (!version) return null;

    const changesByType = new Map<string, VersionChange[]>();
    version.changes.forEach(change => {
      if (!changesByType.has(change.type)) {
        changesByType.set(change.type, []);
      }
      changesByType.get(change.type)!.push(change);
    });

    return {
      versionId: version.versionId,
      versionNumber: version.versionNumber,
      author: version.author,
      createdAt: version.createdAt,
      message: version.message,
      tags: version.tags,
      changes: {
        byType: Object.fromEntries(changesByType),
        total: version.changes.length,
      },
      metadata: version.metadata,
    };
  }

  /**
   * 获取变更频率分析
   */
  getChangeFrequency(prdId: number): any {
    const versions = this.getPRDVersions(prdId);
    const frequency = new Map<string, number>();

    versions.forEach(version => {
      version.changes.forEach(change => {
        const path = change.path.split('.')[0]; // Group by top-level section
        frequency.set(path, (frequency.get(path) || 0) + 1);
      });
    });

    return Object.fromEntries(
      Array.from(frequency.entries()).sort((a, b) => b[1] - a[1])
    );
  }

  /**
   * 记录版本状态变更
   */
  updateVersionStatus(
    versionId: string,
    status: 'draft' | 'reviewing' | 'approved' | 'rejected'
  ): PRDVersion | undefined {
    const version = this.getVersion(versionId);
    if (!version || !version.metadata) return undefined;

    version.metadata.status = status;
    return version;
  }

  /**
   * 计算两个对象之间的差异
   */
  private calculateDifferences(
    objA: any,
    objB: any,
    path: string,
    changes: VersionChange[]
  ): { added: number; modified: number; deleted: number } {
    let added = 0;
    let modified = 0;
    let deleted = 0;

    const keysA = new Set(Object.keys(objA));
    const keysB = new Set(Object.keys(objB));

    // Check for modified and deleted
    keysA.forEach(key => {
      const newPath = path ? `${path}.${key}` : key;
      if (keysB.has(key)) {
        if (typeof objA[key] === 'object' && typeof objB[key] === 'object') {
          const result = this.calculateDifferences(
            objA[key],
            objB[key],
            newPath,
            changes
          );
          added += result.added;
          modified += result.modified;
          deleted += result.deleted;
        } else if (objA[key] !== objB[key]) {
          changes.push({
            changeId: uuidv4(),
            type: 'modify',
            path: newPath,
            oldValue: objA[key],
            newValue: objB[key],
            description: `Changed ${key}`,
          });
          modified++;
        }
      } else {
        changes.push({
          changeId: uuidv4(),
          type: 'delete',
          path: newPath,
          oldValue: objA[key],
          description: `Deleted ${key}`,
        });
        deleted++;
      }
    });

    // Check for added
    keysB.forEach(key => {
      if (!keysA.has(key)) {
        const newPath = path ? `${path}.${key}` : key;
        changes.push({
          changeId: uuidv4(),
          type: 'add',
          path: newPath,
          newValue: objB[key],
          description: `Added ${key}`,
        });
        added++;
      }
    });

    return { added, modified, deleted };
  }

  /**
   * 清除旧版本（保留最近N个版本）
   */
  cleanupOldVersions(prdId: number, keepCount: number = 10): number {
    const versions = this.versions.get(prdId);
    if (!versions || versions.length <= keepCount) return 0;

    const removed = versions.splice(0, versions.length - keepCount);
    removed.forEach(v => {
      this.versionIndex.delete(v.versionId);
    });

    logger.info(`Cleaned up ${removed.length} old versions for PRD ${prdId}`);
    return removed.length;
  }
}

export const versionHistory = VersionHistory.getInstance();
export default versionHistory;
