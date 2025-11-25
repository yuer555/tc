<template>
  <div class="streaming-output">
    <!-- Header -->
    <div class="output-header">
      <div class="status">
        <el-icon v-if="isStreaming" class="is-loading streaming-indicator">
          <Loading />
        </el-icon>
        <span v-if="isStreaming" class="status-text">生成中...</span>
        <span v-else class="status-text">✓ 生成完成</span>
      </div>
      <div class="actions">
        <el-button-group>
          <el-button size="small" @click="copyContent">复制内容</el-button>
          <el-button size="small" @click="downloadContent">下载</el-button>
          <el-button size="small" type="danger" @click="clearContent" v-if="content">清空</el-button>
        </el-button-group>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="isStreaming && !content" class="loading-state">
      <el-icon class="large-loading">
        <Loading />
      </el-icon>
      <p>正在实时生成内容，请稍候...</p>
      <el-progress :percentage="progress" :format="() => `${progress}%`" />
    </div>

    <!-- Content Display -->
    <div v-else-if="content" class="content-wrapper">
      <div class="content" v-html="renderedContent"></div>

      <!-- Streaming Status -->
      <div v-if="isStreaming" class="streaming-status">
        <el-tag type="info">
          <el-icon class="is-loading"><Loading /></el-icon>
          继续生成中... ({{ chunksReceived }} chunks)
        </el-tag>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else class="empty-state">
      <el-empty description="暂无内容" />
    </div>

    <!-- Message Display (for debugging) -->
    <div v-if="showMessageDetails && messages.length > 0" class="message-details">
      <el-divider />
      <div class="details-header">📊 收到的消息详情</div>
      <el-collapse>
        <el-collapse-item
          v-for="(msg, index) in messages"
          :key="index"
          :title="`消息 #${index + 1}`"
        >
          <pre>{{ JSON.stringify(msg, null, 2) }}</pre>
        </el-collapse-item>
      </el-collapse>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Loading } from '@element-plus/icons-vue'
import { marked } from 'marked'

interface Props {
  content?: string
  isStreaming?: boolean
  messages?: any[]
  showMessageDetails?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  content: '',
  isStreaming: false,
  messages: () => [],
  showMessageDetails: false
})

const emit = defineEmits<{
  copy: [content: string]
  download: [content: string]
  clear: []
}>()

const content = ref(props.content)
const chunksReceived = ref(0)
const progress = ref(0)
const messages = ref<any[]>(props.messages)

// 监听props变化
watch(
  () => props.content,
  (newContent) => {
    content.value = newContent
  }
)

watch(
  () => props.messages,
  (newMessages) => {
    messages.value = newMessages
    chunksReceived.value = newMessages.length
    progress.value = Math.min(95, 10 + newMessages.length * 5)
  }
)

watch(
  () => props.isStreaming,
  (streaming) => {
    if (!streaming) {
      progress.value = 100
    }
  }
)

/**
 * 将Markdown内容转换为HTML
 */
const renderedContent = computed(() => {
  if (!content.value) {
    return ''
  }

  try {
    // 配置marked选项
    marked.setOptions({
      breaks: true,
      gfm: true
    })

    return marked.parse(content.value)
  } catch (e) {
    // 如果Markdown解析失败，返回纯文本
    return `<pre>${escapeHtml(content.value)}</pre>`
  }
})

/**
 * HTML转义
 */
function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  }
  return text.replace(/[&<>"']/g, (m) => map[m])
}

/**
 * 复制内容到剪贴板
 */
function copyContent(): void {
  if (!content.value) {
    ElMessage.warning('没有内容可复制')
    return
  }

  navigator.clipboard.writeText(content.value).then(() => {
    ElMessage.success('内容已复制到剪贴板')
    emit('copy', content.value)
  }).catch(() => {
    ElMessage.error('复制失败')
  })
}

/**
 * 下载内容
 */
function downloadContent(): void {
  if (!content.value) {
    ElMessage.warning('没有内容可下载')
    return
  }

  const element = document.createElement('a')
  element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(content.value))
  element.setAttribute('download', `output-${Date.now()}.txt`)
  element.style.display = 'none'

  document.body.appendChild(element)
  element.click()
  document.body.removeChild(element)

  ElMessage.success('内容已下载')
  emit('download', content.value)
}

/**
 * 清空内容
 */
function clearContent(): void {
  content.value = ''
  chunksReceived.value = 0
  progress.value = 0
  messages.value = []
  emit('clear')
}
</script>

<style scoped>
.streaming-output {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background-color: #fff;
  overflow: hidden;
}

.output-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #ebeef5;
}

.status {
  display: flex;
  align-items: center;
  gap: 8px;
}

.streaming-indicator {
  font-size: 16px;
  color: #409eff;
}

.status-text {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}

.actions {
  display: flex;
  gap: 10px;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  text-align: center;
}

.large-loading {
  font-size: 48px;
  color: #409eff;
  margin-bottom: 20px;
}

.content-wrapper {
  padding: 20px;
  min-height: 100px;
  max-height: 600px;
  overflow-y: auto;
}

.content {
  font-size: 14px;
  line-height: 1.8;
  color: #303133;
  word-wrap: break-word;
}

.content :deep(h1) {
  font-size: 24px;
  font-weight: bold;
  margin: 20px 0 10px 0;
  padding-bottom: 10px;
  border-bottom: 2px solid #409eff;
}

.content :deep(h2) {
  font-size: 20px;
  font-weight: bold;
  margin: 15px 0 8px 0;
}

.content :deep(h3) {
  font-size: 16px;
  font-weight: bold;
  margin: 12px 0 6px 0;
}

.content :deep(p) {
  margin: 8px 0;
}

.content :deep(ul),
.content :deep(ol) {
  margin: 10px 0;
  padding-left: 30px;
}

.content :deep(li) {
  margin: 5px 0;
}

.content :deep(code) {
  background-color: #f5f7fa;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 13px;
  color: #d63384;
}

.content :deep(pre) {
  background-color: #f5f7fa;
  padding: 15px;
  border-radius: 4px;
  overflow-x: auto;
  margin: 10px 0;
}

.content :deep(pre code) {
  background-color: transparent;
  padding: 0;
  color: #333;
}

.content :deep(blockquote) {
  border-left: 4px solid #409eff;
  padding-left: 15px;
  color: #909399;
  margin: 10px 0;
}

.content :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 10px 0;
}

.content :deep(table th),
.content :deep(table td) {
  border: 1px solid #dcdfe6;
  padding: 10px;
  text-align: left;
}

.content :deep(table th) {
  background-color: #f5f7fa;
  font-weight: bold;
}

.streaming-status {
  margin-top: 15px;
  padding-top: 15px;
  border-top: 1px solid #ebeef5;
  display: flex;
  justify-content: center;
}

.empty-state {
  padding: 40px 20px;
}

.message-details {
  padding: 20px;
  background-color: #f9fafc;
  border-top: 1px solid #ebeef5;
}

.details-header {
  font-weight: bold;
  margin-bottom: 15px;
  color: #303133;
}

.message-details pre {
  background-color: white;
  padding: 10px;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  overflow-x: auto;
  font-size: 12px;
  max-height: 300px;
}

/* 自定义滚动条 */
.content-wrapper::-webkit-scrollbar {
  width: 8px;
}

.content-wrapper::-webkit-scrollbar-track {
  background: #f5f7fa;
}

.content-wrapper::-webkit-scrollbar-thumb {
  background: #dcdfe6;
  border-radius: 4px;
}

.content-wrapper::-webkit-scrollbar-thumb:hover {
  background: #bfcfe0;
}
</style>
