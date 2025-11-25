<template>
  <div class="tech-design-container">
    <!-- Header -->
    <div class="page-header">
      <h1>技术方案设计</h1>
      <span class="subtitle">基于PRD进行AI辅助的技术架构和方案设计</span>
    </div>

    <!-- Filter and search -->
    <div class="filter-bar">
      <el-input
        v-model="searchQuery"
        placeholder="搜索PRD或项目..."
        clearable
        @input="handleSearch"
        style="width: 250px"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>

      <el-select
        v-model="filterStatus"
        placeholder="按状态筛选"
        clearable
        @change="handleFilter"
        style="width: 150px; margin-left: 12px"
      >
        <el-option label="待设计" value="pending" />
        <el-option label="设计中" value="designing" />
        <el-option label="已完成" value="completed" />
        <el-option label="已批准" value="approved" />
      </el-select>
    </div>

    <!-- Design list -->
    <div class="design-list">
      <el-card v-for="design in designs" :key="design.id" class="design-card">
        <template #header>
          <div class="card-header">
            <div class="design-info">
              <h3>{{ design.title }}</h3>
              <p class="meta">项目: {{ design.projectName }} | PRD: {{ design.prdTitle }}</p>
            </div>
            <div class="design-status">
              <el-tag :type="getStatusType(design.status)">{{ getStatusLabel(design.status) }}</el-tag>
            </div>
          </div>
        </template>

        <el-descriptions :column="2">
          <el-descriptions-item label="技术栈">{{ design.techStack }}</el-descriptions-item>
          <el-descriptions-item label="架构风格">{{ design.architecture }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ design.createdAt }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ design.updatedAt }}</el-descriptions-item>
        </el-descriptions>

        <el-divider />

        <div class="design-preview">
          <h4>核心架构</h4>
          <p>{{ design.coreArchitecture }}</p>
        </div>

        <div class="card-actions">
          <el-button type="primary" @click="viewDetail(design)">查看详情</el-button>
          <el-button @click="editDesign(design)">编辑</el-button>
          <el-button type="danger" @click="deleteDesign(design.id)">删除</el-button>
        </div>
      </el-card>

      <el-empty v-if="designs.length === 0" description="暂无技术方案设计" />
    </div>

    <!-- Generate new design button -->
    <el-button
      type="primary"
      size="large"
      @click="showGenerateDialog = true"
      style="margin-top: 30px"
    >
      <el-icon><Plus /></el-icon>
      生成新的技术方案
    </el-button>

    <!-- Generate design dialog -->
    <el-dialog
      v-model="showGenerateDialog"
      title="生成技术方案"
      width="50%"
    >
      <el-form :model="generateForm" label-width="120px">
        <el-form-item label="选择PRD">
          <el-select v-model="generateForm.prdId" placeholder="请选择PRD">
            <el-option
              v-for="prd in prds"
              :key="prd.id"
              :label="prd.title"
              :value="prd.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="设计方向">
          <el-input
            v-model="generateForm.direction"
            placeholder="如：微服务架构、单体应用等"
          />
        </el-form-item>

        <el-form-item label="技术约束">
          <el-input
            v-model="generateForm.constraints"
            type="textarea"
            rows="3"
            placeholder="描述技术约束和要求"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="showGenerateDialog = false">取消</el-button>
        <el-button type="primary" @click="generateTechDesign" :loading="generating">
          生成方案
        </el-button>
      </template>
    </el-dialog>

    <!-- Design result dialog with streaming output -->
    <el-dialog
      v-model="showResultDialog"
      title="技术方案设计结果"
      width="70%"
    >
      <StreamingOutput
        v-if="designContent || designIsStreaming"
        :content="designContent"
        :is-streaming="designIsStreaming"
        :messages="designMessages"
        @copy="copyDesign"
        @download="downloadDesign"
        @clear="clearDesign"
      />

      <template #footer>
        <el-button @click="showResultDialog = false">关闭</el-button>
        <el-button type="primary" @click="confirmDesign" v-if="designContent && !designIsStreaming">
          确认并保存
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Plus } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
import StreamingOutput from '@/components/StreamingOutput.vue'
import { workflowApi } from '@/api/workflow'

