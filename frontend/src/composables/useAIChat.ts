/**
 * AI 对话 Composition API Hook
 * 提供响应式的对话状态管理和交互
 */

import { ref, computed, reactive, onMounted, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { chatApi, ChatMessage, ChatSession } from '@/api/chat'

export interface UsAIChatOptions {
  autoLoad?: boolean
  maxMessages?: number
  enableAutoSave?: boolean
}

export function useAIChat(options: UsAIChatOptions = {}) {
  const {
    autoLoad = true,
    maxMessages = 100,
    enableAutoSave = true
  } = options

  // 状态
  const conversations = ref<ChatSession[]>([])
  const currentConversationId = ref<string | null>(null)
  const messages = ref<ChatMessage[]>([])
  const loading = ref(false)
  const sending = ref(false)
  const error = ref<Error | null>(null)

  // 当前消息输入框的内容
  const inputValue = ref('')

  /**
   * 加载所有对话列表
   */
  const loadConversations = async () => {
    loading.value = true
    try {
      conversations.value = await chatApi.listConversations()
      error.value = null
    } catch (err: any) {
      error.value = err
      ElMessage.error('加载对话列表失败')
      console.error('Error loading conversations:', err)
    } finally {
      loading.value = false
    }
  }

  /**
   * 创建新对话
   */
  const createConversation = async (title?: string) => {
    try {
      const conversation = await chatApi.createConversation(title)
      conversations.value.push(conversation)
      selectConversation(conversation.id)
      ElMessage.success('对话已创建')
      return conversation
    } catch (err: any) {
      error.value = err
      ElMessage.error('创建对话失败')
      console.error('Error creating conversation:', err)
      return null
    }
  }

  /**
   * 选择对话
   */
  const selectConversation = async (conversationId: string) => {
    currentConversationId.value = conversationId
    messages.value = []

    try {
      messages.value = await chatApi.getConversationHistory(conversationId)
      error.value = null
    } catch (err: any) {
      error.value = err
      ElMessage.error('加载对话历史失败')
      console.error('Error loading conversation history:', err)
    }
  }

  /**
   * 发送消息
   */
  const sendMessage = async (content?: string) => {
    const messageContent = content || inputValue.value
    if (!messageContent.trim()) {
      ElMessage.warning('请输入消息内容')
      return
    }

    if (!currentConversationId.value) {
      ElMessage.warning('请先选择或创建对话')
      return
    }

    sending.value = true
    try {
      // 添加用户消息到列表
      const userMessage: ChatMessage = {
        id: `msg-${Date.now()}`,
        role: 'user',
        content: messageContent,
        timestamp: Date.now()
      }
      messages.value.push(userMessage)

      // 发送消息到服务器
      const response = await chatApi.sendMessage(messageContent, currentConversationId.value)

      if (response.success && response.data) {
        // 添加 AI 回复
        const assistantMessage: ChatMessage = {
          id: response.data.id || `msg-${Date.now() + 1}`,
          role: 'assistant',
          content: response.data.content || response.data.message || '无法处理此请求',
          timestamp: Date.now()
        }
        messages.value.push(assistantMessage)
      }

      // 清空输入框
      inputValue.value = ''
      error.value = null

      ElMessage.success('消息已发送')
    } catch (err: any) {
      error.value = err
      ElMessage.error(err.message || '发送消息失败')
      console.error('Error sending message:', err)

      // 移除刚才添加的用户消息（因为发送失败了）
      messages.value.pop()
    } finally {
      sending.value = false
    }
  }

  /**
   * 删除对话
   */
  const deleteConversation = async (conversationId: string) => {
    try {
      await chatApi.deleteConversation(conversationId)
      conversations.value = conversations.value.filter(c => c.id !== conversationId)

      if (currentConversationId.value === conversationId) {
        currentConversationId.value = null
        messages.value = []
      }

      ElMessage.success('对话已删除')
    } catch (err: any) {
      error.value = err
      ElMessage.error('删除对话失败')
      console.error('Error deleting conversation:', err)
    }
  }

  /**
   * 清空对话
   */
  const clearConversation = async () => {
    if (!currentConversationId.value) {
      return
    }

    try {
      await chatApi.clearConversation(currentConversationId.value)
      messages.value = []
      error.value = null
      ElMessage.success('对话已清空')
    } catch (err: any) {
      error.value = err
      ElMessage.error('清空对话失败')
      console.error('Error clearing conversation:', err)
    }
  }

  /**
   * 搜索对话
   */
  const searchConversations = async (query: string) => {
    if (!query.trim()) {
      await loadConversations()
      return
    }

    try {
      conversations.value = await chatApi.searchConversations(query)
      error.value = null
    } catch (err: any) {
      error.value = err
      ElMessage.error('搜索失败')
      console.error('Error searching conversations:', err)
    }
  }

  /**
   * 计算当前对话
   */
  const currentConversation = computed(() => {
    return conversations.value.find(c => c.id === currentConversationId.value)
  })

  /**
   * 计算消息总数
   */
  const messageCount = computed(() => {
    return messages.value.length
  })

  /**
   * 最后一条消息
   */
  const lastMessage = computed(() => {
    return messages.value[messages.value.length - 1] || null
  })

  /**
   * 限制消息数量
   */
  if (messages.value.length > maxMessages) {
    messages.value = messages.value.slice(-maxMessages)
  }

  // 初始化
  onMounted(() => {
    if (autoLoad) {
      loadConversations()
    }
  })

  return {
    // 状态
    conversations,
    currentConversationId,
    messages,
    loading,
    sending,
    error,
    inputValue,

    // 计算属性
    currentConversation,
    messageCount,
    lastMessage,

    // 方法
    loadConversations,
    createConversation,
    selectConversation,
    sendMessage,
    deleteConversation,
    clearConversation,
    searchConversations
  }
}
