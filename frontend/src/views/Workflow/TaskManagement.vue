<template>
  <div class="task-management-container">
    <!-- Header -->
    <div class="page-header">
      <h1>任务管理</h1>
      <span class="subtitle">WBS拆解、任务分配和工作流管理</span>
    </div>

    <!-- Tabs for different views -->
    <el-tabs v-model="activeTab" style="margin-bottom: 20px">
      <!-- WBS View -->
      <el-tab-pane label="WBS分解树" name="wbs">
        <div class="filter-bar">
          <el-input
            v-model="searchQuery"
            placeholder="搜索任务..."
            clearable
            @input="handleSearch"
            style="width: 250px"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>

          <el-button
            type="primary"
            @click="showDecomposeDialog = true"
            style="margin-left: 12px"
          >
            <el-icon><Plus /></el-icon>
            分解技术方案
          </el-button>
        </div>

        <el-tree
          :data="wbsTree"
          :props="treeProps"
          node-key="id"
          :expand-on-click-node="false"
          style="margin-top: 20px"
        >
          <template #default="{ node, data }">
            <div class="custom-tree-node">
              <span>{{ node.label }}</span>
              <span class="node-meta">
                <el-tag size="small" :type="getTaskPriorityType(data.priority)">
                  {{ data.priority }}
                </el-tag>
                <el-tag size="small" :type="getTaskStatusType(data.status)">
                  {{ data.status }}
                </el-tag>
              </span>
              <div class="node-actions">
                <el-button text size="small" type="primary" @click="editTask(data)">
                  编辑
                </el-button>
                <el-button text size="small" type="danger" @click="deleteTask(data.id)">
                  删除
                </el-button>
              </div>
            </div>
          </template>
        </el-tree>
      </el-tab-pane>

      <!-- Task List View -->
      <el-tab-pane label="任务列表" name="list">
        <div class="filter-bar">
          <el-select
            v-model="filterAssignee"
            placeholder="按负责人筛选"
            clearable
            style="width: 180px"
          >
            <el-option label="张三" value="张三" />
            <el-option label="李四" value="李四" />
            <el-option label="王五" value="王五" />
          </el-select>

          <el-select
            v-model="filterStatus"
            placeholder="按状态筛选"
            clearable
            style="width: 150px; margin-left: 12px"
          >
            <el-option label="待开始" value="待开始" />
            <el-option label="进行中" value="进行中" />
            <el-option label="已完成" value="已完成" />
          </el-select>
        </div>

        <el-table :data="filteredTasks" style="margin-top: 20px" stripe>
          <el-table-column prop="id" label="任务ID" width="80" />
          <el-table-column prop="title" label="任务名称" min-width="200" />
          <el-table-column prop="assignee" label="负责人" width="100" />
          <el-table-column prop="estimatedHours" label="预估工时" width="100" />
          <el-table-column label="优先级" width="100">
            <template #default="{ row }">
              <el-tag :type="getTaskPriorityType(row.priority)">{{ row.priority }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="getTaskStatusType(row.status)">{{ row.status }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="进度" width="120">
            <template #default="{ row }">
              <el-progress :percentage="row.progress" />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" size="small" @click="editTask(row)">
                编辑
              </el-button>
              <el-button link type="danger" size="small" @click="deleteTask(row.id)">
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- Gantt Chart View -->
      <el-tab-pane label="甘特图" name="gantt">
        <div class="gantt-container">
          <div class="gantt-header">
            <div class="gantt-task-col">任务名称</div>
            <div class="gantt-chart-col">时间线</div>
          </div>
          <div v-for="task in tasks" :key="task.id" class="gantt-row">
            <div class="gantt-task-col">
              <span>{{ task.title }}</span>
              <el-tag size="small" :type="getTaskStatusType(task.status)" style="margin-left: 10px">
                {{ task.status }}
              </el-tag>
            </div>
            <div class="gantt-chart-col">
              <div class="gantt-bar" :style="getGanttBarStyle(task)"></div>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- Statistics View -->
      <el-tab-pane label="统计信息" name="stats">
        <div class="stats-container">
          <div class="stats-grid">
            <el-statistic title="总任务数" :value="tasks.length" />
            <el-statistic title="已完成" :value="completedCount" />
            <el-statistic title="进行中" :value="inProgressCount" />
            <el-statistic title="平均进度" :value="averageProgress" :precision="1" suffix="%" />
          </div>

          <div class="stats-section" style="margin-top: 30px">
            <h3>任务分布</h3>
            <el-table :data="taskDistribution" stripe>
              <el-table-column prop="status" label="状态" />
              <el-table-column prop="count" label="数量" />
              <el-table-column label="百分比">
                <template #default="{ row }">
                  <el-progress :percentage="(row.count / tasks.length) * 100" />
                </template>
              </el-table-column>
            </el-table>
          </div>

          <div class="stats-section" style="margin-top: 30px">
            <h3>工时统计</h3>
            <el-table :data="hoursDistribution" stripe>
              <el-table-column prop="assignee" label="负责人" />
              <el-table-column prop="totalHours" label="总工时" />
              <el-table-column prop="completedHours" label="已完成工时" />
              <el-table-column label="完成率">
                <template #default="{ row }">
                  <el-progress :percentage="(row.completedHours / row.totalHours) * 100" />
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>

    <!-- Decompose dialog -->
    <el-dialog
      v-model="showDecomposeDialog"
      title="分解技术方案"
      width="50%"
    >
      <el-form :model="decomposeForm" label-width="120px">
        <el-form-item label="选择技术方案">
          <el-select v-model="decomposeForm.techDesignId" placeholder="请选择技术方案">
            <el-option label="技术方案 1" value="1" />
            <el-option label="技术方案 2" value="2" />
          </el-select>
        </el-form-item>

        <el-form-item label="分解深度">
          <el-slider v-model="decomposeForm.depth" :min="1" :max="5" />
        </el-form-item>

        <el-form-item label="是否分配工作量">
          <el-switch v-model="decomposeForm.estimateHours" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="showDecomposeDialog = false">取消</el-button>
        <el-button type="primary" @click="decomposeTask" :loading="decomposing">
          开始分解
        </el-button>
      </template>
    </el-dialog>

    <!-- Edit task dialog -->
    <el-dialog
      v-model="showEditDialog"
      :title="editingTask ? '编辑任务' : '新建任务'"
      width="50%"
    >
      <el-form :model="editingTask || {}" label-width="120px" v-if="editingTask">
        <el-form-item label="任务标题">
          <el-input v-model="editingTask.title" />
        </el-form-item>

        <el-form-item label="负责人">
          <el-select v-model="editingTask.assignee">
            <el-option label="张三" value="张三" />
            <el-option label="李四" value="李四" />
            <el-option label="王五" value="王五" />
          </el-select>
        </el-form-item>

        <el-form-item label="优先级">
          <el-select v-model="editingTask.priority">
            <el-option label="高" value="高" />
            <el-option label="中" value="中" />
            <el-option label="低" value="低" />
          </el-select>
        </el-form-item>

        <el-form-item label="预估工时">
          <el-input-number v-model="editingTask.estimatedHours" :min="0" />
        </el-form-item>

        <el-form-item label="状态">
          <el-select v-model="editingTask.status">
            <el-option label="待开始" value="待开始" />
            <el-option label="进行中" value="进行中" />
            <el-option label="已完成" value="已完成" />
          </el-select>
        </el-form-item>

        <el-form-item label="进度">
          <el-slider v-model="editingTask.progress" :min="0" :max="100" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="showEditDialog = false">取消</el-button>
        <el-button type="primary" @click="saveTask">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Plus } from '@element-plus/icons-vue'

const activeTab = ref('list')
const searchQuery = ref('')
const filterAssignee = ref<string | null>(null)
const filterStatus = ref<string | null>(null)
const showDecomposeDialog = ref(false)
const showEditDialog = ref(false)
const decomposing = ref(false)
const editingTask = ref<any>(null)

const decomposeForm = reactive({
  techDesignId: null as string | null,
  depth: 3,
  estimateHours: true
})

const treeProps = {
  children: 'children',
  label: 'title'
}

const wbsTree = ref<any[]>([
  {
    id: 1,
    title: '企业级项目管理系统',
    priority: '高',
    status: '进行中',
    children: [
      {
        id: 2,
        title: '前端开发',
        priority: '高',
        status: '进行中',
        children: [
          {
            id: 3,
            title: '页面设计和开发',
            priority: '高',
            status: '进行中'
          },
          {
            id: 4,
            title: 'API集成',
            priority: '高',
            status: '进行中'
          }
        ]
      },
      {
        id: 5,
        title: '后端开发',
        priority: '高',
        status: '进行中',
        children: [
          {
            id: 6,
            title: '数据库设计',
            priority: '高',
            status: '已完成'
          },
          {
            id: 7,
            title: '业务逻辑实现',
            priority: '高',
            status: '进行中'
          }
        ]
      }
    ]
  }
])

const tasks = ref<any[]>([
  {
    id: 1,
    title: '前端主页设计',
    assignee: '张三',
    priority: '高',
    status: '进行中',
    estimatedHours: 40,
    progress: 75,
    startDate: '2024-01-18',
    endDate: '2024-01-28'
  },
  {
    id: 2,
    title: '项目列表功能',
    assignee: '李四',
    priority: '高',
    status: '进行中',
    estimatedHours: 32,
    progress: 60,
    startDate: '2024-01-20',
    endDate: '2024-01-30'
  },
  {
    id: 3,
    title: '数据库表设计',
    assignee: '王五',
    priority: '高',
    status: '已完成',
    estimatedHours: 24,
    progress: 100,
    startDate: '2024-01-15',
    endDate: '2024-01-20'
  },
  {
    id: 4,
    title: 'API端点实现',
    assignee: '张三',
    priority: '高',
    status: '进行中',
    estimatedHours: 48,
    progress: 50,
    startDate: '2024-01-22',
    endDate: '2024-02-05'
  },
  {
    id: 5,
    title: '单元测试编写',
    assignee: '李四',
    priority: '中',
    status: '待开始',
    estimatedHours: 32,
    progress: 0,
    startDate: '2024-02-01',
    endDate: '2024-02-10'
  }
])

const filteredTasks = computed(() => {
  return tasks.value.filter(task => {
    const matchesAssignee = !filterAssignee.value || task.assignee === filterAssignee.value
    const matchesStatus = !filterStatus.value || task.status === filterStatus.value
    return matchesAssignee && matchesStatus
  })
})

const completedCount = computed(() => tasks.value.filter(t => t.status === '已完成').length)
const inProgressCount = computed(() => tasks.value.filter(t => t.status === '进行中').length)
const averageProgress = computed(() => {
  const sum = tasks.value.reduce((acc, t) => acc + t.progress, 0)
  return tasks.value.length ? sum / tasks.value.length : 0
})

const taskDistribution = computed(() => [
  {
    status: '已完成',
    count: completedCount.value
  },
  {
    status: '进行中',
    count: inProgressCount.value
  },
  {
    status: '待开始',
    count: tasks.value.filter(t => t.status === '待开始').length
  }
])

const hoursDistribution = computed(() => {
  const assignees = new Set(tasks.value.map(t => t.assignee))
  return Array.from(assignees).map(assignee => {
    const assigneeTasks = tasks.value.filter(t => t.assignee === assignee)
    const totalHours = assigneeTasks.reduce((acc, t) => acc + t.estimatedHours, 0)
    const completedHours = assigneeTasks
      .filter(t => t.status === '已完成')
      .reduce((acc, t) => acc + t.estimatedHours, 0)
    return {
      assignee,
      totalHours,
      completedHours
    }
  })
})

const handleSearch = () => {
  // Implement search logic if needed
}

const editTask = (task: any) => {
  editingTask.value = { ...task }
  showEditDialog.value = true
}

const deleteTask = (id: number) => {
  ElMessageBox.confirm('确认删除此任务吗？', '警告', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    const index = tasks.value.findIndex(t => t.id === id)
    if (index > -1) {
      tasks.value.splice(index, 1)
    }
    ElMessage.success('任务已删除')
  }).catch(() => {
    // User cancelled
  })
}

