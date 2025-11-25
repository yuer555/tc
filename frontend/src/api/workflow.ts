import http from './http'

export interface PRD {
  id?: number
  ideaId: number
  content: string
  status: string
  createdAt?: string
  updatedAt?: string
}

export interface TechDesign {
  id?: number
  prdId: number
  content: string
  status: string
  createdAt?: string
  updatedAt?: string
}

export interface Task {
  id?: number
  techDesignId: number
  title: string
  description: string
  status: string
  priority: string
  assignee?: string
  createdAt?: string
  updatedAt?: string
}

export const workflowApi = {
  // PRD相关API
  generatePRD(ideaId: number, projectId?: number, request?: any) {
    // 如果传递了完整的请求对象，使用它；否则构造一个简单的请求
    const payload = request || { ideaId, projectId }
    return http.post(`/prds/generate`, payload)
  },

  listPRDs(params?: any) {
    return http.get('/prds', { params })
  },

  getPRD(id: number) {
    return http.get(`/prds/${id}`)
  },

  updatePRD(id: number, data: Partial<PRD>) {
    return http.put(`/prds/${id}`, data)
  },

  approvePRD(id: number) {
    return http.post(`/prds/${id}/approve`)
  },

  regeneratePRD(prdId: number, data: any) {
    return http.post(`/prds/${prdId}/regenerate`, data)
  },

  // TechDesign相关API
  generateTechDesign(prdId: number) {
    return http.post(`/tech-designs/generate`, { prdId })
  },

  listTechDesigns(params?: any) {
    return http.get('/tech-designs', { params })
  },

  getTechDesign(id: number) {
    return http.get(`/tech-designs/${id}`)
  },

  updateTechDesign(id: number, data: Partial<TechDesign>) {
    return http.put(`/tech-designs/${id}`, data)
  },

  approveTechDesign(id: number) {
    return http.post(`/tech-designs/${id}/approve`)
  },

  // Task相关API
  generateTasks(techDesignId: number) {
    return http.post(`/tasks/generate`, { techDesignId })
  },

  listTasks(params?: any) {
    return http.get('/tasks', { params })
  },

  getTask(id: number) {
    return http.get(`/tasks/${id}`)
  },

  updateTask(id: number, data: Partial<Task>) {
    return http.put(`/tasks/${id}`, data)
  },

  assignTask(id: number, assignee: string) {
    return http.post(`/tasks/${id}/assign`, { assignee })
  }
}