const router = useRouter()
const searchQuery = ref('')
const filterStatus = ref<string | null>(null)
const showGenerateDialog = ref(false)
const showResultDialog = ref(false)
const generating = ref(false)

const generateForm = reactive({
  prdId: null as number | null,
  direction: '',
  constraints: ''
})

// WebSocket 流式输出相关状态
const designContent = ref('')
const designIsStreaming = ref(false)
const designMessages = ref<any[]>([])

const designs = ref<any[]>([
  {
    id: 1,
    title: '企业级项目管理系统 - 技术方案 v1.0',
    prdTitle: 'PRD v1.0',
    projectName: '企业级项目管理平台',
    status: 'approved',
    techStack: 'Vue 3 + Spring Boot + MySQL + Redis',
    architecture: '微服务 + SPA',
    coreArchitecture: '前端采用Vue 3 + TypeScript构建SPA应用，后端采用Spring Boot微服务架构，使用MySQL作为主数据库，Redis进行缓存管理。',
    createdAt: '2024-01-16 10:00:00',
    updatedAt: '2024-01-17 14:30:00'
  },
  {
    id: 2,
    title: 'AI生成服务 - 技术方案 v1.0',
    prdTitle: 'PRD v1.0',
    projectName: '企业级项目管理平台',
    status: 'designing',
    techStack: 'Python + FastAPI + OpenAI API',
    architecture: '服务端 + 微服务',
    coreArchitecture: '使用Python和FastAPI构建高性能的AI服务，集成OpenAI API进行文档生成，采用异步处理和消息队列提升系统吞吐量。',
    createdAt: '2024-01-17 09:00:00',
    updatedAt: '2024-01-17 15:45:00'
  }
])

const prds = ref<any[]>([
  { id: 1, title: '企业级项目管理系统 - PRD v1.0' },
  { id: 2, title: 'AI服务接口 - PRD v1.0' }
])

const filteredDesigns = computed(() => {
  return designs.value.filter(design => {
    const matchesSearch = !searchQuery.value ||
      design.title.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      design.prdTitle.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      design.projectName.toLowerCase().includes(searchQuery.value.toLowerCase())

    const matchesStatus = !filterStatus.value || design.status === filterStatus.value

    return matchesSearch && matchesStatus
  })
})

const handleSearch = () => {
  // Filter is automatically applied via computed property
}

const handleFilter = () => {
  // Filter is automatically applied via computed property
}

const viewDetail = (design: any) => {
  router.push({
    name: 'TechDesignDetail',
    params: { id: design.id }
  })
}

const editDesign = (design: any) => {
  ElMessage.info('编辑功能将在后续实现')
}

const deleteDesign = (id: number) => {
  ElMessageBox.confirm(
    '确认删除此技术方案吗？',
    '警告',
    {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    const index = designs.value.findIndex(d => d.id === id)
    if (index > -1) {
      designs.value.splice(index, 1)
    }
    ElMessage.success('技术方案已删除')
  }).catch(() => {
    // User cancelled
  })
}

