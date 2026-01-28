'use client'

import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { XCircle } from 'lucide-react'

export default function CheckoutCancelPage() {
  const router = useRouter()

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader className="pb-4">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
            <XCircle className="h-10 w-10 text-amber-600" />
          </div>
          <CardTitle className="text-2xl">支付已取消</CardTitle>
          <CardDescription className="text-base">
            您已取消本次支付，如有需要可随时重新订阅
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button 
            onClick={() => router.push('/')} 
            className="w-full"
          >
            返回首页
          </Button>
          <Button 
            variant="outline"
            onClick={() => router.back()} 
            className="w-full"
          >
            重新选择方案
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
