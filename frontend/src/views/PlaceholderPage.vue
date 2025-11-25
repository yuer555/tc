<template>
  <div class="placeholder-container">
    <el-result
      :icon="icon"
      :title="title"
      :sub-title="subtitle"
    >
      <template #extra>
        <el-button type="primary" @click="goHome">返回首页</el-button>
        <el-button @click="goBack">返回上一页</el-button>
      </template>
    </el-result>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'

defineProps({
  icon: {
    type: String,
    default: 'info'
  },
  title: {
    type: String,
    default: '该功能正在开发中'
  },
  subtitle: {
    type: String,
    default: '敬请期待更新'
  }
})

const router = useRouter()

const goHome = () => {
  router.push('/')
}

const goBack = () => {
  router.back()
}
</script>

<style scoped>
.placeholder-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 400px;
}
</style>
