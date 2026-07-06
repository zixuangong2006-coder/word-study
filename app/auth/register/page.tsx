"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function RegisterPage() {
  const router = useRouter()
  const [phone, setPhone] = useState("")
  const [code, setCode] = useState("")
  const [step, setStep] = useState<"phone" | "code">("phone")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [countdown, setCountdown] = useState(0)

  // 发送验证码
  const handleSendCode = async () => {
    setError("")
    setLoading(true)

    try {
      const res = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "发送验证码失败")
      }

      setStep("code")
      setCountdown(60)

      // 倒计时
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "发送验证码失败")
    } finally {
      setLoading(false)
    }
  }

  // 验证并登录
  const handleVerify = async () => {
    setError("")
    setLoading(true)

    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "验证失败")
      }

      // 存储 token 到 localStorage
      localStorage.setItem("token", data.token)
      localStorage.setItem("user", JSON.stringify(data.user))

      // 跳转到首页
      router.push("/")
    } catch (err) {
      setError(err instanceof Error ? err.message : "验证失败")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{step === "phone" ? "注册账号" : "验证手机号"}</CardTitle>
          <CardDescription>
            {step === "phone"
              ? "请输入您的手机号码"
              : `验证码已发送到 ${phone}`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="text-sm text-destructive bg-destructive/10 p-3 rounded">
              {error}
            </div>
          )}

          {step === "phone" ? (
            <>
              <Input
                type="tel"
                placeholder="请输入手机号"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={11}
              />
              <Button
                className="w-full"
                onClick={handleSendCode}
                disabled={loading || phone.length !== 11}
              >
                {loading ? "发送中..." : "发送验证码"}
              </Button>
            </>
          ) : (
            <>
              <Input
                type="text"
                placeholder="请输入 6 位验证码"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                maxLength={6}
              />
              <Button
                className="w-full"
                onClick={handleVerify}
                disabled={loading || code.length !== 6}
              >
                {loading ? "验证中..." : "验证并登录"}
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={handleSendCode}
                disabled={countdown > 0}
              >
                {countdown > 0 ? `重新发送 (${countdown}s)` : "重新发送验证码"}
              </Button>
              <Button
                variant="ghost"
                className="w-full"
                onClick={() => setStep("phone")}
              >
                返回修改手机号
              </Button>
            </>
          )}

          <div className="text-center text-sm text-muted-foreground">
            已有账号？{" "}
            <a href="/auth/login" className="text-primary hover:underline">
              直接登录
            </a>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}