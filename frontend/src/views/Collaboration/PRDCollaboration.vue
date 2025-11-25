<template>
  <div class="prd-collaboration-container">
    <!-- Header -->
    <div class="header">
      <h1>PRD评论与讨论</h1>
      <el-button type="primary" @click="showNewComment = true">
        <el-icon><Plus /></el-icon>
        新增评论
      </el-button>
    </div>

    <!-- Tabs for different sections -->
    <el-tabs v-model="activeTab" class="tabs-container">
      <!-- Summary Tab -->
      <el-tab-pane label="评论汇总" name="summary">
        <div class="summary-container">
          <el-row :gutter="20" class="statistics">
            <el-col :xs="24" :sm="12" :md="6">
              <div class="stat-card">
                <div class="stat-value">{{ feedbackSummary.totalComments }}</div>
                <div class="stat-label">总评论数</div>
              </div>
            </el-col>
            <el-col :xs="24" :sm="12" :md="6">
              <div class="stat-card">
                <div class="stat-value">{{ feedbackSummary.openThreads }}</div>
                <div class="stat-label">待处理</div>
              </div>
            </el-col>
            <el-col :xs="24" :sm="12" :md="6">
              <div class="stat-card">
                <div class="stat-value">{{ feedbackSummary.resolvedThreads }}</div>
                <div class="stat-label">已解决</div>
              </div>
            </el-col>
            <el-col :xs="24" :sm="12" :md="6">
              <div class="stat-card highlight">
                <div class="stat-value">{{ feedbackSummary.highPriorityIssues }}</div>
                <div class="stat-label">高优先级</div>
              </div>
            </el-col>
          </el-row>

          <!-- Top Commenters -->
          <div class="top-commenters">
            <h3>主要参与者</h3>
            <el-table :data="feedbackSummary.participants" size="small">
              <el-table-column prop="username" label="用户" width="150" />
              <el-table-column prop="commentCount" label="评论数" width="100" />
              <el-table-column label="进度">
                <template #default="{ row }">
                  <el-progress :percentage="(row.commentCount / feedbackSummary.totalComments * 100) || 0" />
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </el-tab-pane>

      <!-- Discussion Threads Tab -->
      <el-tab-pane label="讨论线程" name="threads">
        <div class="threads-container">
          <!-- Filter -->
          <div class="filter-bar">
            <el-select v-model="threadFilter" placeholder="按状态筛选" clearable class="filter-select">
              <el-option label="全部" value="" />
              <el-option label="进行中" value="open" />
              <el-option label="已解决" value="resolved" />
              <el-option label="延迟" value="deferred" />
            </el-select>
            <el-select v-model="priorityFilter" placeholder="按优先级筛选" clearable class="filter-select">
              <el-option label="全部" value="" />
              <el-option label="低" value="low" />
              <el-option label="中" value="medium" />
              <el-option label="高" value="high" />
              <el-option label="紧急" value="critical" />
            </el-select>
          </div>

          <!-- Threads List -->
          <el-empty v-if="filteredThreads.length === 0" description="暂无讨论线程" />

          <div v-for="thread in filteredThreads" :key="thread.id" class="thread-card">
            <div class="thread-header">
              <div class="thread-title">
                <el-tag :type="getPriorityType(thread.priority)">{{ thread.priority }}</el-tag>
                <span class="title">{{ thread.title }}</span>
              </div>
              <el-tag :type="getStatusType(thread.status)">{{ thread.status }}</el-tag>
            </div>

            <div class="thread-meta">
              <span>发起人: <strong>{{ thread.author }}</strong></span>
              <span>部分: <strong>{{ thread.section }}</strong></span>
              <span>时间: <strong>{{ formatDate(thread.createdAt) }}</strong></span>
            </div>

            <div class="thread-messages">
              <div v-for="(msg, idx) in thread.messages" :key="idx" class="message">
                <div class="message-header">
                  <span class="author">{{ msg.author }}</span>
                  <span class="time">{{ formatDate(msg.time) }}</span>
                </div>
                <div class="message-content">{{ msg.content }}</div>
              </div>
            </div>

            <div class="thread-actions">
              <el-button size="small" type="primary" link @click="replyThread(thread.id)">回复</el-button>
              <el-button size="small" type="success" link @click="resolveThread(thread.id)">解决</el-button>
              <el-button size="small" type="warning" link @click="deferThread(thread.id)">延迟</el-button>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- By Section Tab -->
      <el-tab-pane label="按部分分组" name="sections">
        <div class="sections-container">
          <el-collapse>
            <el-collapse-item
              v-for="section in groupedBySections"
              :key="section.name"
              :title="`${section.name} (${section.threads.length})`"
              :name="section.name"
            >
              <div v-for="thread in section.threads" :key="thread.id" class="section-thread">
                <div class="thread-brief">
                  <el-tag :type="getPriorityType(thread.priority)" size="small">
                    {{ thread.priority }}
                  </el-tag>
                  <span class="brief-title">{{ thread.title }}</span>
                  <el-tag :type="getStatusType(thread.status)" size="small">
                    {{ thread.status }}
                  </el-tag>
                </div>
                <p class="brief-preview">{{ thread.preview }}</p>
              </div>
            </el-collapse-item>
          </el-collapse>
        </div>
      </el-tab-pane>
    </el-tabs>

    <!-- New Comment Dialog -->
    <el-dialog v-model="showNewComment" title="新增评论" width="600px">
      <el-form :model="newCommentForm" label-width="100px">
        <el-form-item label="讨论标题">
          <el-input v-model="newCommentForm.title" placeholder="请输入讨论标题" />
        </el-form-item>
        <el-form-item label="部分">
          <el-select v-model="newCommentForm.section" placeholder="选择PRD部分">
            <el-option label="概述" value="overview" />
            <el-option label="用户群体" value="users" />
            <el-option label="核心功能" value="features" />
            <el-option label="用户故事" value="stories" />
            <el-option label="非功能需求" value="requirements" />
          </el-select>
        </el-form-item>
        <el-form-item label="优先级">
          <el-select v-model="newCommentForm.priority" placeholder="选择优先级">
            <el-option label="低" value="low" />
            <el-option label="中" value="medium" />
            <el-option label="高" value="high" />
            <el-option label="紧急" value="critical" />
          </el-select>
        </el-form-item>
        <el-form-item label="内容">
          <el-input
            v-model="newCommentForm.content"
            type="textarea"
            rows="6"
            placeholder="请输入评论内容"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showNewComment = false">取消</el-button>
        <el-button type="primary" @click="submitComment">发布</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const activeTab = ref('summary')
