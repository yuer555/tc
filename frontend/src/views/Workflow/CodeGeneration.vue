<template>
  <div class="code-generation-container">
    <!-- Header -->
    <div class="page-header">
      <h1>代码生成</h1>
      <span class="subtitle">基于任务自动生成高质量代码</span>
    </div>

    <!-- Step indicator -->
    <el-steps :active="currentStep" process-status="success" style="margin-bottom: 30px">
      <el-step title="选择任务" />
      <el-step title="配置参数" />
      <el-step title="生成代码" />
      <el-step title="代码审查" />
    </el-steps>

    <!-- Step 1: Select Task -->
    <div v-if="currentStep === 0" class="step-content">
      <el-card>
        <template #header>
          <span>第一步: 选择任务</span>
        </template>

        <el-input
          v-model="taskSearch"
          placeholder="搜索任务..."
          clearable
          style="margin-bottom: 20px"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>

        <el-radio-group v-model="selectedTaskId" style="display: flex; flex-direction: column">
          <div v-for="task in filteredTasks" :key="task.id" style="margin-bottom: 15px">
            <el-radio :label="task.id">
              <div class="task-item">
                <div class="task-title">{{ task.title }}</div>
                <div class="task-meta">
                  <span>优先级: {{ task.priority }}</span>
                  <span style="margin-left: 20px">状态: {{ task.status }}</span>
                </div>
              </div>
            </el-radio>
          </div>
        </el-radio-group>

        <el-empty v-if="filteredTasks.length === 0" description="暂无可用的任务" />

        <div class="step-actions">
          <el-button @click="currentStep++">下一步</el-button>
        </div>
      </el-card>
    </div>

    <!-- Step 2: Configure Parameters -->
    <div v-if="currentStep === 1" class="step-content">
      <el-card>
        <template #header>
          <span>第二步: 配置代码生成参数</span>
        </template>

        <el-form :model="codeConfig" label-width="150px">
          <el-form-item label="编程语言">
            <el-select v-model="codeConfig.language">
              <el-option label="TypeScript" value="typescript" />
              <el-option label="JavaScript" value="javascript" />
              <el-option label="Python" value="python" />
              <el-option label="Java" value="java" />
              <el-option label="Go" value="go" />
            </el-select>
          </el-form-item>

          <el-form-item label="框架">
            <el-select v-model="codeConfig.framework">
              <el-option label="Vue 3" value="vue3" />
              <el-option label="React" value="react" />
              <el-option label="Spring Boot" value="springboot" />
              <el-option label="FastAPI" value="fastapi" />
              <el-option label="无" value="none" />
            </el-select>
          </el-form-item>

          <el-form-item label="代码风格">
            <el-select v-model="codeConfig.style">
              <el-option label="Airbnb" value="airbnb" />
              <el-option label="Standard" value="standard" />
              <el-option label="Google" value="google" />
              <el-option label="自定义" value="custom" />
            </el-select>
          </el-form-item>

          <el-form-item label="包含注释">
            <el-switch v-model="codeConfig.includeComments" />
          </el-form-item>

          <el-form-item label="包含测试">
            <el-switch v-model="codeConfig.includeTests" />
          </el-form-item>
        </el-form>

        <div class="step-actions">
          <el-button @click="currentStep--">上一步</el-button>
          <el-button type="primary" @click="currentStep++">下一步</el-button>
        </div>
      </el-card>
    </div>

    <!-- Step 3: Generate Code -->
    <div v-if="currentStep === 2" class="step-content">
      <el-card>
        <template #header>
          <span>第三步: 生成代码</span>
        </template>

        <div v-if="!codeContent && !generating" class="empty-state">
          <el-empty description="点击下方按钮开始生成代码" />
        </div>

        <StreamingOutput
          v-if="codeContent || codeIsStreaming"
          :content="codeContent"
          :is-streaming="codeIsStreaming"
          :messages="codeMessages"
          @copy="copyCode"
          @download="downloadCode"
          @clear="clearCode"
        />

        <div class="step-actions">
          <el-button @click="currentStep--">上一步</el-button>
          <el-button
            type="primary"
            @click="generateCode"
            :loading="generating"
            v-if="!codeContent"
          >
            生成代码
          </el-button>
          <el-button
            type="primary"
            @click="currentStep++"
            v-if="codeContent && !codeIsStreaming"
          >
            下一步进行审查
          </el-button>
        </div>
      </el-card>
    </div>

    <!-- Step 4: Code Review -->
    <div v-if="currentStep === 3" class="step-content">
      <el-card>
        <template #header>
          <span>第四步: 代码审查</span>
        </template>

        <div v-if="!reviewContent && !reviewing" class="empty-state">
          <el-empty description="点击下方按钮开始代码审查" />
        </div>

        <StreamingOutput
          v-if="reviewContent || reviewIsStreaming"
          :content="reviewContent"
          :is-streaming="reviewIsStreaming"
          :messages="reviewMessages"
          @copy="copyCode"
          @download="downloadCode"
          @clear="clearReview"
        />

        <div class="step-actions">
          <el-button @click="currentStep--">上一步</el-button>
          <el-button
            type="primary"
            @click="reviewCode"
            :loading="reviewing"
            v-if="!reviewContent"
          >
            开始代码审查
          </el-button>
          <el-button type="primary" @click="publishCode" :loading="publishing" v-if="reviewContent && !reviewIsStreaming">
            发布代码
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
import { workflowApi } from '@/api/workflow'
import StreamingOutput from '@/components/StreamingOutput.vue'

