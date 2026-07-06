/**
 * 短信验证码服务
 * 支持阿里云和腾讯云短信服务
 */

interface SMSConfig {
  accessKeyId: string
  accessKeySecret: string
  signName: string
  templateCode: string
}

interface VerificationCode {
  code: string
  expiresAt: Date
  attempts: number
}

// 验证码缓存（生产环境应使用 Redis）
const verificationCodes = new Map<string, VerificationCode>()

/**
 * 生成 6 位数字验证码
 */
export function generateCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

/**
 * 发送验证码（模拟实现）
 * 生产环境需要对接真实的短信服务商 API
 */
export async function sendVerificationCode(phone: string): Promise<boolean> {
  // 验证手机号格式（中国大陆）
  if (!/^1[3-9]\d{9}$/.test(phone)) {
    throw new Error("手机号格式不正确")
  }

  // 检查发送频率限制（1 分钟内最多 1 次）
  const existing = verificationCodes.get(phone)
  if (existing) {
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000)
    if (existing.expiresAt > oneMinuteAgo) {
      throw new Error("验证码发送过于频繁，请稍后再试")
    }
  }

  const code = generateCode()
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000) // 5 分钟有效期

  // 存储验证码
  verificationCodes.set(phone, {
    code,
    expiresAt,
    attempts: 0,
  })

  // 模拟发送短信（实际应调用短信服务商 API）
  console.log(`[SMS] 发送验证码到 ${phone}: ${code}`)

  // 生产环境示例（阿里云短信）:
  // const client = new Core({
  //   accessKeyId: process.env.SMS_ACCESS_KEY_ID,
  //   accessKeySecret: process.env.SMS_ACCESS_KEY_SECRET,
  // })
  // const response = await client.request('SendSms', {
  //   PhoneNumbers: phone,
  //   SignName: process.env.SMS_SIGN_NAME,
  //   TemplateCode: process.env.SMS_TEMPLATE_CODE,
  //   TemplateParam: JSON.stringify({ code }),
  // })

  return true
}

/**
 * 验证验证码
 */
export function verifyCode(phone: string, inputCode: string): boolean {
  const stored = verificationCodes.get(phone)

  if (!stored) {
    throw new Error("验证码不存在或已过期")
  }

  // 检查是否过期
  if (stored.expiresAt < new Date()) {
    verificationCodes.delete(phone)
    throw new Error("验证码已过期")
  }

  // 检查尝试次数（最多 5 次）
  if (stored.attempts >= 5) {
    verificationCodes.delete(phone)
    throw new Error("验证码尝试次数过多，请重新获取")
  }

  // 验证码不匹配
  if (stored.code !== inputCode) {
    stored.attempts++
    throw new Error("验证码不正确")
  }

  // 验证成功，删除验证码
  verificationCodes.delete(phone)
  return true
}

/**
 * 清理过期验证码（可定期调用）
 */
export function cleanupExpiredCodes(): void {
  const now = new Date()
  for (const [phone, data] of verificationCodes.entries()) {
    if (data.expiresAt < now) {
      verificationCodes.delete(phone)
    }
  }
}