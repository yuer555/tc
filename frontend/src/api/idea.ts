import http from './http'

export interface Idea {
  id?: number
  projectId: number
  title: string
  description: string
  status: string
  createdAt?: string
  updatedAt?: string
}

export const ideaApi = {
  // 获取想法列表
  listIdeas(params?: any) {
    return http.get('/ideas', { params })
  },

  // 获取想法详情
  getIdea(id: number) {
    return http.get(`/ideas/${id}`)
  },

  // 创建想法
  createIdea(data: Idea) {
    return http.post('/ideas', data)
  },

  // 更新想法
  updateIdea(id: number, data: Partial<Idea>) {
    return http.put(`/ideas/${id}`, data)
  },

  // 删除想法
  deleteIdea(id: number) {
    return http.delete(`/ideas/${id}`)
  },

  // 获取项目的想法列表
  getProjectIdeas(projectId: number) {
    return http.get(`/projects/${projectId}/ideas`)
  }
}
