<template>
  <div class="approval-process-container">
    <!-- Header -->
    <div class="header">
      <h1>批准工作流</h1>
      <el-button type="primary" @click="showSubmitApproval = true">
        <el-icon><Plus /></el-icon>
        提交审批
      </el-button>
    </div>

    <!-- Tabs -->
    <el-tabs v-model="activeTab" class="tabs-container">
      <!-- Pending Workflows -->
      <el-tab-pane label="待批准工作流" name="pending">
        <div class="workflows-list">
          <el-empty v-if="pendingWorkflows.length === 0" description="没有待批准的工作流" />

          <div v-for="workflow in pendingWorkflows" :key="workflow.id" class="workflow-card">
            <div class="workflow-header">
              <div class="workflow-info">
                <h3>{{ workflow.title }}</h3>
                <p class="subtitle">{{ workflow.prdName }} - {{ formatDate(workflow.submittedAt) }}</p>
              </div>
              <el-tag :type="getPriorityType(workflow.priority)">{{ workflow.priority }}</el-tag>
            </div>

            <div class="workflow-steps">
              <el-steps :active="workflow.currentStep" process-status="success">
                <el-step
                  v-for="(step, idx) in workflow.steps"
                  :key="step.name"
                  :title="`${step.name} (${step.approved}/${step.required})`"
                  :status="getStepStatus(step)"
                />
              </el-steps>
            </div>

            <div class="step-details">
              <div class="current-step-panel">
                <h4>当前审批步骤: {{ workflow.steps[workflow.currentStep].name }}</h4>
                <div class="approvers">
                  <p>需要审批人员：</p>
                  <div class="approvers-list">
                    <div v-for="approver in workflow.steps[workflow.currentStep].approvers" :key="approver.id" class="approver-item">
                      <el-avatar :size="32" :src="approver.avatar" />
                      <div class="approver-info">
                        <div class="name">{{ approver.name }}</div>
                        <div class="status">{{ approver.approved ? '已批准' : '待批准' }}</div>
                      </div>
                      <el-tag v-if="approver.approved" type="success" size="small">✓</el-tag>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="workflow-actions">
              <el-button type="primary" @click="approveWorkflow(workflow.id)">批准</el-button>
              <el-button type="danger" @click="rejectWorkflow(workflow.id)">拒绝</el-button>
              <el-button @click="requestChanges(workflow.id)">请求变更</el-button>
              <el-button link @click="viewWorkflowDetail(workflow.id)">查看详情</el-button>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- Approved Workflows -->
      <el-tab-pane label="已批准工作流" name="approved">
        <el-table :data="approvedWorkflows">
          <el-table-column prop="title" label="标题" />
          <el-table-column prop="prdName" label="PRD" width="150" />
          <el-table-column label="优先级" width="100">
            <template #default="{ row }">
              <el-tag :type="getPriorityType(row.priority)">{{ row.priority }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="approvedAt" label="批准时间" width="180">
            <template #default="{ row }">
              {{ formatDate(row.approvedAt) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" size="small" link @click="viewWorkflowDetail(row.id)">
                查看
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- Rejected Workflows -->
      <el-tab-pane label="被拒绝工作流" name="rejected">
        <el-table :data="rejectedWorkflows">
          <el-table-column prop="title" label="标题" />
          <el-table-column prop="prdName" label="PRD" width="150" />
          <el-table-column label="优先级" width="100">
            <template #default="{ row }">
              <el-tag :type="getPriorityType(row.priority)">{{ row.priority }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="rejectionReason" label="拒绝原因" show-overflow-tooltip />
          <el-table-column prop="rejectedAt" label="拒绝时间" width="180">
            <template #default="{ row }">
              {{ formatDate(row.rejectedAt) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" size="small" link @click="resubmitWorkflow(row.id)">
                重新提交
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- My Approvals -->
      <el-tab-pane label="我的批准任务" name="myTasks">
        <el-table :data="myApprovalTasks">
          <el-table-column prop="title" label="标题" />
          <el-table-column prop="prdName" label="PRD" width="150" />
          <el-table-column prop="stepName" label="审批步骤" width="120" />
          <el-table-column label="优先级" width="100">
            <template #default="{ row }">
              <el-tag :type="getPriorityType(row.priority)">{{ row.priority }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="submittedAt" label="提交时间" width="180">
            <template #default="{ row }">
              {{ formatDate(row.submittedAt) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" size="small" @click="approveWorkflow(row.id)">
                批准
              </el-button>
              <el-dropdown>
                <el-button size="small" link>更多</el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item @click="rejectWorkflow(row.id)">拒绝</el-dropdown-item>
                    <el-dropdown-item @click="requestChanges(row.id)">请求变更</el-dropdown-item>
                    <el-dropdown-item @click="viewWorkflowDetail(row.id)">查看详情</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>

    <!-- Submit Approval Dialog -->
    <el-dialog v-model="showSubmitApproval" title="提交审批" width="700px">
      <el-form :model="submitForm" label-width="100px">
        <el-form-item label="PRD">
          <el-select v-model="submitForm.prdId" placeholder="选择PRD">
            <el-option label="PRD-001: 用户认证" value="001" />
            <el-option label="PRD-002: 支付系统" value="002" />
            <el-option label="PRD-003: 数据分析" value="003" />
          </el-select>
        </el-form-item>

        <el-form-item label="优先级">
          <el-select v-model="submitForm.priority" placeholder="选择优先级">
            <el-option label="低" value="low" />
            <el-option label="中" value="medium" />
            <el-option label="高" value="high" />
            <el-option label="紧急" value="urgent" />
          </el-select>
        </el-form-item>

        <el-form-item label="审批步骤">
          <div class="steps-builder">
            <div v-for="(step, idx) in submitForm.steps" :key="idx" class="step-input">
              <el-input v-model="step.name" placeholder="步骤名称" />
              <el-select v-model="step.approvers" multiple placeholder="选择审批人" style="margin: 0 10px">
                <el-option label="张三" value="user1" />
                <el-option label="李四" value="user2" />
                <el-option label="王五" value="user3" />
              </el-select>
              <el-input v-model.number="step.required" type="number" placeholder="需要批准数" style="width: 100px" />
              <el-button type="danger" @click="submitForm.steps.splice(idx, 1)">删除</el-button>
            </div>
            <el-button @click="submitForm.steps.push({ name: '', approvers: [], required: 1 })">
              + 添加步骤
            </el-button>
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="showSubmitApproval = false">取消</el-button>
        <el-button type="primary" @click="submitApproval">提交</el-button>
      </template>
    </el-dialog>

    <!-- Approval Dialog -->
    <el-dialog v-model="showApprovalDialog" title="批准工作流" width="500px">
      <el-form :model="approvalForm" label-width="80px">
        <el-form-item label="备注">
          <el-input v-model="approvalForm.comments" type="textarea" rows="4" placeholder="输入批准意见" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showApprovalDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmApproval">确认批准</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const activeTab = ref('pending')
const showSubmitApproval = ref(false)
const showApprovalDialog = ref(false)
const currentApprovalId = ref('')

// Mock data
const allWorkflows = ref([
  {
    id: 'wf1',
    title: '用户认证PRD审批',
    prdName: 'PRD-001',
    submittedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    priority: 'high',
    status: 'pending',
    currentStep: 0,
    steps: [
      {
        name: '产品审核',
        approved: 1,
        required: 1,
        approvers: [
          { id: '1', name: '张三', avatar: 'https://api.realworld.io/images/avatar-1.jpg', approved: true }
        ]
      },
      {
        name: '技术审核',
        approved: 0,
        required: 2,
        approvers: [
          { id: '2', name: '李四', avatar: 'https://api.realworld.io/images/avatar-2.jpg', approved: false },
          { id: '3', name: '王五', avatar: 'https://api.realworld.io/images/avatar-3.jpg', approved: false }
        ]
      },
      {
        name: '最终批准',
        approved: 0,
        required: 1,
        approvers: [
          { id: '4', name: '赵六', avatar: 'https://api.realworld.io/images/avatar-4.jpg', approved: false }
        ]
      }
    ]
  },
  {
    id: 'wf2',
    title: '支付系统PRD审批',
    prdName: 'PRD-002',
    submittedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    priority: 'urgent',
    status: 'pending',
    currentStep: 1,
    steps: [
      {
        name: '产品审核',
        approved: 1,
        required: 1,
        approvers: [
          { id: '1', name: '张三', avatar: 'https://api.realworld.io/images/avatar-1.jpg', approved: true }
        ]
      },
      {
        name: '技术审核',
        approved: 1,
        required: 2,
        approvers: [
          { id: '2', name: '李四', avatar: 'https://api.realworld.io/images/avatar-2.jpg', approved: true },
          { id: '3', name: '王五', avatar: 'https://api.realworld.io/images/avatar-3.jpg', approved: false }
        ]
      }
    ]
  }
])

const approvedWorkflows = ref([
  {
    id: 'wf3',
    title: '数据分析PRD审批',
    prdName: 'PRD-003',
    priority: 'medium',
    approvedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
  }
])

const rejectedWorkflows = ref([
  {
    id: 'wf4',
    title: '旧版本PRD',
    prdName: 'PRD-004',
    priority: 'low',
    rejectionReason: '功能不完整，需要补充更多细节',
    rejectedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000)
  }
])

const myApprovalTasks = computed(() => {
  const tasks: any[] = []
  allWorkflows.value.forEach(workflow => {
    const step = workflow.steps[workflow.currentStep]
    if (step) {
      step.approvers.forEach(approver => {
        if (!approver.approved) {
          tasks.push({
            id: workflow.id,
            title: workflow.title,
            prdName: workflow.prdName,
            stepName: step.name,
            priority: workflow.priority,
            submittedAt: workflow.submittedAt
          })
        }
      })
    }
  })
  return tasks
})

const pendingWorkflows = computed(() =>
  allWorkflows.value.filter(w => w.status === 'pending')
)

const submitForm = ref({
  prdId: '',
  priority: 'medium',
  steps: [{ name: '', approvers: [], required: 1 }]
})

const approvalForm = ref({
  comments: ''
})

// Methods
const getPriorityType = (priority: string) => {
  const types: Record<string, string> = {
    low: 'info',
    medium: 'warning',
    high: 'danger',
    urgent: 'error'
  }
  return types[priority] || 'info'
}

const getStepStatus = (step: any) => {
  if (step.approved >= step.required) return 'success'
  if (step.approved > 0) return 'process'
  return 'wait'
}

const formatDate = (date: Date) => {
  return new Date(date).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const approveWorkflow = (id: string) => {
  currentApprovalId.value = id
  showApprovalDialog.value = true
}

const confirmApproval = () => {
  ElMessage.success('已批准工作流')
  showApprovalDialog.value = false
  approvalForm.value.comments = ''
}

const rejectWorkflow = (id: string) => {
  ElMessage.error('已拒绝工作流')
}

const requestChanges = (id: string) => {
  ElMessage.warning('已请求变更')
}

const viewWorkflowDetail = (id: string) => {
  ElMessage.info(`查看工作流详情: ${id}`)
}

const resubmitWorkflow = (id: string) => {
  ElMessage.info(`重新提交工作流: ${id}`)
}

const submitApproval = () => {
  if (!submitForm.value.prdId) {
    ElMessage.warning('请选择PRD')
    return
  }
  ElMessage.success('审批工作流已提交')
  showSubmitApproval.value = false
}
</script>

<style scoped>
.approval-process-container {
  padding: 20px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.header h1 {
  margin: 0;
  font-size: 24px;
  color: #333;
}

.tabs-container {
  background: white;
  border-radius: 4px;
}

.workflows-list {
  padding: 20px;
}

.workflow-card {
  background: white;
  padding: 20px;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  margin-bottom: 20px;
}

.workflow-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 1px solid #ebeef5;
}

.workflow-info h3 {
  margin: 0 0 5px 0;
  font-size: 16px;
  color: #333;
}

.subtitle {
  margin: 0;
  font-size: 12px;
  color: #909399;
}

.workflow-steps {
  margin-bottom: 20px;
}

.step-details {
  margin-bottom: 20px;
}

.current-step-panel {
  background: #f5f7fa;
  padding: 15px;
  border-radius: 4px;
}

.current-step-panel h4 {
  margin-top: 0;
  margin-bottom: 15px;
  color: #333;
}

.approvers-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 15px;
}

.approver-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  background: white;
  border-radius: 4px;
}

.approver-info {
  flex: 1;
}

.approver-info .name {
  font-size: 14px;
  font-weight: bold;
  color: #333;
}

.approver-info .status {
  font-size: 12px;
  color: #909399;
}

.workflow-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.steps-builder {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.step-input {
  display: flex;
  gap: 10px;
  align-items: center;
}

.step-input :deep(.el-input) {
  flex: 1;
}

.step-input :deep(.el-select) {
  flex: 2;
}
</style>