const decomposeTask = async () => {
  if (!decomposeForm.techDesignId) {
    ElMessage.warning('请选择技术方案')
    return
  }

  decomposing.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 2000))
    ElMessage.success('技术方案分解成功')
    showDecomposeDialog.value = false
  } catch (error: any) {
    ElMessage.error(error.message || '分解失败')
  } finally {
    decomposing.value = false
  }
}

const saveTask = () => {
  if (editingTask.value) {
    const index = tasks.value.findIndex(t => t.id === editingTask.value.id)
    if (index > -1) {
      tasks.value[index] = editingTask.value
    }
    ElMessage.success('任务已保存')
    showEditDialog.value = false
    editingTask.value = null
  }
}

const getTaskPriorityType = (priority: string) => {
  const typeMap: { [key: string]: string } = {
    '高': 'danger',
    '中': 'warning',
    '低': 'info'
  }
  return typeMap[priority] || 'info'
}

const getTaskStatusType = (status: string) => {
  const typeMap: { [key: string]: string } = {
    '待开始': 'info',
    '进行中': 'warning',
    '已完成': 'success'
  }
  return typeMap[status] || 'info'
}

const getGanttBarStyle = (task: any) => {
  const colors: { [key: string]: string } = {
    '待开始': '#e4e7eb',
    '进行中': '#409eff',
    '已完成': '#67c23a'
  }
  const startDay = 18
  const duration = 10
  const offset = (new Date(task.startDate).getDate() - startDay) * 30
  return {
    backgroundColor: colors[task.status] || '#409eff',
    width: (task.estimatedHours / 8) * 30 + 'px',
    left: offset + 'px'
  }
}
</script>

