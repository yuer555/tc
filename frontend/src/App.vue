<template>
  <div id="app">
    <el-container class="app-container">
      <!-- 侧边栏导航 -->
      <el-aside width="200px" class="aside-container">
        <div class="logo">
          <h2>AI交付系统</h2>
        </div>
        <el-menu
          router
          :default-active="$route.path"
          class="menu"
          text-color="#000"
          active-text-color="#409EFF"
        >
          <el-menu-item index="/">
            <el-icon><House /></el-icon>
            <span>首页</span>
          </el-menu-item>

          <el-menu-item index="/projects">
            <el-icon><Collection /></el-icon>
            <span>项目管理</span>
          </el-menu-item>

          <el-menu-item index="/ideas">
            <el-icon><Memo /></el-icon>
            <span>Idea管理</span>
          </el-menu-item>

          <el-sub-menu index="workflow">
            <template #title>
              <el-icon><Management /></el-icon>
              <span>工作流程</span>
            </template>
            <el-menu-item index="/prd">PRD生成</el-menu-item>
            <el-menu-item index="/tech-design">技术方案</el-menu-item>
            <el-menu-item index="/tasks">任务拆解</el-menu-item>
            <el-menu-item index="/test-cases">测试用例</el-menu-item>
            <el-menu-item index="/code-generation">代码生成</el-menu-item>
          </el-sub-menu>

          <el-sub-menu index="collaboration">
            <template #title>
              <el-icon><Comment /></el-icon>
              <span>协作审批</span>
            </template>
            <el-menu-item index="/prd-collaboration">PRD评论</el-menu-item>
            <el-menu-item index="/review-management">评审管理</el-menu-item>
            <el-menu-item index="/version-control">版本控制</el-menu-item>
            <el-menu-item index="/approval-process">批准流程</el-menu-item>
            <el-menu-item index="/team-management">团队管理</el-menu-item>
          </el-sub-menu>

          <el-menu-item index="/reports">
            <el-icon><DataAnalysis /></el-icon>
            <span>交付报告</span>
          </el-menu-item>

          <el-menu-item index="/settings">
            <el-icon><Setting /></el-icon>
            <span>系统设置</span>
          </el-menu-item>
        </el-menu>
      </el-aside>

      <el-container>
        <!-- 顶部栏 -->
        <el-header class="header-container">
          <div class="header-content">
            <div class="title">AI驱动的项目交付流程系统</div>
            <div class="user-info">
              <el-dropdown>
                <span class="username">
                  用户 <el-icon class="is-icon"><arrow-down /></el-icon>
                </span>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item>个人设置</el-dropdown-item>
                    <el-dropdown-item>账户管理</el-dropdown-item>
                    <el-dropdown-item divided>登出</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </div>
        </el-header>

        <!-- 主内容区 -->
        <el-main class="main-container">
          <router-view />
        </el-main>

        <!-- 底部栏 -->
        <el-footer class="footer-container">
          <p>© 2025 AI Project Delivery System. All rights reserved.</p>
        </el-footer>
      </el-container>
    </el-container>
  </div>
</template>

<script setup lang="ts">
import { House, Collection, Memo, Management, DataAnalysis, Setting, ArrowDown, Comment } from '@element-plus/icons-vue'
</script>

<style scoped>
.app-container {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.aside-container {
  background-color: #fff;
  border-right: 1px solid #dcdfe6;
  height: 100vh;
  overflow-y: auto;
}

.logo {
  padding: 20px;
  text-align: center;
  border-bottom: 1px solid #dcdfe6;
}

.logo h2 {
  margin: 0;
  font-size: 18px;
  color: #409EFF;
}

.menu {
  border: none;
}

.header-container {
  background-color: #fff;
  border-bottom: 1px solid #dcdfe6;
  display: flex;
  align-items: center;
  padding: 0 20px;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.title {
  font-size: 18px;
  font-weight: bold;
  color: #333;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 20px;
}

.username {
  cursor: pointer;
  color: #606266;
  display: flex;
  align-items: center;
  gap: 5px;
}

.username:hover {
  color: #409EFF;
}

.main-container {
  background-color: #f5f5f5;
  padding: 20px;
  min-height: calc(100vh - 120px);
}

.footer-container {
  background-color: #fff;
  border-top: 1px solid #dcdfe6;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #909399;
}

.footer-container p {
  margin: 0;
  font-size: 12px;
}
</style>
