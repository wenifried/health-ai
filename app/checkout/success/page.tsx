'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CheckCircle2, Loader2, AlertCircle } from 'lucide-react'

export default function CheckoutSuccessPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [countdown, setCountdown] = useState(10)
  const [verifying, setVerifying] = useState(true)
  const [verified, setVerified] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tierName, setTierName] = useState<string>('')
  
  const sessionId = searchParams.get('session_id')
  const tier = searchParams.get('tier') || 'professional'
  const token = searchParams.get('token')

  // Verify and activate subscription
  useEffect(() => {
    async function verifySubscription() {
      console.log('[v0] Verifying subscription with token:', token?.slice(0, 20) + '...')
      console.log('[v0] Session ID:', sessionId)
      console.log('[v0] Tier:', tier)
      
      if (!token) {
        setError('缺少验证令牌，请从原始支付链接访问')
        setVerifying(false)
        return
      }

      try {
        const response = await fetch('/api/subscription/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            session_id: sessionId,
            tier: tier,
            token: token,
          }),
        })

        const data = await response.json()
        console.log('[v0] Verify response:', data)

        if (data.error) {
          setError(data.error)
        } else {
          setVerified(true)
          setTierName(tier === 'premium' ? '尊享版' : '专业版')
        }
      } catch (err) {
        console.error('[v0] Verify error:', err)
        setError('订阅验证失败，请稍后重试')
      } finally {
        setVerifying(false)
      }
    }

    verifySubscription()
  }, [sessionId, tier, token])

  // Countdown and redirect
  useEffect(() => {
    if (!verified) return

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          router.push('/')
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [router, verified])

  if (verifying) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader className="pb-4">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
              <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
            </div>
            <CardTitle className="text-2xl">正在验证订阅...</CardTitle>
            <CardDescription className="text-base">
              请稍候，正在激活您的会员权益
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader className="pb-4">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
              <AlertCircle className="h-10 w-10 text-amber-600" />
            </div>
            <CardTitle className="text-2xl">验证遇到问题</CardTitle>
            <CardDescription className="text-base">
              {error}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              如果您已完成支付，请联系客服处理
            </p>
            <Button 
              onClick={() => router.push('/')} 
              className="w-full"
            >
              返回首页
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader className="pb-4">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
            <CheckCircle2 className="h-10 w-10 text-emerald-600" />
          </div>
          <CardTitle className="text-2xl">支付成功!</CardTitle>
          <CardDescription className="text-base">
            感谢您的订阅，您的 <span className="font-semibold text-foreground">{tierName}</span> 会员权益已经生效
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {sessionId && (
            <p className="text-xs text-muted-foreground">
              订单号: {sessionId}
            </p>
          )}
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{countdown} 秒后自动跳转到首页</span>
          </div>
          <Button 
            onClick={() => router.push('/')} 
            className="w-full"
          >
            立即返回首页
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
