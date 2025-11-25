<template>
  <div class="template-selector">
    <!-- Header -->
    <div class="selector-header">
      <h2>选择项目模板</h2>
      <p class="subtitle">快速开始 - 选择一个预设模板来加速您的项目</p>
    </div>

    <!-- Search and Filter -->
    <div class="search-filter">
      <el-input
        v-model="searchQuery"
        placeholder="搜索模板..."
        clearable
        @input="handleSearch"
        style="max-width: 300px"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>

      <el-select
        v-model="selectedCategory"
        placeholder="选择类别"
        clearable
        @change="handleCategoryChange"
        style="max-width: 250px; margin-left: 12px"
      >
        <el-option
          v-for="category in categories"
          :key="category.id"
          :label="category.name"
          :value="category.id"
        />
      </el-select>

      <el-radio-group v-model="sortBy" style="margin-left: auto">
        <el-radio-button label="popular">最受欢迎</el-radio-button>
        <el-radio-button label="latest">最新</el-radio-button>
        <el-radio-button label="rating">评分最高</el-radio-button>
      </el-radio-group>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="loading-state">
      <el-icon class="is-loading"><Loading /></el-icon>
      <p>加载中...</p>
    </div>

    <!-- Templates Grid -->
    <div v-else class="templates-grid">
      <div
        v-for="template in filteredTemplates"
        :key="template.id"
        class="template-card"
        :class="{ active: selectedTemplate?.id === template.id }"
        @click="selectTemplate(template)"
      >
        <!-- Thumbnail -->
        <div class="template-thumbnail">
          <img
            v-if="template.thumbnail"
            :src="template.thumbnail"
            :alt="template.name"
          />
          <div v-else class="placeholder-thumbnail">
            <el-icon><Picture /></el-icon>
          </div>

          <div class="template-badge">
            <el-tag size="small">{{ getCategoryLabel(template.category) }}</el-tag>
          </div>
        </div>

        <!-- Content -->
        <div class="template-content">
          <h3>{{ template.name }}</h3>
          <p class="description">{{ template.description }}</p>

          <!-- Tags -->
          <div class="template-tags">
            <el-tag
              v-for="tag in template.tags?.slice(0, 2)"
              :key="tag"
              size="small"
              type="info"
            >
              {{ tag }}
            </el-tag>
            <span v-if="template.tags?.length > 2" class="more-tags">
              +{{ template.tags.length - 2 }}
            </span>
          </div>

          <!-- Stats -->
          <div class="template-stats">
            <span class="stat">
              <el-icon><Download /></el-icon>
              {{ template.downloads || 0 }}
            </span>
            <span class="stat">
              <el-icon><Star /></el-icon>
              {{ template.popularity || 0 }}
            </span>
          </div>
        </div>

        <!-- Hover Actions -->
        <div class="template-actions">
          <el-button type="primary" @click.stop="useTemplate(template)">使用此模板</el-button>
          <el-button @click.stop="toggleFavorite(template)">
            <el-icon :class="{ filled: isFavorited(template.id) }"><Heart /></el-icon>
          </el-button>
        </div>
      </div>

      <!-- Empty State -->
      <div v-if="filteredTemplates.length === 0" class="empty-state">
        <el-empty description="未找到相关模板" />
      </div>
    </div>

    <!-- Popular Templates Section -->
    <div v-if="!searchQuery && !selectedCategory" class="popular-section">
      <h3>热门模板</h3>
      <div class="templates-carousel">
        <div
          v-for="template in popularTemplates"
          :key="template.id"
          class="carousel-item"
          @click="selectTemplate(template)"
        >
          <div class="carousel-thumbnail">
            <img
              v-if="template.thumbnail"
              :src="template.thumbnail"
              :alt="template.name"
            />
            <div v-else class="placeholder-thumbnail">
              <el-icon><Picture /></el-icon>
            </div>
          </div>
          <span class="carousel-title">{{ template.name }}</span>
        </div>
      </div>
    </div>

    <!-- Selected Template Preview -->
    <div v-if="selectedTemplate" class="template-preview">
      <el-divider />
      <h3>模板预览</h3>
      <el-card>
        <template #header>
          <div class="preview-header">
            <span>{{ selectedTemplate.name }}</span>
            <el-button type="primary" @click="useTemplate(selectedTemplate)">
              使用此模板
            </el-button>
          </div>
        </template>

        <el-descriptions :column="2" border>
          <el-descriptions-item label="类别">
            {{ getCategoryLabel(selectedTemplate.category) }}
          </el-descriptions-item>
          <el-descriptions-item label="下载次数">
            {{ selectedTemplate.downloads || 0 }}
          </el-descriptions-item>
          <el-descriptions-item label="描述" :span="2">
            {{ selectedTemplate.description }}
          </el-descriptions-item>
          <el-descriptions-item label="标签" :span="2">
            <el-tag
              v-for="tag in selectedTemplate.tags"
              :key="tag"
              style="margin-right: 4px"
            >
              {{ tag }}
            </el-tag>
          </el-descriptions-item>
        </el-descriptions>

        <div v-if="selectedTemplate.preview" class="preview-content">
          <h4>预览</h4>
          <div class="preview-html" v-html="selectedTemplate.preview"></div>
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, Loading, Picture, Download, Star, Heart } from '@element-plus/icons-vue'
import { templateApi, Template, TemplateCategory } from '@/api/template'