const showNewComment = ref(false)
const threadFilter = ref('')
const priorityFilter = ref('')

// Mock data
const threads = ref([
  {
    id: 1,
    title: '产品概述部分需要更详细的市场背景分析',
    author: '张三',
    section: '概述',
    priority: 'high',
    status: 'open',
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    messages: [
      {
        author: '张三',
        time: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        content: '建议在产品概述中增加市场竞争分析和差异化优势说明'
      },
      {
        author: '李四',
        time: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        content: '同意，我会补充相关内容'
      }
    ],
    preview: '建议在产品概述中增加市场竞争分析'
  },
  {
    id: 2,
    title: '核心功能列表的优先级划分需要调整',
    author: '王五',
    section: '核心功能',
    priority: 'medium',
    status: 'open',
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    messages: [
      {
        author: '王五',
        time: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        content: '当前的优先级划分是否符合用户需求？'
      }
    ],
    preview: '当前的优先级划分是否符合用户需求？'
  },
  {
    id: 3,
    title: '用户故事的验收标准需要更具体',
    author: '赵六',
    section: '用户故事',
    priority: 'low',
    status: 'resolved',
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    messages: [
      {
        author: '赵六',
        time: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        content: '建议补充更具体的验收标准'
      },
      {
        author: '孙七',
        time: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        content: '已更新，请查看'
      }
    ],
    preview: '建议补充更具体的验收标准'
  }
])

const feedbackSummary = computed(() => ({
  totalComments: threads.value.reduce((sum, t) => sum + t.messages.length, 0),
  openThreads: threads.value.filter(t => t.status === 'open').length,
  resolvedThreads: threads.value.filter(t => t.status === 'resolved').length,
  deferredThreads: threads.value.filter(t => t.status === 'deferred').length,
  highPriorityIssues: threads.value.filter(t => t.priority === 'critical' || t.priority === 'high').length,
  participants: [
    { username: '张三', commentCount: 8 },
    { username: '李四', commentCount: 6 },
    { username: '王五', commentCount: 5 },
    { username: '赵六', commentCount: 3 }
  ]
}))

const filteredThreads = computed(() => {
  return threads.value.filter(t => {
    const statusMatch = !threadFilter.value || t.status === threadFilter.value
    const priorityMatch = !priorityFilter.value || t.priority === priorityFilter.value
    return statusMatch && priorityMatch
  })
})

