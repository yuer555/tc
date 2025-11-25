<template>
  <div class="idea-list-container">
    <!-- Header with title and create button -->
    <div class="page-header">
      <h1>Idea管理</h1>
      <el-button type="primary" @click="showCreateDialog">
        <el-icon><Plus /></el-icon>
        新建Idea
      </el-button>
    </div>

    <!-- Filter and search bar -->
    <div class="filter-bar">
      <el-input
        v-model="searchQuery"
        placeholder="搜索Idea标题或描述..."
        clearable
        @input="handleSearch"
        style="width: 250px"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>

      <el-select
        v-model="filterProject"
        placeholder="按项目筛选"
        clearable
        @change="handleFilter"
        style="width: 180px; margin-left: 12px"
      >
        <el-option
          v-for="project in projects"
          :key="project.id"
          :label="project.name"
          :value="project.id"
        />
      </el-select>

      <el-select
        v-model="filterStatus"
        placeholder="按状态筛选"
        clearable
        @change="handleFilter"
        style="width: 150px; margin-left: 12px"
      >
        <el-option label="草稿" value="draft" />
        <el-option label="已提交" value="submitted" />
        <el-option label="已批准" value="approved" />
        <el-option label="已拒绝" value="rejected" />
      </el-select>
    </div>

    <!-- Ideas table -->
    <div class="table-container">
      <el-table
        :data="ideas"
        stripe
        style="width: 100%; margin-top: 20px"
        v-loading="loading"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="title" label="标题" min-width="200" />
        <el-table-column prop="projectName" label="关联项目" width="150" />
        <el-table-column prop="description" label="描述" min-width="200" show-overflow-tooltip />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ getStatusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="160" prop="createdAt" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="viewIdea(row)">
              查看
            </el-button>
            <el-button link type="primary" size="small" @click="editIdea(row)">
              编辑
            </el-button>
            <el-button link type="danger" size="small" @click="deleteIdea(row.id)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- Pagination -->
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        style="margin-top: 20px; text-align: right"
        @change="fetchIdeas"
      />
    </div>

    <!-- Create/Edit dialog -->
    <el-dialog
      v-model="showDialog"
      :title="isEdit ? '编辑Idea' : '新建Idea'"
      width="50%"
      @close="resetForm"
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="rules"
        label-width="100px"
      >
        <el-form-item label="标题" prop="title">
          <el-input
            v-model="formData.title"
            placeholder="请输入Idea标题"
          />
        </el-form-item>

        <el-form-item label="项目" prop="projectId">
          <el-select
            v-model="formData.projectId"
            placeholder="请选择关联的项目"
          >
            <el-option
              v-for="project in projects"
              :key="project.id"
              :label="project.name"
              :value="project.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="描述" prop="description">
          <el-input
            v-model="formData.description"
            type="textarea"
            placeholder="请输入Idea描述"
            rows="4"
          />
        </el-form-item>

        <el-form-item label="状态" prop="status">
          <el-select
            v-model="formData.status"
            placeholder="请选择状态"
          >
            <el-option label="草稿" value="draft" />
            <el-option label="已提交" value="submitted" />
            <el-option label="已批准" value="approved" />
            <el-option label="已拒绝" value="rejected" />
          </el-select>
        </el-form-item>

        <el-form-item label="备注" prop="notes">
          <el-input
            v-model="formData.notes"
            type="textarea"
            placeholder="请输入备注信息"
            rows="3"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="showDialog = false">取消</el-button>
        <el-button type="primary" @click="submitForm">保存</el-button>
      </template>
    </el-dialog>

    <!-- View detail dialog -->
    <el-dialog
      v-model="showDetailDialog"
      title="Idea详情"
      width="50%"
    >
      <div v-if="selectedIdea" class="detail-view">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="ID">{{ selectedIdea.id }}</el-descriptions-item>
          <el-descriptions-item label="标题">{{ selectedIdea.title }}</el-descriptions-item>
          <el-descriptions-item label="项目">{{ selectedIdea.projectName }}</el-descriptions-item>
          <el-descriptions-item label="描述">{{ selectedIdea.description }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="getStatusType(selectedIdea.status)">
              {{ getStatusLabel(selectedIdea.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="备注">{{ selectedIdea.notes || '-' }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ selectedIdea.createdAt }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ selectedIdea.updatedAt }}</el-descriptions-item>
        </el-descriptions>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue'
import { ElMessage, ElMessageBox, FormInstance } from 'element-plus'
import { Plus, Search } from '@element-plus/icons-vue'
import { ideaApi } from '@/api/idea'
import { projectApi } from '@/api/project'

interface IdeaFormData {
  title: string
  projectId: number | null
  description: string
  status: string
  notes: string
}

interface IdeaRow extends IdeaFormData {
  id: number
  projectName: string
  createdAt: string
  updatedAt: string
}

const ideas = ref<IdeaRow[]>([])
const projects = ref<any[]>([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const searchQuery = ref('')
const filterProject = ref<number | null>(null)
const filterStatus = ref<string | null>(null)

const showDialog = ref(false)
const showDetailDialog = ref(false)
const isEdit = ref(false)
const selectedIdea = ref<IdeaRow | null>(null)
const formRef = ref<FormInstance>()

const formData = reactive<IdeaFormData>({
  title: '',
  projectId: null,
  description: '',
  status: 'draft',
  notes: ''
})

const rules = {
  title: [{ required: true, message: 'Please enter idea title', trigger: 'blur' }],
  projectId: [{ required: true, message: 'Please select a project', trigger: 'change' }],
  description: [{ required: true, message: 'Please enter description', trigger: 'blur' }],
  status: [{ required: true, message: 'Please select status', trigger: 'change' }]
}

// Fetch ideas from API
const fetchIdeas = async () => {
  loading.value = true
  try {
    const response = await ideaApi.listIdeas({
      page: currentPage.value,
      pageSize: pageSize.value
    })
    // In a real app, the API would handle filtering
    let filteredIdeas = response.data || []

    if (filterProject.value) {
      filteredIdeas = filteredIdeas.filter((idea: any) => idea.projectId === filterProject.value)
    }
    if (filterStatus.value) {
      filteredIdeas = filteredIdeas.filter((idea: any) => idea.status === filterStatus.value)
    }
    if (searchQuery.value) {
      filteredIdeas = filteredIdeas.filter((idea: any) =>
        idea.title.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
        idea.description.toLowerCase().includes(searchQuery.value.toLowerCase())
      )
    }

    ideas.value = filteredIdeas
    total.value = filteredIdeas.length
  } catch (error: any) {
    ElMessage.error(error.message || 'Failed to fetch ideas')
  } finally {
    loading.value = false
  }
}

// Fetch projects for dropdown
const fetchProjects = async () => {
  try {
    const response = await projectApi.listProjects({ page: 1, pageSize: 100 })
    projects.value = response.data || []
  } catch (error: any) {
    ElMessage.error(error.message || 'Failed to fetch projects')
  }
}

const showCreateDialog = () => {
  isEdit.value = false
  formData.title = ''
  formData.projectId = null
  formData.description = ''
  formData.status = 'draft'
  formData.notes = ''
  showDialog.value = true
}

const editIdea = (idea: IdeaRow) => {
  isEdit.value = true
  formData.title = idea.title
  formData.projectId = idea.projectId
  formData.description = idea.description
  formData.status = idea.status
  formData.notes = idea.notes
  selectedIdea.value = idea
  showDialog.value = true
}

const viewIdea = (idea: IdeaRow) => {
  selectedIdea.value = idea
  showDetailDialog.value = true
}

const submitForm = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        if (isEdit.value && selectedIdea.value) {
          await ideaApi.updateIdea(selectedIdea.value.id, formData)
          ElMessage.success('Idea updated successfully')
        } else {
          await ideaApi.createIdea(formData)
          ElMessage.success('Idea created successfully')
        }
        showDialog.value = false
        fetchIdeas()
      } catch (error: any) {
        ElMessage.error(error.message || 'Operation failed')
      } finally {
        loading.value = false
      }
    }
  })
}

