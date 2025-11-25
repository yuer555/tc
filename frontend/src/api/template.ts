/**
 * 模板库 API 服务
 * 提供项目模板的管理和使用
 */

import axios from 'axios'

const API_BASE_URL = process.env.VUE_APP_API_URL || 'http://localhost:8080/api'

export interface Template {
  id: string
  name: string
  category: string
  description: string
  preview?: string
  thumbnail?: string
  content: any
  tags: string[]
  createdAt: number
  updatedAt: number
  popularity?: number
  downloads?: number
}

export interface TemplateCategory {
  id: string
  name: string
  description: string
  icon?: string
  count?: number
}

export interface TemplateResponse {
  success: boolean
  message: string
  data: any
}

class TemplateApi {
  /**
   * 获取所有模板类别
   */
  async getCategories(): Promise<TemplateCategory[]> {
    try {
      const response = await axios.get(`${API_BASE_URL}/templates/categories`)
      return response.data.data || []
    } catch (error) {
      throw error
    }
  }

  /**
   * 获取所有模板
   */
  async getTemplates(params?: {
    category?: string
    search?: string
    limit?: number
    offset?: number
  }): Promise<{ templates: Template[], total: number }> {
    try {
      const response = await axios.get(`${API_BASE_URL}/templates`, { params })
      return {
        templates: response.data.data || [],
        total: response.data.total || 0
      }
    } catch (error) {
      throw error
    }
  }

  /**
   * 按类别获取模板
   */
  async getTemplatesByCategory(category: string): Promise<Template[]> {
    try {
      const response = await axios.get(`${API_BASE_URL}/templates/category/${category}`)
      return response.data.data || []
    } catch (error) {
      throw error
    }
  }

  /**
   * 获取单个模板详情
   */
  async getTemplate(templateId: string): Promise<Template> {
    try {
      const response = await axios.get(`${API_BASE_URL}/templates/${templateId}`)
      return response.data.data
    } catch (error) {
      throw error
    }
  }

  /**
   * 搜索模板
   */
  async searchTemplates(query: string): Promise<Template[]> {
    try {
      const response = await axios.get(`${API_BASE_URL}/templates/search`, {
        params: { q: query }
      })
      return response.data.data || []
    } catch (error) {
      throw error
    }
  }

  /**
   * 获取热门模板
   */
  async getPopularTemplates(limit: number = 10): Promise<Template[]> {
    try {
      const response = await axios.get(`${API_BASE_URL}/templates/popular`, {
        params: { limit }
      })
      return response.data.data || []
    } catch (error) {
      throw error
    }
  }

  /**
   * 获取推荐模板
   */
  async getRecommendedTemplates(limit: number = 10): Promise<Template[]> {
    try {
      const response = await axios.get(`${API_BASE_URL}/templates/recommended`, {
        params: { limit }
      })
      return response.data.data || []
    } catch (error) {
      throw error
    }
  }

  /**
   * 使用模板创建项目
   */
  async useTemplate(templateId: string, projectData: any): Promise<any> {
    try {
      const response = await axios.post(`${API_BASE_URL}/templates/${templateId}/use`, projectData)
      return response.data.data
    } catch (error) {
      throw error
    }
  }

  /**
   * 收藏模板
   */
  async favoriteTemplate(templateId: string): Promise<void> {
    try {
      await axios.post(`${API_BASE_URL}/templates/${templateId}/favorite`)
    } catch (error) {
      throw error
    }
  }

  /**
   * 取消收藏模板
   */
  async unfavoriteTemplate(templateId: string): Promise<void> {
    try {
      await axios.delete(`${API_BASE_URL}/templates/${templateId}/favorite`)
    } catch (error) {
      throw error
    }
  }

  /**
   * 获取我的收藏模板
   */
  async getFavoriteTemplates(): Promise<Template[]> {
    try {
      const response = await axios.get(`${API_BASE_URL}/templates/favorites`)
      return response.data.data || []
    } catch (error) {
      throw error
    }
  }

  /**
   * 评分模板
   */
  async rateTemplate(templateId: string, rating: number): Promise<void> {
    try {
      await axios.post(`${API_BASE_URL}/templates/${templateId}/rate`, { rating })
    } catch (error) {
      throw error
    }
  }

  /**
   * 获取模板评分
   */
  async getTemplateRating(templateId: string): Promise<number> {
    try {
      const response = await axios.get(`${API_BASE_URL}/templates/${templateId}/rating`)
      return response.data.data || 0
    } catch (error) {
      throw error
    }
  }
}

export const templateApi = new TemplateApi()
export default templateApi
