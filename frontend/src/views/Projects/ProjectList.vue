<template>
  <div class="project-list-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>项目管理</span>
          <div class="header-actions">
            <el-input
              v-model="searchKeyword"
              placeholder="搜索项目..."
              style="width: 200px; margin-right: 10px"
              @input="handleSearch"
            />
            <el-button type="primary" @click="showCreateDialog">
              <el-icon><Plus /></el-icon>
              新建项目
            </el-button>
          </div>
        </div>
      </template>

      <el-table :data="projects" stripe v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="项目名称" />
        <el-table-column prop="description" label="描述" min-width="200" show-overflow-tooltip />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="150" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="goToDetail(row.id)">
              查看
            </el-button>
            <el-button link type="primary" size="small" @click="editProject(row)">
              编辑
            </el-button>
            <el-button link type="danger" size="small" @click="deleteProject(row.id)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        @change="fetchProjects"
        style="margin-top: 20px; text-align: right"
      />
    </el-card>

    <!-- 创建/编辑项目对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editingProject?.id ? '编辑项目' : '创建新项目'"
      width="50%"
    >
      <el-form ref="formRef" :model="formData" label-width="100px">
        <el-form-item label="项目名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入项目名称" />
        </el-form-item>
        <el-form-item label="项目描述" prop="description">
          <el-input
            v-model="formData.description"
            type="textarea"
            rows="4"
            placeholder="请输入项目描述"
          />
        </el-form-item>
        <el-form-item label="项目状态" prop="status">
          <el-select v-model="formData.status" placeholder="请选择项目状态">
            <el-option label="进行中" value="进行中" />
            <el-option label="已完成" value="已完成" />
            <el-option label="暂停" value="暂停" />
            <el-option label="已取消" value="已取消" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveProject">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { projectApi } from '@/api/project'

const router = useRouter()

const loading = ref(false)
const projects = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const searchKeyword = ref('')

const dialogVisible = ref(false)
const editingProject = ref(null)
const formRef = ref()
const formData = reactive({
  name: '',
  description: '',
  status: '进行中'
})

const getStatusType = (status: string) => {
  const statusMap: Record<string, string> = {
    '进行中': 'primary',
    '已完成': 'success',
    '暂停': 'warning',
    '已取消': 'danger'
  }
  return statusMap[status] || 'info'
}

const fetchProjects = async () => {
  try {
    loading.value = true
    const response = await projectApi.listProjects({
      page: currentPage.value,
      pageSize: pageSize.value,
      keyword: searchKeyword.value
    })
    projects.value = response.data?.list || []
    total.value = response.data?.total || 0
  } catch (error) {
    ElMessage.error('加载项目列表失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1
  fetchProjects()
}

const goToDetail = (id: number) => {
  router.push(`/projects/${id}`)
}

const showCreateDialog = () => {
  editingProject.value = null
  formData.name = ''
  formData.description = ''
  formData.status = '进行中'
  dialogVisible.value = true
}

const editProject = (project: any) => {
  editingProject.value = project
  formData.name = project.name
  formData.description = project.description
  formData.status = project.status
  dialogVisible.value = true
}

const saveProject = async () => {
  try {
    if (!formData.name) {
      ElMessage.warning('请输入项目名称')
      return
    }

    if (editingProject.value?.id) {
      await projectApi.updateProject(editingProject.value.id, formData)
      ElMessage.success('项目更新成功')
    } else {
      await projectApi.createProject(formData)
      ElMessage.success('项目创建成功')
    }

    dialogVisible.value = false
    fetchProjects()
  } catch (error) {
    ElMessage.error('保存失败')
  }
}

const deleteProject = (id: number) => {
  ElMessageBox.confirm(
    '确定要删除这个项目吗？',
    '警告',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  )
    .then(async () => {
      try {
        await projectApi.deleteProject(id)
        ElMessage.success('项目删除成功')
        fetchProjects()
      } catch (error) {
        ElMessage.error('删除失败')
      }
    })
    .catch(() => {})
}

onMounted(() => {
  fetchProjects()
})
</script>

<style scoped>
.project-list-container {
  display: flex;
  flex-direction: column;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.header-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

:deep(.el-table) {
  margin-top: 20px;
}
</style>