<style scoped>
.task-management-container {
  padding: 20px;
}

.page-header {
  display: flex;
  flex-direction: column;
  margin-bottom: 30px;
}

.page-header h1 {
  margin: 0 0 10px 0;
  font-size: 28px;
  font-weight: bold;
}

.page-header .subtitle {
  color: #909399;
  font-size: 14px;
}

.filter-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  padding: 15px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.custom-tree-node {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  padding: 5px 0;
}

.node-meta {
  display: flex;
  gap: 8px;
  margin: 0 15px;
}

.node-actions {
  display: flex;
  gap: 5px;
}

.gantt-container {
  display: flex;
  flex-direction: column;
  gap: 1px;
  background-color: #e4e7eb;
  padding: 1px;
  margin-top: 20px;
  border-radius: 4px;
  overflow: hidden;
}

.gantt-header,
.gantt-row {
  display: flex;
  background-color: white;
}

.gantt-header {
  font-weight: bold;
  border-bottom: 2px solid #dcdfe6;
}

.gantt-task-col {
  width: 250px;
  padding: 12px;
  border-right: 1px solid #dcdfe6;
  min-height: 50px;
  display: flex;
  align-items: center;
}

.gantt-chart-col {
  flex: 1;
  padding: 12px;
  position: relative;
  min-height: 50px;
}

.gantt-bar {
  height: 24px;
  border-radius: 3px;
  position: absolute;
  top: 13px;
}

.stats-container {
  padding: 20px 0;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin-bottom: 30px;
}

.stats-section {
  background-color: white;
  padding: 20px;
  border-radius: 4px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.stats-section h3 {
  margin: 0 0 15px 0;
  font-size: 16px;
  font-weight: bold;
}
</style>
