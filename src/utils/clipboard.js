/**
 * 剪贴板工具
 * 提供跨浏览器兼容的剪贴板操作功能
 */

/**
 * 检查是否支持现代 Clipboard API
 * @returns {boolean} - 是否支持
 */
const isClipboardAPISupported = () => {
  return (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  )
}

/**
 * 检查是否在安全上下文（HTTPS或localhost）
 * 现代 Clipboard API 需要安全上下文
 * @returns {boolean} - 是否在安全上下文
 */
const isSecureContext = () => {
  return (
    typeof window !== 'undefined' &&
    window.isSecureContext
  )
}

/**
 * 使用现代 Clipboard API 复制文本
 * @param {string} text - 要复制的文本
 * @returns {Promise<boolean>} - 是否成功
 */
const copyWithClipboardAPI = async (text) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch (error) {
    console.error('Clipboard API 复制失败:', error)
    throw error
  }
}

/**
 * 使用传统的 execCommand 方法复制文本（降级方案）
 * @param {string} text - 要复制的文本
 * @returns {boolean} - 是否成功
 */
const copyWithExecCommand = (text) => {
  try {
    // 创建临时 textarea 元素
    const textarea = document.createElement('textarea')
    
    // 设置样式使其不可见
    textarea.style.position = 'fixed'
    textarea.style.top = '-9999px'
    textarea.style.left = '-9999px'
    textarea.style.opacity = '0'
    textarea.style.pointerEvents = 'none'
    
    // 设置值
    textarea.value = text
    
    // 添加到 DOM
    document.body.appendChild(textarea)
    
    // 选择并复制
    textarea.select()
    textarea.setSelectionRange(0, text.length)
    
    // 执行复制命令
    const success = document.execCommand('copy')
    
    // 清理
    document.body.removeChild(textarea)
    
    if (!success) {
      throw new Error('execCommand 复制失败')
    }
    
    return true
  } catch (error) {
    console.error('execCommand 复制失败:', error)
    throw error
  }
}

/**
 * 复制文本到剪贴板（主函数）
 * 自动选择最佳可用的复制方法
 * @param {string} text - 要复制的文本
 * @returns {Promise<{ success: boolean; method: string; error?: Error }>} - 复制结果
 */
export const copyToClipboard = async (text) => {
  // 验证输入
  if (text === null || text === undefined) {
    return {
      success: false,
      method: 'none',
      error: new Error('复制内容不能为空')
    }
  }
  
  // 转换为字符串
  const textToCopy = String(text)
  
  if (textToCopy === '') {
    return {
      success: false,
      method: 'none',
      error: new Error('复制内容不能为空字符串')
    }
  }

  // 尝试使用现代 Clipboard API（优先）
  if (isClipboardAPISupported() && isSecureContext()) {
    try {
      await copyWithClipboardAPI(textToCopy)
      return {
        success: true,
        method: 'clipboardAPI'
      }
    } catch (error) {
      console.warn('Clipboard API 失败，尝试降级方案:', error)
      // 继续尝试降级方案
    }
  }

  // 尝试使用传统的 execCommand 方法
  try {
    const success = copyWithExecCommand(textToCopy)
    return {
      success,
      method: 'execCommand'
    }
  } catch (error) {
    console.error('所有复制方法都失败了:', error)
    return {
      success: false,
      method: 'failed',
      error
    }
  }
}

/**
 * 检查剪贴板功能是否可用
 * @returns {boolean} - 是否可用
 */
export const isClipboardAvailable = () => {
  return isClipboardAPISupported() || typeof document.execCommand === 'function'
}

/**
 * 获取支持的复制方法
 * @returns {object} - 支持的方法信息
 */
export const getSupportedClipboardMethods = () => {
  return {
    clipboardAPI: isClipboardAPISupported(),
    execCommand: typeof document.execCommand === 'function',
    secureContext: isSecureContext()
  }
}

// 默认导出
export default {
  copyToClipboard,
  isClipboardAvailable,
  getSupportedClipboardMethods,
  isClipboardAPISupported,
  isSecureContext
}
