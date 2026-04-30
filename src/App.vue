<template>
  <div id="app">
    <!-- 头部 -->
    <header class="header">
      <div class="container">
        <div class="header-content">
          <h1>🔐 本地密码管理器</h1>
          <button class="btn btn-primary" @click="openAddModal">
            ➕ 添加密码
          </button>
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
          <input
            type="text"
            v-model="searchQuery"
            placeholder="🔍 搜索网站、用户名或备注..."
          />
        </div>

        <div class="category-filter">
          <span
            class="category-tag"
            :class="{ active: selectedCategory === 'all' }"
            @click="selectedCategory = 'all'"
          >
            全部
          </span>
          <span
            v-for="category in categories"
            :key="category"
            class="category-tag"
            :class="{ active: selectedCategory === category }"
            @click="selectedCategory = category"
          >
            {{ category }}
          </span>
        </div>
      </div>

      <!-- 密码列表 -->
      <div v-if="filteredPasswords.length > 0">
        <div
          v-for="password in filteredPasswords"
          :key="password.id"
          class="password-item"
        >
          <div class="password-item-header">
            <span class="password-item-title">{{ password.title }}</span>
            <span class="password-item-category">{{ password.category }}</span>
          </div>

          <div class="password-item-content">
            <div class="password-item-field">
              <label>用户名</label>
              <div class="password-item-field-value">
                <input
                  type="text"
                  :value="password.username"
                  readonly
                />
                <button
                  class="copy-btn"
                  :class="{ copied: copiedField === `${password.id}-username` }"
                  @click="copyToClipboard(password.username, `${password.id}-username`)"
                >
                  复制
                </button>
              </div>
            </div>

            <div class="password-item-field">
              <label>密码</label>
              <div class="password-item-field-value">
                <input
                  :type="showPasswords.includes(password.id) ? 'text' : 'password'"
                  :value="password.password"
                  readonly
                />
                <button
                  class="btn btn-sm btn-secondary"
                  @click="togglePasswordVisibility(password.id)"
                >
                  {{ showPasswords.includes(password.id) ? '隐藏' : '显示' }}
                </button>
                <button
                  class="copy-btn"
                  :class="{ copied: copiedField === `${password.id}-password` }"
                  @click="copyToClipboard(password.password, `${password.id}-password`)"
                >
                  复制
                </button>
              </div>
            </div>

            <div v-if="password.notes" class="password-item-field">
              <label>备注</label>
              <div class="password-item-field-value">
                <input
                  type="text"
                  :value="password.notes"
                  readonly
                />
              </div>
            </div>
          </div>

          <div class="password-item-actions">
            <button class="btn btn-sm btn-danger" @click="confirmDelete(password)">
              🗑️ 删除
            </button>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-else class="card empty-state">
        <div class="empty-state-icon">🔒</div>
        <h3>暂无密码记录</h3>
        <p>点击上方"添加密码"按钮开始管理您的密码</p>
      </div>
    </main>

    <!-- 添加/编辑密码模态框 -->
    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>{{ editingPassword ? '编辑密码' : '添加新密码' }}</h3>
          <button class="close-btn" @click="closeModal">&times;</button>
        </div>

        <form @submit.prevent="savePassword">
          <div class="form-group">
            <label for="title">网站/应用名称 *</label>
            <input
              id="title"
              v-model="formData.title"
              type="text"
              placeholder="例如：GitHub、微信、邮箱..."
              required
            />
          </div>

          <div class="form-group">
            <label for="username">用户名/邮箱 *</label>
            <input
              id="username"
              v-model="formData.username"
              type="text"
              placeholder="输入用户名或邮箱地址"
              required
            />
          </div>

          <div class="form-group">
            <label for="password">密码 *</label>
            <input
              id="password"
              v-model="formData.password"
              type="password"
              placeholder="输入密码"
              required
            />
          </div>

          <div class="form-group">
            <label for="category">分类</label>
            <select id="category" v-model="formData.category">
              <option value="社交">社交</option>
              <option value="工作">工作</option>
              <option value="娱乐">娱乐</option>
              <option value="金融">金融</option>
              <option value="购物">购物</option>
              <option value="学习">学习</option>
              <option value="其他">其他</option>
            </select>
          </div>

          <div class="form-group">
            <label for="notes">备注</label>
            <textarea
              id="notes"
              v-model="formData.notes"
              placeholder="添加备注信息（可选）"
              rows="3"
            ></textarea>
          </div>

          <div style="display: flex; gap: 10px; justify-content: flex-end">
            <button type="button" class="btn btn-secondary" @click="closeModal">
              取消
            </button>
            <button type="submit" class="btn btn-primary">
              {{ editingPassword ? '保存修改' : '添加密码' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- 删除确认模态框 -->
    <div v-if="showDeleteModal" class="modal-overlay" @click.self="closeDeleteModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>确认删除</h3>
          <button class="close-btn" @click="closeDeleteModal">&times;</button>
        </div>

        <p>确定要删除 <strong>{{ passwordToDelete?.title }}</strong> 的密码记录吗？</p>
        <p style="color: #dc3545; margin-top: 10px;">此操作不可撤销！</p>

        <div style="display: flex; gap: 10px; justify-content: flex-end; margin-top: 20px;">
          <button class="btn btn-secondary" @click="closeDeleteModal">
            取消
          </button>
          <button class="btn btn-danger" @click="deletePassword">
            确认删除
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue'
import { encrypt, decrypt } from './utils/encryption'
import { saveToStorage, loadFromStorage } from './utils/storage'

export default {
  name: 'App',
  setup() {
    const passwords = ref([])
    const searchQuery = ref('')
    const selectedCategory = ref('all')
    const showModal = ref(false)
    const showDeleteModal = ref(false)
    const editingPassword = ref(null)
    const passwordToDelete = ref(null)
    const showPasswords = ref([])
    const copiedField = ref(null)
    
    const formData = ref({
      title: '',
      username: '',
      password: '',
      category: '其他',
      notes: ''
    })

    const categories = ref([
      '社交', '工作', '娱乐', '金融', '购物', '学习', '其他'
    ])

    // 从本地存储加载密码
    const loadPasswords = () => {
      const storedData = loadFromStorage('passwords')
      if (storedData) {
        try {
          const decryptedData = decrypt(storedData)
          passwords.value = JSON.parse(decryptedData)
        } catch (error) {
          console.error('解密数据失败:', error)
          passwords.value = []
        }
      }
    }

    // 保存密码到本地存储
    const savePasswords = () => {
      const encryptedData = encrypt(JSON.stringify(passwords.value))
      saveToStorage('passwords', encryptedData)
    }

    // 过滤后的密码列表
    const filteredPasswords = computed(() => {
      let result = passwords.value

      // 按分类筛选
      if (selectedCategory.value !== 'all') {
        result = result.filter(p => p.category === selectedCategory.value)
      }

      // 按搜索关键词筛选
      if (searchQuery.value.trim()) {
        const query = searchQuery.value.toLowerCase().trim()
        result = result.filter(p => {
          return (
            p.title.toLowerCase().includes(query) ||
            p.username.toLowerCase().includes(query) ||
            (p.notes && p.notes.toLowerCase().includes(query))
          )
        })
      }

      return result.sort((a, b) => {
        return new Date(b.createdAt) - new Date(a.createdAt)
      })
    })

    // 打开添加密码模态框
    const openAddModal = () => {
      editingPassword.value = null
      formData.value = {
        title: '',
        username: '',
        password: '',
        category: '其他',
        notes: ''
      }
      showModal.value = true
    }

    // 关闭模态框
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
    }

    // 保存密码
    const savePassword = () => {
      if (editingPassword.value) {
        // 编辑现有密码
        const index = passwords.value.findIndex(p => p.id === editingPassword.value.id)
        if (index !== -1) {
          passwords.value[index] = {
            ...editingPassword.value,
            ...formData.value,
            updatedAt: new Date().toISOString()
          }
        }
      } else {
        // 添加新密码
        const newPassword = {
          id: Date.now().toString(),
          ...formData.value,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
        passwords.value.push(newPassword)
      }

      savePasswords()
      closeModal()
    }

    // 确认删除
    const confirmDelete = (password) => {
      passwordToDelete.value = password
      showDeleteModal.value = true
    }

    // 关闭删除确认模态框
    const closeDeleteModal = () => {
      showDeleteModal.value = false
      passwordToDelete.value = null
    }

    // 删除密码
    const deletePassword = () => {
      if (passwordToDelete.value) {
        const index = passwords.value.findIndex(p => p.id === passwordToDelete.value.id)
        if (index !== -1) {
          passwords.value.splice(index, 1)
          savePasswords()
        }
      }
      closeDeleteModal()
    }

    // 切换密码可见性
    const togglePasswordVisibility = (id) => {
      const index = showPasswords.value.indexOf(id)
      if (index !== -1) {
        showPasswords.value.splice(index, 1)
      } else {
        showPasswords.value.push(id)
      }
    }

    // 复制到剪贴板
    const copyToClipboard = async (text, fieldId) => {
      try {
        await navigator.clipboard.writeText(text)
        copiedField.value = fieldId
        setTimeout(() => {
          copiedField.value = null
        }, 2000)
      } catch (error) {
        console.error('复制失败:', error)
        alert('复制失败，请手动复制')
      }
    }

    // 组件挂载时加载数据
    onMounted(() => {
      loadPasswords()
    })

    return {
      passwords,
      searchQuery,
      selectedCategory,
      showModal,
      showDeleteModal,
      editingPassword,
      passwordToDelete,
      showPasswords,
      copiedField,
      formData,
      categories,
      filteredPasswords,
      openAddModal,
      closeModal,
      savePassword,
      confirmDelete,
      closeDeleteModal,
      deletePassword,
      togglePasswordVisibility,
      copyToClipboard
    }
  }
}
</script>
