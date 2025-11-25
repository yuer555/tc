/**
 * PRD Template
 */
export interface PRDTemplate {
  id: string;
  name: string;
  category: 'industry' | 'feature' | 'workflow' | 'custom';
  industry?: string;
  description: string;
  tags: string[];
  content: {
    overview?: string;
    features?: FeatureTemplate[];
    dataModel?: DataModelTemplate;
    workflows?: WorkflowTemplate[];
    nonFunctionalRequirements?: NFRTemplate;
    riskAnalysis?: RiskTemplate[];
  };
  metadata?: {
    author?: string;
    version?: string;
    createdAt?: number;
    updatedAt?: number;
    usageCount?: number;
  };
}

/**
 * Feature Template
 */
export interface FeatureTemplate {
  id: string;
  name: string;
  description: string;
  userStories?: string[];
  acceptanceCriteria?: string[];
  priority?: 'critical' | 'high' | 'medium' | 'low';
}

/**
 * Data Model Template
 */
export interface DataModelTemplate {
  entities: EntityTemplate[];
  globalInvariants?: string[];
}

/**
 * Entity Template
 */
export interface EntityTemplate {
  name: string;
  attributes: {
    name: string;
    type: string;
    required: boolean;
  }[];
  relationships?: {
    entity: string;
    type: 'one-to-one' | 'one-to-many' | 'many-to-many';
  }[];
}

/**
 * Workflow Template
 */
export interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
  steps: WorkflowStepTemplate[];
}

/**
 * Workflow Step Template
 */
export interface WorkflowStepTemplate {
  id: string;
  name: string;
  description?: string;
  type: 'action' | 'decision' | 'state' | 'event';
  resultStates?: string[];
  conditions?: string[];
}

/**
 * NFR Template
 */
export interface NFRTemplate {
  performance?: PerformanceNFR;
  security?: SecurityNFR;
  scalability?: ScalabilityNFR;
  availability?: AvailabilityNFR;
}

/**
 * Performance NFR
 */
export interface PerformanceNFR {
  responseTime?: string;
  throughput?: string;
  concurrentUsers?: number;
  dataProcessingCapacity?: string;
}

/**
 * Security NFR
 */
export interface SecurityNFR {
  authentication?: string;
  authorization?: string;
  encryption?: string;
  dataProtection?: string;
}

/**
 * Scalability NFR
 */
export interface ScalabilityNFR {
  horizontalScaling?: boolean;
  verticalScaling?: boolean;
  loadBalancing?: string;
  caching?: string;
}

/**
 * Availability NFR
 */
export interface AvailabilityNFR {
  uptime?: number;
  backupStrategy?: string;
  disasterRecovery?: string;
  maintenance?: string;
}

/**
 * Risk Template
 */
export interface RiskTemplate {
  id: string;
  description: string;
  likelihood: 'low' | 'medium' | 'high';
  impact: 'low' | 'medium' | 'high';
  mitigation?: string;
}

/**
 * Template Library
 * Manages PRD templates and presets
 */
export class TemplateLibrary {
  private templates: Map<string, PRDTemplate> = new Map();
  private categories: Map<string, PRDTemplate[]> = new Map();

  constructor() {
    this.initializeDefaultTemplates();
  }

  /**
   * Add template to library
   */
  addTemplate(template: PRDTemplate): void {
    this.templates.set(template.id, template);

    // Update category index
    if (!this.categories.has(template.category)) {
      this.categories.set(template.category, []);
    }
    this.categories.get(template.category)!.push(template);
  }

  /**
   * Get template by ID
   */
  getTemplate(templateId: string): PRDTemplate | undefined {
    return this.templates.get(templateId);
  }

  /**
   * Get templates by category
   */
  getTemplatesByCategory(
    category: 'industry' | 'feature' | 'workflow' | 'custom'
  ): PRDTemplate[] {
    return this.categories.get(category) || [];
  }

  /**
   * Get templates by industry
   */
  getTemplatesByIndustry(industry: string): PRDTemplate[] {
    return Array.from(this.templates.values()).filter(
      (t) => t.industry === industry
    );
  }

  /**
   * Search templates by tags
   */
  searchByTags(tags: string[]): PRDTemplate[] {
    return Array.from(this.templates.values()).filter((t) =>
      tags.some((tag) => t.tags.includes(tag))
    );
  }

  /**
   * Get all templates
   */
  getAllTemplates(): PRDTemplate[] {
    return Array.from(this.templates.values());
  }

  /**
   * Get template metadata
   */
  getTemplateMetadata(templateId: string): Record<string, any> | null {
    const template = this.templates.get(templateId);
    if (!template) {
      return null;
    }

    return {
      id: template.id,
      name: template.name,
      category: template.category,
      industry: template.industry,
      description: template.description,
      tags: template.tags,
      metadata: template.metadata,
      contentSections: Object.keys(template.content).filter(
        (k) => (template.content as any)[k]
      ),
    };
  }

