/**
 * 加密/解密工具
 * 增强版：使用 Web Crypto API 实现 AES-GCM 加密
 * 格式：版本号:Base64(IV):Base64(加密数据):Base64(认证标签):盐值
 */

const ENCRYPTION_VERSION = 'v2'

const BASE_SECRET = 'password_manager_secure_base_2025_aes_gcm'

const IV_LENGTH = 12
const SALT_LENGTH = 16
const TAG_LENGTH = 128

const textEncoder = new TextEncoder()
const textDecoder = new TextDecoder()

const stringToArrayBuffer = (str) => {
  return textEncoder.encode(str)
}

const arrayBufferToString = (buffer) => {
  return textDecoder.decode(buffer)
}

const arrayBufferToBase64 = (buffer) => {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

const base64ToArrayBuffer = (base64) => {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

const generateSalt = () => {
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let salt = ''
  const array = new Uint8Array(SALT_LENGTH)
  
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(array)
  } else {
    for (let i = 0; i < SALT_LENGTH; i++) {
      array[i] = Math.floor(Math.random() * 256)
    }
  }
  
  for (let i = 0; i < SALT_LENGTH; i++) {
    salt += charset[array[i] % charset.length]
  }
  return salt
}

const generateIV = () => {
  const iv = new Uint8Array(IV_LENGTH)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(iv)
  } else {
    for (let i = 0; i < IV_LENGTH; i++) {
      iv[i] = Math.floor(Math.random() * 256)
    }
  }
  return iv
}

const deriveKey = async (salt) => {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    stringToArrayBuffer(BASE_SECRET + salt),
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  )

  const derivedKey = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: stringToArrayBuffer(salt),
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )

  return derivedKey
}

const generateChecksum = (text) => {
  let checksum = 0
  for (let i = 0; i < text.length; i++) {
    checksum = ((checksum << 5) - checksum) + text.charCodeAt(i)
    checksum = checksum & checksum
  }
  return Math.abs(checksum).toString(36)
}

export const encrypt = async (text, customSalt = null) => {
  try {
    if (!text || typeof text !== 'string') {
      throw new Error('加密数据不能为空或非字符串类型')
    }

    if (typeof crypto === 'undefined' || !crypto.subtle) {
      console.warn('Web Crypto API 不可用，使用降级加密方案')
      return encryptLegacy(text, customSalt)
    }

    const salt = customSalt || generateSalt()
    const key = await deriveKey(salt)
    const iv = generateIV()

    const encrypted = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv,
        tagLength: TAG_LENGTH
      },
      key,
      stringToArrayBuffer(text)
    )

    const encryptedBytes = new Uint8Array(encrypted)
    const ciphertext = encryptedBytes.slice(0, encryptedBytes.length - 16)
    const tag = encryptedBytes.slice(encryptedBytes.length - 16)

    const ivBase64 = arrayBufferToBase64(iv)
    const ciphertextBase64 = arrayBufferToBase64(ciphertext)
    const tagBase64 = arrayBufferToBase64(tag)

    const finalEncrypted = `${ENCRYPTION_VERSION}:${ivBase64}:${ciphertextBase64}:${tagBase64}:${salt}`

    return finalEncrypted
  } catch (error) {
    console.error('AES-GCM 加密失败:', error)
    throw new Error(`加密失败: ${error.message}`)
  }
}

const encryptLegacy = (text, customSalt = null) => {
  const timestamp = Date.now().toString()
  const randomSalt = Math.random().toString(36).substring(2, 10)
  const salt = customSalt || `${timestamp}_${randomSalt}`

  let key = BASE_SECRET + salt
  for (let i = 0; i < 1000; i++) {
    let hash = 0
    for (let j = 0; j < key.length; j++) {
      hash = ((hash << 5) - hash) + key.charCodeAt(j)
      hash = hash & hash
    }
    key = key + String.fromCharCode(Math.abs(hash % 256))
  }

  let result = ''
  const keyLength = key.length
  for (let i = 0; i < text.length; i++) {
    const charCode = text.charCodeAt(i)
    const keyCharCode = key.charCodeAt(i % keyLength)
    const encryptedCharCode = charCode ^ keyCharCode
    result += String.fromCharCode(encryptedCharCode)
  }

  const utf8Bytes = unescape(encodeURIComponent(result))
  const base64Encoded = btoa(utf8Bytes)
  const checksum = generateChecksum(base64Encoded + salt)

  return `v1:${base64Encoded}:${checksum}:${salt}`
}

