/**
 * Preset Category
 */
export type PresetCategory =
  | 'feature'
  | 'workflow'
  | 'dataModel'
  | 'nfr'
  | 'risk'
  | 'useCase';

/**
 * Preset Item
 */
export interface PresetItem {
  id: string;
  category: PresetCategory;
  name: string;
  description: string;
  tags: string[];
  content: Record<string, any>;
  metadata?: {
    industry?: string;
    complexity?: 'simple' | 'medium' | 'complex';
    createdAt?: number;
    usageCount?: number;
  };
}

/**
 * Preset Manager
 * Manages reusable PRD components and presets
 */
export class PresetManager {
  private presets: Map<string, PresetItem> = new Map();
  private categories: Map<PresetCategory, PresetItem[]> = new Map();

  constructor() {
    this.initializeDefaultPresets();
  }

  /**
   * Add preset item
   */
  addPreset(preset: PresetItem): void {
    this.presets.set(preset.id, preset);

    if (!this.categories.has(preset.category)) {
      this.categories.set(preset.category, []);
    }
    this.categories.get(preset.category)!.push(preset);
  }

  /**
   * Get preset by ID
   */
  getPreset(presetId: string): PresetItem | undefined {
    return this.presets.get(presetId);
  }

  /**
   * Get presets by category
   */
  getPresetsByCategory(category: PresetCategory): PresetItem[] {
    return this.categories.get(category) || [];
  }

  /**
   * Search presets by tags
   */
  searchByTags(tags: string[]): PresetItem[] {
    return Array.from(this.presets.values()).filter((p) =>
      tags.some((tag) => p.tags.includes(tag))
    );
  }

  /**
   * Get presets by industry
   */
  getPresetsByIndustry(industry: string): PresetItem[] {
    return Array.from(this.presets.values()).filter(
      (p) => p.metadata?.industry === industry
    );
  }

  /**
   * Get all presets
   */
  getAllPresets(): PresetItem[] {
    return Array.from(this.presets.values());
  }

  /**
   * Combine multiple presets
   */
  combinePresets(presetIds: string[]): Record<string, any> {
    const combined: Record<string, any> = {
      features: [],
      workflows: [],
      entities: [],
      risks: [],
      nfr: {},
    };

    presetIds.forEach((id) => {
      const preset = this.presets.get(id);
      if (!preset) {
        return;
      }

      // Combine based on category
      switch (preset.category) {
        case 'feature':
          combined.features.push(preset.content);
          break;
        case 'workflow':
          combined.workflows.push(preset.content);
          break;
        case 'dataModel':
          if (preset.content.entities) {
            combined.entities.push(...preset.content.entities);
          }
          break;
        case 'nfr':
          Object.assign(combined.nfr, preset.content);
          break;
        case 'risk':
          combined.risks.push(preset.content);
          break;
      }

      // Track usage
      if (preset.metadata) {
        preset.metadata.usageCount = (preset.metadata.usageCount || 0) + 1;
      }
    });

    return combined;
  }

  /**
   * Get popular presets
   */
  getPopularPresets(limit: number = 10): PresetItem[] {
    return Array.from(this.presets.values())
      .sort((a, b) => (b.metadata?.usageCount || 0) - (a.metadata?.usageCount || 0))
      .slice(0, limit);
  }