// State
const templates = ref<Template[]>([])
const categories = ref<TemplateCategory[]>([])
const popularTemplates = ref<Template[]>([])
const loading = ref(false)
const searchQuery = ref('')
const selectedCategory = ref<string | null>(null)
const selectedTemplate = ref<Template | null>(null)
const sortBy = ref('popular')
const favorites = ref<Set<string>>(new Set())

/**
 * 加载模板数据
 */
const loadTemplates = async () => {
  loading.value = true
  try {
    // 获取类别
    categories.value = await templateApi.getCategories()

    // 获取所有模板
    const { templates: data } = await templateApi.getTemplates({ limit: 50 })
    templates.value = data

    // 获取热门模板
    popularTemplates.value = await templateApi.getPopularTemplates(6)

    // 获取我的收藏
    try {
      const favTemplates = await templateApi.getFavoriteTemplates()
      favorites.value = new Set(favTemplates.map(t => t.id))
    } catch (e) {
      // 如果获取收藏失败，继续
    }
  } catch (error: any) {
    ElMessage.error('加载模板失败: ' + (error.message || '未知错误'))
    console.error('Error loading templates:', error)
  } finally {
    loading.value = false
  }
}

/**
 * 过滤后的模板
 */
const filteredTemplates = computed(() => {
  let result = templates.value

  // 按类别过滤
  if (selectedCategory.value) {
    result = result.filter(t => t.category === selectedCategory.value)
  }

  // 按搜索词过滤
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter(t =>
      t.name.toLowerCase().includes(query) ||
      t.description.toLowerCase().includes(query) ||
      t.tags?.some(tag => tag.toLowerCase().includes(query))
    )
  }

  // 排序
  if (sortBy.value === 'popular') {
    result = result.sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
  } else if (sortBy.value === 'rating') {
    result = result.sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
  } else {
    result = result.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
  }

  return result
})

/**
 * 处理搜索
 */
function handleSearch() {
  // 过滤会自动更新
}

/**
 * 处理类别变更
 */
function handleCategoryChange() {
  selectedTemplate.value = null
}

/**
 * 选择模板
 */
function selectTemplate(template: Template) {
  selectedTemplate.value = template
}

/**
 * 使用模板
 */
async function useTemplate(template: Template) {
  ElMessage.info(`开始使用 "${template.name}" 模板`)
  // 在实际应用中，这里应该导航到项目创建页面并传入模板ID
}

/**
 * 切换收藏
 */
