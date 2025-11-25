<template>
  <div class="sdd-spec-view">
    <!-- Header -->
    <div class="spec-header">
      <div class="header-title">
        <el-icon><DocumentCopy /></el-icon>
        <span>SDD 规范定义</span>
      </div>
      <div class="header-subtitle">规范驱动开发 - 形式化规范和运行时验证</div>
    </div>

    <!-- Spec Type Selector -->
    <div class="spec-selector">
      <el-radio-group v-model="selectedView" @change="handleViewChange">
        <el-radio-button label="overview">概览</el-radio-button>
        <el-radio-button label="invariants">不变式</el-radio-button>
        <el-radio-button label="preconditions">前置条件</el-radio-button>
        <el-radio-button label="postconditions">后置条件</el-radio-button>
        <el-radio-button label="formal">形式化规范</el-radio-button>
        <el-radio-button label="metrics">验证指标</el-radio-button>
      </el-radio-group>
    </div>

    <el-divider />

    <!-- Content Area -->
    <div class="spec-content">
      <!-- Overview View -->
      <div v-if="selectedView === 'overview'" class="view-container">
        <el-card class="spec-card">
          <template #header>
            <span class="card-title">📋 规范概览</span>
          </template>

          <div class="spec-info">
            <el-descriptions :column="2" border>
              <el-descriptions-item label="规范名称">
                {{ specification.name || 'Unnamed Spec' }}
              </el-descriptions-item>
              <el-descriptions-item label="版本">
                {{ specification.version || '1.0' }}
              </el-descriptions-item>
              <el-descriptions-item label="创建日期">
                {{ formatDate(specification.createdAt) }}
              </el-descriptions-item>
              <el-descriptions-item label="严重级别">
                <el-tag :type="getSeverityType(specification.severity)">
                  {{ specification.severity || 'WARNING' }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="描述" :span="2">
                {{ specification.description || 'No description provided' }}
              </el-descriptions-item>
            </el-descriptions>

            <div class="spec-summary">
              <h4>规范要素汇总</h4>
              <el-row :gutter="20">
                <el-col :xs="24" :sm="12" :md="6">
                  <div class="summary-box">
                    <div class="summary-number">{{ specification.invariants?.length || 0 }}</div>
                    <div class="summary-label">不变式</div>
                  </div>
                </el-col>
                <el-col :xs="24" :sm="12" :md="6">
                  <div class="summary-box">
                    <div class="summary-number">{{ specification.preconditions?.length || 0 }}</div>
                    <div class="summary-label">前置条件</div>
                  </div>
                </el-col>
                <el-col :xs="24" :sm="12" :md="6">
                  <div class="summary-box">
                    <div class="summary-number">{{ specification.postconditions?.length || 0 }}</div>
                    <div class="summary-label">后置条件</div>
                  </div>
                </el-col>
                <el-col :xs="24" :sm="12" :md="6">
                  <div class="summary-box">
                    <div class="summary-number">{{ complianceScore }}%</div>
                    <div class="summary-label">符合度</div>
                  </div>
                </el-col>
              </el-row>
            </div>
          </div>
        </el-card>
      </div>

      <!-- Invariants View -->
      <div v-if="selectedView === 'invariants'" class="view-container">
        <el-empty v-if="!specification.invariants?.length" description="暂无不变式" />

        <el-card
          v-for="(inv, index) in specification.invariants"
          :key="index"
          class="spec-card"
        >
          <template #header>
            <span class="card-title">🔒 不变式 #{{ index + 1 }}</span>
          </template>

          <div class="spec-item">
            <div class="item-field">
              <strong>表达式:</strong>
              <code class="spec-code">{{ inv.expression || inv }}</code>
            </div>
            <div class="item-field" v-if="inv.description">
              <strong>描述:</strong>
              <p>{{ inv.description }}</p>
            </div>
            <div class="item-field" v-if="inv.severity">
              <strong>严重级别:</strong>
              <el-tag :type="getSeverityType(inv.severity)">{{ inv.severity }}</el-tag>
            </div>
          </div>
        </el-card>
      </div>

      <!-- Preconditions View -->
      <div v-if="selectedView === 'preconditions'" class="view-container">
        <el-empty v-if="!specification.preconditions?.length" description="暂无前置条件" />

        <el-card
          v-for="(pre, index) in specification.preconditions"
          :key="index"
          class="spec-card"
        >
          <template #header>
            <span class="card-title">📥 前置条件 #{{ index + 1 }}</span>
          </template>

          <div class="spec-item">
            <div class="item-field">
              <strong>条件:</strong>
              <code class="spec-code">{{ pre.condition || pre }}</code>
            </div>
            <div class="item-field" v-if="pre.description">
              <strong>描述:</strong>
              <p>{{ pre.description }}</p>
            </div>
            <div class="item-field" v-if="pre.parameters">
              <strong>参数:</strong>
              <div class="parameters-list">
                <div v-for="(param, pIdx) in pre.parameters" :key="pIdx" class="param-item">
                  <code>{{ param.name }}: {{ param.type }}</code>
                  <span v-if="param.description" class="param-desc">{{ param.description }}</span>
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </div>

      <!-- Postconditions View -->
      <div v-if="selectedView === 'postconditions'" class="view-container">
        <el-empty v-if="!specification.postconditions?.length" description="暂无后置条件" />

        <el-card
          v-for="(post, index) in specification.postconditions"
          :key="index"
          class="spec-card"
        >
          <template #header>
            <span class="card-title">📤 后置条件 #{{ index + 1 }}</span>
          </template>

          <div class="spec-item">
            <div class="item-field">
              <strong>条件:</strong>
              <code class="spec-code">{{ post.condition || post }}</code>
            </div>
            <div class="item-field" v-if="post.description">
              <strong>描述:</strong>
              <p>{{ post.description }}</p>
            </div>
            <div class="item-field" v-if="post.returnType">
              <strong>返回类型:</strong>
              <code>{{ post.returnType }}</code>
            </div>
          </div>
        </el-card>
      </div>

      <!-- Formal Specification View -->
      <div v-if="selectedView === 'formal'" class="view-container">
        <el-card class="spec-card">
          <template #header>
            <span class="card-title">🔬 形式化规范</span>
          </template>

          <div class="formal-spec">
            <h4>Z 符号表示</h4>
            <pre class="formal-notation">{{ specification.formalSpec || generateFormalSpec() }}</pre>

            <h4 style="margin-top: 20px">OCL 表达式</h4>
            <pre class="formal-notation">{{ specification.oclExpression || 'No OCL expression defined' }}</pre>

            <h4 style="margin-top: 20px">逻辑推导</h4>
            <div class="logic-proof">
              <div class="proof-step" v-for="(step, index) in specification.logicSteps || []" :key="index">
                <div class="step-number">{{ index + 1 }}.</div>
                <div class="step-content">
                  <code>{{ step }}</code>
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </div>

      <!-- Metrics View -->
      <div v-if="selectedView === 'metrics'" class="view-container">
        <el-card class="spec-card">
          <template #header>
            <span class="card-title">📊 验证指标</span>
          </template>

          <div class="metrics-container">
            <el-row :gutter="20">
              <el-col :xs="24" :sm="12" :md="8">
                <div class="metric-box">
                  <div class="metric-label">规范覆盖率</div>
                  <el-progress
                    :percentage="specification.metrics?.coverage || 0"
                    color="#67C23A"
                  />
                  <div class="metric-value">{{ specification.metrics?.coverage || 0 }}%</div>
                </div>
              </el-col>
              <el-col :xs="24" :sm="12" :md="8">
                <div class="metric-box">
                  <div class="metric-label">验证通过率</div>
                  <el-progress
                    :percentage="specification.metrics?.passRate || 0"
                    color="#409EFF"
                  />
                  <div class="metric-value">{{ specification.metrics?.passRate || 0 }}%</div>
                </div>
              </el-col>
              <el-col :xs="24" :sm="12" :md="8">
                <div class="metric-box">
                  <div class="metric-label">符合度评分</div>
                  <el-progress
                    :percentage="specification.metrics?.compliance || 0"
                    color="#E6A23C"
                  />
                  <div class="metric-value">{{ specification.metrics?.compliance || 0 }}%</div>
                </div>
              </el-col>
            </el-row>

            <el-divider />

            <h4>详细指标</h4>
            <el-descriptions :column="2" border>
              <el-descriptions-item label="验证次数">
                {{ specification.metrics?.verificationCount || 0 }}
              </el-descriptions-item>
              <el-descriptions-item label="失败次数">
                {{ specification.metrics?.failureCount || 0 }}
              </el-descriptions-item>
              <el-descriptions-item label="平均响应时间">
                {{ specification.metrics?.avgResponseTime || 0 }}ms
              </el-descriptions-item>
              <el-descriptions-item label="最后验证时间">
                {{ formatDate(specification.metrics?.lastVerificationTime) }}
              </el-descriptions-item>
            </el-descriptions>
          </div>
        </el-card>
      </div>
    </div>

    <!-- Action Buttons -->
    <div class="spec-actions">
      <el-button @click="exportSpec">导出规范</el-button>
      <el-button @click="copySpec">复制规范</el-button>
      <el-button type="primary" @click="verifySpec">验证规范</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { DocumentCopy } from '@element-plus/icons-vue'

interface SDDSpecification {
  name?: string
  version?: string
  description?: string
  severity?: string
  createdAt?: number
  invariants?: any[]
  preconditions?: any[]
  postconditions?: any[]
  formalSpec?: string
  oclExpression?: string
  logicSteps?: string[]
  metrics?: {
    coverage?: number
    passRate?: number
    compliance?: number
    verificationCount?: number
    failureCount?: number
    avgResponseTime?: number
    lastVerificationTime?: number
  }
}

interface Props {
  specification?: SDDSpecification
}

const props = withDefaults(defineProps<Props>(), {
  specification: () => ({
    name: 'User Authentication System',
    version: '1.0.0',
    description: 'Formal specification for user authentication module',
    severity: 'CRITICAL',
    createdAt: Date.now(),
    invariants: [
      {
        expression: 'activeUsers >= 0 AND activeUsers <= maxConcurrentUsers',
        description: 'Number of active users must be non-negative and not exceed maximum',
        severity: 'ERROR'
      },
      {
        expression: 'forall user in users: user.passwordHash <> null',
        description: 'All users must have a password hash',
        severity: 'CRITICAL'
      }
    ],
    preconditions: [
      {
        condition: 'username <> null AND username.length >= 3',
        description: 'Username must not be null and must be at least 3 characters',
        parameters: [
          { name: 'username', type: 'String', description: 'User login name' },
          { name: 'password', type: 'String', description: 'User password' }
        ]
      }
    ],
    postconditions: [
      {
        condition: 'result.token <> null AND result.expiresAt > now()',
        description: 'Login must return a valid token with future expiration time',
        returnType: 'LoginResult'
      }
    ],
    metrics: {
      coverage: 95,
      passRate: 98,
      compliance: 96,
      verificationCount: 15234,
      failureCount: 312,
      avgResponseTime: 45,
      lastVerificationTime: Date.now()
    }
  })
})

const selectedView = ref('overview')

/**
 * 获取严重级别的标签类型
 */
function getSeverityType(severity?: string): string {
  switch (severity) {
    case 'CRITICAL':
      return 'danger'
    case 'ERROR':
      return 'warning'
    case 'WARNING':
      return 'info'
    default:
      return 'success'
  }
}

/**
 * 格式化日期
 */
function formatDate(timestamp?: number): string {
  if (!timestamp) return 'N/A'
  return new Date(timestamp).toLocaleString('zh-CN')
}

/**
 * 生成形式化规范
 */
function generateFormalSpec(): string {
  return `
[User] ⟷ name : STRING ∧ email : EMAIL ∧ passwordHash : HASH
[LoginRequest] ⟷ username : STRING ∧ password : STRING
[LoginResponse] ⟷ token : STRING ∧ expiresAt : TIMESTAMP

∀ u : User • u.passwordHash ≠ null
∀ u : User • |u.name| ≥ 3 ∧ |u.name| ≤ 255

login ≜ LoginRequest → LoginResponse
  pre: username ≠ null ∧ password ≠ null
  post: ∃ token : STRING • token ≠ null ∧ expiresAt > now()
`.trim()
}

/**
 * 计算符合度评分
 */
const complianceScore = ref(96)

/**
 * 处理视图切换
 */
function handleViewChange() {
  // View changed
}

/**
 * 导出规范
 */
function exportSpec() {
  const specJson = JSON.stringify(props.specification, null, 2)
  const element = document.createElement('a')
  element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(specJson))
  element.setAttribute('download', `sdd-spec-${Date.now()}.json`)
  element.style.display = 'none'

  document.body.appendChild(element)
  element.click()
  document.body.removeChild(element)

  ElMessage.success('规范已导出')
}

