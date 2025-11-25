<template>
  <div class="version-control-container">
    <!-- Header -->
    <div class="header">
      <h1>版本控制</h1>
      <el-button type="primary" @click="showCreateVersion = true">
        <el-icon><Plus /></el-icon>
        创建版本
      </el-button>
    </div>

    <!-- Timeline View -->
    <el-card class="main-card">
      <template #header>
        <div class="card-header">
          <span>版本历史时间线</span>
          <div class="view-options">
            <el-radio-group v-model="viewMode" size="small">
              <el-radio-button label="timeline">时间线</el-radio-button>
              <el-radio-button label="list">列表</el-radio-button>
              <el-radio-button label="compare">对比</el-radio-button>
            </el-radio-group>
          </div>
        </div>
      </template>

      <!-- Timeline View -->
      <div v-if="viewMode === 'timeline'" class="timeline-view">
        <el-steps :active="versions.length - 1" direction="vertical" finish-status="success">
          <el-step v-for="(version, index) in versions" :key="version.id" :title="`${version.name}`">
            <template #description>
              <div class="version-detail">
                <div class="detail-row">
                  <span class="label">版本号:</span>
                  <span class="value">{{ version.versionNumber }}</span>
                </div>
                <div class="detail-row">
                  <span class="label">作者:</span>
                  <span class="value">{{ version.author }}</span>
                </div>
                <div class="detail-row">
                  <span class="label">时间:</span>
                  <span class="value">{{ formatDate(version.createdAt) }}</span>
                </div>
                <div class="detail-row">
                  <span class="label">描述:</span>
                  <span class="value">{{ version.message }}</span>
                </div>
                <div class="detail-row">
                  <span class="label">标签:</span>
                  <div class="tags">
                    <el-tag v-for="tag in version.tags" :key="tag" size="small">
                      {{ tag }}
                    </el-tag>
                  </div>
                </div>
                <div class="detail-row">
                  <span class="label">变更:</span>
                  <span class="value">{{ version.changeCount }} 项</span>
                </div>
              </div>
              <div class="version-actions">
                <el-button type="primary" size="small" @click="viewVersion(version.id)">查看</el-button>
                <el-button size="small" @click="rollbackVersion(version.id)">回滚</el-button>
                <el-button size="small" @click="compareVersions(version.id)">对比</el-button>
                <el-button type="danger" size="small" @click="deleteVersion(version.id)">删除</el-button>
              </div>
            </template>
          </el-step>
        </el-steps>
      </div>

      <!-- List View -->
      <div v-if="viewMode === 'list'" class="list-view">
        <el-table :data="versions" style="width: 100%">
          <el-table-column prop="versionNumber" label="版本号" width="80" />
          <el-table-column prop="name" label="版本名称" />
          <el-table-column prop="author" label="作者" width="100" />
          <el-table-column prop="createdAt" label="创建时间" width="180">
            <template #default="{ row }">
              {{ formatDate(row.createdAt) }}
            </template>
          </el-table-column>
          <el-table-column prop="changeCount" label="变更" width="80" />
          <el-table-column label="标签" width="150">
            <template #default="{ row }">
              <el-tag v-for="tag in row.tags" :key="tag" size="small" class="tag-spacing">
                {{ tag }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="250" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" size="small" @click="viewVersion(row.id)">查看</el-button>
              <el-button size="small" @click="compareVersions(row.id)">对比</el-button>
              <el-button type="danger" size="small" @click="deleteVersion(row.id)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- Compare View -->
      <div v-if="viewMode === 'compare'" class="compare-view">
        <div class="compare-selector">
          <div class="selector-item">
            <label>对比源版本:</label>
            <el-select v-model="compareVersionA" placeholder="选择版本">
              <el-option
                v-for="v in versions"
                :key="v.id"
                :label="`${v.name} (v${v.versionNumber})`"
                :value="v.id"
              />
            </el-select>
          </div>
          <div class="selector-item">
            <label>对比目标版本:</label>
            <el-select v-model="compareVersionB" placeholder="选择版本">
              <el-option
                v-for="v in versions"
                :key="v.id"
                :label="`${v.name} (v${v.versionNumber})`"
                :value="v.id"
              />
            </el-select>
          </div>
          <el-button type="primary" @click="performComparison">执行对比</el-button>
        </div>

        <div v-if="comparisonResult" class="comparison-result">
          <div class="comparison-stats">
            <el-statistic title="相似度" :value="`${comparisonResult.similarity}%`" />
            <el-statistic title="新增项" :value="comparisonResult.added" />
            <el-statistic title="修改项" :value="comparisonResult.modified" />
            <el-statistic title="删除项" :value="comparisonResult.deleted" />
          </div>

          <div class="changes-detail">
            <h3>变更详情</h3>
            <el-tree
              :data="buildChangeTree()"
              node-key="id"
              :props="{ label: 'label', children: 'children' }"
              default-expand-all
            />
          </div>
        </div>
      </div>
    </el-card>

    <!-- Create Version Dialog -->
    <el-dialog v-model="showCreateVersion" title="创建新版本" width="600px">
      <el-form :model="newVersionForm" label-width="100px">
        <el-form-item label="版本名称">
          <el-input v-model="newVersionForm.name" placeholder="例如：v1.1 - 需求调整" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input
            v-model="newVersionForm.message"
            type="textarea"
            rows="4"
            placeholder="描述此版本的主要变更"
          />
        </el-form-item>
        <el-form-item label="标签">
          <el-select
            v-model="newVersionForm.tags"
            multiple
            placeholder="选择标签（可选）"
            allow-create
            filterable
          >
            <el-option label="draft" value="draft" />
            <el-option label="reviewing" value="reviewing" />
            <el-option label="approved" value="approved" />
            <el-option label="stable" value="stable" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreateVersion = false">取消</el-button>
        <el-button type="primary" @click="createVersion">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const viewMode = ref('timeline')
const showCreateVersion = ref(false)
const compareVersionA = ref('')
const compareVersionB = ref('')
const comparisonResult = ref<any>(null)

// Mock data
const versions = ref([
  {
    id: 'v1',
    versionNumber: 1,
    name: '初始版本',
    author: '张三',
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    message: '项目初始版本，包含基本需求',
    tags: ['draft'],
    changeCount: 0
  },
  {
    id: 'v2',
    versionNumber: 2,
    name: '需求调整',
    author: '李四',
    createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
    message: '根据评审意见调整了部分需求',
    tags: ['reviewing'],
    changeCount: 15
  },
  {
    id: 'v3',
    versionNumber: 3,
    name: '功能补充',
    author: '王五',
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
    message: '补充了非功能需求和用户故事',
    tags: ['reviewing'],
    changeCount: 12
  },
  {
    id: 'v4',
    versionNumber: 4,
    name: '最终审批版',
    author: '赵六',
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    message: '完整版本，通过所有审批',
    tags: ['approved', 'stable'],
    changeCount: 8
  }
])

const newVersionForm = ref({
  name: '',
  message: '',
  tags: []
})

// Methods
const formatDate = (date: Date) => {
  return new Date(date).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const viewVersion = (versionId: string) => {
  const version = versions.value.find(v => v.id === versionId)
  ElMessage.info(`查看版本: ${version?.name}`)
}

const rollbackVersion = (versionId: string) => {
  const version = versions.value.find(v => v.id === versionId)
  ElMessage.warning(`回滚到版本: ${version?.name}`)
}

const compareVersions = (versionId: string) => {
  viewMode.value = 'compare'
  compareVersionB.value = versionId
}

const deleteVersion = (versionId: string) => {
  const version = versions.value.find(v => v.id === versionId)
  ElMessage.warning(`删除版本: ${version?.name}`)
}

const performComparison = () => {
  if (!compareVersionA.value || !compareVersionB.value) {
    ElMessage.warning('请选择两个版本进行对比')
    return
  }

  comparisonResult.value = {
    similarity: 75,
    added: 5,
    modified: 8,
    deleted: 2,
    changes: [
      { type: 'modify', path: 'overview', oldValue: 'Old overview', newValue: 'New overview' },
      { type: 'add', path: 'features[0]', newValue: 'New feature' },
      { type: 'modify', path: 'userStories[1].title', oldValue: 'Old title', newValue: 'New title' },
      { type: 'delete', path: 'nonFunctionalRequirements[2]', oldValue: 'Removed requirement' }
    ]
  }

  ElMessage.success('版本对比完成')
}

const buildChangeTree = () => {
  if (!comparisonResult.value) return []

  return [
    {
      id: '1',
      label: `新增项 (${comparisonResult.value.added})`,
      children: comparisonResult.value.changes
        .filter((c: any) => c.type === 'add')
        .map((c: any, i: number) => ({
          id: `add-${i}`,
          label: `${c.path}: ${c.newValue}`
        }))
    },
    {
      id: '2',
      label: `修改项 (${comparisonResult.value.modified})`,
      children: comparisonResult.value.changes
        .filter((c: any) => c.type === 'modify')
        .map((c: any, i: number) => ({
          id: `modify-${i}`,
          label: `${c.path}: ${c.oldValue} → ${c.newValue}`
        }))
    },
    {
      id: '3',
      label: `删除项 (${comparisonResult.value.deleted})`,
      children: comparisonResult.value.changes
        .filter((c: any) => c.type === 'delete')
        .map((c: any, i: number) => ({
          id: `delete-${i}`,
          label: `${c.path}: ${c.oldValue}`
        }))
    }
  ].filter(group => group.children && group.children.length > 0)
}

const createVersion = () => {
  if (!newVersionForm.value.name || !newVersionForm.value.message) {
    ElMessage.warning('请填写版本名称和描述')
    return
  }

  const newVersion = {
    id: `v${versions.value.length + 1}`,
    versionNumber: versions.value.length + 1,
    name: newVersionForm.value.name,
    author: '当前用户',
    createdAt: new Date(),
    message: newVersionForm.value.message,
    tags: newVersionForm.value.tags,
    changeCount: 0
  }

  versions.value.push(newVersion)
  showCreateVersion.value = false
  newVersionForm.value = { name: '', message: '', tags: [] }
  ElMessage.success('版本已创建')
}
</script>

<style scoped>
.version-control-container {
  padding: 20px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.header h1 {
  margin: 0;
  font-size: 24px;
  color: #333;
}

.main-card {
  background: white;
  border-radius: 4px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.view-options {
  display: flex;
  gap: 10px;
}

.timeline-view {
  padding: 20px;
}

.version-detail {
  margin: 10px 0;
  padding: 10px;
  background: #f5f7fa;
  border-radius: 4px;
}

.detail-row {
  display: flex;
  align-items: flex-start;
  margin-bottom: 8px;
  gap: 10px;
}

.detail-row .label {
  font-weight: bold;
  min-width: 80px;
  color: #333;
}

.detail-row .value {
  color: #606266;
  flex: 1;
}

.tags {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
}

.version-actions {
  margin-top: 10px;
  display: flex;
  gap: 5px;
}

.list-view {
  padding: 20px;
}

.tag-spacing {
  margin-right: 5px;
}

.compare-view {
  padding: 20px;
}

.compare-selector {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
  padding: 20px;
  background: #f5f7fa;
  border-radius: 4px;
  align-items: flex-end;
}

.selector-item {
  flex: 1;
}

.selector-item label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
  color: #333;
}

.selector-item :deep(.el-select) {
  width: 100%;
}

.comparison-result {
  margin-top: 20px;
}

.comparison-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.changes-detail {
  background: #f5f7fa;
  padding: 20px;
  border-radius: 4px;
}

.changes-detail h3 {
  margin-top: 0;
  margin-bottom: 15px;
  color: #333;
}
</style>
