/**
 * 加密/解密工具
 * 增强版：添加版本控制、更安全的加密机制和完整的错误处理
 */

// 加密版本号，用于未来的兼容性和升级
const ENCRYPTION_VERSION = 'v1'

// 基础密钥（实际应用中应该让用户设置主密码）
// 注意：这是一个基础保护方案，对于高度敏感数据，建议使用专业加密库
const BASE_SECRET = 'password_manager_secure_base_2024'

/**
 * 生成密钥派生函数
 * @param {string} salt - 盐值
 * @param {number} iterations - 迭代次数
 * @returns {string} - 派生的密钥
 */
const deriveKey = (salt, iterations = 1000) => {
  let key = BASE_SECRET + salt
  
  // 简单的密钥派生（实际应用中应使用PBKDF2或类似标准算法）
  for (let i = 0; i < iterations; i++) {
    let hash = 0
    for (let j = 0; j < key.length; j++) {
      hash = ((hash << 5) - hash) + key.charCodeAt(j)
      hash = hash & hash
    }
    key = key + String.fromCharCode(Math.abs(hash % 256))
  }
  
  return key
}

/**
 * 增强的XOR加密
 * @param {string} text - 原始文本
 * @param {string} key - 密钥
 * @returns {string} - 加密后的文本
 */
const xorEncrypt = (text, key) => {
  if (!text || !key) {
    throw new Error('加密参数无效')
  }
  
  let result = ''
  const keyLength = key.length
  
  for (let i = 0; i < text.length; i++) {
    const charCode = text.charCodeAt(i)
    const keyCharCode = key.charCodeAt(i % keyLength)
    const encryptedCharCode = charCode ^ keyCharCode
    result += String.fromCharCode(encryptedCharCode)
  }
  
  return result
}

/**
 * Base64编码（增强版，支持特殊字符）
 * @param {string} text - 原始文本
 * @returns {string} - Base64编码后的文本
 */
const base64Encode = (text) => {
  try {
    // 先编码为UTF-8字节，再进行Base64编码
    const utf8Bytes = unescape(encodeURIComponent(text))
    return btoa(utf8Bytes)
  } catch (error) {
    console.error('Base64编码失败:', error)
    throw new Error('Base64编码失败')
  }
}

/**
 * Base64解码（增强版，支持特殊字符）
 * @param {string} encoded - Base64编码的文本
 * @returns {string} - 解码后的原始文本
 */
const base64Decode = (encoded) => {
  try {
    const utf8Bytes = atob(encoded)
    return decodeURIComponent(escape(utf8Bytes))
  } catch (error) {
    console.error('Base64解码失败:', error)
    throw new Error('Base64解码失败')
  }
}

/**
 * 生成简单的校验和
 * @param {string} text - 原始文本
 * @returns {string} - 校验和
 */
const generateChecksum = (text) => {
  let checksum = 0
  for (let i = 0; i < text.length; i++) {
    checksum = ((checksum << 5) - checksum) + text.charCodeAt(i)
    checksum = checksum & checksum
  }
  return Math.abs(checksum).toString(36)
}

/**
 * 加密函数（增强版）
 * 格式：版本号:Base64(加密数据):校验和:时间戳
 * @param {string} text - 要加密的文本
 * @param {string} [customSalt] - 自定义盐值（可选）
 * @returns {string} - 加密后的字符串
 */
export const encrypt = (text, customSalt = null) => {
  try {
    if (!text || typeof text !== 'string') {
      throw new Error('加密数据不能为空或非字符串类型')
    }

    // 1. 生成盐值（使用时间戳+随机数）
    const timestamp = Date.now().toString()
    const randomSalt = Math.random().toString(36).substring(2, 10)
    const salt = customSalt || `${timestamp}_${randomSalt}`

    // 2. 派生密钥
    const key = deriveKey(salt)

    // 3. XOR加密
    const xorEncrypted = xorEncrypt(text, key)

    // 4. Base64编码
    const base64Encoded = base64Encode(xorEncrypted)

    // 5. 生成校验和
    const checksum = generateChecksum(base64Encoded + salt)

    // 6. 组合最终加密字符串（版本号:Base64数据:校验和:盐值）
    const finalEncrypted = `${ENCRYPTION_VERSION}:${base64Encoded}:${checksum}:${salt}`

    return finalEncrypted
  } catch (error) {
    console.error('加密失败:', error)
    throw new Error(`加密失败: ${error.message}`)
  }
}

