import http from './http'

export interface Project {
  id?: number
  name: string
  description: string
  status: string
  createdAt?: string
  updatedAt?: string
}

export const projectApi = {
  // 获取项目列表
  listProjects(params?: any) {
    return http.get('/projects', { params })
  },

  // 获取项目详情
  getProject(id: number) {
    return http.get(`/projects/${id}`)
  },

  // 创建项目
  createProject(data: Project) {
    return http.post('/projects', data)
  },

  // 更新项目
  updateProject(id: number, data: Partial<Project>) {
    return http.put(`/projects/${id}`, data)
  },

  // 删除项目
  deleteProject(id: number) {
    return http.delete(`/projects/${id}`)
  },

  // 搜索项目
  searchProjects(keyword: string) {
    return http.get('/projects/search', {
      params: { keyword }
    })
  }
}
