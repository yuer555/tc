<template>
  <div class="prd-generation-container">
    <!-- Header -->
    <div class="page-header">
      <h1>PRD生成</h1>
      <span class="subtitle">基于Idea使用AI自动生成产品需求文档</span>
    </div>

    <!-- Step indicator -->
    <el-steps :active="currentStep" process-status="success" style="margin-bottom: 30px">
      <el-step title="选择Idea" />
      <el-step title="配置参数" />
      <el-step title="生成预览" />
      <el-step title="确认发布" />
    </el-steps>

    <!-- Step 1: Select Idea -->
    <div v-if="currentStep === 0" class="step-content">
      <el-card>
        <template #header>
          <span>第一步: 选择Idea</span>
        </template>

        <el-input
          v-model="ideaSearch"
          placeholder="搜索Idea..."
          clearable
          style="margin-bottom: 20px"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>

        <el-radio-group v-model="selectedIdeaId" style="display: flex; flex-direction: column">
          <div v-for="idea in filteredIdeas" :key="idea.id" style="margin-bottom: 15px">
            <el-radio :label="idea.id">
              <div class="idea-item">
                <div class="idea-title">{{ idea.title }}</div>
                <div class="idea-meta">
                  <span>项目: {{ idea.projectName }}</span>
                  <span style="margin-left: 20px">状态: {{ getStatusLabel(idea.status) }}</span>
                </div>
              </div>
            </el-radio>
          </div>
        </el-radio-group>

        <el-empty v-if="filteredIdeas.length === 0" description="暂无可用的Idea" />

        <div class="step-actions">
          <el-button @click="currentStep++">下一步</el-button>
        </div>
      </el-card>
    </div>

    <!-- Step 2: Configure Parameters -->
    <div v-if="currentStep === 1" class="step-content">
      <el-card>
        <template #header>
          <span>第二步: 配置生成参数</span>
        </template>

        <el-form :model="prdConfig" label-width="150px">
          <el-form-item label="文档类型">
            <el-select v-model="prdConfig.type">
              <el-option label="完整PRD" value="full" />
              <el-option label="精简版本" value="brief" />
              <el-option label="需求清单" value="checklist" />
            </el-select>
          </el-form-item>

          <el-form-item label="语言">
            <el-select v-model="prdConfig.language">
              <el-option label="中文" value="zh" />
              <el-option label="English" value="en" />
            </el-select>
          </el-form-item>

          <el-form-item label="包含的章节">
            <el-checkbox-group v-model="prdConfig.sections">
              <el-checkbox label="产品概述" />
              <el-checkbox label="用户故事" />
              <el-checkbox label="功能需求" />
              <el-checkbox label="非功能需求" />
              <el-checkbox label="用户流程图" />
              <el-checkbox label="竞品分析" />
              <el-checkbox label="成功指标" />
            </el-checkbox-group>
          </el-form-item>

          <el-form-item label="AI模型">
            <el-select v-model="prdConfig.modelType" placeholder="选择AI模型">
              <el-option-group label="Claude">
                <el-option label="Claude Sonnet 4.5" value="claude-sonnet-4-5" />
                <el-option label="Claude 3.5 Sonnet" value="claude-3-5-sonnet" />
              </el-option-group>
              <el-option-group label="OpenAI">
                <el-option label="GPT-4" value="gpt-4" />
                <el-option label="GPT-3.5 Turbo" value="gpt-3.5-turbo" />
              </el-option-group>
              <el-option-group label="Deepseek">
                <el-option label="Deepseek Chat" value="deepseek-chat" />
                <el-option label="Deepseek Coder" value="deepseek-coder" />
              </el-option-group>
            </el-select>
          </el-form-item>

          <el-form-item label="详细程度">
            <el-slider v-model="prdConfig.detailLevel" :min="1" :max="10" />
          </el-form-item>
        </el-form>

        <div class="step-actions">
          <el-button @click="currentStep--">上一步</el-button>
          <el-button type="primary" @click="generatePreview" :loading="generating">
            生成预览
          </el-button>
        </div>
      </el-card>
    </div>

    <!-- Step 3: Preview -->
    <div v-if="currentStep === 2" class="step-content">
      <el-card>
        <template #header>
          <span>第三步: 预览生成的PRD</span>
        </template>

        <div v-if="!prdContent && !generating" class="empty-state">
          <el-empty description="点击下方按钮开始生成PRD" />
        </div>

        <StreamingOutput
          v-if="prdContent || prdIsStreaming"
          :content="prdContent"
          :is-streaming="prdIsStreaming"
          :messages="prdMessages"
          @copy="copyPRD"
          @download="downloadPRD"
          @clear="clearPRD"
        />

        <div class="step-actions">
          <el-button @click="currentStep--">上一步</el-button>
          <el-button
            type="primary"
            @click="generatePreview"
            :loading="generating"
            v-if="!prdContent"
          >
            生成PRD预览
          </el-button>
          <el-button
            type="primary"
            @click="currentStep++"
            v-if="prdContent && !prdIsStreaming"
          >
            下一步
          </el-button>
        </div>
      </el-card>
    </div>

    <!-- Step 4: Confirm and Publish -->
    <div v-if="currentStep === 3" class="step-content">
      <el-card>
        <template #header>
          <span>第四步: 确认并发布</span>
        </template>

        <el-alert
          type="success"
          title="PRD已生成完毕"
          description="请确认信息无误后发布，发布后可用于后续工作流"
          closable
          style="margin-bottom: 20px"
        />

        <el-descriptions :column="2" border style="margin-bottom: 20px">
          <el-descriptions-item label="Idea">{{ selectedIdea?.title }}</el-descriptions-item>
          <el-descriptions-item label="项目">{{ selectedIdea?.projectName }}</el-descriptions-item>
          <el-descriptions-item label="文档类型" :span="2">
            {{ prdConfig.type === 'full' ? '完整PRD' : prdConfig.type === 'brief' ? '精简版本' : '需求清单' }}
          </el-descriptions-item>
        </el-descriptions>

        <el-form :model="publishData" label-width="100px">
          <el-form-item label="文档标题">
            <el-input v-model="publishData.title" />
          </el-form-item>

          <el-form-item label="版本号">
            <el-input v-model="publishData.version" placeholder="e.g., v1.0" />
          </el-form-item>

          <el-form-item label="备注">
            <el-input
              v-model="publishData.notes"
              type="textarea"
              rows="3"
              placeholder="添加发布备注..."
            />
          </el-form-item>

          <el-form-item>
            <el-checkbox v-model="publishData.agreeTerms">
              我已确认PRD内容无误，同意发布
            </el-checkbox>
          </el-form-item>
        </el-form>

        <div class="step-actions">
          <el-button @click="currentStep--">上一步</el-button>
          <el-button
            type="primary"
            @click="publishPRD"
            :loading="publishing"
            :disabled="!publishData.agreeTerms"
          >
            发布PRD
          </el-button>
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, Loading } from '@element-plus/icons-vue'
import { ideaApi } from '@/api/idea'
import { workflowApi } from '@/api/workflow'
import StreamingOutput from '@/components/StreamingOutput.vue'

