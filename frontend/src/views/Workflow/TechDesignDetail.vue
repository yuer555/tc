<template>
  <div class="tech-design-detail-container">
    <!-- Header -->
    <div class="header-actions">
      <el-button type="primary" text @click="goBack">
        <el-icon><ArrowLeft /></el-icon>
        返回
      </el-button>
      <div class="action-buttons">
        <el-button type="primary" @click="editDesign">编辑</el-button>
        <el-button @click="downloadDesign">下载</el-button>
        <el-button type="danger" @click="deleteDesign">删除</el-button>
      </div>
    </div>

    <!-- Main content -->
    <el-card class="main-card">
      <template #header>
        <div class="card-header">
          <span class="title">{{ design?.title }}</span>
          <el-tag type="success">{{ design?.version }}</el-tag>
        </div>
      </template>

      <el-tabs v-model="activeTab">
        <!-- Overview tab -->
        <el-tab-pane label="概览" name="overview">
          <el-descriptions :column="2" border>
            <el-descriptions-item label="PRD">{{ design?.prdTitle }}</el-descriptions-item>
            <el-descriptions-item label="项目">{{ design?.projectName }}</el-descriptions-item>
            <el-descriptions-item label="状态">
              <el-tag :type="getStatusType(design?.status)">{{ getStatusLabel(design?.status) }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="架构风格">{{ design?.architecture }}</el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ design?.createdAt }}</el-descriptions-item>
            <el-descriptions-item label="更新时间">{{ design?.updatedAt }}</el-descriptions-item>
          </el-descriptions>
        </el-tab-pane>

        <!-- Architecture tab -->
        <el-tab-pane label="架构设计" name="architecture">
          <div class="architecture-section">
            <h3>系统架构</h3>
            <div class="architecture-diagram">
              <svg width="100%" height="400" viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
                <!-- Frontend -->
                <rect x="50" y="50" width="150" height="80" fill="#e6f7ff" stroke="#1890ff" stroke-width="2" rx="4" />
                <text x="125" y="95" text-anchor="middle" font-size="14" font-weight="bold">前端应用</text>
                <text x="125" y="115" text-anchor="middle" font-size="12">Vue 3 + TypeScript</text>

                <!-- API Gateway -->
                <rect x="300" y="50" width="150" height="80" fill="#f0f5ff" stroke="#1890ff" stroke-width="2" rx="4" />
                <text x="375" y="95" text-anchor="middle" font-size="14" font-weight="bold">API网关</text>
                <text x="375" y="115" text-anchor="middle" font-size="12">Nginx/Spring Cloud</text>

                <!-- Services -->
                <rect x="50" y="200" width="130" height="80" fill="#f6f8fb" stroke="#1890ff" stroke-width="2" rx="4" />
                <text x="115" y="235" text-anchor="middle" font-size="12" font-weight="bold">项目管理</text>
                <text x="115" y="255" text-anchor="middle" font-size="11">服务</text>

                <rect x="220" y="200" width="130" height="80" fill="#f6f8fb" stroke="#1890ff" stroke-width="2" rx="4" />
                <text x="285" y="235" text-anchor="middle" font-size="12" font-weight="bold">Idea管理</text>
                <text x="285" y="255" text-anchor="middle" font-size="11">服务</text>

                <rect x="390" y="200" width="130" height="80" fill="#f6f8fb" stroke="#1890ff" stroke-width="2" rx="4" />
                <text x="455" y="235" text-anchor="middle" font-size="12" font-weight="bold">AI生成</text>
                <text x="455" y="255" text-anchor="middle" font-size="11">服务</text>

                <!-- Database -->
                <rect x="600" y="200" width="130" height="80" fill="#f9f0ff" stroke="#722ed1" stroke-width="2" rx="4" />
                <text x="665" y="235" text-anchor="middle" font-size="12" font-weight="bold">数据库</text>
                <text x="665" y="255" text-anchor="middle" font-size="11">MySQL + Redis</text>

                <!-- Arrows -->
                <line x1="200" y1="90" x2="300" y2="90" stroke="#1890ff" stroke-width="2" marker-end="url(#arrowhead)" />
                <line x1="375" y1="130" x2="115" y2="200" stroke="#1890ff" stroke-width="1.5" marker-end="url(#arrowhead)" />
                <line x1="375" y1="130" x2="285" y2="200" stroke="#1890ff" stroke-width="1.5" marker-end="url(#arrowhead)" />
                <line x1="375" y1="130" x2="455" y2="200" stroke="#1890ff" stroke-width="1.5" marker-end="url(#arrowhead)" />
                <line x1="520" y1="240" x2="600" y2="240" stroke="#722ed1" stroke-width="2" marker-end="url(#arrowhead2)" />

                <defs>
                  <marker id="arrowhead" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                    <polygon points="0 0, 10 3, 0 6" fill="#1890ff" />
                  </marker>
                  <marker id="arrowhead2" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                    <polygon points="0 0, 10 3, 0 6" fill="#722ed1" />
                  </marker>
                </defs>
              </svg>
            </div>

            <h3>架构特点</h3>
            <ul>
              <li v-for="feature in design?.architectureFeatures" :key="feature">
                {{ feature }}
              </li>
            </ul>
          </div>
        </el-tab-pane>

        <!-- Technology Stack tab -->
        <el-tab-pane label="技术栈" name="techstack">
          <div class="techstack-section">
            <el-table :data="design?.techStackDetails" stripe>
              <el-table-column prop="layer" label="层级" width="150" />
              <el-table-column prop="technology" label="技术" width="200" />
              <el-table-column prop="version" label="版本" width="100" />
              <el-table-column prop="reason" label="选择原因" />
            </el-table>
          </div>
        </el-tab-pane>

        <!-- API Design tab -->
        <el-tab-pane label="API设计" name="api">
          <div class="api-section">
            <h3>核心API接口</h3>
            <div v-for="api in design?.apis" :key="api.id" class="api-item">
              <div class="api-header">
                <el-tag :type="getMethodType(api.method)">{{ api.method }}</el-tag>
                <code>{{ api.endpoint }}</code>
              </div>
              <p>{{ api.description }}</p>
              <div v-if="api.params" class="api-details">
                <strong>参数:</strong>
                <pre>{{ api.params }}</pre>
              </div>
            </div>
          </div>
        </el-tab-pane>

        <!-- Deployment tab -->
        <el-tab-pane label="部署方案" name="deployment">
          <div class="deployment-section">
            <h3>部署架构</h3>
            <ul>
              <li v-for="item in design?.deploymentItems" :key="item">{{ item }}</li>
            </ul>

            <h3>环境配置</h3>
            <el-descriptions :column="2" border>
              <el-descriptions-item label="开发环境">Docker Compose</el-descriptions-item>
              <el-descriptions-item label="测试环境">Kubernetes</el-descriptions-item>
              <el-descriptions-item label="生产环境">Kubernetes + Cloud CDN</el-descriptions-item>
              <el-descriptions-item label="监控方案">Prometheus + Grafana</el-descriptions-item>
            </el-descriptions>
          </div>
        </el-tab-pane>

        <!-- Risk Assessment tab -->
        <el-tab-pane label="风险评估" name="risks">
          <div class="risks-section">
            <el-table :data="design?.risks" stripe>
              <el-table-column prop="risk" label="风险" width="200" />
              <el-table-column prop="severity" label="严重程度">
                <template #default="{ row }">
                  <el-tag :type="getSeverityType(row.severity)">{{ row.severity }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="mitigation" label="缓解方案" />
            </el-table>
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft } from '@element-plus/icons-vue'

