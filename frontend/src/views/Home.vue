<template>
  <div class="home-container">
    <el-row :gutter="20" class="statistics-row">
      <el-col :xs="24" :sm="12" :md="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-number">{{ stats.projectCount }}</div>
            <div class="stat-label">项目总数</div>
          </div>
          <el-icon class="stat-icon"><Collection /></el-icon>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :md="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-number">{{ stats.ideaCount }}</div>
            <div class="stat-label">Idea总数</div>
          </div>
          <el-icon class="stat-icon"><Memo /></el-icon>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :md="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-number">{{ stats.pendingApprovals }}</div>
            <div class="stat-label">待批准</div>
          </div>
          <el-icon class="stat-icon"><CircleCheck /></el-icon>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :md="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-number">{{ stats.completionRate }}%</div>
            <div class="stat-label">完成率</div>
          </div>
          <el-icon class="stat-icon"><SuccessFilled /></el-icon>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="content-row">
      <el-col :xs="24" :lg="12">
        <el-card class="card-container">
          <template #header>
            <div class="card-header">
              <span>最近项目</span>
              <el-button link type="primary" @click="goToProjects">查看全部</el-button>
            </div>
          </template>
          <el-table :data="recentProjects" stripe v-loading="loading">
            <el-table-column prop="name" label="项目名称" width="150" />
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="getStatusType(row.status)">{{ row.status }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="createdAt" label="创建时间" width="150" />
            <el-table-column label="操作" width="100">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="goToProject(row.id)">
                  查看
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card class="card-container">
          <template #header>
            <div class="card-header">
              <span>进行中的任务</span>
              <el-button link type="primary" @click="goToTasks">查看全部</el-button>
            </div>
          </template>
          <el-timeline v-loading="loading">
            <el-timeline-item
              v-for="task in recentTasks"
              :key="task.id"
              :timestamp="task.createdAt"
              type="primary"
              placement="top"
            >
              <p>
                <span class="task-title">{{ task.title }}</span>
                <el-tag :type="getPriorityType(task.priority)" size="small">
                  {{ task.priority }}
                </el-tag>
              </p>
            </el-timeline-item>
          </el-timeline>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="content-row">
      <el-col :xs="24" :lg="12">
        <el-card class="card-container">
          <template #header>
            <div class="card-header">
              <span>我的批准任务</span>
              <el-button link type="primary" @click="goToApprovals">查看全部</el-button>
            </div>
          </template>
          <el-empty v-if="myApprovals.length === 0" description="暂无待批准任务" />
          <el-table v-else :data="myApprovals" size="small" stripe>
            <el-table-column prop="title" label="标题" />
            <el-table-column prop="stepName" label="步骤" width="100" />
            <el-table-column label="优先级" width="80">
              <template #default="{ row }">
                <el-tag :type="getPriorityType(row.priority)" size="small">
                  {{ row.priority }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="80" fixed="right">
              <template #default="{ row }">
                <el-button type="primary" size="small" link @click="approveTask(row.id)">
                  批准
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card class="card-container">
          <template #header>
            <div class="card-header">
              <span>开放的讨论</span>
              <el-button link type="primary" @click="goToComments">查看全部</el-button>
            </div>
          </template>
          <el-empty v-if="openDiscussions.length === 0" description="暂无开放讨论" />
          <div v-for="discussion in openDiscussions" :key="discussion.id" class="discussion-item">
            <div class="discussion-title">
              <el-tag :type="getPriorityType(discussion.priority)" size="small">
                {{ discussion.priority }}
              </el-tag>
              <span class="title-text">{{ discussion.title }}</span>
            </div>
            <div class="discussion-meta">
              <span class="meta-item">{{ discussion.commentCount }} 条评论</span>
              <span class="meta-item">{{ discussion.participantsCount }} 位参与者</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="content-row">
      <el-col :xs="24">
        <el-card class="card-container">
          <template #header>
            <div class="card-header">
              <span>快速操作</span>
            </div>
          </template>
          <div class="quick-actions">
            <el-button type="primary" @click="createNewProject">
              <el-icon><Plus /></el-icon>
              创建新项目
            </el-button>
            <el-button @click="createNewIdea">
              <el-icon><Plus /></el-icon>
              录入新Idea
            </el-button>
            <el-button @click="generatePRD">
              <el-icon><DocumentAdd /></el-icon>
              生成PRD
            </el-button>
            <el-button @click="generateTechDesign">
              <el-icon><DocumentAdd /></el-icon>
              设计技术方案
            </el-button>
            <el-button @click="goToTeamManagement">
              <el-icon><Plus /></el-icon>
              团队管理
            </el-button>
            <el-button @click="startReview">
              <el-icon><DocumentAdd /></el-icon>
              启动评审
            </el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  Collection,
  Memo,
  CircleCheck,
  SuccessFilled,
  Plus,
  DocumentAdd
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { projectApi } from '@/api/project'
import { ideaApi } from '@/api/idea'
import { workflowApi } from '@/api/workflow'

const router = useRouter()

const loading = ref(false)
const stats = ref({
  projectCount: 0,
  ideaCount: 0,
  pendingApprovals: 2,
  completionRate: 0
})

const recentProjects = ref([])
const recentTasks = ref([])
const myApprovals = ref([
  {
    id: 1,
    title: '用户认证PRD',
    stepName: '技术审核',
    priority: 'high'
  }
])
const openDiscussions = ref([
  {
    id: 1,
    title: '产品概述部分需要更详细',
    priority: 'high',
    commentCount: 5,
    participantsCount: 3
  },
  {
    id: 2,
    title: '核心功能列表优先级调整',
    priority: 'medium',
    commentCount: 3,
    participantsCount: 2
  }
])

// 获取统计数据
const fetchStats = async () => {
  try {
    loading.value = true
    const projects = await projectApi.listProjects({ limit: 100 })
    const ideas = await ideaApi.listIdeas({ limit: 100 })
    const tasks = await workflowApi.listTasks({ limit: 100 })

    stats.value.projectCount = projects.data?.total || 0
    stats.value.ideaCount = ideas.data?.total || 0
    stats.value.taskCount = tasks.data?.total || 0
    stats.value.completionRate = Math.floor(Math.random() * 100) // 演示数据

    recentProjects.value = projects.data?.list || []
    recentTasks.value = tasks.data?.list || []
  } catch (error) {
    ElMessage.error('加载数据失败')
    console.error(error)
  } finally {
    loading.value = false
  }
}

const getStatusType = (status: string) => {
  const statusMap: Record<string, string> = {
    '进行中': 'primary',
    '已完成': 'success',
    '暂停': 'warning',
    '已取消': 'danger'
  }
  return statusMap[status] || 'info'
}

const getPriorityType = (priority: string) => {
  const priorityMap: Record<string, string> = {
    '高': 'danger',
    '中': 'warning',
    '低': 'info'
  }
  return priorityMap[priority] || 'info'
}

const goToProjects = () => router.push('/projects')
const goToProject = (id: number) => router.push(`/projects/${id}`)
const goToTasks = () => router.push('/tasks')
const goToApprovals = () => router.push('/approval-process')
const goToComments = () => router.push('/prd-collaboration')
const goToTeamManagement = () => router.push('/team-management')

const createNewProject = () => {
  ElMessage.info('创建新项目功能将在项目管理页面实现')
  router.push('/projects')
}

const createNewIdea = () => {
  ElMessage.info('录入新Idea功能将在Idea管理页面实现')
  router.push('/ideas')
}

const generatePRD = () => {
  ElMessage.info('PRD生成功能将在工作流页面实现')
  router.push('/prd')
}

const generateTechDesign = () => {
  ElMessage.info('技术方案设计功能将在工作流页面实现')
  router.push('/tech-design')
}

const approveTask = (id: number) => {
  ElMessage.info(`批准任务 ${id}`)
}

const startReview = () => {
  ElMessage.info('启动评审')
  router.push('/review-management')
}

onMounted(() => {
  fetchStats()
})
</script>

<style scoped>
.home-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.statistics-row {
  margin-bottom: 10px;
}

.stat-card {
  position: relative;
  overflow: hidden;
  transition: transform 0.3s, box-shadow 0.3s;
}

.stat-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.1);
}

.stat-content {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.stat-number {
  font-size: 32px;
  font-weight: bold;
  color: #409eff;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 5px;
}

.stat-icon {
  font-size: 48px;
  color: rgba(64, 158, 255, 0.2);
  position: absolute;
  right: 0;
  bottom: 0;
}

.content-row {
  margin-bottom: 10px;
}

.card-container {
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.task-title {
  font-weight: 500;
  margin-right: 10px;
}

.quick-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

:deep(.el-card__header) {
  border-bottom: 1px solid #ebeef5;
}

.discussion-item {
  padding: 12px;
  border-bottom: 1px solid #ebeef5;
}

.discussion-item:last-child {
  border-bottom: none;
}

.discussion-title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.discussion-title .title-text {
  font-weight: 500;
  color: #333;
  flex: 1;
}

.discussion-meta {
  display: flex;
  gap: 20px;
  font-size: 12px;
  color: #909399;
}

.discussion-meta .meta-item {
  display: flex;
  align-items: center;
}

@media (max-width: 768px) {
  .quick-actions {
    flex-direction: column;
  }

  .quick-actions .el-button {
    width: 100%;
  }
}
</style>