const currentStep = ref(0)
const ideas = ref<any[]>([])
const selectedIdeaId = ref<number | null>(null)
const ideaSearch = ref('')
const generating = ref(false)
const publishing = ref(false)

const prdConfig = reactive({
  type: 'full',
  language: 'zh',
  sections: ['产品概述', '用户故事', '功能需求', '非功能需求', '成功指标'],
  modelType: 'claude-sonnet-4-5',  // ⭐ 改为 modelType，并使用真实的模型标识
  detailLevel: 7,
  sddLevel: 'strict'
})

const publishData = reactive({
  title: '',
  version: 'v1.0',
  notes: '',
  agreeTerms: false
})

// WebSocket 流式输出相关状态
const prdContent = ref('')
const prdIsStreaming = ref(false)
const prdMessages = ref<any[]>([])

const prdPreview = ref<any>(null)

const filteredIdeas = computed(() => {
  return ideas.value.filter(idea =>
    idea.title.toLowerCase().includes(ideaSearch.value.toLowerCase()) ||
    idea.description.toLowerCase().includes(ideaSearch.value.toLowerCase())
  )
})

const selectedIdea = computed(() => {
  return ideas.value.find(idea => idea.id === selectedIdeaId.value)
})

const fetchIdeas = async () => {
  try {
    const response = await ideaApi.listIdeas({ page: 1, pageSize: 100 })
    ideas.value = response.data || []
  } catch (error: any) {
    ElMessage.error(error.message || 'Failed to fetch ideas')
  }
}

