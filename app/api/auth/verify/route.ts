import { NextRequest, NextResponse } from "next/server"
import { verifyCode } from "@/lib/sms"
import prisma from "@/lib/db"
import { SignJWT } from "jose"

const JWT_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || "your-secret-key-change-this"
)

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { phone, code } = body

    if (!phone || !code) {
      return NextResponse.json(
        { error: "手机号和验证码不能为空" },
        { status: 400 }
      )
    }

    // 验证验证码
    verifyCode(phone, code)

    // 查找或创建用户
    let user = await prisma.user.findUnique({
      where: { phone },
    })

    if (!user) {
      // 注册新用户
      user = await prisma.user.create({
        data: { phone },
      })
    }

    // 更新最后登录时间
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    })

    // 生成 JWT token
    const token = await new SignJWT({
      userId: user.id,
      phone: user.phone,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("7d")
      .sign(JWT_SECRET)

    // 返回用户信息和 token
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        phone: user.phone,
      },
      token,
    })
  } catch (error) {
    console.error("验证失败:", error)

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "验证失败" },
      { status: 500 }
    )
  }
}