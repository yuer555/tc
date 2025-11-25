<template>
  <div class="ai-chat-container">
    <!-- Header -->
    <div class="chat-header">
      <div class="header-title">
        <el-icon><ChatDotRound /></el-icon>
        <span>AI 多轮对话</span>
      </div>
      <div class="header-actions">
        <el-button link icon="Delete" @click="handleClearChat" :disabled="messages.length === 0">清空对话</el-button>
        <el-button link icon="Close" @click="handleClose" />
      </div>
    </div>

    <el-divider style="margin: 0" />

    <!-- Chat Messages -->
    <div class="chat-messages" ref="messagesContainer">
      <div v-if="messages.length === 0" class="empty-state">
        <el-empty description="开始对话，询问 AI 任何问题">
          <template #default>
            <div class="suggestion-cards">
              <div class="suggestion-card" @click="sendSuggestion('如何设计一个用户认证系统？')">
                <el-icon><QuestionFilled /></el-icon>
                <span>如何设计一个用户认证系统？</span>
              </div>
              <div class="suggestion-card" @click="sendSuggestion('给我一份完整的项目计划')">
                <el-icon><Files /></el-icon>
                <span>给我一份完整的项目计划</span>
              </div>
              <div class="suggestion-card" @click="sendSuggestion('代码最佳实践有哪些？')">
                <el-icon><Notebook /></el-icon>
                <span>代码最佳实践有哪些？</span>
              </div>
            </div>
          </template>
        </el-empty>
      </div>

      <div v-for="message in messages" :key="message.id" :class="['message', message.role]">
        <div class="message-avatar">
          <el-icon v-if="message.role === 'user'" class="user-icon"><User /></el-icon>
          <el-icon v-else class="ai-icon"><Robot /></el-icon>
        </div>
        <div class="message-content">
          <div class="message-text">
            <div v-if="message.role === 'assistant'" class="markdown-content" v-html="renderMarkdown(message.content)"></div>
            <div v-else>{{ message.content }}</div>
          </div>
          <div class="message-actions">
            <el-button
              v-if="message.role === 'assistant'"
              link
              size="small"
              icon="DocumentCopy"
              @click="copyMessage(message.content)"
            >
              复制
            </el-button>
          </div>
        </div>
      </div>

      <div v-if="sending" class="message ai">
        <div class="message-avatar">
          <el-icon class="ai-icon"><Robot /></el-icon>
        </div>
        <div class="message-content">
          <div class="message-text">
            <el-icon class="is-loading"><Loading /></el-icon>
            <span>正在思考...</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Input Area -->
    <div class="chat-input-area">
      <el-divider style="margin: 0" />
      <div class="input-wrapper">
        <el-input
          v-model="inputValue"
          type="textarea"
          placeholder="输入您的问题或请求... (支持 Shift+Enter 发送)"
          resize="none"
          rows="3"
          @keydown.enter.exact="handleSendMessage"
          :disabled="sending"
          maxlength="2000"
        />
        <div class="input-footer">
          <span class="char-count">{{ inputValue.length }}/2000</span>
          <el-button
            type="primary"
            :loading="sending"
            @click="handleSendMessage"
            :disabled="!inputValue.trim() || sending"
          >
            <el-icon><SendFilled /></el-icon>
            发送
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import {
  ChatDotRound,
  Robot,
  User,
  Loading,
  Close,
  Delete,
  DocumentCopy,
  SendFilled,
  QuestionFilled,
  Files,
  Notebook
} from '@element-plus/icons-vue'
import { marked } from 'marked'
import { useAIChat } from '@/composables/useAIChat'

interface Props {
  visible?: boolean
}

interface Emits {
  (e: 'close'): void
}

const props = withDefaults(defineProps<Props>(), {
  visible: true
})

const emit = defineEmits<Emits>()

const {
  messages,
  inputValue,
  sending,
  sendMessage,
  clearConversation,
  createConversation
} = useAIChat({
  autoLoad: true,
  maxMessages: 50
})

const messagesContainer = ref<HTMLElement>()

