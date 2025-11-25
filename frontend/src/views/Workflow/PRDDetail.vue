<template>
  <div class="prd-detail-container">
    <!-- Header with back button -->
    <div class="header-actions">
      <el-button type="primary" text @click="goBack">
        <el-icon><ArrowLeft /></el-icon>
        返回
      </el-button>
      <div class="action-buttons">
        <el-button type="primary" @click="editPRD">编辑</el-button>
        <el-button @click="downloadPRD">下载</el-button>
        <el-button type="danger" @click="deletePRD">删除</el-button>
      </div>
    </div>

    <!-- Main content -->
    <el-card class="main-card">
      <template #header>
        <div class="card-header">
          <span class="title">{{ prd?.title }}</span>
          <el-tag type="success">{{ prd?.version }}</el-tag>
        </div>
      </template>

      <el-tabs v-model="activeTab">
        <!-- Overview tab -->
        <el-tab-pane label="概览" name="overview">
          <el-descriptions :column="2" border>
            <el-descriptions-item label="Idea">{{ prd?.ideaTitle }}</el-descriptions-item>
            <el-descriptions-item label="项目">{{ prd?.projectName }}</el-descriptions-item>
            <el-descriptions-item label="状态">
              <el-tag :type="getStatusType(prd?.status)">{{ getStatusLabel(prd?.status) }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="优先级">
              <el-rate :model-value="prd?.priority || 0" disabled />
            </el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ prd?.createdAt }}</el-descriptions-item>
            <el-descriptions-item label="更新时间">{{ prd?.updatedAt }}</el-descriptions-item>
          </el-descriptions>
        </el-tab-pane>

        <!-- Content tab -->
        <el-tab-pane label="文档内容" name="content">
          <div class="prd-content">
            <h2>1. 产品概述</h2>
            <p>{{ prd?.overview }}</p>

            <h2>2. 用户群体</h2>
            <div class="user-group" v-for="group in prd?.userGroups" :key="group.id">
              <h3>{{ group.name }}</h3>
              <p>{{ group.description }}</p>
            </div>

            <h2>3. 核心功能</h2>
            <el-table :data="prd?.features" style="margin: 20px 0">
              <el-table-column prop="name" label="功能名称" />
              <el-table-column prop="description" label="描述" show-overflow-tooltip />
              <el-table-column prop="priority" label="优先级">
                <template #default="{ row }">
                  <el-tag :type="getPriorityType(row.priority)">
                    {{ getPriorityLabel(row.priority) }}
                  </el-tag>
                </template>
              </el-table-column>
            </el-table>

            <h2>4. 用户故事</h2>
            <div class="user-story" v-for="story in prd?.userStories" :key="story.id">
              <h3>{{ story.title }}</h3>
              <p><strong>作为: </strong>{{ story.role }}</p>
              <p><strong>我想: </strong>{{ story.action }}</p>
              <p><strong>以便: </strong>{{ story.benefit }}</p>
              <p v-if="story.acceptanceCriteria">
                <strong>验收标准: </strong>{{ story.acceptanceCriteria }}
              </p>
            </div>

            <h2>5. 非功能需求</h2>
            <ul>
              <li v-for="requirement in prd?.nonFunctionalRequirements" :key="requirement">
                {{ requirement }}
              </li>
            </ul>

            <h2>6. 成功指标</h2>
            <el-table :data="prd?.metrics" style="margin: 20px 0">
              <el-table-column prop="name" label="指标名称" />
              <el-table-column prop="target" label="目标值" />
              <el-table-column prop="description" label="说明" show-overflow-tooltip />
            </el-table>
          </div>
        </el-tab-pane>

        <!-- Approvals tab -->
        <el-tab-pane label="审批" name="approvals">
          <div class="approvals-section">
            <el-descriptions :column="1" border style="margin-bottom: 20px">
              <el-descriptions-item label="审批状态">
                <el-tag :type="getStatusType(prd?.approvalStatus)">
                  {{ getApprovalStatusLabel(prd?.approvalStatus) }}
                </el-tag>
              </el-descriptions-item>
            </el-descriptions>

            <h3>审批流程</h3>
            <el-timeline>
              <el-timeline-item
                v-for="record in prd?.approvalHistory"
                :key="record.id"
                :timestamp="record.date"
                placement="top"
              >
                <div>
                  <strong>{{ record.approverName }}</strong>
                  <el-tag :type="getApprovalRecordType(record.status)" style="margin-left: 10px">
                    {{ getApprovalRecordLabel(record.status) }}
                  </el-tag>
                </div>
                <p>{{ record.comment }}</p>
              </el-timeline-item>
            </el-timeline>

            <div v-if="prd?.approvalStatus === 'pending'" class="approval-actions">
              <el-button type="success" @click="approvePRD">批准</el-button>
              <el-button type="danger" @click="rejectPRD">拒绝</el-button>
            </div>
          </div>
        </el-tab-pane>

        <!-- Comments tab -->
        <el-tab-pane label="评论" name="comments">
          <div class="comments-section">
            <div class="comment-input">
              <el-input
                v-model="newComment"
                type="textarea"
                rows="3"
                placeholder="添加评论..."
                style="margin-bottom: 10px"
              />
              <el-button type="primary" @click="submitComment">发表评论</el-button>
            </div>

            <el-divider />

            <div class="comments-list">
              <div v-for="comment in prd?.comments" :key="comment.id" class="comment-item">
                <div class="comment-header">
                  <strong>{{ comment.author }}</strong>
                  <span class="comment-time">{{ comment.createdAt }}</span>
                </div>
                <p>{{ comment.content }}</p>
              </div>
            </div>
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
const newComment = ref('')