const generatePreview = async () => {
  if (!selectedIdeaId.value) {
    ElMessage.warning('请先选择一个Idea')
    return
  }

  generating.value = true
  prdIsStreaming.value = true
  prdContent.value = ''
  prdMessages.value = []

  try {
    // 步骤1: 调用API生成PRD（后端会调用中间层AI生成，并保存到数据库）
    const projectId = selectedIdea.value?.projectId
    ElMessage.info(`正在使用 ${prdConfig.modelType} 调用AI生成PRD，请稍候...`)

    // 构建完整的生成请求
    const generateRequest = {
      ideaId: selectedIdeaId.value,
      projectId: projectId,
      modelType: prdConfig.modelType,
      detailLevel: prdConfig.detailLevel,
      sddLevel: prdConfig.sddLevel,
      language: prdConfig.language
    }

    // 调用API并发送完整的请求对象
    const generationResponse = await workflowApi.generatePRD(
      selectedIdeaId.value,
      projectId,
      generateRequest  // ⭐ 发送完整的请求对象
    )

    console.log('生成响应:', generationResponse)

    // 检查生成是否成功
    if (generationResponse.data?.status === 'failed') {
      throw new Error(generationResponse.data?.errorMessage || 'PRD生成失败')
    }

    // 获取生成的PRD ID
    const generatedPrdId = generationResponse.data?.generatedPrdId
    if (!generatedPrdId) {
      throw new Error('无法获取生成的PRD ID')
    }

    ElMessage.info(`PRD生成成功 (ID: ${generatedPrdId})，正在获取内容...`)

    // 步骤2: 使用ID获取真实的PRD内容
    const prdResponse = await workflowApi.getPRD(generatedPrdId)
    console.log('PRD内容:', prdResponse)

    const prdData = prdResponse.data
    if (!prdData) {
      throw new Error('无法获取PRD内容')
    }

    // 解析PRD内容
    let parsedContent: any = {}
    try {
      if (prdData.contentJson) {
        parsedContent = typeof prdData.contentJson === 'string'
          ? JSON.parse(prdData.contentJson)
          : prdData.contentJson
      }
    } catch (e) {
      console.warn('无法解析PRD JSON:', e)
      parsedContent = {
        title: prdData.title || '产品需求文档',
        overview: '(详见完整PRD内容)',
        features: [],
        userStories: []
      }
    }

    // 格式化为 Markdown 内容
    let markdownContent = `# ${parsedContent.title || prdData.title || `${selectedIdea.value?.title} - PRD`}\n\n`
    markdownContent += `**文档类型**: ${prdConfig.type === 'full' ? '完整PRD' : prdConfig.type === 'brief' ? '精简版本' : '需求清单'}\n`
    markdownContent += `**版本**: ${prdData.version || 'v1.0'}\n`
    markdownContent += `**状态**: ${prdData.status === 'draft' ? '草稿' : prdData.status}\n\n`

    markdownContent += `## 📋 产品概述\n\n`
    markdownContent += `${parsedContent.overview || '产品概述'}\n\n`

    markdownContent += `## ✨ 核心功能\n\n`
    const features = parsedContent.features || []
    if (Array.isArray(features) && features.length > 0) {
      features.forEach((feature: any) => {
        markdownContent += `- ${typeof feature === 'string' ? feature : feature.name || '功能'}\n`
      })
    } else {
      markdownContent += `- 待定\n`
    }

    markdownContent += `\n## 👥 用户故事\n\n`
    const stories = parsedContent.userStories || []
    if (Array.isArray(stories) && stories.length > 0) {
      stories.forEach((story: any) => {
        if (typeof story === 'string') {
          markdownContent += `- ${story}\n`
        } else {
          markdownContent += `- **${story.title || '用户故事'}**: ${story.description || ''}\n`
        }
      })
    } else {
      markdownContent += `- 待定\n`
    }

    prdContent.value = markdownContent
    prdMessages.value = [{ type: 'prd', content: markdownContent }]
    prdPreview.value = parsedContent

    ElMessage.success('✅ PRD生成完毕 (真实AI生成内容)')
  } catch (error: any) {
    ElMessage.error(error.message || '生成PRD失败，请重试')
    console.error('Error generating PRD:', error)
  } finally {
    generating.value = false
    prdIsStreaming.value = false
  }
}

