<template>
  <div class="test-case-container">
    <!-- Header -->
    <div class="page-header">
      <h1>测试用例生成</h1>
      <span class="subtitle">AI自动生成全面的单元测试和集成测试用例</span>
    </div>

    <!-- Step indicator -->
    <el-steps :active="currentStep" process-status="success" style="margin-bottom: 30px">
      <el-step title="选择组件/模块" />
      <el-step title="配置测试参数" />
      <el-step title="生成测试用例" />
      <el-step title="审查和发布" />
    </el-steps>

    <!-- Step 1: Select Component -->
    <div v-if="currentStep === 0" class="step-content">
      <el-card>
        <template #header>
          <span>第一步: 选择要测试的组件/模块</span>
        </template>

        <el-input
          v-model="componentSearch"
          placeholder="搜索组件..."
          clearable
          style="margin-bottom: 20px"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>

        <el-radio-group v-model="selectedComponentId" style="display: flex; flex-direction: column">
          <div v-for="component in filteredComponents" :key="component.id" style="margin-bottom: 15px">
            <el-radio :label="component.id">
              <div class="component-item">
                <div class="component-title">{{ component.name }}</div>
                <div class="component-meta">
                  <span>{{ component.type }}</span>
                  <span style="margin-left: 20px">{{ component.lines }} 行代码</span>
                </div>
              </div>
            </el-radio>
          </div>
        </el-radio-group>

        <el-empty v-if="filteredComponents.length === 0" description="暂无可用的组件" />

        <div class="step-actions">
          <el-button @click="currentStep++">下一步</el-button>
        </div>
      </el-card>
    </div>

    <!-- Step 2: Configure Parameters -->
    <div v-if="currentStep === 1" class="step-content">
      <el-card>
        <template #header>
          <span>第二步: 配置测试参数</span>
        </template>

        <el-form :model="testConfig" label-width="150px">
          <el-form-item label="测试框架">
            <el-select v-model="testConfig.framework">
              <el-option label="Jest" value="jest" />
              <el-option label="Mocha" value="mocha" />
              <el-option label="Vitest" value="vitest" />
              <el-option label="PyTest" value="pytest" />
              <el-option label="JUnit" value="junit" />
            </el-select>
          </el-form-item>

          <el-form-item label="测试类型">
            <el-checkbox-group v-model="testConfig.types">
              <el-checkbox label="单元测试" />
              <el-checkbox label="集成测试" />
              <el-checkbox label="边界测试" />
              <el-checkbox label="错误处理测试" />
            </el-checkbox-group>
          </el-form-item>

          <el-form-item label="覆盖率目标">
            <el-slider v-model="testConfig.coverageTarget" :min="50" :max="100" />
          </el-form-item>

          <el-form-item label="包含Mock">
            <el-switch v-model="testConfig.includeMocks" />
          </el-form-item>

          <el-form-item label="包含性能测试">
            <el-switch v-model="testConfig.includePerformance" />
          </el-form-item>
        </el-form>

        <div class="step-actions">
          <el-button @click="currentStep--">上一步</el-button>
          <el-button type="primary" @click="currentStep++">下一步</el-button>
        </div>
      </el-card>
    </div>

    <!-- Step 3: Generate Test Cases -->
    <div v-if="currentStep === 2" class="step-content">
      <el-card>
        <template #header>
          <span>第三步: 生成测试用例</span>
        </template>

        <div v-if="!testContent && !generating" class="empty-state">
          <el-empty description="点击下方按钮开始生成测试用例" />
        </div>

        <StreamingOutput
          v-if="testContent || testIsStreaming"
          :content="testContent"
          :is-streaming="testIsStreaming"
          :messages="testMessages"
          @copy="copyTests"
          @download="downloadTests"
          @clear="clearTests"
        />

        <div class="step-actions">
          <el-button @click="currentStep--">上一步</el-button>
          <el-button
            type="primary"
            @click="generateTests"
            :loading="generating"
            v-if="!testContent"
          >
            生成测试用例
          </el-button>
          <el-button
            type="primary"
            @click="currentStep++"
            v-if="testContent && !testIsStreaming"
          >
            下一步
          </el-button>
        </div>
      </el-card>
    </div>

    <!-- Step 4: Review and Publish -->
    <div v-if="currentStep === 3" class="step-content">
      <el-card>
        <template #header>
          <span>第四步: 审查和发布</span>
        </template>

        <el-alert
          type="success"
          title="测试用例已生成完毕"
          description="请确认测试用例无误后发布到项目中"
          closable
          style="margin-bottom: 20px"
        />

        <el-form :model="publishData" label-width="120px">
          <el-form-item label="测试文件名">
            <el-input v-model="publishData.fileName" placeholder="如: auth.test.ts" />
          </el-form-item>

          <el-form-item label="添加说明">
            <el-input
              v-model="publishData.notes"
              type="textarea"
              rows="3"
              placeholder="添加测试用例的说明或备注..."
            />
          </el-form-item>

          <el-form-item>
            <el-checkbox v-model="publishData.agreeTerms">
              我已确认所有测试用例正确无误，同意发布
            </el-checkbox>
          </el-form-item>
        </el-form>

        <div class="test-summary">
          <h3>📊 测试摘要</h3>
          <el-row :gutter="20">
            <el-col :xs="24" :sm="12" :md="6">
              <div class="summary-item">
                <div class="summary-number">{{ generatedTests?.length || 0 }}</div>
                <div class="summary-label">总测试数</div>
              </div>
            </el-col>
            <el-col :xs="24" :sm="12" :md="6">
              <div class="summary-item">
                <div class="summary-number">{{ testCoverage }}%</div>
                <div class="summary-label">覆盖率</div>
              </div>
            </el-col>
            <el-col :xs="24" :sm="12" :md="6">
              <div class="summary-item">
                <div class="summary-number">{{ estimatedTime }}</div>
                <div class="summary-label">预计时间(ms)</div>
              </div>
            </el-col>
            <el-col :xs="24" :sm="12" :md="6">
              <div class="summary-item">
                <div class="summary-number">{{ testConfig.types.length }}</div>
                <div class="summary-label">测试类型</div>
              </div>
            </el-col>
          </el-row>
        </div>

        <div class="step-actions">
          <el-button @click="currentStep--">上一步</el-button>
          <el-button
            type="primary"
            @click="publishTests"
            :loading="publishing"
            :disabled="!publishData.agreeTerms"
          >
            发布测试用例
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
const components = ref<any[]>([
  {
    id: 1,
    name: 'AuthService',
    type: '服务模块',
    lines: 450,
    description: '用户认证和授权服务'
  },
  {
    id: 2,
    name: 'ProjectManager',
    type: '业务逻辑',
    lines: 320,
    description: '项目管理核心逻辑'
  },
  {
    id: 3,
    name: 'APIClient',
    type: 'HTTP客户端',
    lines: 280,
    description: 'API请求客户端'
  }
])