/**
 * 渲染 Markdown 内容
 */
function renderMarkdown(content: string): string {
  try {
    marked.setOptions({
      breaks: true,
      gfm: true
    })
    return marked.parse(content)
  } catch (e) {
    return `<pre>${escapeHtml(content)}</pre>`
  }
}

/**
 * HTML 转义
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
 * 复制消息到剪贴板
 */
function copyMessage(content: string) {
  navigator.clipboard.writeText(content).then(() => {
    ElMessage.success('已复制到剪贴板')
  }).catch(() => {
    ElMessage.error('复制失败')
  })
}

/**
 * 处理发送消息
 */
function handleSendMessage() {
  if (!inputValue.value.trim() || sending.value) {
    return
  }

  sendMessage()

  // 滚动到底部
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    }
  })
}

/**
 * 发送建议消息
 */
function sendSuggestion(text: string) {
  inputValue.value = text
  nextTick(() => {
    handleSendMessage()
  })
}

/**
 * 清空对话
 */
function handleClearChat() {
  ElMessage.confirm('确定要清空对话吗？', '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    clearConversation()
  }).catch(() => {
    // User cancelled
  })
}

/**
 * 关闭对话框
 */
function handleClose() {
  emit('close')
}

/**
 * 监听消息变化，自动滚动到底部
 */
watch(messages, () => {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    }
  })
})
</script>

<style scoped>
.ai-chat-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: #fff;
  border-radius: 4px;
  overflow: hidden;
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.header-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.suggestion-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
  margin-top: 20px;
}

.suggestion-card {
  padding: 12px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  transition: all 0.3s;
}

.suggestion-card:hover {
  border-color: #667eea;
  background-color: #f5f7ff;
  transform: translateY(-2px);
}

.suggestion-card :deep(.el-icon) {
  font-size: 24px;
  color: #667eea;
}

.suggestion-card span {
  font-size: 12px;
  text-align: center;
  color: #303133;
}

.message {
  display: flex;
  gap: 12px;
  animation: slideIn 0.3s ease-in-out;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.message.user {
  justify-content: flex-end;
}

.message.ai {
  justify-content: flex-start;
}

.message-avatar {
  display: flex;
  align-items: flex-end;
  width: 32px;
  height: 32px;
}

.message-avatar .el-icon {
  font-size: 24px;
  color: #667eea;
}

.message.user .message-avatar .el-icon {
  color: #764ba2;
}

.message-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-width: 70%;
}

.message.user .message-content {
  align-items: flex-end;
}

.message-text {
  padding: 12px;
  border-radius: 8px;
  background-color: #f5f7fa;
  line-height: 1.6;
  word-break: break-word;
}

.message.user .message-text {
  background-color: #667eea;
  color: white;
}

.markdown-content :deep(h1),
.markdown-content :deep(h2),
.markdown-content :deep(h3) {
  margin: 8px 0 4px 0;
  font-weight: bold;
}

.markdown-content :deep(p) {
  margin: 4px 0;
}

.markdown-content :deep(ul),
.markdown-content :deep(ol) {
  padding-left: 20px;
  margin: 4px 0;
}

.markdown-content :deep(code) {
  background-color: #e8e8e8;
  padding: 2px 4px;
  border-radius: 2px;
  font-size: 12px;
}

.markdown-content :deep(pre) {
  background-color: #f5f5f5;
  padding: 8px;
  border-radius: 4px;
  overflow-x: auto;
  margin: 4px 0;
}

.markdown-content :deep(blockquote) {
  border-left: 3px solid #667eea;
  padding-left: 8px;
  margin: 4px 0;
  color: #909399;
}

.message-actions {
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.3s;
}

.message:hover .message-actions {
  opacity: 1;
}

.message-actions :deep(.el-button) {
  color: #909399;
  font-size: 12px;
}

.chat-input-area {
  background-color: #f5f7fa;
}

.input-wrapper {
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.input-wrapper :deep(.el-textarea) {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
}

.input-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.char-count {
  font-size: 12px;
  color: #909399;
}

.message-text .is-loading {
  font-size: 14px;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