const copyPRD = (content?: string) => {
  const textToCopy = content || prdContent.value
  navigator.clipboard.writeText(textToCopy)
  ElMessage.success('内容已复制到剪贴板')
}

const downloadPRD = () => {
  const content = prdContent.value
  if (!content) {
    ElMessage.warning('没有内容可下载')
    return
  }

  const element = document.createElement('a')
  element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(content))
  element.setAttribute('download', `prd-${Date.now()}.md`)
  element.style.display = 'none'

  document.body.appendChild(element)
  element.click()
  document.body.removeChild(element)

  ElMessage.success('内容已下载')
}

const clearPRD = () => {
  prdContent.value = ''
  prdMessages.value = []
}

const publishPRD = async () => {
  publishing.value = true
  try {
    // In production, this would call the backend API
    await new Promise(resolve => setTimeout(resolve, 1500))

    ElMessage.success('PRD published successfully')
    // Reset and go back to step 0
    currentStep.value = 0
    selectedIdeaId.value = null
    prdPreview.value = null
    prdContent.value = ''
    prdMessages.value = []
  } catch (error: any) {
    ElMessage.error(error.message || 'Failed to publish PRD')
  } finally {
    publishing.value = false
  }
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
  fetchIdeas()
})
</script>

<style scoped>
.prd-generation-container {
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

.step-content {
  animation: fadeIn 0.3s ease-in-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.idea-item {
  padding: 10px 0;
}

.idea-title {
  font-weight: 500;
  margin-bottom: 5px;
}

.idea-meta {
  font-size: 12px;
  color: #909399;
}

.step-actions {
  display: flex;
  gap: 10px;
  margin-top: 30px;
  justify-content: flex-end;
}

.preview-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  text-align: center;
}

.preview-loading .is-loading {
  font-size: 48px;
  margin-bottom: 20px;
}

.prd-preview {
  padding: 20px 0;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.preview-header h2 {
  margin: 0;
  font-size: 24px;
}

.preview-content {
  line-height: 1.8;
}

.preview-content h3 {
  font-size: 18px;
  margin-top: 20px;
  margin-bottom: 10px;
  color: #303133;
}

.preview-content ul {
  list-style-position: inside;
  margin: 10px 0;
}

.preview-content li {
  margin: 5px 0;
  color: #606266;
}

.user-story {
  background-color: #f5f7fa;
  padding: 15px;
  border-radius: 4px;
  margin: 10px 0;
  border-left: 4px solid #409eff;
}

.user-story strong {
  color: #303133;
  display: block;
  margin-bottom: 5px;
}

.user-story p {
  margin: 5px 0 0 0;
  color: #606266;
}

.preview-actions {
  display: flex;
  gap: 10px;
  margin-top: 20px;
}

.empty-state {
  padding: 40px 20px;
  text-align: center;
}
</style>