const router = useRouter()
const activeTab = ref('overview')

// Mock data
const design = ref<any>({
  id: 1,
  title: '企业级项目管理系统 - 技术方案 v1.0',
  version: 'v1.0',
  prdTitle: '企业级项目管理系统 - PRD v1.0',
  projectName: '企业级项目管理平台',
  status: 'approved',
  architecture: '微服务 + SPA',
  createdAt: '2024-01-16 10:00:00',
  updatedAt: '2024-01-17 14:30:00',
  architectureFeatures: [
    '前后端分离架构，提高开发效率',
    '采用微服务架构，实现高可扩展性',
    '使用缓存策略优化性能',
    '完整的日志和监控体系',
    '支持水平扩展和负载均衡'
  ],
  techStackDetails: [
    {
      layer: '前端',
      technology: 'Vue 3',
      version: '3.3.0',
      reason: '性能优异，开发体验好，生态完善'
    },
    {
      layer: '前端',
      technology: 'TypeScript',
      version: '5.x',
      reason: '提高代码质量，增强可维护性'
    },
    {
      layer: '后端',
      technology: 'Spring Boot',
      version: '3.1.7',
      reason: '成熟稳定，功能完整，社区活跃'
    },
    {
      layer: '数据库',
      technology: 'MySQL',
      version: '8.0',
      reason: '关系型数据库，适合结构化数据'
    },
    {
      layer: '缓存',
      technology: 'Redis',
      version: '7.0',
      reason: '性能优异，支持丰富的数据结构'
    }
  ],
  apis: [
    {
      id: 1,
      method: 'GET',
      endpoint: '/api/projects',
      description: '获取项目列表',
      params: 'page: number, pageSize: number, status?: string'
    },
    {
      id: 2,
      method: 'POST',
      endpoint: '/api/projects',
      description: '创建新项目',
      params: '{ name, description, status }'
    },
    {
      id: 3,
      method: 'GET',
      endpoint: '/api/ideas',
      description: '获取Idea列表',
      params: 'projectId?: number, status?: string'
    },
    {
      id: 4,
      method: 'POST',
      endpoint: '/api/workflow/prd/generate',
      description: '生成PRD',
      params: '{ ideaId, config }'
    }
  ],
  deploymentItems: [
    '前端应用部署到CDN，提供全球加速',
    '后端服务部署在Kubernetes集群中',
    '数据库采用主从复制和自动备份',
    '使用API网关进行流量管理和限流',
    '配置灾难恢复和自动扩缩容'
  ],
  risks: [
    {
      risk: '单点故障',
      severity: '高',
      mitigation: '实现服务冗余和自动故障转移'
    },
    {
      risk: '数据安全',
      severity: '高',
      mitigation: '加密传输和存储，定期安全审计'
    },
    {
      risk: '性能瓶颈',
      severity: '中',
      mitigation: '优化查询，增加缓存，数据库分片'
    },
    {
      risk: '第三方API依赖',
      severity: '中',
      mitigation: '实现降级方案，本地缓存重要数据'
    }
  ]
})