// Mock data - in production, this would come from API
const prd = ref<any>({
  id: 1,
  title: 'AI项目交付系统 - PRD v1.0',
  version: 'v1.0',
  ideaTitle: '智能项目管理系统',
  projectName: '企业级项目管理平台',
  status: 'approved',
  approvalStatus: 'approved',
  priority: 5,
  createdAt: '2024-01-15 10:30:00',
  updatedAt: '2024-01-16 14:20:00',
  overview: '这是一个企业级项目管理和AI辅助的产品交付系统。系统通过AI技术自动生成PRD、技术方案、任务拆解和测试用例，大幅提升产品交付效率。',
  userGroups: [
    {
      id: 1,
      name: '产品经理',
      description: '负责产品规划和需求定义的专业人员'
    },
    {
      id: 2,
      name: '技术负责人',
      description: '负责技术方案设计和架构决策的负责人'
    },
    {
      id: 3,
      name: '项目经理',
      description: '负责项目进度和资源管理的经理'
    }
  ],
  features: [
    {
      id: 1,
      name: '项目管理',
      description: '创建、编辑和管理项目',
      priority: 'high'
    },
    {
      id: 2,
      name: 'Idea管理',
      description: '记录和跟踪产品想法',
      priority: 'high'
    },
    {
      id: 3,
      name: 'PRD自动生成',
      description: '基于Idea使用AI自动生成PRD',
      priority: 'high'
    },
    {
      id: 4,
      name: '技术方案生成',
      description: '基于PRD自动生成技术方案',
      priority: 'medium'
    },
    {
      id: 5,
      name: '任务拆解',
      description: '自动拆解任务并分配',
      priority: 'medium'
    }
  ],
  userStories: [
    {
      id: 1,
      title: 'US001: 创建新项目',
      role: '产品经理',
      action: '快速创建新项目',
      benefit: '开始项目规划和需求收集',
      acceptanceCriteria: '可以输入项目名称、描述和选择团队成员'
    },
    {
      id: 2,
      title: 'US002: 录入Idea',
      role: '产品经理',
      action: '录入新的产品想法',
      benefit: '保存创意并用于后续分析',
      acceptanceCriteria: '支持标题、描述、相关资料等录入'
    }
  ],
  nonFunctionalRequirements: [
    '系统应支持100并发用户',
    '页面响应时间应在2秒内',
    '数据应加密存储',
    '系统应具有可扩展性',
    '支持移动端访问'
  ],
  metrics: [
    {
      id: 1,
      name: '用户激活率',
      target: '> 80%',
      description: '新注册用户的激活率'
    },
    {
      id: 2,
      name: '文档生成时间',
      target: '< 5分钟',
      description: 'AI生成PRD的平均时间'
    },
    {
      id: 3,
      name: '用户满意度',
      target: '> 4.5/5',
      description: '用户对生成文档质量的评分'
    }
  ],
  approvalHistory: [
    {
      id: 1,
      approverName: '产品负责人 - 张三',
      status: 'approved',
      date: '2024-01-16 14:20:00',
      comment: '同意此版本的PRD，建议在下一版本中增加更详细的用户故事'
    },
    {
      id: 2,
      approverName: '技术负责人 - 李四',
      status: 'approved',
      date: '2024-01-16 13:45:00',
      comment: '从技术角度审核通过，架构合理'
    },
    {
      id: 3,
      approverName: '创建者 - 王五',
      status: 'submitted',
      date: '2024-01-15 10:30:00',
      comment: '初始版本提交'
    }
  ],
  comments: [
    {
      id: 1,
      author: '王五',
      content: '这个功能很有意思，建议在后续版本中加入AI解释功能',
      createdAt: '2024-01-16 15:00:00'
    },
    {
      id: 2,
      author: '李四',
      content: '赞同，可以使用GPT API来实现',
      createdAt: '2024-01-16 15:30:00'
    }
  ]
})

