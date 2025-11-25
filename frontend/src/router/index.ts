import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../views/Home.vue')
    },
    {
      path: '/projects',
      name: 'projects',
      component: () => import('../views/Projects/ProjectList.vue')
    },
    {
      path: '/projects/:id',
      name: 'projectDetail',
      component: () => import('../views/Projects/ProjectDetail.vue')
    },
    {
      path: '/ideas',
      name: 'ideas',
      component: () => import('../views/Ideas/IdeaList.vue')
    },
    {
      path: '/ideas/:id',
      name: 'ideaDetail',
      component: () => import('../views/Ideas/IdeaDetail.vue')
    },
    {
      path: '/prd',
      name: 'prd',
      component: () => import('../views/Workflow/PRDGeneration.vue')
    },
    {
      path: '/prd/:id',
      name: 'prdDetail',
      component: () => import('../views/Workflow/PRDDetail.vue')
    },
    {
      path: '/tech-design',
      name: 'techDesign',
      component: () => import('../views/Workflow/TechDesign.vue')
    },
    {
      path: '/tech-design/:id',
      name: 'techDesignDetail',
      component: () => import('../views/Workflow/TechDesignDetail.vue')
    },
    {
      path: '/tasks',
      name: 'tasks',
      component: () => import('../views/Workflow/TaskManagement.vue')
    },
    {
      path: '/test-cases',
      name: 'testCases',
      component: () => import('../views/Workflow/TestCaseGeneration.vue')
    },
    {
      path: '/code-generation',
      name: 'codeGeneration',
      component: () => import('../views/Workflow/CodeGeneration.vue')
    },
    {
      path: '/reports',
      name: 'reports',
      component: () => import('../views/Reports/ReportList.vue')
    },
    {
      path: '/settings',
      name: 'settings',
      component: () => import('../views/Settings/Settings.vue')
    },
    {
      path: '/prd-collaboration',
      name: 'prdCollaboration',
      component: () => import('../views/Collaboration/PRDCollaboration.vue')
    },
    {
      path: '/review-management',
      name: 'reviewManagement',
      component: () => import('../views/Collaboration/ReviewManagement.vue')
    },
    {
      path: '/version-control',
      name: 'versionControl',
      component: () => import('../views/Collaboration/VersionControl.vue')
    },
    {
      path: '/approval-process',
      name: 'approvalProcess',
      component: () => import('../views/Collaboration/ApprovalProcess.vue')
    },
    {
      path: '/team-management',
      name: 'teamManagement',
      component: () => import('../views/Collaboration/TeamManagement.vue')
    }
  ]
})

export default router
