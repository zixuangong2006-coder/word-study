import { NextRequest, NextResponse } from "next/server"
import { sendVerificationCode } from "@/lib/sms"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { phone } = body

    if (!phone) {
      return NextResponse.json(
        { error: "手机号不能为空" },
        { status: 400 }
      )
    }

    await sendVerificationCode(phone)

    return NextResponse.json({
      success: true,
      message: "验证码已发送",
    })
  } catch (error) {
    console.error("发送验证码失败:", error)

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "发送验证码失败" },
      { status: 500 }
    )
  }
}