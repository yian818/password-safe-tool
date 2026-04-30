<template>
  <div id="app">
    <!-- Toast 提示组件 -->
    <div v-if="toast.show" class="toast-container" :class="toast.type">
      <div class="toast-content">
        <span class="toast-icon">{{ getToastIcon(toast.type) }}</span>
        <span class="toast-message">{{ toast.message }}</span>
      </div>
    </div>

    <!-- 头部 -->
    <header class="header">
      <div class="container">
        <div class="header-content">
          <h1>🔐 本地密码管理器</h1>
          <div class="header-actions">
            <button class="btn btn-primary" @click="openAddModal">
              ➕ 添加密码
            </button>
          </div>
        </div>
      </div>
    </header>

    <main class="container">
      <!-- 安全提示 -->
      <div class="security-notice">
        <strong>⚠️ 安全提示：</strong> 您的密码数据仅保存在本地浏览器中，请定期备份重要数据。
        建议使用主密码保护您的数据安全。
      </div>

      <!-- 搜索和筛选区域 -->
      <div class="card">
        <div class="search-bar">
          <div class="search-input-wrapper">
            <span class="search-icon">🔍</span>
            <input
              type="text"
              v-model="searchQuery"
              placeholder="搜索网站、用户名或备注..."
              @input="handleSearchInput"
            />
            <button
              v-if="searchQuery"
              class="search-clear-btn"
              @click="clearSearch"
              type="button"
            >
              ✕
            </button>
          </div>
        </div>

        <div class="category-filter">
          <span
            class="category-tag"
            :class="{ active: selectedCategory === 'all' }"
            @click="selectCategory('all')"
          >
            全部 ({{ passwords.length }})
          </span>
          <span
            v-for="category in categories"
            :key="category"
            class="category-tag"
            :class="{ active: selectedCategory === category }"
            @click="selectCategory(category)"
          >
            {{ category }} ({{ getCategoryCount(category) }})
          </span>
        </div>
      </div>

      <!-- 密码列表统计 -->
      <div v-if="passwords.length > 0" class="card stats-card">
        <div class="stats-content">
          <span>📊 共 <strong>{{ passwords.length }}</strong> 条记录</span>
          <span v-if="filteredPasswords.length !== passwords.length">
            🔍 筛选结果：<strong>{{ filteredPasswords.length }}</strong> 条
          </span>
          <span v-if="isSearching">⏳ 搜索中...</span>
        </div>
      </div>

      <!-- 密码列表 -->
      <div v-if="filteredPasswords.length > 0">
        <div
          v-for="password in filteredPasswords"
          :key="password.id"
          class="password-item"
          :class="{ 'password-item-expanded': expandedIds.includes(password.id) }"
        >
          <div class="password-item-header" @click="toggleExpand(password.id)">
            <div class="password-item-title-wrapper">
              <span class="password-item-title">{{ safeDisplay(password.title) }}</span>
              <span class="password-item-category">{{ password.category }}</span>
            </div>
            <span class="expand-icon">
              {{ expandedIds.includes(password.id) ? '▼' : '▶' }}
            </span>
          </div>

          <transition name="expand">
            <div v-show="expandedIds.includes(password.id)" class="password-item-details">
              <div class="password-item-content">
                <div class="password-item-field">
                  <label>用户名</label>
                  <div class="password-item-field-value">
                    <input
                      type="text"
                      :value="safeDisplay(password.username)"
                      readonly
                      class="password-field-input"
                    />
                    <button
                      class="copy-btn"
                      :class="{ copied: copiedField === `${password.id}-username` }"
                      @click.stop="copyField(password.username, `${password.id}-username`, '用户名')"
                      :disabled="isCopying"
                      type="button"
                    >
                      {{ copiedField === `${password.id}-username` ? '✓ 已复制' : '复制' }}
                    </button>
                  </div>
                </div>

                <div class="password-item-field">
                  <label>密码</label>
                  <div class="password-item-field-value">
                    <input
                      :type="showPasswords.includes(password.id) ? 'text' : 'password'"
                      :value="safeDisplay(password.password)"
                      readonly
                      class="password-field-input"
                    />
                    <button
                      class="btn btn-sm btn-secondary"
                      @click.stop="togglePasswordVisibility(password.id)"
                      type="button"
                    >
                      {{ showPasswords.includes(password.id) ? '🙈 隐藏' : '👁️ 显示' }}
                    </button>
                    <button
                      class="copy-btn"
                      :class="{ copied: copiedField === `${password.id}-password` }"
                      @click.stop="copyField(password.password, `${password.id}-password`, '密码')"
                      :disabled="isCopying"
                      type="button"
                    >
                      {{ copiedField === `${password.id}-password` ? '✓ 已复制' : '复制' }}
                    </button>
                  </div>
                </div>

                <div v-if="password.notes" class="password-item-field">
                  <label>备注</label>
                  <div class="password-item-field-value">
                    <input
                      type="text"
                      :value="safeDisplay(password.notes)"
                      readonly
                      class="password-field-input"
                    />
                    <button
                      v-if="password.notes"
                      class="copy-btn copy-btn-sm"
                      :class="{ copied: copiedField === `${password.id}-notes` }"
                      @click.stop="copyField(password.notes, `${password.id}-notes`, '备注')"
                      :disabled="isCopying"
                      type="button"
                    >
                      {{ copiedField === `${password.id}-notes` ? '✓' : '复制' }}
                    </button>
                  </div>
                </div>
              </div>

              <div class="password-item-meta">
                <span class="meta-item">📅 创建时间: {{ formatDate(password.createdAt) }}</span>
                <span v-if="password.updatedAt !== password.createdAt" class="meta-item">
                  ✏️ 更新时间: {{ formatDate(password.updatedAt) }}
                </span>
              </div>

              <div class="password-item-actions">
                <button class="btn btn-sm btn-secondary" @click.stop="openEditModal(password)">
                  ✏️ 编辑
                </button>
                <button class="btn btn-sm btn-danger" @click.stop="confirmDelete(password)">
                  🗑️ 删除
                </button>
              </div>
            </div>
          </transition>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-else class="card empty-state">
        <div class="empty-state-icon">🔒</div>
        <h3 v-if="searchQuery.trim() || selectedCategory !== 'all'">未找到匹配的密码记录</h3>
        <h3 v-else>暂无密码记录</h3>
        <p v-if="searchQuery.trim() || selectedCategory !== 'all'">请尝试调整搜索条件或筛选分类</p>
        <p v-else>点击上方"添加密码"按钮开始管理您的密码</p>
      </div>
    </main>

    <!-- 添加/编辑密码模态框 -->
    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>{{ editingPassword ? '编辑密码' : '添加新密码' }}</h3>
          <button class="close-btn" @click="closeModal" type="button">&times;</button>
        </div>

        <form @submit.prevent="handleSavePassword">
          <div class="form-group">
            <label for="title">网站/应用名称 <span class="required">*</span></label>
            <input
              id="title"
              v-model="formData.title"
              type="text"
              placeholder="例如：GitHub、微信、邮箱..."
              required
              maxlength="100"
              :class="{ 'input-error': formErrors.title }"
            />
            <p v-if="formErrors.title" class="error-message">{{ formErrors.title }}</p>
          </div>

          <div class="form-group">
            <label for="username">用户名/邮箱 <span class="required">*</span></label>
            <input
              id="username"
              v-model="formData.username"
              type="text"
              placeholder="输入用户名或邮箱地址"
              required
              maxlength="200"
              :class="{ 'input-error': formErrors.username }"
            />
            <p v-if="formErrors.username" class="error-message">{{ formErrors.username }}</p>
          </div>

          <div class="form-group">
            <label for="password">密码 <span class="required">*</span></label>
            <div class="password-input-group">
              <input
                id="password"
                v-model="formData.password"
                :type="showFormPassword ? 'text' : 'password'"
                placeholder="输入密码"
                required
                maxlength="500"
                :class="{ 'input-error': formErrors.password }"
              />
              <button
                type="button"
                class="btn btn-sm btn-secondary"
                @click="showFormPassword = !showFormPassword"
              >
                {{ showFormPassword ? '🙈' : '👁️' }}
              </button>
              <button
                type="button"
                class="btn btn-sm btn-primary"
                @click="generatePassword"
                title="生成随机密码"
              >
                🔄 生成
              </button>
            </div>
            <p v-if="formErrors.password" class="error-message">{{ formErrors.password }}</p>
            <div v-if="formData.password" class="password-strength">
              <span class="strength-label">密码强度:</span>
              <div class="strength-bars">
                <span
                  v-for="i in 4"
                  :key="i"
                  class="strength-bar"
                  :class="getStrengthClass(i)"
                ></span>
              </div>
              <span class="strength-text">{{ passwordStrengthText }}</span>
            </div>
          </div>

          <div class="form-group">
            <label for="category">分类</label>
            <select id="category" v-model="formData.category">
              <option v-for="category in categories" :key="category" :value="category">
                {{ category }}
              </option>
            </select>
          </div>

          <div class="form-group">
            <label for="notes">备注</label>
            <textarea
              id="notes"
              v-model="formData.notes"
              placeholder="添加备注信息（可选）"
              rows="3"
              maxlength="1000"
            ></textarea>
            <p class="char-count">{{ formData.notes?.length || 0 }}/1000</p>
          </div>

          <!-- 重复检查警告 -->
          <div v-if="duplicateWarning" class="warning-box">
            <span class="warning-icon">⚠️</span>
            <span class="warning-text">{{ duplicateWarning }}</span>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" @click="closeModal">
              取消
            </button>
            <button type="submit" class="btn btn-primary" :disabled="isSaving || hasDuplicate">
              {{ isSaving ? '保存中...' : (editingPassword ? '保存修改' : '添加密码') }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- 删除确认模态框（增强版） -->
    <div v-if="showDeleteModal" class="modal-overlay" @click.self="closeDeleteModal">
      <div class="modal-content modal-content-danger">
        <div class="modal-header modal-header-danger">
          <h3>⚠️ 确认删除</h3>
          <button class="close-btn" @click="closeDeleteModal" type="button">&times;</button>
        </div>

        <div class="delete-warning-section">
          <div class="delete-icon">🗑️</div>
          <div class="delete-warning-text">
            <p>您即将删除 <strong class="delete-title">{{ safeDisplay(passwordToDelete?.title) }}</strong> 的密码记录。</p>
            <p class="delete-subtitle">此操作 <strong>不可撤销</strong>！</p>
          </div>
        </div>

        <div class="form-group">
          <label for="deleteConfirm">请输入 <strong>"确认删除"</strong> 以继续：</label>
          <input
            id="deleteConfirm"
            v-model="deleteConfirmInput"
            type="text"
            placeholder="请输入：确认删除"
            :class="{ 'input-error': deleteConfirmError }"
            @input="deleteConfirmError = false"
          />
          <p v-if="deleteConfirmError" class="error-message">{{ deleteConfirmError }}</p>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" @click="closeDeleteModal">
            取消
          </button>
          <button
            type="button"
            class="btn btn-danger"
            @click="handleDeletePassword"
            :disabled="isDeleting || deleteConfirmInput !== '确认删除'"
          >
            {{ isDeleting ? '删除中...' : '确认删除' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 数据备份/恢复模态框 -->
    <div v-if="showBackupModal" class="modal-overlay" @click.self="closeBackupModal">
      <div class="modal-content modal-content-large">
        <div class="modal-header">
          <h3>数据备份与恢复</h3>
          <button class="close-btn" @click="closeBackupModal" type="button">&times;</button>
        </div>

        <div class="backup-section">
          <h4>📤 导出数据</h4>
          <p>将所有密码数据导出为加密文件进行备份</p>
          <div class="backup-actions">
            <button class="btn btn-primary" @click="exportData" :disabled="isExporting">
              {{ isExporting ? '导出中...' : '导出数据' }}
            </button>
            <span class="backup-hint">建议定期备份以防止数据丢失</span>
          </div>
        </div>

        <div class="backup-section">
          <h4>📥 导入数据</h4>
          <p>从之前导出的备份文件恢复密码数据</p>
          <div class="backup-actions">
            <input
              type="file"
              ref="importFileInput"
              @change="handleImportFile"
              accept=".json,.txt"
              style="display: none"
            />
            <button class="btn btn-secondary" @click="triggerImport">
              选择文件
            </button>
          </div>
          <p v-if="importStatus.message" class="import-status" :class="importStatus.type">
            {{ importStatus.message }}
          </p>
        </div>

        <div class="backup-section backup-section-warning">
          <h4>⚠️ 安全提示</h4>
          <ul class="warning-list">
            <li>导出的文件包含您的所有密码，请妥善保管</li>
            <li>不要在不安全的环境中打开备份文件</li>
            <li>导入数据将覆盖现有所有密码记录</li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { encrypt, decrypt, isValidEncryptedData, generateRandomPassword } from './utils/encryption'
import { saveToStorage, loadFromStorage, isStorageAvailable, getStorageUsage } from './utils/storage'
import { copyToClipboard } from './utils/clipboard'

export default {
  name: 'App',
  setup() {
    // 数据状态
    const passwords = ref([])
    const searchQuery = ref('')
    const selectedCategory = ref('all')
    const showPasswords = ref([])
    const expandedIds = ref([])
    const copiedField = ref(null)
    const isCopying = ref(false)
    const isSaving = ref(false)
    const isDeleting = ref(false)
    const isExporting = ref(false)
    const isSearching = ref(false)
    
    // 模态框状态
    const showModal = ref(false)
    const showDeleteModal = ref(false)
    const showBackupModal = ref(false)
    const editingPassword = ref(null)
    const passwordToDelete = ref(null)
    const showFormPassword = ref(false)
    
    // 表单数据和验证
    const formData = ref({
      title: '',
      username: '',
      password: '',
      category: '其他',
      notes: ''
    })
    
    const formErrors = ref({
      title: '',
      username: '',
      password: ''
    })

    // 删除确认
    const deleteConfirmInput = ref('')
    const deleteConfirmError = ref('')

    // 重复检查
    const duplicateWarning = ref('')
    const hasDuplicate = ref(false)

    // 分类列表
    const categories = ref([
      '社交', '工作', '娱乐', '金融', '购物', '学习', '其他'
    ])

    // Toast 提示
    const toast = ref({
      show: false,
      message: '',
      type: 'info'
    })

    // 导入状态
    const importStatus = ref({
      message: '',
      type: ''
    })

    // 文件输入引用
    const importFileInput = ref(null)

    // 搜索防抖定时器
    let searchDebounceTimer = null
    let toastTimer = null

    /**
     * 显示 Toast 提示
     */
    const showToast = (message, type = 'info', duration = 3000) => {
      if (toastTimer) {
        clearTimeout(toastTimer)
        toastTimer = null
      }

      toast.value = {
        show: true,
        message,
        type
      }

      toastTimer = setTimeout(() => {
        toast.value.show = false
      }, duration)
    }

    /**
     * 获取 Toast 图标
     */
    const getToastIcon = (type) => {
      const icons = {
        success: '✓',
        error: '✕',
        warning: '⚠',
        info: 'ℹ'
      }
      return icons[type] || icons.info
    }

    /**
     * 安全显示值
     */
    const safeDisplay = (value) => {
      if (value === null || value === undefined) {
        return ''
      }
      return String(value)
    }

    /**
     * 格式化日期
     */
    const formatDate = (dateString) => {
      try {
        if (!dateString) return '未知'
        const date = new Date(dateString)
        if (isNaN(date.getTime())) return '无效日期'
        
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const day = String(date.getDate()).padStart(2, '0')
        const hours = String(date.getHours()).padStart(2, '0')
        const minutes = String(date.getMinutes()).padStart(2, '0')
        
        return `${year}-${month}-${day} ${hours}:${minutes}`
      } catch (error) {
        console.error('日期格式化失败:', error)
        return '日期错误'
      }
    }

    /**
     * 获取分类数量
     */
    const getCategoryCount = (category) => {
      try {
        return passwords.value.filter(p => p.category === category).length
      } catch (error) {
        return 0
      }
    }

    /**
     * 切换展开状态
     */
    const toggleExpand = (id) => {
      try {
        const index = expandedIds.value.indexOf(id)
        if (index !== -1) {
          expandedIds.value.splice(index, 1)
        } else {
          expandedIds.value.push(id)
        }
      } catch (error) {
        console.error('切换展开状态失败:', error)
      }
    }

    /**
     * 验证密码数据
     */
    const validatePasswordData = (data) => {
      const errors = {
        title: '',
        username: '',
        password: ''
      }
      let isValid = true
      
      if (!data.title || data.title.trim() === '') {
        errors.title = '网站/应用名称不能为空'
        isValid = false
      } else if (data.title.length > 100) {
        errors.title = '网站/应用名称不能超过100个字符'
        isValid = false
      }
      
      if (!data.username || data.username.trim() === '') {
        errors.username = '用户名/邮箱不能为空'
        isValid = false
      } else if (data.username.length > 200) {
        errors.username = '用户名/邮箱不能超过200个字符'
        isValid = false
      }
      
      if (!data.password || data.password.trim() === '') {
        errors.password = '密码不能为空'
        isValid = false
      } else if (data.password.length > 500) {
        errors.password = '密码不能超过500个字符'
        isValid = false
      }
      
      formErrors.value = errors
      return isValid
    }

    /**
     * 检查重复记录
     */
    const checkDuplicate = () => {
      try {
        const title = formData.value.title?.trim()
        const username = formData.value.username?.trim()
        
        if (!title || !username) {
          duplicateWarning.value = ''
          hasDuplicate.value = false
          return
        }

        const existingIndex = passwords.value.findIndex(p => {
          if (editingPassword.value && p.id === editingPassword.value.id) {
            return false
          }
          return (
            p.title?.trim().toLowerCase() === title.toLowerCase() &&
            p.username?.trim().toLowerCase() === username.toLowerCase()
          )
        })

        if (existingIndex !== -1) {
          duplicateWarning.value = `已存在相同的记录（${title} - ${username}）`
          hasDuplicate.value = true
        } else {
          duplicateWarning.value = ''
          hasDuplicate.value = false
        }
      } catch (error) {
        console.error('检查重复记录失败:', error)
        duplicateWarning.value = ''
        hasDuplicate.value = false
      }
    }

    /**
     * 密码强度计算
     */
    const passwordStrength = computed(() => {
      const password = formData.value.password || ''
      let score = 0
      
      if (password.length >= 8) score += 1
      if (password.length >= 12) score += 1
      if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1
      if (/\d/.test(password)) score += 1
      if (/[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(password)) score += 1
      
      if (score <= 2) return 1
      if (score <= 3) return 2
      if (score <= 4) return 3
      return 4
    })

    const passwordStrengthText = computed(() => {
      const strength = passwordStrength.value
      const texts = ['', '弱', '一般', '良好', '强']
      return texts[strength] || ''
    })

    const getStrengthClass = (index) => {
      const strength = passwordStrength.value
      if (index <= strength) {
        if (strength <= 1) return 'weak'
        if (strength <= 2) return 'medium'
        if (strength <= 3) return 'good'
        return 'strong'
      }
      return 'empty'
    }

    /**
     * 从本地存储加载密码
     */
    const loadPasswords = async () => {
      try {
        if (!isStorageAvailable()) {
          showToast('浏览器不支持本地存储，数据将无法持久化', 'warning')
          passwords.value = []
          return
        }

        const storedData = loadFromStorage('passwords')
        
        if (storedData === null || storedData === undefined) {
          console.log('没有找到存储的密码数据')
          passwords.value = []
          return
        }

        if (!isValidEncryptedData(storedData)) {
          console.warn('存储的数据格式无效，尝试直接解析')
          try {
            const parsedData = typeof storedData === 'string' ? JSON.parse(storedData) : storedData
            if (Array.isArray(parsedData)) {
              passwords.value = parsedData
              showToast('检测到旧版数据格式，建议重新保存以使用新加密', 'warning')
              return
            }
          } catch (e) {
            console.error('解析旧版数据失败:', e)
          }
          showToast('存储的数据格式无效，已重置为空', 'error')
          passwords.value = []
          return
        }

        try {
          const decryptedData = await decrypt(storedData)
          
          if (!decryptedData || decryptedData.trim() === '') {
            console.warn('解密后的数据为空')
            passwords.value = []
            return
          }

          const parsedData = JSON.parse(decryptedData)
          
          if (!Array.isArray(parsedData)) {
            console.error('解析的数据不是数组')
            showToast('数据格式错误，已重置为空', 'error')
            passwords.value = []
            return
          }

          passwords.value = parsedData.map(item => ({
            id: item.id || Date.now().toString(),
            title: safeDisplay(item.title),
            username: safeDisplay(item.username),
            password: safeDisplay(item.password),
            category: categories.value.includes(item.category) ? item.category : '其他',
            notes: safeDisplay(item.notes),
            createdAt: item.createdAt || new Date().toISOString(),
            updatedAt: item.updatedAt || item.createdAt || new Date().toISOString()
          }))

          console.log(`成功加载 ${passwords.value.length} 条密码记录`)
          
          const usage = getStorageUsage()
          if (usage) {
            console.log(`存储使用情况: ${usage.totalKB} KB`)
          }

        } catch (error) {
          console.error('解密或解析数据失败:', error)
          showToast(`数据加载失败: ${error.message}`, 'error')
          passwords.value = []
        }

      } catch (error) {
        console.error('加载密码数据时发生未知错误:', error)
        showToast('加载数据时发生未知错误', 'error')
        passwords.value = []
      }
    }

    /**
     * 保存密码到本地存储
     */
    const savePasswords = async () => {
      try {
        if (!isStorageAvailable()) {
          showToast('浏览器不支持本地存储，数据无法保存', 'error')
          return false
        }

        const jsonString = JSON.stringify(passwords.value)
        
        try {
          const encryptedData = await encrypt(jsonString)
          
          if (!encryptedData || encryptedData.trim() === '') {
            throw new Error('加密结果为空')
          }

          const saveResult = saveToStorage('passwords', encryptedData)
          
          if (!saveResult) {
            throw new Error('保存到本地存储失败')
          }

          console.log(`成功保存 ${passwords.value.length} 条密码记录`)
          return true

        } catch (error) {
          console.error('加密或保存数据失败:', error)
          showToast(`保存失败: ${error.message}`, 'error')
          return false
        }

      } catch (error) {
        console.error('保存密码数据时发生未知错误:', error)
        showToast('保存数据时发生未知错误', 'error')
        return false
      }
    }

    /**
     * 过滤后的密码列表（优化版）
     */
    const filteredPasswords = computed(() => {
      try {
        let result = passwords.value

        if (!Array.isArray(result)) {
          console.warn('passwords.value 不是数组，重置为空')
          return []
        }

        if (selectedCategory.value && selectedCategory.value !== 'all') {
          result = result.filter(p => p.category === selectedCategory.value)
        }

        if (searchQuery.value && searchQuery.value.trim()) {
          const query = searchQuery.value.toLowerCase().trim()
          result = result.filter(p => {
            try {
              const title = safeDisplay(p.title).toLowerCase()
              const username = safeDisplay(p.username).toLowerCase()
              const notes = safeDisplay(p.notes).toLowerCase()
              
              return title.includes(query) || username.includes(query) || notes.includes(query)
            } catch (error) {
              console.error('搜索过滤时发生错误:', error)
              return false
            }
          })
        }

        return result.slice().sort((a, b) => {
          try {
            const dateA = new Date(a.createdAt || 0).getTime()
            const dateB = new Date(b.createdAt || 0).getTime()
            return dateB - dateA
          } catch (error) {
            return 0
          }
        })

      } catch (error) {
        console.error('过滤密码列表时发生错误:', error)
        return []
      }
    })

    /**
     * 处理搜索输入（带防抖）
     */
    const handleSearchInput = () => {
      isSearching.value = true
      
      if (searchDebounceTimer) {
        clearTimeout(searchDebounceTimer)
      }

      searchDebounceTimer = setTimeout(() => {
        isSearching.value = false
      }, 300)
    }

    /**
     * 清除搜索
     */
    const clearSearch = () => {
      searchQuery.value = ''
      isSearching.value = false
    }

    /**
     * 选择分类
     */
    const selectCategory = (category) => {
      selectedCategory.value = category
    }

    /**
     * 打开添加密码模态框
     */
    const openAddModal = () => {
      editingPassword.value = null
      formData.value = {
        title: '',
        username: '',
        password: '',
        category: '其他',
        notes: ''
      }
      formErrors.value = { title: '', username: '', password: '' }
      duplicateWarning.value = ''
      hasDuplicate.value = false
      showFormPassword.value = false
      showModal.value = true
    }

    /**
     * 打开编辑密码模态框
     */
    const openEditModal = (password) => {
      if (!password) {
        showToast('无效的密码记录', 'error')
        return
      }
      
      editingPassword.value = { ...password }
      formData.value = {
        title: safeDisplay(password.title),
        username: safeDisplay(password.username),
        password: safeDisplay(password.password),
        category: password.category || '其他',
        notes: safeDisplay(password.notes)
      }
      formErrors.value = { title: '', username: '', password: '' }
      duplicateWarning.value = ''
      hasDuplicate.value = false
      showFormPassword.value = false
      showModal.value = true
    }

    /**
     * 关闭模态框
     */
    const closeModal = () => {
      showModal.value = false
      editingPassword.value = null
      formData.value = {
        title: '',
        username: '',
        password: '',
        category: '其他',
        notes: ''
      }
      formErrors.value = { title: '', username: '', password: '' }
      duplicateWarning.value = ''
      hasDuplicate.value = false
      showFormPassword.value = false
    }

    /**
     * 处理保存密码
     */
    const handleSavePassword = async () => {
      if (isSaving.value) return
      
      isSaving.value = true
      
      try {
        if (!validatePasswordData(formData.value)) {
          return
        }

        checkDuplicate()
        if (hasDuplicate.value) {
          showToast(duplicateWarning.value, 'warning')
          return
        }

        if (editingPassword.value) {
          const index = passwords.value.findIndex(p => p.id === editingPassword.value.id)
          if (index !== -1) {
            passwords.value[index] = {
              ...editingPassword.value,
              ...formData.value,
              updatedAt: new Date().toISOString()
            }
          } else {
            showToast('未找到要编辑的密码记录', 'error')
            return
          }
        } else {
          const newPassword = {
            id: Date.now().toString(),
            ...formData.value,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }
          passwords.value.push(newPassword)
        }

        const saveResult = await savePasswords()
        
        if (saveResult) {
          showToast(editingPassword.value ? '密码已更新' : '密码已添加', 'success')
          closeModal()
        }

      } catch (error) {
        console.error('保存密码时发生错误:', error)
        showToast(`保存失败: ${error.message}`, 'error')
      } finally {
        isSaving.value = false
      }
    }

    /**
     * 生成随机密码
     */
    const generatePassword = () => {
      try {
        const newPassword = generateRandomPassword(16, {
          includeUppercase: true,
          includeLowercase: true,
          includeNumbers: true,
          includeSymbols: true
        })
        formData.value.password = newPassword
        showFormPassword.value = true
        showToast('已生成随机密码', 'success')
      } catch (error) {
        console.error('生成随机密码失败:', error)
        showToast('生成密码失败', 'error')
      }
    }

    /**
     * 确认删除
     */
    const confirmDelete = (password) => {
      if (!password) {
        showToast('无效的密码记录', 'error')
        return
      }
      passwordToDelete.value = password
      deleteConfirmInput.value = ''
      deleteConfirmError.value = false
      showDeleteModal.value = true
    }

    /**
     * 关闭删除确认模态框
     */
    const closeDeleteModal = () => {
      showDeleteModal.value = false
      passwordToDelete.value = null
      deleteConfirmInput.value = ''
      deleteConfirmError.value = false
    }

    /**
     * 处理删除密码
     */
    const handleDeletePassword = async () => {
      if (isDeleting.value) return
      
      if (deleteConfirmInput.value !== '确认删除') {
        deleteConfirmError.value = '请输入"确认删除"以继续'
        return
      }
      
      isDeleting.value = true
      
      try {
        if (!passwordToDelete.value) {
          showToast('请选择要删除的密码记录', 'warning')
          return
        }

        const index = passwords.value.findIndex(p => p.id === passwordToDelete.value.id)
        if (index === -1) {
          showToast('未找到要删除的密码记录', 'error')
          return
        }

        passwords.value.splice(index, 1)

        const saveResult = await savePasswords()
        
        if (saveResult) {
          showToast('密码已删除', 'success')
          closeDeleteModal()
        }

      } catch (error) {
        console.error('删除密码时发生错误:', error)
        showToast(`删除失败: ${error.message}`, 'error')
      } finally {
        isDeleting.value = false
      }
    }

    /**
     * 切换密码可见性
     */
    const togglePasswordVisibility = (id) => {
      try {
        const index = showPasswords.value.indexOf(id)
        if (index !== -1) {
          showPasswords.value.splice(index, 1)
        } else {
          showPasswords.value.push(id)
        }
      } catch (error) {
        console.error('切换密码可见性失败:', error)
        showToast('操作失败', 'error')
      }
    }

    /**
     * 复制字段到剪贴板
     */
    const copyField = async (text, fieldId, fieldName) => {
      if (isCopying.value) return
      
      isCopying.value = true
      
      try {
        const textToCopy = safeDisplay(text)
        
        if (!textToCopy) {
          showToast(`${fieldName}为空，无法复制`, 'warning')
          return
        }

        const result = await copyToClipboard(textToCopy)
        
        if (result.success) {
          copiedField.value = fieldId
          showToast(`${fieldName}已复制到剪贴板`, 'success')
          
          setTimeout(() => {
            if (copiedField.value === fieldId) {
              copiedField.value = null
            }
          }, 2000)
        } else {
          showToast(`复制失败: ${result.error?.message || '未知错误'}`, 'error')
        }

      } catch (error) {
        console.error('复制到剪贴板失败:', error)
        showToast(`复制失败: ${error.message}`, 'error')
      } finally {
        isCopying.value = false
      }
    }

    /**
     * 导出数据
     */
    const exportData = async () => {
      if (isExporting.value) return
      
      isExporting.value = true
      
      try {
        if (passwords.value.length === 0) {
          showToast('没有数据可导出', 'warning')
          return
        }

        const exportDataObj = {
          version: '1.0',
          exportDate: new Date().toISOString(),
          count: passwords.value.length,
          data: passwords.value
        }

        const jsonString = JSON.stringify(exportDataObj, null, 2)
        
        const blob = new Blob([jsonString], { type: 'application/json' })
        
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `password_backup_${new Date().toISOString().split('T')[0]}.json`
        
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        
        URL.revokeObjectURL(url)

        showToast(`已导出 ${passwords.value.length} 条记录`, 'success')

      } catch (error) {
        console.error('导出数据失败:', error)
        showToast(`导出失败: ${error.message}`, 'error')
      } finally {
        isExporting.value = false
      }
    }

    /**
     * 触发导入文件选择
     */
    const triggerImport = () => {
      if (importFileInput.value) {
        importFileInput.value.click()
      }
    }

    /**
     * 处理导入文件
     */
    const handleImportFile = async (event) => {
      const file = event.target.files?.[0]
      
      if (!file) {
        return
      }

      try {
        importStatus.value = {
          message: '正在读取文件...',
          type: 'info'
        }

        const text = await new Promise((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = (e) => resolve(e.target.result)
          reader.onerror = (e) => reject(e.target.error)
          reader.readAsText(file)
        })

        let parsedData
        try {
          parsedData = JSON.parse(text)
        } catch (error) {
          throw new Error('文件格式错误，不是有效的JSON文件')
        }

        if (!parsedData.data || !Array.isArray(parsedData.data)) {
          throw new Error('文件数据格式无效')
        }

        const confirmImport = window.confirm(
          `即将导入 ${parsedData.data.length} 条记录，这将覆盖现有数据。是否继续？`
        )

        if (!confirmImport) {
          importStatus.value = {
            message: '已取消导入',
            type: 'warning'
          }
          return
        }

        passwords.value = parsedData.data.map(item => ({
          id: item.id || Date.now().toString(),
          title: safeDisplay(item.title),
          username: safeDisplay(item.username),
          password: safeDisplay(item.password),
          category: categories.value.includes(item.category) ? item.category : '其他',
          notes: safeDisplay(item.notes),
          createdAt: item.createdAt || new Date().toISOString(),
          updatedAt: item.updatedAt || item.createdAt || new Date().toISOString()
        }))

        const saveResult = await savePasswords()

        if (saveResult) {
          importStatus.value = {
            message: `成功导入 ${passwords.value.length} 条记录`,
            type: 'success'
          }
          showToast(`成功导入 ${passwords.value.length} 条记录`, 'success')
        } else {
          importStatus.value = {
            message: '导入数据保存失败',
            type: 'error'
          }
        }

      } catch (error) {
        console.error('导入数据失败:', error)
        importStatus.value = {
          message: `导入失败: ${error.message}`,
          type: 'error'
        }
        showToast(`导入失败: ${error.message}`, 'error')
      } finally {
        if (event.target) {
          event.target.value = ''
        }
      }
    }

    /**
     * 打开备份模态框
     */
    const openBackupModal = () => {
      importStatus.value = { message: '', type: '' }
      showBackupModal.value = true
    }

    /**
     * 关闭备份模态框
     */
    const closeBackupModal = () => {
      showBackupModal.value = false
      importStatus.value = { message: '', type: '' }
    }

    // 监听表单变化，检查重复
    watch([() => formData.value.title, () => formData.value.username], () => {
      if (showModal.value) {
        checkDuplicate()
      }
    })

    // 组件挂载时加载数据
    onMounted(() => {
      loadPasswords()
      
      if (typeof navigator !== 'undefined' && !navigator.clipboard) {
        console.warn('浏览器不支持 Clipboard API，将使用降级方案')
      }
    })

    return {
      passwords,
      searchQuery,
      selectedCategory,
      showPasswords,
      expandedIds,
      copiedField,
      isCopying,
      isSaving,
      isDeleting,
      isExporting,
      isSearching,
      
      showModal,
      showDeleteModal,
      showBackupModal,
      editingPassword,
      passwordToDelete,
      showFormPassword,
      
      formData,
      formErrors,
      categories,
      
      deleteConfirmInput,
      deleteConfirmError,
      
      duplicateWarning,
      hasDuplicate,
      
      toast,
      
      importStatus,
      importFileInput,
      
      filteredPasswords,
      passwordStrength,
      passwordStrengthText,
      
      showToast,
      getToastIcon,
      safeDisplay,
      formatDate,
      getCategoryCount,
      toggleExpand,
      validatePasswordData,
      checkDuplicate,
      getStrengthClass,
      loadPasswords,
      savePasswords,
      handleSearchInput,
      clearSearch,
      selectCategory,
      openAddModal,
      openEditModal,
      closeModal,
      handleSavePassword,
      generatePassword,
      confirmDelete,
      closeDeleteModal,
      handleDeletePassword,
      togglePasswordVisibility,
      copyField,
      exportData,
      triggerImport,
      handleImportFile,
      openBackupModal,
      closeBackupModal
    }
  }
}
</script>

<style scoped>
/* 展开过渡动画 */
.expand-enter-active,
.expand-leave-active {
  transition: max-height 0.3s ease, opacity 0.3s ease;
  overflow: hidden;
}

.expand-enter-from,
.expand-leave-to {
  max-height: 0;
  opacity: 0;
}

.expand-enter-to,
.expand-leave-from {
  max-height: 500px;
  opacity: 1;
}
</style>