export const decrypt = async (encryptedText) => {
  try {
    if (!encryptedText || typeof encryptedText !== 'string') {
      throw new Error('解密数据不能为空或非字符串类型')
    }

    const parts = encryptedText.split(':')

    if (parts[0] === ENCRYPTION_VERSION && parts.length === 5) {
      const ivBase64 = parts[1]
      const ciphertextBase64 = parts[2]
      const tagBase64 = parts[3]
      const salt = parts[4]

      if (typeof crypto === 'undefined' || !crypto.subtle) {
        throw new Error('Web Crypto API 不可用，无法解密 v2 格式数据')
      }

      const key = await deriveKey(salt)
      const iv = base64ToArrayBuffer(ivBase64)
      const ciphertext = base64ToArrayBuffer(ciphertextBase64)
      const tag = base64ToArrayBuffer(tagBase64)

      const combined = new Uint8Array(ciphertext.length + tag.length)
      combined.set(ciphertext, 0)
      combined.set(tag, ciphertext.length)

      const decrypted = await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: iv,
          tagLength: TAG_LENGTH
        },
        key,
        combined
      )

      return arrayBufferToString(decrypted)
    } else if (parts[0] === 'v1' && parts.length === 4) {
      return decryptLegacy(encryptedText)
    } else if (parts.length === 2) {
      return decryptLegacyFormat(encryptedText)
    } else {
      throw new Error('无效的加密数据格式')
    }
  } catch (error) {
    console.error('解密失败:', error)
    throw new Error(`解密失败: ${error.message}`)
  }
}

const decryptLegacy = (encryptedText) => {
  const parts = encryptedText.split(':')
  const base64Encoded = parts[1]
  const checksum = parts[2]
  const salt = parts[3]

  const expectedChecksum = generateChecksum(base64Encoded + salt)
  if (checksum !== expectedChecksum) {
    throw new Error('数据校验失败，可能已被篡改')
  }

  let key = BASE_SECRET + salt
  for (let i = 0; i < 1000; i++) {
    let hash = 0
    for (let j = 0; j < key.length; j++) {
      hash = ((hash << 5) - hash) + key.charCodeAt(j)
      hash = hash & hash
    }
    key = key + String.fromCharCode(Math.abs(hash % 256))
  }

  const utf8Bytes = atob(base64Encoded)
  const base64Decoded = decodeURIComponent(escape(utf8Bytes))

  let result = ''
  const keyLength = key.length
  for (let i = 0; i < base64Decoded.length; i++) {
    const charCode = base64Decoded.charCodeAt(i)
    const keyCharCode = key.charCodeAt(i % keyLength)
    const decryptedCharCode = charCode ^ keyCharCode
    result += String.fromCharCode(decryptedCharCode)
  }

  return result
}

const decryptLegacyFormat = (encryptedText) => {
  console.warn('检测到旧版本加密格式，建议重新保存数据')
  const parts = encryptedText.split(':')
  const base64Encoded = parts[0]
  
  const utf8Bytes = atob(base64Encoded)
  const base64Decoded = decodeURIComponent(escape(utf8Bytes))

  let key = BASE_SECRET + 'legacy_format'
  for (let i = 0; i < 1000; i++) {
    let hash = 0
    for (let j = 0; j < key.length; j++) {
      hash = ((hash << 5) - hash) + key.charCodeAt(j)
      hash = hash & hash
    }
    key = key + String.fromCharCode(Math.abs(hash % 256))
  }

  let result = ''
  const keyLength = key.length
  for (let i = 0; i < base64Decoded.length; i++) {
    const charCode = base64Decoded.charCodeAt(i)
    const keyCharCode = key.charCodeAt(i % keyLength)
    const decryptedCharCode = charCode ^ keyCharCode
    result += String.fromCharCode(decryptedCharCode)
  }

  return result
}

export const isValidEncryptedData = (encryptedText) => {
  try {
    if (!encryptedText || typeof encryptedText !== 'string') {
      return false
    }
    
    const parts = encryptedText.split(':')
    return parts.length === 5 || parts.length === 4 || parts.length === 2
  } catch (error) {
    console.error('验证加密数据失败:', error)
    return false
  }
}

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
    for (let i = 0; i < length; i++) {
      array[i] = Math.floor(Math.random() * charset.length)
    }
  }
  
  for (let i = 0; i < length; i++) {
    password += charset[array[i] % charset.length]
  }
  
  return password
}

export const isWebCryptoAvailable = () => {
  return typeof crypto !== 'undefined' && typeof crypto.subtle !== 'undefined'
}

export { ENCRYPTION_VERSION }