/**
 * 解密函数（增强版）
 * @param {string} encryptedText - 加密后的字符串
 * @returns {string} - 解密后的原始文本
 */
export const decrypt = (encryptedText) => {
  try {
    if (!encryptedText || typeof encryptedText !== 'string') {
      throw new Error('解密数据不能为空或非字符串类型')
    }

    // 1. 解析加密字符串
    const parts = encryptedText.split(':')
    
    let base64Encoded, salt, checksum
    
    if (parts.length === 4) {
      // 新版本格式：版本号:Base64数据:校验和:盐值
      const version = parts[0]
      base64Encoded = parts[1]
      checksum = parts[2]
      salt = parts[3]
      
      // 验证版本号（目前只支持v1）
      if (version !== ENCRYPTION_VERSION) {
        throw new Error(`不支持的加密版本: ${version}`)
      }
      
      // 验证校验和
      const expectedChecksum = generateChecksum(base64Encoded + salt)
      if (checksum !== expectedChecksum) {
        throw new Error('数据校验失败，可能已被篡改')
      }
    } else if (parts.length === 2) {
      // 旧版本格式：Base64数据:时间戳（向后兼容）
      console.warn('检测到旧版本加密格式，建议重新保存数据以使用新版本加密')
      base64Encoded = parts[0]
      // 旧版本使用固定密钥
      salt = 'legacy_format'
    } else {
      throw new Error('无效的加密数据格式')
    }

    // 2. 派生密钥
    const key = deriveKey(salt)

    // 3. Base64解码
    const base64Decoded = base64Decode(base64Encoded)

    // 4. XOR解密
    const decrypted = xorEncrypt(base64Decoded, key)

    return decrypted
  } catch (error) {
    console.error('解密失败:', error)
    throw new Error(`解密失败: ${error.message}`)
  }
}

/**
 * 验证加密数据是否有效
 * @param {string} encryptedText - 加密后的字符串
 * @returns {boolean} - 是否有效
 */
export const isValidEncryptedData = (encryptedText) => {
  try {
    if (!encryptedText || typeof encryptedText !== 'string') {
      return false
    }
    
    const parts = encryptedText.split(':')
    return parts.length === 4 || parts.length === 2
  } catch (error) {
    console.error('验证加密数据失败:', error)
    return false
  }
}

/**
 * 生成随机密码（增强版）
 * @param {number} length - 密码长度
 * @param {object} options - 密码选项
 * @returns {string} - 生成的随机密码
 */
export const generateRandomPassword = (length = 16, options = {}) => {
  const {
    includeUppercase = true,
    includeLowercase = true,
    includeNumbers = true,
    includeSymbols = true
  } = options

  let charset = ''
  
  if (includeLowercase) charset += 'abcdefghijklmnopqrstuvwxyz'
  if (includeUppercase) charset += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  if (includeNumbers) charset += '0123456789'
  if (includeSymbols) charset += '!@#$%^&*()_+-=[]{}|;:,.<>?'

  if (charset === '') {
    charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  }

  let password = ''
  const array = new Uint32Array(length)
  
  // 使用加密安全的随机数生成器
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    try {
      window.crypto.getRandomValues(array)
    } catch (error) {
      console.warn('使用加密随机数生成器失败，降级使用Math.random:', error)
      for (let i = 0; i < length; i++) {
        array[i] = Math.floor(Math.random() * charset.length)
      }
    }
  } else {
    // 降级方案
    for (let i = 0; i < length; i++) {
      array[i] = Math.floor(Math.random() * charset.length)
    }
  }
  
  for (let i = 0; i < length; i++) {
    password += charset[array[i] % charset.length]
  }
  
  return password
}

/**
 * 导出当前加密版本号
 */
export { ENCRYPTION_VERSION }
