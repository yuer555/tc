<template>
  <div class="idea-detail-container">
    <!-- Back button -->
    <div class="back-nav">
      <el-button type="primary" text @click="goBack">
        <el-icon><ArrowLeft /></el-icon>
        返回
      </el-button>
    </div>

    <!-- Main content -->
    <el-card class="main-card">
      <template #header>
        <div class="card-header">
          <span class="title">{{ idea?.title }}</span>
          <div class="header-actions">
            <el-button type="primary" @click="editMode = !editMode">
              {{ editMode ? '取消编辑' : '编辑' }}
            </el-button>
            <el-button type="danger" @click="deleteIdea" v-if="!editMode">删除</el-button>
          </div>
        </div>
      </template>

      <el-form v-if="editMode" ref="formRef" :model="formData" label-width="120px">
        <el-form-item label="标题">
          <el-input v-model="formData.title" />
        </el-form-item>

        <el-form-item label="项目">
          <el-select v-model="formData.projectId">
            <el-option
              v-for="project in projects"
              :key="project.id"
              :label="project.name"
              :value="project.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="描述">
          <el-input v-model="formData.description" type="textarea" rows="6" />
        </el-form-item>

        <el-form-item label="状态">
          <el-select v-model="formData.status">
            <el-option label="草稿" value="draft" />
            <el-option label="已提交" value="submitted" />
            <el-option label="已批准" value="approved" />
            <el-option label="已拒绝" value="rejected" />
          </el-select>
        </el-form-item>

        <el-form-item label="备注">
          <el-input v-model="formData.notes" type="textarea" rows="4" />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="saveChanges" :loading="saving">
            保存
          </el-button>
        </el-form-item>
      </el-form>

      <el-descriptions v-else :column="2" border>
        <el-descriptions-item label="ID">{{ idea?.id }}</el-descriptions-item>
        <el-descriptions-item label="项目">{{ idea?.projectName }}</el-descriptions-item>
        <el-descriptions-item label="标题" :span="2">{{ idea?.title }}</el-descriptions-item>
        <el-descriptions-item label="状态" :span="2">
          <el-tag :type="getStatusType(idea?.status)">
            {{ getStatusLabel(idea?.status) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="描述" :span="2">{{ idea?.description }}</el-descriptions-item>
        <el-descriptions-item label="备注" :span="2">{{ idea?.notes || '-' }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ idea?.createdAt }}</el-descriptions-item>
        <el-descriptions-item label="更新时间">{{ idea?.updatedAt }}</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <!-- Timeline of activities (if applicable) -->
    <el-card class="activities-card" v-if="!editMode">
      <template #header>
        <span>活动记录</span>
      </template>
      <el-empty description="暂无活动记录" />
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft } from '@element-plus/icons-vue'
import { ideaApi } from '@/api/idea'
import { projectApi } from '@/api/project'

const router = useRouter()
const route = useRoute()
const ideaId = ref<number>(parseInt(route.params.id as string) || 0)

interface IdeaData {
  id: number
  title: string
  projectId: number
  projectName: string
  description: string
  status: string
  notes: string
  createdAt: string
  updatedAt: string
}

const idea = ref<IdeaData | null>(null)
const projects = ref<any[]>([])
const editMode = ref(false)
const saving = ref(false)

const formData = reactive({
  title: '',
  projectId: null as number | null,
  description: '',
  status: 'draft',
  notes: ''
})

const fetchIdea = async () => {
  if (!ideaId.value) {
    ElMessage.error('Invalid idea ID')
    goBack()
    return
  }

  try {
    const response = await ideaApi.getIdea(ideaId.value)
    idea.value = response.data
    if (idea.value) {
      formData.title = idea.value.title
      formData.projectId = idea.value.projectId
      formData.description = idea.value.description
      formData.status = idea.value.status
      formData.notes = idea.value.notes
    }
  } catch (error: any) {
    ElMessage.error(error.message || 'Failed to fetch idea details')
    goBack()
  }
}

const fetchProjects = async () => {
  try {
    const response = await projectApi.listProjects({ page: 1, pageSize: 100 })
    projects.value = response.data || []
  } catch (error: any) {
    ElMessage.error(error.message || 'Failed to fetch projects')
  }
}

const saveChanges = async () => {
  saving.value = true
  try {
    await ideaApi.updateIdea(ideaId.value, {
      title: formData.title,
      projectId: formData.projectId,
      description: formData.description,
      status: formData.status,
      notes: formData.notes
    })
    ElMessage.success('Idea updated successfully')
    editMode.value = false
    fetchIdea()
  } catch (error: any) {
    ElMessage.error(error.message || 'Failed to update idea')
  } finally {
    saving.value = false
  }
}

const deleteIdea = () => {
  ElMessageBox.confirm(
    'This will permanently delete the idea. Continue?',
    'Warning',
    {
      confirmButtonText: 'OK',
      cancelButtonText: 'Cancel',
      type: 'warning'
    }
  ).then(async () => {
    try {
      await ideaApi.deleteIdea(ideaId.value)
      ElMessage.success('Idea deleted successfully')
      goBack()
    } catch (error: any) {
      ElMessage.error(error.message || 'Failed to delete idea')
    }
  }).catch(() => {
    // User cancelled
  })
}

const goBack = () => {
  router.back()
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

onMounted(() => {
  fetchProjects()
  fetchIdea()
})
</script>

<style scoped>
.idea-detail-container {
  padding: 20px;
}

.back-nav {
  margin-bottom: 20px;
}

.main-card {
  margin-bottom: 20px;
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

.header-actions {
  display: flex;
  gap: 10px;
}

.activities-card {
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}
</style>
