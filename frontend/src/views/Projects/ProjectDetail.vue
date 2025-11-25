<template>
  <div class="project-detail-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <el-button link @click="goBack">← 返回</el-button>
          <span>项目详情</span>
        </div>
      </template>

      <el-skeleton :loading="loading" :rows="5">
        <el-row :gutter="20">
          <el-col :xs="24" :md="16">
            <el-descriptions :column="1" border>
              <el-descriptions-item label="项目名称">{{ project.name }}</el-descriptions-item>
              <el-descriptions-item label="项目描述">{{ project.description }}</el-descriptions-item>
              <el-descriptions-item label="项目状态">
                <el-tag :type="getStatusType(project.status)">{{ project.status }}</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="创建时间">{{ project.createdAt }}</el-descriptions-item>
              <el-descriptions-item label="更新时间">{{ project.updatedAt }}</el-descriptions-item>
            </el-descriptions>
          </el-col>

          <el-col :xs="24" :md="8">
            <el-card class="action-card">
              <template #header>
                <span>快速操作</span>
              </template>
              <div class="actions">
                <el-button type="primary" block @click="startPRDGeneration">
                  生成PRD
                </el-button>
                <el-button block @click="addIdea">
                  添加Idea
                </el-button>
                <el-button block @click="viewIdeas">
                  查看Ideas
                </el-button>
              </div>
            </el-card>
          </el-col>
        </el-row>

        <el-divider />

        <el-tabs>
          <el-tab-pane label="相关Ideas">
            <el-table :data="ideas" v-loading="ideasLoading">
              <el-table-column prop="id" label="ID" width="80" />
              <el-table-column prop="title" label="标题" />
              <el-table-column prop="status" label="状态" width="100">
                <template #default="{ row }">
                  <el-tag :type="getStatusType(row.status)">{{ row.status }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="150">
                <template #default="{ row }">
                  <el-button link type="primary" size="small" @click="viewIdea(row.id)">
                    查看
                  </el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </el-skeleton>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { projectApi } from '@/api/project'
import { ideaApi } from '@/api/idea'

const router = useRouter()
const route = useRoute()

const loading = ref(false)
const ideasLoading = ref(false)
const project = ref({ name: '', description: '', status: '', createdAt: '', updatedAt: '' })
const ideas = ref([])
const projectId = ref(Number(route.params.id))

const getStatusType = (status: string) => {
  const statusMap: Record<string, string> = {
    '进行中': 'primary',
    '已完成': 'success',
    '暂停': 'warning',
    '已取消': 'danger'
  }
  return statusMap[status] || 'info'
}

const fetchProject = async () => {
  try {
    loading.value = true
    const response = await projectApi.getProject(projectId.value)
    project.value = response.data
  } catch (error) {
    ElMessage.error('加载项目详情失败')
  } finally {
    loading.value = false
  }
}

const fetchIdeas = async () => {
  try {
    ideasLoading.value = true
    const response = await ideaApi.getProjectIdeas(projectId.value)
    ideas.value = response.data?.list || []
  } catch (error) {
    ElMessage.error('加载Ideas失败')
  } finally {
    ideasLoading.value = false
  }
}

const goBack = () => {
  router.push('/projects')
}

const startPRDGeneration = () => {
  ElMessage.info('PRD生成功能将在工作流页面实现')
  router.push('/prd')
}

const addIdea = () => {
  ElMessage.info('将在Idea管理页面添加')
  router.push('/ideas')
}

const viewIdeas = () => {
  router.push('/ideas')
}

const viewIdea = (id: number) => {
  router.push(`/ideas/${id}`)
}

onMounted(() => {
  fetchProject()
  fetchIdeas()
})
</script>

<style scoped>
.project-detail-container {
  display: flex;
  flex-direction: column;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.action-card {
  margin-top: 0;
}

.actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

:deep(.el-descriptions__cell) {
  padding: 12px;
}
</style>