const currentStep = ref(0)
const tasks = ref<any[]>([
  {
    id: 1,
    title: '用户认证模块',
    description: '实现用户登录、注册和权限验证',
    priority: 'high',
    status: '待开发'
  },
  {
    id: 2,
    title: '项目管理API',
    description: '创建、编辑和删除项目的REST API',
    priority: 'high',
    status: '待开发'
  }
])

const selectedTaskId = ref<number | null>(null)
const taskSearch = ref('')
const generating = ref(false)
const reviewing = ref(false)
const publishing = ref(false)
const generationProgress = ref(0)

// WebSocket 流式输出相关状态
const codeContent = ref('')
const codeIsStreaming = ref(false)
const codeMessages = ref<any[]>([])

const reviewContent = ref('')
const reviewIsStreaming = ref(false)
const reviewMessages = ref<any[]>([])

const codeConfig = reactive({
  language: 'typescript',
  framework: 'vue3',
  style: 'standard',
  includeComments: true,
  includeTests: true
})

const generatedCode = ref<any[] | null>(null)
const codeReview = ref<any | null>(null)

const filteredTasks = computed(() => {
  return tasks.value.filter(task =>
    task.title.toLowerCase().includes(taskSearch.value.toLowerCase()) ||
    task.description.toLowerCase().includes(taskSearch.value.toLowerCase())
  )
})

const selectedTask = computed(() => {
  return tasks.value.find(task => task.id === selectedTaskId.value)
})

const generateCode = async () => {
  if (!selectedTaskId.value) {
    ElMessage.warning('请先选择一个任务')
    return
  }

  generating.value = true
  codeIsStreaming.value = true
  generationProgress.value = 0
  codeContent.value = ''
  codeMessages.value = []

  try {
    // 调用真实的API生成代码
    const response = await workflowApi.generateCode?.(selectedTaskId.value) ||
      new Promise(resolve => {
        setTimeout(() => {
          generationProgress.value = 100
          resolve({
            data: {
              code: [
                {
                  fileName: 'auth.ts',
                  content: '// 认证模块代码\nexport function authenticate() { /* ... */ }'
                },
                {
                  fileName: 'types.ts',
                  content: '// 类型定义\nexport interface User { id: string; name: string; }'
                }
              ]
            }
          })
        }, 2000)
      })

    const codeFiles = response.data?.code || response.data?.content || []
    const files = Array.isArray(codeFiles) ? codeFiles : [{ fileName: 'code.ts', content: codeFiles }]

    // 格式化为 Markdown 内容
    let markdownContent = `# 生成的代码文件\n\n`
    markdownContent += `**语言**: ${codeConfig.language} | **框架**: ${codeConfig.framework} | **代码风格**: ${codeConfig.style}\n\n`

    files.forEach((file: any) => {
      markdownContent += `## 📄 ${file.fileName}\n\n`
      markdownContent += '```' + getLanguageExtension() + '\n'
      markdownContent += file.content + '\n'
      markdownContent += '```\n\n'
    })

    codeContent.value = markdownContent
    codeMessages.value = [{ fileName: 'generated', content: markdownContent }]
    generatedCode.value = files

    ElMessage.success('代码生成完毕')
  } catch (error: any) {
    ElMessage.error(error.message || '生成代码失败，请重试')
    console.error('Error generating code:', error)
  } finally {
    generating.value = false
    codeIsStreaming.value = false
  }
}

