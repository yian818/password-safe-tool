/**
 * 简单的加密/解密工具
 * 注意：这是一个简单的混淆方案，用于基本的数据保护
 * 对于高度敏感的数据，建议使用更强大的加密库
 */

// 密钥（实际应用中应该让用户设置主密码）
const SECRET_KEY = 'password_manager_2024_secure_key'

// 简单的XOR加密
const xorEncrypt = (text, key) => {
  let result = ''
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(
      text.charCodeAt(i) ^ key.charCodeAt(i % key.length)
    )
  }
  return result
}

// Base64编码
const base64Encode = (text) => {
  try {
    return btoa(encodeURIComponent(text).replace(/%([0-9A-F]{2})/g, (match, p1) => {
      return String.fromCharCode('0x' + p1)
    }))
  } catch (e) {
    console.error('Base64编码失败:', e)
    return ''
  }
}

// Base64解码
const base64Decode = (encoded) => {
  try {
    return decodeURIComponent(Array.prototype.map.call(atob(encoded), (c) => {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
    }).join(''))
  } catch (e) {
    console.error('Base64解码失败:', e)
    return ''
  }
}

// 加密函数
export const encrypt = (text) => {
  try {
    // 1. XOR加密
    const xorEncrypted = xorEncrypt(text, SECRET_KEY)
    // 2. Base64编码
    const base64Encoded = base64Encode(xorEncrypted)
    // 3. 添加时间戳混淆
    const timestamp = Date.now().toString()
    const finalEncrypted = `${base64Encoded}:${timestamp}`
    return finalEncrypted
  } catch (error) {
    console.error('加密失败:', error)
    return ''
  }
}

// 解密函数
export const decrypt = (encryptedText) => {
  try {
    // 1. 分离时间戳
    const parts = encryptedText.split(':')
    const base64Encoded = parts[0]
    // 2. Base64解码
    const base64Decoded = base64Decode(base64Encoded)
    // 3. XOR解密
    const decrypted = xorEncrypt(base64Decoded, SECRET_KEY)
    return decrypted
  } catch (error) {
    console.error('解密失败:', error)
    return ''
  }
}

// 生成随机密码（可选功能）
export const generateRandomPassword = (length = 16) => {
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=[]{}|;:,.<>?'
  let password = ''
  const array = new Uint32Array(length)
  
  // 使用加密安全的随机数生成器
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(array)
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
