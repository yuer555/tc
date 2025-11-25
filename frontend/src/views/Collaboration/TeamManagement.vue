<template>
  <div class="team-management-container">
    <!-- Header -->
    <div class="header">
      <h1>团队管理</h1>
      <el-button type="primary" @click="showAddMember = true">
        <el-icon><Plus /></el-icon>
        添加成员
      </el-button>
    </div>

    <!-- Team Info -->
    <el-card class="team-info-card">
      <template #header>
        <div class="card-header">
          <span>团队信息</span>
        </div>
      </template>

      <el-descriptions :column="2" border>
        <el-descriptions-item label="团队名称">AI项目交付团队</el-descriptions-item>
        <el-descriptions-item label="团队负责人">赵六 (赵.liu@company.com)</el-descriptions-item>
        <el-descriptions-item label="成员总数">{{ members.length }}</el-descriptions-item>
        <el-descriptions-item label="活跃成员">{{ activeMembersCount }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">2025-01-01</el-descriptions-item>
        <el-descriptions-item label="最后更新">2025-01-24</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <!-- Tabs -->
    <el-tabs v-model="activeTab" class="tabs-container">
      <!-- Members Tab -->
      <el-tab-pane label="团队成员" name="members">
        <el-table :data="members" style="width: 100%">
          <el-table-column label="成员" width="150">
            <template #default="{ row }">
              <div class="member-info">
                <el-avatar :size="32" :src="row.avatar" />
                <div class="info-text">
                  <div class="name">{{ row.name }}</div>
                  <div class="email">{{ row.email }}</div>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="department" label="部门" width="120" />
          <el-table-column label="角色" width="200">
            <template #default="{ row }">
              <div class="roles-list">
                <el-tag v-for="role in row.roles" :key="role" size="small" class="role-tag">
                  {{ role }}
                </el-tag>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="row.status === 'active' ? 'success' : 'info'">
                {{ row.status === 'active' ? '活跃' : '离线' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="joinedAt" label="加入时间" width="150">
            <template #default="{ row }">
              {{ formatDate(row.joinedAt) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="200" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" size="small" @click="editMember(row.id)">编辑</el-button>
              <el-button type="danger" size="small" @click="removeMember(row.id)">移除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- Roles Tab -->
      <el-tab-pane label="角色权限" name="roles">
        <div class="roles-management">
          <div v-for="role in roles" :key="role.id" class="role-card">
            <div class="role-header">
              <h3>{{ role.name }}</h3>
              <el-tag :type="getRoleType(role.level)">Level {{ role.level }}</el-tag>
            </div>
            <p class="role-description">{{ role.description }}</p>

            <div class="permissions">
              <span class="label">权限:</span>
              <div class="permission-list">
                <el-tag v-for="perm in role.permissions" :key="perm" size="small" class="permission-tag">
                  {{ perm }}
                </el-tag>
              </div>
            </div>

            <div class="members-with-role">
              <span class="label">成员:</span>
              <div class="member-badges">
                <el-tag
                  v-for="member in getMembersWithRole(role.id)"
                  :key="member.id"
                  size="small"
                  closable
                  @close="removeRoleFromMember(member.id, role.id)"
                >
                  {{ member.name }}
                </el-tag>
              </div>
            </div>
          </div>

          <div class="create-role">
            <el-button @click="showCreateRole = true">
              <el-icon><Plus /></el-icon>
              创建自定义角色
            </el-button>
          </div>
        </div>
      </el-tab-pane>

      <!-- Permissions Tab -->
      <el-tab-pane label="权限管理" name="permissions">
        <div class="permissions-matrix">
          <h3>权限矩阵</h3>

          <el-table :data="permissionsMatrix" border>
            <el-table-column prop="name" label="角色" width="150" />
            <el-table-column
              v-for="perm in allPermissions"
              :key="perm"
              :prop="perm"
              :label="perm"
              width="100"
            >
              <template #default="{ row }">
                <el-checkbox
                  :model-value="hasPermission(row.id, perm)"
                  @change="togglePermission(row.id, perm)"
                />
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>

      <!-- Activity Log -->
      <el-tab-pane label="活动日志" name="activity">
        <el-timeline>
          <el-timeline-item
            v-for="log in activityLogs"
            :key="log.id"
            :timestamp="formatDate(log.timestamp)"
            placement="top"
          >
            <p><strong>{{ log.actor }}</strong> - {{ log.action }}</p>
            <p v-if="log.details" class="activity-details">{{ log.details }}</p>
          </el-timeline-item>
        </el-timeline>
      </el-tab-pane>
    </el-tabs>

    <!-- Add Member Dialog -->
    <el-dialog v-model="showAddMember" title="添加团队成员" width="600px">
      <el-form :model="memberForm" label-width="100px">
        <el-form-item label="用户">
          <el-select v-model="memberForm.userId" placeholder="选择用户">
            <el-option label="张三 (zhangsan@company.com)" value="1" />
            <el-option label="李四 (lisi@company.com)" value="2" />
            <el-option label="王五 (wangwu@company.com)" value="3" />
          </el-select>
        </el-form-item>
        <el-form-item label="部门">
          <el-input v-model="memberForm.department" placeholder="例如：产品部" />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="memberForm.roles" multiple placeholder="选择角色">
            <el-option label="Viewer" value="viewer" />
            <el-option label="Contributor" value="contributor" />
            <el-option label="Reviewer" value="reviewer" />
            <el-option label="Approver" value="approver" />
            <el-option label="Admin" value="admin" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddMember = false">取消</el-button>
        <el-button type="primary" @click="addMember">添加</el-button>
      </template>
    </el-dialog>

    <!-- Create Role Dialog -->
    <el-dialog v-model="showCreateRole" title="创建自定义角色" width="600px">
      <el-form :model="roleForm" label-width="100px">
        <el-form-item label="角色名称">
          <el-input v-model="roleForm.name" placeholder="例如：高级审批人" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="roleForm.description" type="textarea" rows="3" />
        </el-form-item>
        <el-form-item label="权限级别">
          <el-input-number v-model="roleForm.level" :min="1" :max="5" />
        </el-form-item>
        <el-form-item label="权限">
          <el-checkbox-group v-model="roleForm.permissions">
            <el-checkbox v-for="perm in allPermissions" :key="perm" :label="perm" :value="perm" />
          </el-checkbox-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreateRole = false">取消</el-button>
        <el-button type="primary" @click="createRole">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const activeTab = ref('members')
const showAddMember = ref(false)
const showCreateRole = ref(false)

// Mock data
const members = ref([
  {
    id: 1,
    name: '张三',
    email: 'zhangsan@company.com',
    department: '产品部',
    avatar: 'https://api.realworld.io/images/avatar-1.jpg',
    roles: ['Reviewer', 'Approver'],
    status: 'active',
    joinedAt: new Date('2024-01-15')
  },
  {
    id: 2,
    name: '李四',
    email: 'lisi@company.com',
    department: '技术部',
    avatar: 'https://api.realworld.io/images/avatar-2.jpg',
    roles: ['Reviewer'],
    status: 'active',
    joinedAt: new Date('2024-02-01')
  },
  {
    id: 3,
    name: '王五',
    email: 'wangwu@company.com',
    department: '技术部',
    avatar: 'https://api.realworld.io/images/avatar-3.jpg',
    roles: ['Contributor', 'Reviewer'],
    status: 'active',
    joinedAt: new Date('2024-02-15')
  },
  {
    id: 4,
    name: '赵六',
    email: 'zhaoliu@company.com',
    department: '管理部',
    avatar: 'https://api.realworld.io/images/avatar-4.jpg',
    roles: ['Admin'],
    status: 'active',
    joinedAt: new Date('2023-12-01')
  }
])

const roles = ref([
  {
    id: 'viewer',
    name: 'Viewer',
    description: '只能查看PRD内容',
    level: 0,
    permissions: ['view']
  },
  {
    id: 'contributor',
    name: 'Contributor',
    description: '可以查看和编辑PRD内容',
    level: 1,
    permissions: ['view', 'comment', 'edit', 'create_version']
  },
  {
    id: 'reviewer',
    name: 'Reviewer',
    description: '可以进行评审',
    level: 2,
    permissions: ['view', 'comment', 'review', 'approve', 'export']
  },
  {
    id: 'approver',
    name: 'Approver',
    description: '可以进行最终审批',
    level: 3,
    permissions: ['view', 'comment', 'review', 'approve', 'reject', 'export', 'rollback_version']
  },
  {
    id: 'admin',
    name: 'Admin',
    description: '完全访问权限',
    level: 4,
    permissions: [
      'view', 'comment', 'edit', 'approve', 'reject', 'submit', 'review',
      'manage_team', 'delete', 'export', 'share', 'create_version', 'rollback_version'
    ]
  }
])

const activityLogs = ref([
  {
    id: 1,
    actor: '赵六',
    action: '添加了新成员',
    details: '张三 加入团队 (Reviewer, Approver)',
    timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
  },
  {
    id: 2,
    actor: '赵六',
    action: '修改了成员角色',
    details: '李四: Reviewer → Contributor',
    timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
  },
  {
    id: 3,
    actor: '赵六',
    action: '创建了新角色',
    details: '技术审批人',
    timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
  }
])

const allPermissions = ['view', 'comment', 'edit', 'approve', 'reject', 'review', 'manage_team', 'export']

const permissionsMatrix = computed(() =>
  roles.value.map(role => ({
    id: role.id,
    name: role.name,
    ...allPermissions.reduce((acc, perm) => {
      acc[perm] = role.permissions.includes(perm)
      return acc
    }, {} as any)
  }))
)

const activeMembersCount = computed(() =>
  members.value.filter(m => m.status === 'active').length
)

const memberForm = ref({
  userId: '',
  department: '',
  roles: []
})

const roleForm = ref({
  name: '',
  description: '',
  level: 2,
  permissions: []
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

const getRoleType = (level: number) => {
  const types = ['info', 'warning', 'danger', 'error', 'success']
  return types[Math.min(level, types.length - 1)]
}

const getMembersWithRole = (roleId: string) => {
  return members.value.filter(m => m.roles.includes(
    roles.value.find(r => r.id === roleId)?.name || ''
  ))
}

const hasPermission = (roleId: string, permission: string) => {
  const role = roles.value.find(r => r.id === roleId)
  return role?.permissions.includes(permission) || false
}

const togglePermission = (roleId: string, permission: string) => {
  const role = roles.value.find(r => r.id === roleId)
  if (role) {
    const idx = role.permissions.indexOf(permission)
    if (idx > -1) {
      role.permissions.splice(idx, 1)
    } else {
      role.permissions.push(permission)
    }
  }
}

const editMember = (memberId: number) => {
  ElMessage.info(`编辑成员 ${memberId}`)
}

const removeMember = (memberId: number) => {
  const index = members.value.findIndex(m => m.id === memberId)
  if (index > -1) {
    members.value.splice(index, 1)
    ElMessage.success('成员已移除')
  }
}

const removeRoleFromMember = (memberId: number, roleId: string) => {
  const member = members.value.find(m => m.id === memberId)
  if (member) {
    const roleName = roles.value.find(r => r.id === roleId)?.name
    const idx = member.roles.indexOf(roleName || '')
    if (idx > -1) {
      member.roles.splice(idx, 1)
      ElMessage.success('角色已移除')
    }
  }
}

const addMember = () => {
  if (!memberForm.value.userId || !memberForm.value.roles.length) {
    ElMessage.warning('请选择用户和角色')
    return
  }
  ElMessage.success('成员已添加')
  showAddMember.value = false
  memberForm.value = { userId: '', department: '', roles: [] }
}

const createRole = () => {
  if (!roleForm.value.name || !roleForm.value.permissions.length) {
    ElMessage.warning('请填写角色信息')
    return
  }
  ElMessage.success('角色已创建')
  showCreateRole.value = false
}
</script>

<style scoped>
.team-management-container {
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

.team-info-card {
  margin-bottom: 20px;
  background: white;
  border-radius: 4px;
}

.tabs-container {
  background: white;
  border-radius: 4px;
}

.member-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.info-text {
  display: flex;
  flex-direction: column;
}

.info-text .name {
  font-weight: bold;
  color: #333;
  font-size: 14px;
}

.info-text .email {
  color: #909399;
  font-size: 12px;
}

.roles-list {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.role-tag {
  margin-right: 0;
}

.roles-management {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
  gap: 20px;
  padding: 20px;
}

.role-card {
  background: white;
  border: 1px solid #ebeef5;
  padding: 15px;
  border-radius: 4px;
}

.role-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  border-bottom: 1px solid #ebeef5;
  padding-bottom: 10px;
}

.role-header h3 {
  margin: 0;
  color: #333;
}

.role-description {
  margin: 10px 0;
  font-size: 12px;
  color: #909399;
}

.permissions {
  margin-bottom: 10px;
}

.permissions .label {
  font-weight: bold;
  color: #333;
  display: block;
  margin-bottom: 5px;
}

.permission-list {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.permission-tag {
  margin-right: 0;
}

.members-with-role {
  margin-top: 10px;
}

.members-with-role .label {
  font-weight: bold;
  color: #333;
  display: block;
  margin-bottom: 5px;
}

.member-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.create-role {
  padding: 20px;
  text-align: center;
}

.permissions-matrix {
  padding: 20px;
}

.permissions-matrix h3 {
  margin-top: 0;
  margin-bottom: 20px;
  color: #333;
}
</style>
