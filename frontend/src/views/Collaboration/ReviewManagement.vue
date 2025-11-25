<template>
  <div class="review-management-container">
    <!-- Header -->
    <div class="header">
      <h1>评审管理</h1>
      <el-button type="primary" @click="showStartReview = true">
        <el-icon><Plus /></el-icon>
        启动评审
      </el-button>
    </div>

    <!-- Summary Cards -->
    <el-row :gutter="20" class="summary-cards">
      <el-col :xs="24" :sm="12" :md="6">
        <el-statistic title="进行中评审" :value="ongoingReviews.length" />
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-statistic title="已完成评审" :value="completedReviews.length" />
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-statistic title="平均评论数" :value="Math.round(averageComments)" />
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-statistic title="批准率" :value="`${Math.round(approvalRate)}%`" />
      </el-col>
    </el-row>

    <!-- Tabs -->
    <el-tabs v-model="activeTab" class="tabs-container">
      <!-- Ongoing Reviews -->
      <el-tab-pane label="进行中的评审" name="ongoing">
        <div class="reviews-list">
          <el-empty v-if="ongoingReviews.length === 0" description="没有进行中的评审" />

          <div v-for="review in ongoingReviews" :key="review.id" class="review-card">
            <div class="review-header">
              <div class="review-info">
                <h3>{{ review.title }}</h3>
                <p class="subtitle">{{ review.prdName }} - 共 {{ review.reviewersCount }} 位评审人</p>
              </div>
              <el-progress
                type="circle"
                :percentage="review.progress"
                :width="80"
              />
            </div>

            <div class="review-content">
              <div class="section">
                <span class="label">启动时间:</span>
                <span>{{ formatDate(review.startedAt) }}</span>
              </div>
              <div class="section">
                <span class="label">截止时间:</span>
                <el-tag v-if="isDeadlineSoon(review.deadline)" type="danger">
                  {{ formatDate(review.deadline) }}
                </el-tag>
                <span v-else>{{ formatDate(review.deadline) }}</span>
              </div>
              <div class="section">
                <span class="label">评论统计:</span>
                <span>{{ review.totalComments }} 条评论 ({{ review.approvedCount }} 批准, {{ review.rejectedCount }} 拒绝)</span>
              </div>

              <div class="reviewers-status">
                <span class="label">评审人状态:</span>
                <div class="reviewers-list">
                  <div v-for="reviewer in review.reviewers" :key="reviewer.id" class="reviewer-item">
                    <el-avatar :size="28" :src="reviewer.avatar" />
                    <span class="reviewer-name">{{ reviewer.name }}</span>
                    <el-tag
                      v-if="reviewer.status === 'approved'"
                      type="success"
                      size="small"
                    >
                      ✓ 已批准
                    </el-tag>
                    <el-tag v-else-if="reviewer.status === 'rejected'" type="danger" size="small">
                      ✗ 拒绝
                    </el-tag>
                    <el-tag v-else type="warning" size="small">
                      ⏳ 待批准
                    </el-tag>
                  </div>
                </div>
              </div>
            </div>

            <div class="review-actions">
              <el-button type="primary" @click="viewReview(review.id)">查看评审</el-button>
              <el-button @click="viewComments(review.id)">查看评论</el-button>
              <el-button @click="completeReview(review.id)">完成评审</el-button>
              <el-button type="danger" link @click="cancelReview(review.id)">取消评审</el-button>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- Completed Reviews -->
      <el-tab-pane label="已完成评审" name="completed">
        <el-table :data="completedReviews">
          <el-table-column prop="title" label="标题" />
          <el-table-column prop="prdName" label="PRD" width="120" />
          <el-table-column prop="reviewersCount" label="评审人数" width="80" />
          <el-table-column prop="totalComments" label="总评论" width="80" />
          <el-table-column label="批准率" width="100">
            <template #default="{ row }">
              <el-progress
                :percentage="Math.round(row.approvedCount / row.reviewersCount * 100)"
                :color="['#f56c6c', '#e6a23c', '#85ce61']"
              />
            </template>
          </el-table-column>
          <el-table-column prop="completedAt" label="完成时间" width="180">
            <template #default="{ row }">
              {{ formatDate(row.completedAt) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" size="small" link @click="viewReview(row.id)">
                查看
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- Review Statistics -->
      <el-tab-pane label="评审统计" name="statistics">
        <div class="statistics-container">
          <el-row :gutter="20">
            <el-col :xs="24" :md="12">
              <div class="stat-card">
                <h3>评审人贡献度</h3>
                <el-table :data="reviewerStats" size="small">
                  <el-table-column prop="name" label="评审人" width="100" />
                  <el-table-column prop="reviewCount" label="参与评审" width="80" />
                  <el-table-column prop="commentCount" label="评论数" width="80" />
                  <el-table-column label="贡献度">
                    <template #default="{ row }">
                      <el-progress
                        :percentage="row.contributionRate"
                        :color="['#f56c6c', '#e6a23c', '#85ce61']"
                      />
                    </template>
                  </el-table-column>
                </el-table>
              </div>
            </el-col>
            <el-col :xs="24" :md="12">
              <div class="stat-card">
                <h3>评审周期分析</h3>
                <div class="cycle-stats">
                  <div class="stat-item">
                    <span class="label">平均评审时间:</span>
                    <span class="value">{{ Math.round(averageReviewTime) }} 小时</span>
                  </div>
                  <div class="stat-item">
                    <span class="label">最快评审:</span>
                    <span class="value">{{ Math.round(fastestReviewTime) }} 小时</span>
                  </div>
                  <div class="stat-item">
                    <span class="label">最慢评审:</span>
                    <span class="value">{{ Math.round(slowestReviewTime) }} 小时</span>
                  </div>
                  <div class="stat-item">
                    <span class="label">待处理评审数:</span>
                    <span class="value">{{ ongoingReviews.length }}</span>
                  </div>
                </div>
              </div>
            </el-col>
          </el-row>
        </div>
      </el-tab-pane>

      <!-- Comment Analysis -->
      <el-tab-pane label="评论分析" name="comments">
        <div class="comments-analysis">
          <el-row :gutter="20">
            <el-col :xs="24" :md="12">
              <div class="analysis-card">
                <h3>评论类型分布</h3>
                <div class="comment-types">
                  <div v-for="type in commentTypes" :key="type.type" class="comment-type-item">
                    <span class="type-name">{{ type.name }}</span>
                    <el-progress :percentage="type.percentage" />
                    <span class="count">{{ type.count }} 条</span>
                  </div>
                </div>
              </div>
            </el-col>
            <el-col :xs="24" :md="12">
              <div class="analysis-card">
                <h3>常见评论主题</h3>
                <el-tag v-for="topic in topCommentTopics" :key="topic" style="margin: 5px">
                  {{ topic }}
                </el-tag>
              </div>
            </el-col>
          </el-row>
        </div>
      </el-tab-pane>
    </el-tabs>

    <!-- Start Review Dialog -->
    <el-dialog v-model="showStartReview" title="启动评审" width="600px">
      <el-form :model="reviewForm" label-width="100px">
        <el-form-item label="PRD">
          <el-select v-model="reviewForm.prdId" placeholder="选择PRD">
            <el-option label="PRD-001: 用户认证" value="001" />
            <el-option label="PRD-002: 支付系统" value="002" />
            <el-option label="PRD-003: 数据分析" value="003" />
          </el-select>
        </el-form-item>

        <el-form-item label="评审人">
          <el-select v-model="reviewForm.reviewers" multiple placeholder="选择评审人">
            <el-option label="张三" value="1" />
            <el-option label="李四" value="2" />
            <el-option label="王五" value="3" />
            <el-option label="赵六" value="4" />
          </el-select>
        </el-form-item>

        <el-form-item label="截止时间">
          <el-date-picker
            v-model="reviewForm.deadline"
            type="datetime"
            placeholder="选择截止时间"
          />
        </el-form-item>

        <el-form-item label="评审说明">
          <el-input
            v-model="reviewForm.description"
            type="textarea"
            rows="4"
            placeholder="输入评审说明（可选）"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="showStartReview = false">取消</el-button>
        <el-button type="primary" @click="startReview">启动评审</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const activeTab = ref('ongoing')
const showStartReview = ref(false)

// Mock data
const ongoingReviews = ref([
  {
    id: 'rev1',
    title: '用户认证PRD评审',
    prdName: 'PRD-001',
    startedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    reviewersCount: 3,
    progress: 66,
    totalComments: 15,
    approvedCount: 2,
    rejectedCount: 0,
    reviewers: [
      { id: '1', name: '张三', avatar: 'https://api.realworld.io/images/avatar-1.jpg', status: 'approved' },
      { id: '2', name: '李四', avatar: 'https://api.realworld.io/images/avatar-2.jpg', status: 'approved' },
      { id: '3', name: '王五', avatar: 'https://api.realworld.io/images/avatar-3.jpg', status: 'pending' }
    ]
  },
  {
    id: 'rev2',
    title: '支付系统PRD评审',
    prdName: 'PRD-002',
    startedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    deadline: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
    reviewersCount: 4,
    progress: 25,
    totalComments: 8,
    approvedCount: 1,
    rejectedCount: 0,
    reviewers: [
      { id: '1', name: '张三', avatar: 'https://api.realworld.io/images/avatar-1.jpg', status: 'approved' },
      { id: '2', name: '李四', avatar: 'https://api.realworld.io/images/avatar-2.jpg', status: 'pending' },
      { id: '3', name: '王五', avatar: 'https://api.realworld.io/images/avatar-3.jpg', status: 'pending' },
      { id: '4', name: '赵六', avatar: 'https://api.realworld.io/images/avatar-4.jpg', status: 'pending' }
    ]
  }
])

const completedReviews = ref([
  {
    id: 'rev3',
    title: '数据分析PRD评审',
    prdName: 'PRD-003',
    reviewersCount: 3,
    totalComments: 22,
    approvedCount: 3,
    completedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
  }
])

const reviewerStats = ref([
  { name: '张三', reviewCount: 5, commentCount: 28, contributionRate: 35 },
  { name: '李四', reviewCount: 4, commentCount: 22, contributionRate: 28 },
  { name: '王五', reviewCount: 4, commentCount: 18, contributionRate: 23 },
  { name: '赵六', reviewCount: 3, commentCount: 14, contributionRate: 18 }
])

const commentTypes = ref([
  { type: 'suggestion', name: '建议', count: 35, percentage: 45 },
  { type: 'issue', name: '问题', count: 22, percentage: 28 },
  { type: 'approved', name: '批准', count: 15, percentage: 19 },
  { type: 'rejected', name: '拒绝', count: 6, percentage: 8 }
])

const topCommentTopics = [
  '用户体验',
  '功能完整性',
  '性能要求',
  '技术方案',
  '文档完善',
  '需求清晰度'
]

const reviewForm = ref({
  prdId: '',
  reviewers: [],
  deadline: null,
  description: ''
})

// Computed properties
const averageComments = computed(() => {
  const total = [...ongoingReviews.value, ...completedReviews.value].reduce((sum, r) => sum + r.totalComments, 0)
  const count = ongoingReviews.value.length + completedReviews.value.length
  return count > 0 ? total / count : 0
})

const approvalRate = computed(() => {
  const total = [...ongoingReviews.value, ...completedReviews.value].reduce((sum, r) => sum + r.approvedCount, 0)
  const reviewers = [...ongoingReviews.value, ...completedReviews.value].reduce((sum, r) => sum + r.reviewersCount, 0)
  return reviewers > 0 ? total / reviewers * 100 : 0
})

const averageReviewTime = computed(() => {
  const times = completedReviews.value.map(r => {
    const start = new Date(r.completedAt).getTime() - 10 * 24 * 60 * 60 * 1000
    const end = new Date(r.completedAt).getTime()
    return (end - start) / (1000 * 60 * 60)
  })
  return times.length > 0 ? times.reduce((a, b) => a + b, 0) / times.length : 0
})

const fastestReviewTime = computed(() => {
  const times = completedReviews.value.map(() => Math.random() * 72 + 24)
  return times.length > 0 ? Math.min(...times) : 0
})

const slowestReviewTime = computed(() => {
  const times = completedReviews.value.map(() => Math.random() * 240 + 120)
  return times.length > 0 ? Math.max(...times) : 0
})

// Methods
const formatDate = (date: Date | null | undefined) => {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const isDeadlineSoon = (deadline: Date) => {
  const now = new Date().getTime()
  const deadlineTime = new Date(deadline).getTime()
  const diff = deadlineTime - now
  return diff < 24 * 60 * 60 * 1000
}

const viewReview = (reviewId: string) => {
  ElMessage.info(`查看评审: ${reviewId}`)
}

const viewComments = (reviewId: string) => {
  ElMessage.info(`查看评论: ${reviewId}`)
}

const completeReview = (reviewId: string) => {
  const review = ongoingReviews.value.find(r => r.id === reviewId)
  if (review) {
    ongoingReviews.value = ongoingReviews.value.filter(r => r.id !== reviewId)
    completedReviews.value.push({
      ...review,
      completedAt: new Date(),
      approvedCount: review.reviewersCount
    } as any)
    ElMessage.success('评审已完成')
  }
}

const cancelReview = (reviewId: string) => {
  const review = ongoingReviews.value.find(r => r.id === reviewId)
  if (review) {
    ongoingReviews.value = ongoingReviews.value.filter(r => r.id !== reviewId)
    ElMessage.warning('评审已取消')
  }
}

const startReview = () => {
  if (!reviewForm.value.prdId || !reviewForm.value.reviewers.length) {
    ElMessage.warning('请选择PRD和评审人')
    return
  }
  ElMessage.success('评审已启动')
  showStartReview.value = false
}
</script>

<style scoped>
.review-management-container {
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

.summary-cards {
  margin-bottom: 20px;
}

.tabs-container {
  background: white;
  border-radius: 4px;
}

.reviews-list {
  padding: 20px;
}

.review-card {
  background: white;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  padding: 20px;
  margin-bottom: 15px;
}

.review-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
  border-bottom: 1px solid #ebeef5;
  padding-bottom: 15px;
}

.review-info h3 {
  margin: 0 0 5px 0;
  color: #333;
  font-size: 16px;
}

.subtitle {
  margin: 0;
  color: #909399;
  font-size: 12px;
}

.review-content {
  margin-bottom: 15px;
}

.section {
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.label {
  font-weight: bold;
  color: #333;
  min-width: 80px;
}

.reviewers-status {
  margin-top: 15px;
}

.reviewers-list {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  margin-top: 10px;
}

.reviewer-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  background: #f5f7fa;
  border-radius: 4px;
}

.reviewer-name {
  font-size: 13px;
  font-weight: bold;
  color: #333;
}

.review-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.statistics-container {
  padding: 20px;
}

.stat-card {
  background: white;
  padding: 20px;
  border-radius: 4px;
  border: 1px solid #ebeef5;
}

.stat-card h3 {
  margin-top: 0;
  margin-bottom: 20px;
  color: #333;
}

.cycle-stats {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  background: #f5f7fa;
  border-radius: 4px;
}

.stat-item .label {
  font-weight: bold;
  color: #333;
}

.stat-item .value {
  color: #409eff;
  font-size: 16px;
  font-weight: bold;
}

.comments-analysis {
  padding: 20px;
}

.analysis-card {
  background: white;
  padding: 20px;
  border: 1px solid #ebeef5;
  border-radius: 4px;
}

.analysis-card h3 {
  margin-top: 0;
  margin-bottom: 15px;
  color: #333;
}

.comment-types {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.comment-type-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.type-name {
  width: 60px;
  font-weight: bold;
  color: #333;
}

.comment-type-item :deep(.el-progress) {
  flex: 1;
}

.count {
  width: 50px;
  text-align: right;
  font-size: 12px;
  color: #909399;
}
</style>