async function toggleFavorite(template: Template) {
  try {
    if (isFavorited(template.id)) {
      await templateApi.unfavoriteTemplate(template.id)
      favorites.value.delete(template.id)
      ElMessage.success('已取消收藏')
    } else {
      await templateApi.favoriteTemplate(template.id)
      favorites.value.add(template.id)
      ElMessage.success('已收藏')
    }
  } catch (error: any) {
    ElMessage.error('操作失败: ' + (error.message || '未知错误'))
  }
}

/**
 * 检查是否已收藏
 */
function isFavorited(templateId: string): boolean {
  return favorites.value.has(templateId)
}

/**
 * 获取类别标签
 */
function getCategoryLabel(categoryId: string): string {
  const category = categories.value.find(c => c.id === categoryId)
  return category?.name || categoryId
}

// 初始化
onMounted(() => {
  loadTemplates()
})
</script>

<style scoped>
.template-selector {
  padding: 20px;
}

.selector-header {
  margin-bottom: 30px;
}

.selector-header h2 {
  margin: 0 0 8px 0;
  font-size: 24px;
  font-weight: bold;
}

.subtitle {
  margin: 0;
  color: #909399;
  font-size: 14px;
}

.search-filter {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  align-items: center;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  text-align: center;
}

.loading-state .is-loading {
  font-size: 48px;
  margin-bottom: 20px;
}

.templates-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 20px;
  margin-bottom: 40px;
}

.template-card {
  position: relative;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s;
  background-color: white;
}

.template-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transform: translateY(-4px);
}

.template-card.active {
  border-color: #667eea;
  box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.1);
}

.template-thumbnail {
  position: relative;
  height: 140px;
  background-color: #f5f7fa;
  overflow: hidden;
}

.template-thumbnail img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.placeholder-thumbnail {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #909399;
}

.placeholder-thumbnail .el-icon {
  font-size: 48px;
}

.template-badge {
  position: absolute;
  top: 8px;
  right: 8px;
}

.template-content {
  padding: 16px;
}

.template-content h3 {
  margin: 0 0 8px 0;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.description {
  margin: 0 0 12px 0;
  font-size: 13px;
  color: #606266;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.template-tags {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.more-tags {
  font-size: 12px;
  color: #909399;
}

.template-stats {
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: #909399;
}

.template-stats .stat {
  display: flex;
  align-items: center;
  gap: 4px;
}

.template-actions {
  display: flex;
  gap: 8px;
  padding: 12px;
  background-color: #f5f7fa;
  border-top: 1px solid #e0e0e0;
  opacity: 0;
  transition: opacity 0.3s;
}

.template-card:hover .template-actions {
  opacity: 1;
}

.template-actions :deep(.el-button) {
  flex: 1;
}

.empty-state {
  grid-column: 1 / -1;
  padding: 40px 20px;
}

.popular-section {
  margin-bottom: 40px;
}

.popular-section h3 {
  margin: 0 0 16px 0;
  font-size: 18px;
  font-weight: 600;
}

.templates-carousel {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 16px;
}

.carousel-item {
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
}

.carousel-item:hover {
  transform: scale(1.05);
}

.carousel-thumbnail {
  position: relative;
  height: 120px;
  border-radius: 6px;
  overflow: hidden;
  background-color: #f5f7fa;
  margin-bottom: 8px;
}

.carousel-thumbnail img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.carousel-title {
  display: block;
  font-size: 13px;
  color: #303133;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.template-preview {
  margin-top: 40px;
}

.template-preview h3 {
  margin: 16px 0;
  font-size: 18px;
  font-weight: 600;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.preview-content {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #e0e0e0;
}

.preview-content h4 {
  margin: 0 0 12px 0;
  font-size: 16px;
  font-weight: 600;
}

.preview-html {
  background-color: #f5f7fa;
  padding: 16px;
  border-radius: 4px;
  max-height: 400px;
  overflow-y: auto;
}
</style>