const deleteIdea = (id: number) => {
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
      await ideaApi.deleteIdea(id)
      ElMessage.success('Idea deleted successfully')
      fetchIdeas()
    } catch (error: any) {
      ElMessage.error(error.message || 'Failed to delete idea')
    }
  }).catch(() => {
    // User cancelled
  })
}

const handleSearch = () => {
  currentPage.value = 1
  fetchIdeas()
}

const handleFilter = () => {
  currentPage.value = 1
  fetchIdeas()
}

const resetForm = () => {
  formRef.value?.clearValidate()
  selectedIdea.value = null
}

const getStatusType = (status: string) => {
  const typeMap: { [key: string]: string } = {
    draft: 'info',
    submitted: 'warning',
    approved: 'success',
    rejected: 'danger'
  }
  return typeMap[status] || 'info'
}

const getStatusLabel = (status: string) => {
  const labelMap: { [key: string]: string } = {
    draft: '草稿',
    submitted: '已提交',
    approved: '已批准',
    rejected: '已拒绝'
  }
  return labelMap[status] || status
}

onMounted(() => {
  fetchProjects()
  fetchIdeas()
})
</script>

<style scoped>
.idea-list-container {
  padding: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.page-header h1 {
  margin: 0;
  font-size: 24px;
  font-weight: bold;
}

.filter-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  padding: 15px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.table-container {
  background-color: white;
  padding: 15px;
  border-radius: 4px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.detail-view {
  padding: 10px 0;
}
</style>