  /**
   * Merge templates
   */
  mergeTemplates(templateIds: string[]): PRDTemplate {
    const mergedContent: PRDTemplate['content'] = {};
    const allTags = new Set<string>();

    templateIds.forEach((id) => {
      const template = this.templates.get(id);
      if (!template) {
        return;
      }

      // Merge features
      if (template.content.features?.length) {
        if (!mergedContent.features) {
          mergedContent.features = [];
        }
        mergedContent.features.push(...template.content.features);
      }

      // Merge data models
      if (template.content.dataModel) {
        if (!mergedContent.dataModel) {
          mergedContent.dataModel = { entities: [] };
        }
        mergedContent.dataModel.entities.push(
          ...template.content.dataModel.entities
        );
        if (template.content.dataModel.globalInvariants) {
          if (!mergedContent.dataModel.globalInvariants) {
            mergedContent.dataModel.globalInvariants = [];
          }
          mergedContent.dataModel.globalInvariants.push(
            ...template.content.dataModel.globalInvariants
          );
        }
      }

      // Merge workflows
      if (template.content.workflows?.length) {
        if (!mergedContent.workflows) {
          mergedContent.workflows = [];
        }
        mergedContent.workflows.push(...template.content.workflows);
      }

      // Merge NFR
      if (template.content.nonFunctionalRequirements) {
        if (!mergedContent.nonFunctionalRequirements) {
          mergedContent.nonFunctionalRequirements = {};
        }
        Object.assign(
          mergedContent.nonFunctionalRequirements,
          template.content.nonFunctionalRequirements
        );
      }

      // Merge risks
      if (template.content.riskAnalysis?.length) {
        if (!mergedContent.riskAnalysis) {
          mergedContent.riskAnalysis = [];
        }
        mergedContent.riskAnalysis.push(...template.content.riskAnalysis);
      }

      // Collect tags
      template.tags.forEach((tag) => allTags.add(tag));
    });

    return {
      id: `merged_${Date.now()}`,
      name: 'Merged Template',
      category: 'custom',
      description: `Merged from ${templateIds.length} templates`,
      tags: Array.from(allTags),
      content: mergedContent,
      metadata: {
        createdAt: Date.now(),
      },
    };
  }