const goBack = () => {
  router.back()
}

const editPRD = () => {
  ElMessage.info('编辑功能将在后续实现')
}

const downloadPRD = () => {
  ElMessage.success('PRD已下载')
}

const deletePRD = () => {
  ElMessageBox.confirm('确认删除此PRD吗？', '警告', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    ElMessage.success('PRD已删除')
    goBack()
  }).catch(() => {
    // User cancelled
  })
}

const approvePRD = () => {
  ElMessage.success('已批准此PRD')
}

const rejectPRD = () => {
  ElMessage.warning('已拒绝此PRD')
}

const submitComment = () => {
  if (!newComment.value.trim()) {
    ElMessage.warning('评论不能为空')
    return
  }

  if (prd.value.comments) {
    prd.value.comments.unshift({
      id: prd.value.comments.length + 1,
      author: '当前用户',
      content: newComment.value,
      createdAt: new Date().toLocaleString('zh-CN')
    })
  }

  newComment.value = ''
  ElMessage.success('评论已发表')
}

const getStatusType = (status?: string) => {
  const typeMap: { [key: string]: string } = {
    draft: 'info',
    submitted: 'warning',
    approved: 'success',
    rejected: 'danger'
  }
  return typeMap[status || ''] || 'info'
}

const getStatusLabel = (status?: string) => {
  const labelMap: { [key: string]: string } = {
    draft: '草稿',
    submitted: '已提交',
    approved: '已批准',
    rejected: '已拒绝'
  }
  return labelMap[status || ''] || status
}

const getApprovalStatusLabel = (status?: string) => {
  const labelMap: { [key: string]: string } = {
    pending: '待审批',
    approved: '已批准',
    rejected: '已拒绝'
  }
  return labelMap[status || ''] || status
}

const getApprovalRecordType = (status: string) => {
  const typeMap: { [key: string]: string } = {
    approved: 'success',
    rejected: 'danger',
    submitted: 'warning'
  }
  return typeMap[status] || 'info'
}

const getApprovalRecordLabel = (status: string) => {
  const labelMap: { [key: string]: string } = {
    approved: '已批准',
    rejected: '已拒绝',
    submitted: '已提交'
  }
  return labelMap[status] || status
}

const getPriorityType = (priority: string) => {
  const typeMap: { [key: string]: string } = {
    high: 'danger',
    medium: 'warning',
    low: 'info'
  }
  return typeMap[priority] || 'info'
}

const getPriorityLabel = (priority: string) => {
  const labelMap: { [key: string]: string } = {
    high: '高',
    medium: '中',
    low: '低'
  }
  return labelMap[priority] || priority
}

onMounted(() => {
  // In production, fetch PRD data from API
})
</script>

<style scoped>
.prd-detail-container {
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

.prd-content {
  line-height: 1.8;
}

.prd-content h2 {
  font-size: 18px;
  margin-top: 30px;
  margin-bottom: 15px;
  color: #303133;
  border-left: 4px solid #409eff;
  padding-left: 10px;
}

.prd-content h3 {
  font-size: 14px;
  margin-top: 15px;
  margin-bottom: 8px;
  color: #606266;
}

.prd-content p {
  color: #606266;
  margin-bottom: 10px;
}

.prd-content ul {
  margin-left: 20px;
  margin-bottom: 10px;
}

.prd-content li {
  margin-bottom: 8px;
  color: #606266;
}

.user-group {
  background-color: #f5f7fa;
  padding: 15px;
  border-radius: 4px;
  margin: 10px 0;
  border-left: 4px solid #67c23a;
}

.user-story {
  background-color: #f0f9ff;
  padding: 15px;
  border-radius: 4px;
  margin: 15px 0;
  border-left: 4px solid #409eff;
}

.user-story h3 {
  margin-top: 0;
}

.user-story p {
  margin: 8px 0;
}

.approvals-section {
  padding: 20px 0;
}

.approval-actions {
  display: flex;
  gap: 10px;
  margin-top: 20px;
}

.comments-section {
  padding: 20px 0;
}

.comment-input {
  margin-bottom: 20px;
}

.comments-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.comment-item {
  padding: 12px;
  background-color: #f5f7fa;
  border-radius: 4px;
  border-left: 3px solid #409eff;
}

.comment-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.comment-header strong {
  color: #303133;
}

.comment-time {
  font-size: 12px;
  color: #909399;
}

.comment-item p {
  margin: 0;
  color: #606266;
}
</style>