const generateTechDesign = async () => {
  if (!generateForm.prdId) {
    ElMessage.warning('请选择PRD')
    return
  }

  generating.value = true
  designIsStreaming.value = true
  designContent.value = ''
  designMessages.value = []

  try {
    // 调用真实的API生成技术方案
    const response = await workflowApi.generateTechDesign(generateForm.prdId)

    // 解析生成的技术方案内容
    const contentStr = response.data?.content || ''
    let parsedContent: any = {}

    try {
      parsedContent = JSON.parse(contentStr)
    } catch (e) {
      parsedContent = {
        title: '技术方案',
        projectName: '项目',
        techStack: contentStr,
        architecture: '架构',
        coreArchitecture: contentStr
      }
    }

    // 格式化为 Markdown 内容
    let markdownContent = `# 技术方案设计\n\n`
    markdownContent += `## 📋 基本信息\n\n`
    markdownContent += `**设计方向**: ${generateForm.direction}\n\n`
    markdownContent += `**技术约束**: ${generateForm.constraints}\n\n`

    markdownContent += `## 🛠️ 技术栈\n\n`
    markdownContent += `\`\`\`\n${parsedContent.techStack || '待定'}\n\`\`\`\n\n`

    markdownContent += `## 🏗️ 架构风格\n\n`
    markdownContent += `${parsedContent.architecture || '微服务架构'}\n\n`

    markdownContent += `## 💡 核心架构设计\n\n`
    markdownContent += `${parsedContent.coreArchitecture || '基于指定约束和方向的推荐技术方案'}\n\n`

    designContent.value = markdownContent
    designMessages.value = [{ type: 'design', content: markdownContent }]

    // 保存要创建的设计对象
    const newDesign = {
      id: designs.value.length + 1,
      title: parsedContent.title || `技术方案 - ${new Date().toISOString().split('T')[0]}`,
      prdTitle: '生成的PRD',
      projectName: parsedContent.projectName || '新项目',
      status: 'designing',
      techStack: parsedContent.techStack || 'Vue 3 + Spring Boot + MySQL',
      architecture: parsedContent.architecture || '微服务架构',
      coreArchitecture: parsedContent.coreArchitecture || '基于指定约束和方向的推荐技术方案',
      createdAt: new Date().toLocaleString('zh-CN'),
      updatedAt: new Date().toLocaleString('zh-CN')
    }

    // 临时存储新设计以供确认
    window._tempDesign = newDesign

    showGenerateDialog.value = false
    showResultDialog.value = true

    ElMessage.success('技术方案生成完成')
  } catch (error: any) {
    ElMessage.error(error.message || '生成技术方案失败，请重试')
    console.error('Error generating tech design:', error)
  } finally {
    generating.value = false
    designIsStreaming.value = false
  }
}

const confirmDesign = () => {
  const newDesign = (window as any)._tempDesign
  if (newDesign) {
    designs.value.push(newDesign)
    ;(window as any)._tempDesign = null
  }

  showResultDialog.value = false
  designContent.value = ''
  designMessages.value = []
  generateForm.prdId = null
  generateForm.direction = ''
  generateForm.constraints = ''

  ElMessage.success('技术方案已保存')
}

const copyDesign = (content?: string) => {
  const textToCopy = content || designContent.value
  navigator.clipboard.writeText(textToCopy)
  ElMessage.success('内容已复制到剪贴板')
}

const downloadDesign = () => {
  const content = designContent.value
  if (!content) {
    ElMessage.warning('没有内容可下载')
    return
  }

  const element = document.createElement('a')
  element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(content))
  element.setAttribute('download', `design-${Date.now()}.md`)
  element.style.display = 'none'

  document.body.appendChild(element)
  element.click()
  document.body.removeChild(element)

  ElMessage.success('内容已下载')
}

const clearDesign = () => {
  designContent.value = ''
  designMessages.value = []
}

const getStatusType = (status: string) => {
  const typeMap: { [key: string]: string } = {
    pending: 'info',
    designing: 'warning',
    completed: 'warning',
    approved: 'success'
  }
  return typeMap[status] || 'info'
}

const getStatusLabel = (status: string) => {
  const labelMap: { [key: string]: string } = {
    pending: '待设计',
    designing: '设计中',
    completed: '已完成',
    approved: '已批准'
  }
  return labelMap[status] || status
}

onMounted(() => {
  // Initialize data
})
</script>

<style scoped>
.tech-design-container {
  padding: 20px;
}

.page-header {
  display: flex;
  flex-direction: column;
  margin-bottom: 30px;
}

.page-header h1 {
  margin: 0 0 10px 0;
  font-size: 28px;
  font-weight: bold;
}

.page-header .subtitle {
  color: #909399;
  font-size: 14px;
}

.filter-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  padding: 15px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.design-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.design-card {
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  width: 100%;
}

.design-info h3 {
  margin: 0 0 5px 0;
  font-size: 16px;
  font-weight: bold;
}

.design-info .meta {
  margin: 0;
  font-size: 12px;
  color: #909399;
}

.design-status {
  display: flex;
  gap: 10px;
}

.design-preview {
  padding: 15px 0;
  background-color: #f5f7fa;
  padding: 15px;
  border-radius: 4px;
  margin-top: 15px;
}

.design-preview h4 {
  margin: 0 0 10px 0;
  font-size: 14px;
  font-weight: bold;
}

.design-preview p {
  margin: 0;
  color: #606266;
  font-size: 13px;
}

.card-actions {
  display: flex;
  gap: 10px;
  margin-top: 15px;
}
</style>