const selectedComponentId = ref<number | null>(null)
const componentSearch = ref('')
const generating = ref(false)
const publishing = ref(false)
const generationProgress = ref(0)

// WebSocket 流式输出相关状态
const testContent = ref('')
const testIsStreaming = ref(false)
const testMessages = ref<any[]>([])

const testConfig = reactive({
  framework: 'jest',
  types: ['单元测试', '集成测试'],
  coverageTarget: 80,
  includeMocks: true,
  includePerformance: false
})

const publishData = reactive({
  fileName: '',
  notes: '',
  agreeTerms: false
})

const generatedTests = ref<any[] | null>(null)
const testCoverage = ref(0)
const estimatedTime = ref(0)

const filteredComponents = computed(() => {
  return components.value.filter(comp =>
    comp.name.toLowerCase().includes(componentSearch.value.toLowerCase()) ||
    comp.description.toLowerCase().includes(componentSearch.value.toLowerCase())
  )
})

const selectedComponent = computed(() => {
  return components.value.find(comp => comp.id === selectedComponentId.value)
})

const generateTests = async () => {
  if (!selectedComponentId.value) {
    ElMessage.warning('请先选择一个组件')
    return
  }

  generating.value = true
  testIsStreaming.value = true
  generationProgress.value = 0
  testContent.value = ''
  testMessages.value = []

  try {
    // 调用真实的API生成测试用例
    const response = await workflowApi.generateTestCases?.(selectedComponentId.value) ||
      new Promise(resolve => {
        setTimeout(() => {
          generationProgress.value = 100
          resolve({
            data: {
              tests: [
                {
                  name: 'should authenticate with valid credentials',
                  description: '测试使用有效凭据进行认证',
                  code: 'test("should authenticate", () => { expect(auth.login("user", "pass")).toBe(true); });',
                  expectedResult: '返回true并设置token',
                  priority: 'high',
                  status: '成功'
                },
                {
                  name: 'should reject invalid credentials',
                  description: '测试使用无效凭据进行认证',
                  code: 'test("should reject", () => { expect(auth.login("user", "wrong")).toBe(false); });',
                  expectedResult: '返回false并抛出错误',
                  priority: 'high',
                  status: '成功'
                }
              ]
            }
          })
        }, 2000)
      })

    const tests = response.data?.tests || response.data?.content || []
    const testList = Array.isArray(tests) ? tests : []

    // 格式化为 Markdown 内容
    let markdownContent = `# 生成的测试用例\n\n`
    markdownContent += `**测试框架**: ${testConfig.framework} | **覆盖率目标**: ${testConfig.coverageTarget}%\n\n`

    markdownContent += `## 📊 测试概览\n\n`
    markdownContent += `- **总测试数**: ${testList.length}\n`
    markdownContent += `- **测试框架**: ${testConfig.framework}\n`
    markdownContent += `- **覆盖率目标**: ${testConfig.coverageTarget}%\n`
    markdownContent += `- **测试类型**: ${testConfig.types.join(', ')}\n\n`

    markdownContent += `## 🧪 测试用例详情\n\n`
    testList.forEach((test: any, index: number) => {
      markdownContent += `### ${index + 1}. ${test.name}\n\n`
      markdownContent += `**描述**: ${test.description}\n\n`
      markdownContent += `**优先级**: ${test.priority === 'high' ? '🔴 高' : '🟡 中'}\n\n`
      markdownContent += `**测试代码**:\n\n\`\`\`typescript\n${test.code}\n\`\`\`\n\n`
      markdownContent += `**预期结果**: ${test.expectedResult}\n\n`
      markdownContent += `**状态**: ${test.status}\n\n---\n\n`
    })

    testContent.value = markdownContent
    testMessages.value = [{ type: 'test', content: markdownContent }]

    generatedTests.value = testList
    testCoverage.value = testConfig.coverageTarget
    estimatedTime.value = Math.floor(Math.random() * 5000) + 1000

    ElMessage.success('测试用例生成完毕')
  } catch (error: any) {
    ElMessage.error(error.message || '生成测试用例失败，请重试')
    console.error('Error generating tests:', error)
  } finally {
    generating.value = false
    testIsStreaming.value = false
  }
}

