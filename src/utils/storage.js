/**
 * 本地存储工具
 * 用于处理浏览器 localStorage 的读写操作
 */

// 存储前缀，避免与其他应用冲突
const STORAGE_PREFIX = 'password_manager_'

/**
 * 保存数据到本地存储
 * @param {string} key - 存储键名（会自动添加前缀）
 * @param {any} value - 要存储的值（会自动序列化为JSON）
 * @returns {boolean} - 是否保存成功
 */
export const saveToStorage = (key, value) => {
  try {
    const prefixedKey = STORAGE_PREFIX + key
    const serializedValue = typeof value === 'string' ? value : JSON.stringify(value)
    localStorage.setItem(prefixedKey, serializedValue)
    return true
  } catch (error) {
    console.error('保存到本地存储失败:', error)
    // 检查是否是存储空间不足的问题
    if (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
      console.error('本地存储空间已满，请清理一些数据')
    }
    return false
  }
}

/**
 * 从本地存储读取数据
 * @param {string} key - 存储键名（会自动添加前缀）
 * @returns {any} - 读取到的值（如果是JSON会自动解析）
 */
export const loadFromStorage = (key) => {
  try {
    const prefixedKey = STORAGE_PREFIX + key
    const serializedValue = localStorage.getItem(prefixedKey)
    
    if (serializedValue === null) {
      return null
    }
    
    // 尝试解析JSON，如果失败则返回原始字符串
    try {
      return JSON.parse(serializedValue)
    } catch {
      return serializedValue
    }
  } catch (error) {
    console.error('从本地存储读取失败:', error)
    return null
  }
}

/**
 * 从本地存储删除数据
 * @param {string} key - 存储键名（会自动添加前缀）
 * @returns {boolean} - 是否删除成功
 */
export const removeFromStorage = (key) => {
  try {
    const prefixedKey = STORAGE_PREFIX + key
    localStorage.removeItem(prefixedKey)
    return true
  } catch (error) {
    console.error('从本地存储删除失败:', error)
    return false
  }
}

/**
 * 清空所有密码管理器相关的本地存储数据
 * @returns {boolean} - 是否清空成功
 */
export const clearAllStorage = () => {
  try {
    // 遍历所有 localStorage 项，只删除我们前缀的项
    const keysToRemove = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith(STORAGE_PREFIX)) {
        keysToRemove.push(key)
      }
    }
    
    keysToRemove.forEach(key => {
      localStorage.removeItem(key)
    })
    
    return true
  } catch (error) {
    console.error('清空本地存储失败:', error)
    return false
  }
}

/**
 * 检查浏览器是否支持 localStorage
 * @returns {boolean} - 是否支持
 */
export const isStorageAvailable = () => {
  try {
    const testKey = STORAGE_PREFIX + 'test'
    localStorage.setItem(testKey, 'test')
    localStorage.removeItem(testKey)
    return true
  } catch (error) {
    console.error('浏览器不支持 localStorage:', error)
    return false
  }
}

/**
 * 获取本地存储的使用情况
 * @returns {object|null} - 存储使用情况对象，或 null 如果不支持
 */
export const getStorageUsage = () => {
  try {
    let totalSize = 0
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key) {
        const value = localStorage.getItem(key) || ''
        totalSize += key.length + value.length
      }
    }
    
    // 转换为字节（每个字符占2字节，UTF-16）
    const totalBytes = totalSize * 2
    
    return {
      totalItems: localStorage.length,
      totalBytes,
      totalKB: (totalBytes / 1024).toFixed(2),
      totalMB: (totalBytes / (1024 * 1024)).toFixed(4)
    }
  } catch (error) {
    console.error('获取存储使用情况失败:', error)
    return null
  }
}
