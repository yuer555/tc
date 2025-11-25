/**
 * AI 对话 API 服务
 * 提供多轮对话和实时交互的接口
 */

import axios from 'axios'

const API_BASE_URL = process.env.VUE_APP_API_URL || 'http://localhost:8080/api'

export interface ChatMessage {
  id?: string
  role: 'user' | 'assistant'
  content: string
  timestamp?: number
  isStreaming?: boolean
}

export interface ChatSession {
  id: string
  title: string
  messages: ChatMessage[]
  createdAt: number
  updatedAt: number
}

export interface ChatResponse {
  success: boolean
  message: string
  data: any
}

class ChatApi {
  /**
   * 发送聊天消息
   */
  async sendMessage(message: string, conversationId?: string): Promise<ChatResponse> {
    try {
      const response = await axios.post(`${API_BASE_URL}/ai/chat/message`, {
        content: message,
        conversationId
      })
      return response.data
    } catch (error) {
      throw error
    }
  }

  /**
   * 获取对话历史
   */
  async getConversationHistory(conversationId: string): Promise<ChatMessage[]> {
    try {
      const response = await axios.get(`${API_BASE_URL}/ai/chat/history/${conversationId}`)
      return response.data.data || []
    } catch (error) {
      throw error
    }
  }

  /**
   * 创建新对话
   */
  async createConversation(title?: string): Promise<ChatSession> {
    try {
      const response = await axios.post(`${API_BASE_URL}/ai/chat/conversation`, {
        title: title || `对话 - ${new Date().toLocaleString('zh-CN')}`
      })
      return response.data.data
    } catch (error) {
      throw error
    }
  }

  /**
   * 获取所有对话
   */
  async listConversations(): Promise<ChatSession[]> {
    try {
      const response = await axios.get(`${API_BASE_URL}/ai/chat/conversations`)
      return response.data.data || []
    } catch (error) {
      throw error
    }
  }

  /**
   * 删除对话
   */
  async deleteConversation(conversationId: string): Promise<void> {
    try {
      await axios.delete(`${API_BASE_URL}/ai/chat/conversation/${conversationId}`)
    } catch (error) {
      throw error
    }
  }

  /**
   * 清空对话（但不删除）
   */
  async clearConversation(conversationId: string): Promise<void> {
    try {
      await axios.post(`${API_BASE_URL}/ai/chat/conversation/${conversationId}/clear`)
    } catch (error) {
      throw error
    }
  }

  /**
   * 搜索对话
   */
  async searchConversations(query: string): Promise<ChatSession[]> {
    try {
      const response = await axios.get(`${API_BASE_URL}/ai/chat/search`, {
        params: { q: query }
      })
      return response.data.data || []
    } catch (error) {
      throw error
    }
  }
}

export const chatApi = new ChatApi()
export default chatApi