  /**
   * Initialize default presets
   */
  private initializeDefaultPresets(): void {
    // Feature Presets
    this.addPreset({
      id: 'feat-search',
      category: 'feature',
      name: 'Full-Text Search',
      description:
        'Comprehensive full-text search with filters and sorting',
      tags: ['search', 'filter', 'elastic', 'query'],
      content: {
        id: 'search',
        name: 'Full-Text Search',
        description:
          'Users can search across all content with advanced filtering options',
        priority: 'high',
        userStories: [
          'As a user, I can search by keywords',
          'As a user, I can filter results by category',
          'As a user, I can sort results by relevance or date',
        ],
        acceptanceCriteria: [
          'Search results are returned in < 500ms',
          'Supports fuzzy matching for typos',
          'Filters work correctly in combination',
        ],
      },
      metadata: {
        complexity: 'medium',
        createdAt: Date.now(),
        usageCount: 15,
      },
    });

    this.addPreset({
      id: 'feat-notifications',
      category: 'feature',
      name: 'Real-time Notifications',
      description:
        'Push notifications, in-app alerts, and email notifications',
      tags: ['notification', 'alert', 'realtime', 'email'],
      content: {
        id: 'notifications',
        name: 'Notification System',
        description:
          'Multi-channel notifications (push, in-app, email) with user preferences',
        priority: 'high',
        userStories: [
          'As a user, I can receive push notifications',
          'As a user, I can configure notification preferences',
          'As an admin, I can send bulk notifications',
        ],
      },
      metadata: {
        complexity: 'complex',
        createdAt: Date.now(),
        usageCount: 22,
      },
    });

    this.addPreset({
      id: 'feat-export',
      category: 'feature',
      name: 'Data Export',
      description:
        'Export data in multiple formats (CSV, JSON, PDF, Excel)',
      tags: ['export', 'csv', 'json', 'pdf', 'download'],
      content: {
        id: 'export',
        name: 'Data Export',
        description:
          'Users can export data in various formats for analysis and sharing',
        priority: 'medium',
        userStories: [
          'As a user, I can export data as CSV',
          'As a user, I can export data as PDF report',
          'As a user, I can schedule automated exports',
        ],
      },
      metadata: {
        complexity: 'simple',
        createdAt: Date.now(),
        usageCount: 18,
      },
    });

    // Workflow Presets
    this.addPreset({
      id: 'wf-approval',
      category: 'workflow',
      name: 'Approval Workflow',
      description:
        'Multi-level approval workflow with notifications and escalation',
      tags: ['approval', 'workflow', 'review', 'escalation'],
      content: {
        id: 'approval-workflow',
        name: 'Approval Workflow',
        description: 'Document or request approval process',
        steps: [
          {
            id: 'submit',
            name: 'Submit for Approval',
            type: 'action',
            resultStates: ['pending-approval'],
          },
          {
            id: 'review',
            name: 'Review Submission',
            type: 'decision',
            resultStates: ['approved', 'rejected'],
            conditions: ['Reviewer available', 'Request valid'],
          },
          {
            id: 'notify',
            name: 'Send Notification',
            type: 'action',
            resultStates: ['completed'],
          },
        ],
      },
      metadata: {
        complexity: 'medium',
        createdAt: Date.now(),
        usageCount: 25,
      },
    });

    this.addPreset({
      id: 'wf-order',
      category: 'workflow',
      name: 'Order Processing',
      description:
        'E-commerce order processing workflow from purchase to delivery',
      tags: ['order', 'ecommerce', 'shipping', 'delivery'],
      content: {
        id: 'order-workflow',
        name: 'Order Processing',
        steps: [
          {
            id: 'order-created',
            name: 'Order Created',
            type: 'state',
            resultStates: ['order-created'],
          },
          {
            id: 'payment',
            name: 'Process Payment',
            type: 'action',
            resultStates: ['payment-confirmed', 'payment-failed'],
          },
          {
            id: 'inventory',
            name: 'Check Inventory',
            type: 'decision',
            conditions: ['Stock available'],
            resultStates: ['in-stock', 'backorder'],
          },
          {
            id: 'ship',
            name: 'Ship Order',
            type: 'action',
            resultStates: ['shipped'],
          },
        ],
      },
      metadata: {
        complexity: 'complex',
        createdAt: Date.now(),
        usageCount: 30,
      },
    });

    // Data Model Presets
    this.addPreset({
      id: 'dm-user-profile',
      category: 'dataModel',
      name: 'User Profile Model',
      description: 'Standard user profile data model with preferences',
      tags: ['user', 'profile', 'preferences', 'data'],
      content: {
        entities: [
          {
            name: 'User',
            attributes: [
              { name: 'id', type: 'UUID', required: true },
              { name: 'email', type: 'String', required: true },
              { name: 'firstName', type: 'String', required: false },
              { name: 'lastName', type: 'String', required: false },
              { name: 'profilePicture', type: 'URL', required: false },
              { name: 'bio', type: 'Text', required: false },
              { name: 'createdAt', type: 'Timestamp', required: true },
              { name: 'updatedAt', type: 'Timestamp', required: true },
            ],
          },
          {
            name: 'UserPreferences',
            attributes: [
              { name: 'userId', type: 'UUID', required: true },
              { name: 'theme', type: 'String', required: false },
              { name: 'language', type: 'String', required: false },
              { name: 'notifications', type: 'JSON', required: false },
            ],
            relationships: [
              {
                entity: 'User',
                type: 'one-to-one',
              },
            ],
          },
        ],
      },
      metadata: {
        complexity: 'simple',
        createdAt: Date.now(),
        usageCount: 40,
      },
    });

    this.addPreset({
      id: 'dm-product-catalog',
      category: 'dataModel',
      name: 'Product Catalog Model',
      description:
        'E-commerce product catalog with categories and inventory',
      tags: ['product', 'catalog', 'ecommerce', 'inventory'],
      content: {
        entities: [
          {
            name: 'Product',
            attributes: [
              { name: 'id', type: 'UUID', required: true },
              { name: 'name', type: 'String', required: true },
              { name: 'description', type: 'Text', required: false },
              { name: 'price', type: 'Decimal', required: true },
              { name: 'categoryId', type: 'UUID', required: true },
            ],
          },
          {
            name: 'Category',
            attributes: [
              { name: 'id', type: 'UUID', required: true },
              { name: 'name', type: 'String', required: true },
              { name: 'description', type: 'Text', required: false },
            ],
          },
          {
            name: 'Inventory',
            attributes: [
              { name: 'productId', type: 'UUID', required: true },
              { name: 'quantity', type: 'Integer', required: true },
              { name: 'lastUpdated', type: 'Timestamp', required: true },
            ],
          },
        ],
      },
      metadata: {
        complexity: 'medium',
        createdAt: Date.now(),
        usageCount: 35,
      },
    });

    // NFR Presets
    this.addPreset({
      id: 'nfr-enterprise',
      category: 'nfr',
      name: 'Enterprise Requirements',
      description:
        'Non-functional requirements for enterprise-grade applications',
      tags: ['enterprise', 'security', 'performance', 'availability'],
      content: {
        performance: {
          responseTime: '< 200ms',
          throughput: '10000 requests/sec',
          concurrentUsers: 100000,
        },
        security: {
          authentication: 'OAuth 2.0 + MFA',
          encryption: 'TLS 1.3 + AES-256',
          dataProtection: 'GDPR, HIPAA compliant',
        },
        availability: {
          uptime: 99.99,
          backupStrategy: 'Real-time replication',
          disasterRecovery: 'RTO: 15 min, RPO: 5 min',
        },
      },
      metadata: {
        complexity: 'complex',
        createdAt: Date.now(),
        usageCount: 28,
      },
    });

    this.addPreset({
      id: 'nfr-startup',
      category: 'nfr',
      name: 'Startup Requirements',
      description: 'Lean non-functional requirements for MVP applications',
      tags: ['startup', 'mvp', 'lean', 'cost-effective'],
      content: {
        performance: {
          responseTime: '< 500ms',
          throughput: '100 requests/sec',
          concurrentUsers: 1000,
        },
        security: {
          authentication: 'Basic Auth + JWT',
          encryption: 'HTTPS',
        },
        availability: {
          uptime: 99.0,
          backupStrategy: 'Daily backups',
        },
      },
      metadata: {
        complexity: 'simple',
        createdAt: Date.now(),
        usageCount: 20,
      },
    });

    // Risk Presets
    this.addPreset({
      id: 'risk-security',
      category: 'risk',
      name: 'Security Risk',
      description: 'Common security-related risks and mitigations',
      tags: ['security', 'risk', 'breach', 'threat'],
      content: {
        id: 'security-risk',
        description: 'Data breach or unauthorized access',
        likelihood: 'medium',
        impact: 'high',
        mitigation:
          'Implement encryption, access controls, audit logging, and regular security audits',
      },
      metadata: {
        createdAt: Date.now(),
        usageCount: 32,
      },
    });

    this.addPreset({
      id: 'risk-performance',
      category: 'risk',
      name: 'Performance Risk',
      description: 'Performance degradation or system overload risks',
      tags: ['performance', 'risk', 'scalability', 'load'],
      content: {
        id: 'performance-risk',
        description: 'System unable to handle peak load',
        likelihood: 'medium',
        impact: 'high',
        mitigation:
          'Implement caching, load balancing, auto-scaling, and performance monitoring',
      },
      metadata: {
        createdAt: Date.now(),
        usageCount: 18,
      },
    });
  }
}

// Singleton instance
export const presetManager = new PresetManager();