  /**
   * Initialize default templates
   */
  private initializeDefaultTemplates(): void {
    // SaaS Application Template
    this.addTemplate({
      id: 'saas-app',
      name: 'SaaS Application',
      category: 'industry',
      industry: 'SaaS',
      description:
        'Standard template for SaaS applications with multi-tenant support',
      tags: ['saas', 'cloud', 'multi-tenant', 'web'],
      content: {
        overview:
          'A cloud-based Software-as-a-Service (SaaS) application providing [service description]',
        features: [
          {
            id: 'auth',
            name: 'Authentication & Authorization',
            description: 'User authentication and role-based access control',
            priority: 'critical',
            userStories: [
              'As a user, I can sign up with email and password',
              'As an admin, I can manage user roles and permissions',
            ],
          },
          {
            id: 'billing',
            name: 'Billing & Subscription',
            description: 'Subscription management and payment processing',
            priority: 'critical',
            userStories: [
              'As a user, I can subscribe to different plans',
              'As a system, I can process recurring payments',
            ],
          },
        ],
        nonFunctionalRequirements: {
          performance: {
            responseTime: '< 200ms',
            throughput: '1000 requests/sec',
            concurrentUsers: 10000,
          },
          security: {
            authentication: 'OAuth 2.0 + JWT',
            encryption: 'TLS 1.3 + AES-256',
            dataProtection: 'GDPR compliant',
          },
          availability: {
            uptime: 99.99,
            backupStrategy: 'Daily automated backups',
            disasterRecovery: 'RTO: 1 hour, RPO: 15 minutes',
          },
        },
      },
      metadata: {
        author: 'Template Library',
        version: '1.0',
        createdAt: Date.now(),
      },
    });

    // Mobile App Template
    this.addTemplate({
      id: 'mobile-app',
      name: 'Mobile Application',
      category: 'industry',
      industry: 'Mobile',
      description: 'Standard template for iOS/Android mobile applications',
      tags: ['mobile', 'ios', 'android', 'app'],
      content: {
        features: [
          {
            id: 'offline',
            name: 'Offline Support',
            description: 'Work offline with automatic sync when online',
            priority: 'high',
          },
          {
            id: 'push',
            name: 'Push Notifications',
            description: 'Real-time push notifications to users',
            priority: 'high',
          },
        ],
        nonFunctionalRequirements: {
          performance: {
            responseTime: '< 100ms',
            concurrentUsers: 100000,
          },
          availability: {
            uptime: 99.9,
            backupStrategy: 'Cloud-based backup',
          },
        },
      },
      metadata: {
        author: 'Template Library',
        version: '1.0',
        createdAt: Date.now(),
      },
    });

    // E-Commerce Template
    this.addTemplate({
      id: 'ecommerce',
      name: 'E-Commerce Platform',
      category: 'industry',
      industry: 'E-Commerce',
      description:
        'Comprehensive template for online retail and marketplace platforms',
      tags: ['ecommerce', 'marketplace', 'shopping', 'payment'],
      content: {
        features: [
          {
            id: 'catalog',
            name: 'Product Catalog',
            description: 'Browse and search products',
            priority: 'critical',
          },
          {
            id: 'cart',
            name: 'Shopping Cart',
            description: 'Add and manage items in cart',
            priority: 'critical',
          },
          {
            id: 'checkout',
            name: 'Checkout Process',
            description: 'Secure payment and order completion',
            priority: 'critical',
          },
          {
            id: 'inventory',
            name: 'Inventory Management',
            description: 'Track stock levels and availability',
            priority: 'high',
          },
        ],
        nonFunctionalRequirements: {
          performance: {
            responseTime: '< 150ms',
            throughput: '5000 requests/sec',
          },
          security: {
            authentication: 'OAuth 2.0',
            encryption: 'PCI-DSS compliant',
          },
        },
      },
      metadata: {
        author: 'Template Library',
        version: '1.0',
        createdAt: Date.now(),
      },
    });

    // CRM Template
    this.addTemplate({
      id: 'crm',
      name: 'Customer Relationship Management',
      category: 'industry',
      industry: 'CRM',
      description: 'Template for CRM systems managing customer interactions',
      tags: ['crm', 'sales', 'customer', 'enterprise'],
      content: {
        features: [
          {
            id: 'contacts',
            name: 'Contact Management',
            description: 'Store and manage customer contact information',
            priority: 'critical',
          },
          {
            id: 'pipeline',
            name: 'Sales Pipeline',
            description: 'Track deals through sales stages',
            priority: 'critical',
          },
          {
            id: 'reports',
            name: 'Reporting & Analytics',
            description: 'Generate sales and performance reports',
            priority: 'high',
          },
        ],
      },
      metadata: {
        author: 'Template Library',
        version: '1.0',
        createdAt: Date.now(),
      },
    });

    // Feature: User Management
    this.addTemplate({
      id: 'feature-user-mgmt',
      name: 'User Management Feature',
      category: 'feature',
      description: 'Reusable user management feature components',
      tags: ['user', 'management', 'auth', 'roles'],
      content: {
        features: [
          {
            id: 'user-mgmt',
            name: 'User Management',
            description: 'Complete user lifecycle management',
            priority: 'critical',
            userStories: [
              'As admin, I can create, read, update, delete users',
              'As admin, I can assign roles to users',
              'As user, I can update my profile',
            ],
            acceptanceCriteria: [
              'Users can be created with email and password',
              'Admin can manage user roles',
              'Password reset functionality works',
            ],
          },
        ],
        dataModel: {
          entities: [
            {
              name: 'User',
              attributes: [
                { name: 'id', type: 'UUID', required: true },
                { name: 'email', type: 'String', required: true },
                { name: 'passwordHash', type: 'String', required: true },
                { name: 'roles', type: 'Array<Role>', required: false },
                { name: 'createdAt', type: 'Timestamp', required: true },
              ],
            },
            {
              name: 'Role',
              attributes: [
                { name: 'id', type: 'UUID', required: true },
                { name: 'name', type: 'String', required: true },
                { name: 'permissions', type: 'Array<Permission>', required: false },
              ],
            },
          ],
        },
      },
      metadata: {
        author: 'Template Library',
        version: '1.0',
        createdAt: Date.now(),
      },
    });

    // Feature: Payment Processing
    this.addTemplate({
      id: 'feature-payment',
      name: 'Payment Processing Feature',
      category: 'feature',
      description: 'Reusable payment processing components',
      tags: ['payment', 'billing', 'stripe', 'transaction'],
      content: {
        features: [
          {
            id: 'payment-processing',
            name: 'Payment Processing',
            description: 'Secure payment processing',
            priority: 'critical',
            acceptanceCriteria: [
              'Credit card payments are processed securely',
              'Payment confirmations are sent to users',
              'Failed payments are handled gracefully',
            ],
          },
        ],
        nonFunctionalRequirements: {
          security: {
            encryption: 'PCI-DSS Level 1',
            dataProtection: 'Tokenization required',
          },
        },
      },
      metadata: {
        author: 'Template Library',
        version: '1.0',
        createdAt: Date.now(),
      },
    });
  }
}

// Singleton instance
export const templateLibrary = new TemplateLibrary();