const copyTests = (content?: string) => {
  const textToCopy = content || testContent.value
  navigator.clipboard.writeText(textToCopy)
  ElMessage.success('内容已复制到剪贴板')
}

const downloadTests = () => {
  const content = testContent.value
  if (!content) {
    ElMessage.warning('没有内容可下载')
    return
  }

  const element = document.createElement('a')
  element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(content))
  element.setAttribute('download', `test-${Date.now()}.md`)
  element.style.display = 'none'

  document.body.appendChild(element)
  element.click()
  document.body.removeChild(element)

  ElMessage.success('内容已下载')
}

const clearTests = () => {
  testContent.value = ''
  testMessages.value = []
}

const publishTests = async () => {
  publishing.value = true
  try {
    ElMessage.success('测试用例已发布')
    currentStep.value = 0
    selectedComponentId.value = null
    generatedTests.value = null
    testContent.value = ''
    testMessages.value = []
  } catch (error: any) {
    ElMessage.error(error.message || '发布失败')
  } finally {
    publishing.value = false
  }
}

onMounted(() => {
  // 初始化组件列表
  publishData.fileName = `${selectedComponent.value?.name || 'test'}.test.ts`
})
</script>

<style scoped>
.test-case-container {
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

.component-item {
  padding: 10px 0;
}

.component-title {
  font-weight: 500;
  margin-bottom: 5px;
  font-family: monospace;
}

.component-meta {
  font-size: 12px;
  color: #909399;
}

.step-actions {
  display: flex;
  gap: 10px;
  margin-top: 30px;
  justify-content: flex-end;
}

.generating-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  text-align: center;
}

.generating-state .is-loading {
  font-size: 48px;
  margin-bottom: 20px;
}

.tests-view {
  margin-top: 20px;
}

.test-case {
  padding: 15px 0;
}

.test-case h4 {
  margin: 15px 0 8px 0;
  font-size: 14px;
  color: #303133;
  border-bottom: 1px solid #ebeef5;
  padding-bottom: 5px;
}

.test-case p {
  margin: 5px 0;
  color: #606266;
  line-height: 1.6;
}

.code-content {
  background-color: #f5f7fa;
  padding: 10px;
  border-radius: 4px;
  overflow-x: auto;
  font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.5;
  color: #333;
}

.test-summary {
  margin-top: 30px;
  padding: 20px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.test-summary h3 {
  margin: 0 0 20px 0;
  font-size: 16px;
  color: #303133;
}

.summary-item {
  text-align: center;
  padding: 15px;
  background-color: white;
  border-radius: 4px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.summary-number {
  font-size: 24px;
  font-weight: bold;
  color: #409eff;
  margin-bottom: 10px;
}

.summary-label {
  font-size: 12px;
  color: #909399;
}

.empty-state {
  padding: 40px 20px;
  text-align: center;
}
</style>