const groupedBySections = computed(() => {
  const sections = new Map<string, any[]>()
  threads.value.forEach(t => {
    if (!sections.has(t.section)) {
      sections.set(t.section, [])
    }
    sections.get(t.section)!.push(t)
  })

  return Array.from(sections.entries()).map(([name, threadsInSection]) => ({
    name,
    threads: threadsInSection
  }))
})

const newCommentForm = ref({
  title: '',
  section: '',
  priority: 'medium',
  content: ''
})

// Methods
const getPriorityType = (priority: string) => {
  const types: Record<string, string> = {
    low: 'info',
    medium: 'warning',
    high: 'danger',
    critical: 'error'
  }
  return types[priority] || 'info'
}

const getStatusType = (status: string) => {
  const types: Record<string, string> = {
    open: 'warning',
    resolved: 'success',
    deferred: 'info'
  }
  return types[status] || 'info'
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

const replyThread = (threadId: number) => {
  ElMessage.info(`回复线程 ${threadId}`)
}

const resolveThread = (threadId: number) => {
  const thread = threads.value.find(t => t.id === threadId)
  if (thread) {
    thread.status = 'resolved'
    ElMessage.success('线程已标记为已解决')
  }
}

const deferThread = (threadId: number) => {
  const thread = threads.value.find(t => t.id === threadId)
  if (thread) {
    thread.status = 'deferred'
    ElMessage.info('线程已延迟')
  }
}

const submitComment = () => {
  if (!newCommentForm.value.title || !newCommentForm.value.content) {
    ElMessage.warning('请填写标题和内容')
    return
  }

  const newThread = {
    id: threads.value.length + 1,
    title: newCommentForm.value.title,
    author: '当前用户',
    section: newCommentForm.value.section || '其他',
    priority: newCommentForm.value.priority,
    status: 'open',
    createdAt: new Date(),
    messages: [
      {
        author: '当前用户',
        time: new Date(),
        content: newCommentForm.value.content
      }
    ],
    preview: newCommentForm.value.content.substring(0, 50)
  }

  threads.value.push(newThread)
  showNewComment.value = false
  newCommentForm.value = { title: '', section: '', priority: 'medium', content: '' }
  ElMessage.success('评论已发布')
}
</script>

<style scoped>
.prd-collaboration-container {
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

.statistics {
  margin-bottom: 30px;
}

.stat-card {
  background: white;
  padding: 20px;
  border-radius: 4px;
  border: 1px solid #ebeef5;
  text-align: center;
}

.stat-card.highlight {
  border: 2px solid #f56c6c;
  background: #fef0f0;
}

.stat-value {
  font-size: 32px;
  font-weight: bold;
  color: #409eff;
  margin-bottom: 10px;
}

.stat-card.highlight .stat-value {
  color: #f56c6c;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.top-commenters {
  background: white;
  padding: 20px;
  border-radius: 4px;
}

.top-commenters h3 {
  margin-top: 0;
  margin-bottom: 15px;
  font-size: 16px;
  color: #333;
}

.filter-bar {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}

.filter-select {
  width: 150px;
}

.thread-card {
  background: white;
  padding: 20px;
  border-radius: 4px;
  border: 1px solid #ebeef5;
  margin-bottom: 15px;
}

.thread-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  border-bottom: 1px solid #ebeef5;
  padding-bottom: 10px;
}

.thread-title {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
}

.thread-title .title {
  font-size: 16px;
  font-weight: bold;
  color: #333;
}

.thread-meta {
  display: flex;
  gap: 20px;
  font-size: 12px;
  color: #909399;
  margin-bottom: 15px;
}

.thread-messages {
  margin-bottom: 15px;
  padding: 10px;
  background: #f5f7fa;
  border-radius: 4px;
  max-height: 200px;
  overflow-y: auto;
}

.message {
  margin-bottom: 10px;
  padding: 10px;
  background: white;
  border-radius: 4px;
}

.message-header {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  margin-bottom: 5px;
}

.message-header .author {
  font-weight: bold;
  color: #333;
}

.message-header .time {
  color: #909399;
}

.message-content {
  font-size: 13px;
  color: #606266;
  line-height: 1.5;
}

.thread-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.sections-container {
  background: white;
  padding: 20px;
  border-radius: 4px;
}

.section-thread {
  margin-bottom: 15px;
}

.thread-brief {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.brief-title {
  font-weight: bold;
  color: #333;
  flex: 1;
}

.brief-preview {
  margin: 0;
  font-size: 12px;
  color: #909399;
  padding-left: 30px;
}
</style>