const goBack = () => {
  router.back()
}

const editDesign = () => {
  ElMessage.info('编辑功能将在后续实现')
}

const downloadDesign = () => {
  ElMessage.success('技术方案已下载')
}

const deleteDesign = () => {
  ElMessageBox.confirm('确认删除此技术方案吗？', '警告', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    ElMessage.success('技术方案已删除')
    goBack()
  }).catch(() => {
    // User cancelled
  })
}

const getStatusType = (status?: string) => {
  const typeMap: { [key: string]: string } = {
    pending: 'info',
    designing: 'warning',
    completed: 'warning',
    approved: 'success'
  }
  return typeMap[status || ''] || 'info'
}

const getStatusLabel = (status?: string) => {
  const labelMap: { [key: string]: string } = {
    pending: '待设计',
    designing: '设计中',
    completed: '已完成',
    approved: '已批准'
  }
  return labelMap[status || ''] || status
}

const getMethodType = (method: string) => {
  const typeMap: { [key: string]: string } = {
    GET: 'success',
    POST: 'primary',
    PUT: 'warning',
    DELETE: 'danger'
  }
  return typeMap[method] || 'info'
}

const getSeverityType = (severity: string) => {
  const typeMap: { [key: string]: string } = {
    '高': 'danger',
    '中': 'warning',
    '低': 'info'
  }
  return typeMap[severity] || 'info'
}

onMounted(() => {
  // In production, fetch design data from API
})
</script>

<style scoped>
.tech-design-detail-container {
  padding: 20px;
}

.header-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.action-buttons {
  display: flex;
  gap: 10px;
}

.main-card {
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.card-header .title {
  font-size: 18px;
  font-weight: bold;
}

.architecture-section h3 {
  font-size: 16px;
  margin-top: 20px;
  margin-bottom: 15px;
  color: #303133;
}

.architecture-section ul {
  margin-left: 20px;
}

.architecture-section li {
  margin-bottom: 8px;
  color: #606266;
}

.architecture-diagram {
  background-color: #fafafa;
  padding: 20px;
  border-radius: 4px;
  margin-bottom: 20px;
}

.techstack-section {
  padding: 20px 0;
}

.api-section h3 {
  font-size: 16px;
  margin-top: 20px;
  margin-bottom: 15px;
  color: #303133;
}

.api-item {
  background-color: #f5f7fa;
  padding: 15px;
  border-radius: 4px;
  margin-bottom: 15px;
  border-left: 4px solid #409eff;
}

.api-header {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-bottom: 10px;
}

.api-header code {
  background-color: #fff;
  padding: 4px 8px;
  border-radius: 3px;
  font-family: monospace;
  font-size: 12px;
}

.api-item p {
  margin: 10px 0;
  color: #606266;
}

.api-details {
  margin-top: 10px;
  background-color: #fff;
  padding: 10px;
  border-radius: 3px;
}

.api-details pre {
  margin: 5px 0 0 0;
  font-size: 12px;
  color: #606266;
}

.deployment-section h3 {
  font-size: 16px;
  margin-top: 20px;
  margin-bottom: 15px;
  color: #303133;
}

.deployment-section ul {
  margin-left: 20px;
  margin-bottom: 20px;
}

.deployment-section li {
  margin-bottom: 8px;
  color: #606266;
}

.risks-section {
  padding: 20px 0;
}
</style>