const reviewCode = async () => {
  reviewing.value = true
  reviewIsStreaming.value = true
  reviewContent.value = ''
  reviewMessages.value = []

  try {
    // 模拟代码审查（实际应调用AI审查API）
    await new Promise(resolve => setTimeout(resolve, 2000))

    const review = {
      qualityScore: 8,
      suggestions: [
        '添加更多的单元测试覆盖',
        '优化代码中的循环效率',
        '添加错误处理和日志记录'
      ],
      strengths: [
        '代码结构清晰，易于维护',
        '命名规范符合约定',
        '注释详细完整'
      ],
      issues: [
        '缺少边界条件检查',
        '某些函数过长，需要拆分',
        '异常处理不完善'
      ]
    }

    // 格式化为 Markdown 内容
    let markdownContent = `# 代码审查报告\n\n`
    markdownContent += `## 📊 质量评分\n\n**得分**: ${review.qualityScore}/10\n\n`

    markdownContent += `## 💡 改进建议\n\n`
    review.suggestions.forEach(suggestion => {
      markdownContent += `- ${suggestion}\n`
    })

    markdownContent += `\n## ✅ 优点\n\n`
    review.strengths.forEach(strength => {
      markdownContent += `- ${strength}\n`
    })

    markdownContent += `\n## ⚠️ 需要改进\n\n`
    review.issues.forEach(issue => {
      markdownContent += `- ${issue}\n`
    })

    reviewContent.value = markdownContent
    reviewMessages.value = [{ type: 'review', content: markdownContent }]
    codeReview.value = review

    ElMessage.success('代码审查完成')
  } catch (error: any) {
    ElMessage.error(error.message || '代码审查失败')
  } finally {
    reviewing.value = false
    reviewIsStreaming.value = false
  }
}

const publishCode = async () => {
  publishing.value = true
  try {
    ElMessage.success('代码已发布')
    currentStep.value = 0
    selectedTaskId.value = null
    generatedCode.value = null
    codeReview.value = null
    codeContent.value = ''
    codeMessages.value = []
    reviewContent.value = ''
    reviewMessages.value = []
  } catch (error: any) {
    ElMessage.error(error.message || '发布失败')
  } finally {
    publishing.value = false
  }
}

const copyCode = (content?: string) => {
  const textToCopy = content || codeContent.value
  navigator.clipboard.writeText(textToCopy)
  ElMessage.success('内容已复制到剪贴板')
}

const downloadCode = () => {
  const content = codeContent.value
  if (!content) {
    ElMessage.warning('没有内容可下载')
    return
  }

  const element = document.createElement('a')
  element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(content))
  element.setAttribute('download', `code-${Date.now()}.md`)
  element.style.display = 'none'

  document.body.appendChild(element)
  element.click()
  document.body.removeChild(element)

  ElMessage.success('内容已下载')
}

const clearCode = () => {
  codeContent.value = ''
  codeMessages.value = []
  generatedCode.value = null
}

const clearReview = () => {
  reviewContent.value = ''
  reviewMessages.value = []
}

const getLanguageExtension = () => {
  const extensions: { [key: string]: string } = {
    typescript: 'ts',
    javascript: 'js',
    python: 'py',
    java: 'java',
    go: 'go'
  }
  return extensions[codeConfig.language] || 'txt'
}

onMounted(() => {
  // 初始化任务列表
})
</script>

<style scoped>
.code-generation-container {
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

.task-item {
  padding: 10px 0;
}

.task-title {
  font-weight: 500;
  margin-bottom: 5px;
}

.task-meta {
  font-size: 12px;
  color: #909399;
}

.step-actions {
  display: flex;
  gap: 10px;
  margin-top: 30px;
  justify-content: flex-end;
}

.generating-state,
.reviewing-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  text-align: center;
}

.generating-state .is-loading,
.reviewing-state .is-loading {
  font-size: 48px;
  margin-bottom: 20px;
}

.code-view {
  margin-top: 20px;
}

.code-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  background-color: #f5f7fa;
  border-radius: 4px;
  margin-bottom: 15px;
}

.file-name {
  font-family: monospace;
  font-weight: bold;
  color: #303133;
}

.code-content {
  background-color: #f5f7fa;
  padding: 15px;
  border-radius: 4px;
  overflow-x: auto;
  font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.5;
  color: #333;
}

.review-section {
  margin: 20px 0;
}

.review-section h3 {
  margin: 0 0 10px 0;
  font-size: 16px;
  color: #303133;
}

.review-section ul {
  padding-left: 20px;
  margin: 10px 0;
}

.review-section li {
  margin: 8px 0;
  color: #606266;
}

.empty-state {
  padding: 40px 20px;
  text-align: center;
}
</style>