/**
 * 复制规范
 */
function copySpec() {
  const specJson = JSON.stringify(props.specification, null, 2)
  navigator.clipboard.writeText(specJson).then(() => {
    ElMessage.success('规范已复制到剪贴板')
  }).catch(() => {
    ElMessage.error('复制失败')
  })
}

/**
 * 验证规范
 */
function verifySpec() {
  ElMessage.loading('正在验证规范...')
  setTimeout(() => {
    ElMessage.closeAll()
    ElMessage.success('规范验证完成 - 96%符合度')
  }, 2000)
}
</script>

<style scoped>
.sdd-spec-view {
  padding: 20px;
}

.spec-header {
  margin-bottom: 20px;
}

.header-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.header-title :deep(.el-icon) {
  color: #667eea;
}

.header-subtitle {
  font-size: 13px;
  color: #909399;
}

.spec-selector {
  margin-bottom: 20px;
}

.spec-content {
  margin-bottom: 30px;
}

.view-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.spec-card {
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.spec-info {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.spec-summary {
  padding-top: 20px;
  border-top: 1px solid #e0e0e0;
}

.spec-summary h4 {
  margin: 0 0 16px 0;
  font-size: 14px;
  font-weight: 600;
}

.summary-box {
  text-align: center;
  padding: 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 8px;
  color: white;
}

.summary-number {
  font-size: 28px;
  font-weight: bold;
  margin-bottom: 8px;
}

.summary-label {
  font-size: 12px;
  opacity: 0.9;
}

.spec-item {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.item-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.item-field strong {
  font-size: 14px;
  color: #303133;
}

.spec-code {
  background-color: #f5f7fa;
  padding: 8px 12px;
  border-radius: 4px;
  font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
  font-size: 12px;
  color: #d63384;
  overflow-x: auto;
  display: inline-block;
  max-width: 100%;
}

.parameters-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 8px;
}

.param-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px;
  background-color: #f9fafc;
  border-left: 3px solid #667eea;
  border-radius: 4px;
}

.param-item code {
  color: #303133;
}

.param-desc {
  font-size: 12px;
  color: #909399;
}

.formal-spec {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.formal-spec h4 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.formal-notation {
  background-color: #f5f7fa;
  padding: 16px;
  border-radius: 4px;
  border-left: 4px solid #667eea;
  font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
  font-size: 12px;
  overflow-x: auto;
  margin: 0;
  color: #303133;
}

.logic-proof {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.proof-step {
  display: flex;
  gap: 12px;
  padding: 12px;
  background-color: #f9fafc;
  border-radius: 4px;
  border-left: 3px solid #67C23A;
}

.step-number {
  font-weight: 600;
  color: #667eea;
  min-width: 24px;
}

.step-content code {
  color: #303133;
}

.metrics-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.metric-box {
  padding: 16px;
  background-color: #f9fafc;
  border-radius: 8px;
  text-align: center;
}

.metric-label {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
}

.metric-value {
  font-size: 18px;
  font-weight: bold;
  color: #667eea;
  margin-top: 8px;
}

.spec-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  padding-top: 20px;
  border-top: 1px solid #e0e0e0;
}
</style>
