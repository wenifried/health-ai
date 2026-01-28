'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Check, Crown, Sparkles, Zap, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { SUBSCRIPTION_TIERS, type SubscriptionTier, type UserSubscription } from '@/lib/types'
import { updateSubscription } from '@/lib/actions'
import { useRouter } from 'next/navigation'

// Creem 产品ID映射 - 从环境变量读取
const CREEM_PRODUCT_IDS: Record<SubscriptionTier, string | null> = {
  free: null,
  professional: process.env.NEXT_PUBLIC_CREEM_PRODUCT_PROFESSIONAL || null,
  premium: process.env.NEXT_PUBLIC_CREEM_PRODUCT_PREMIUM || null,
}

interface SubscriptionPlansProps {
  currentSubscription: UserSubscription | null
  onClose?: () => void
}

const TIER_ICONS = {
  free: Zap,
  professional: Sparkles,
  premium: Crown,
}

const TIER_COLORS = {
  free: 'bg-slate-100 text-slate-700 border-slate-200',
  professional: 'bg-blue-50 text-blue-700 border-blue-200',
  premium: 'bg-amber-50 text-amber-700 border-amber-200',
}

const TIER_BUTTON_COLORS = {
  free: 'bg-slate-600 hover:bg-slate-700',
  professional: 'bg-blue-600 hover:bg-blue-700',
  premium: 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600',
}

export function SubscriptionPlans({ currentSubscription, onClose }: SubscriptionPlansProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [selectedTier, setSelectedTier] = useState<SubscriptionTier | null>(null)
  const [showConfirm, setShowConfirm] = useState(false)
  const router = useRouter()

  const currentTier = currentSubscription?.tier || 'free'

  const handleSelectPlan = async (tier: SubscriptionTier) => {
    if (tier === currentTier) return
    
    // 如果是付费计划，使用Creem结账
    if (tier !== 'free') {
      setIsLoading(true)
      setSelectedTier(tier)
      try {
        const response = await fetch('/api/checkout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            product_id: CREEM_PRODUCT_IDS[tier],
            plan_type: tier,
          }),
        })
        
        const data = await response.json()
        
        if (data.error) {
          console.error('Checkout error:', data.error)
          alert('创建支付会话失败：' + data.error)
        } else if (data.checkout_url) {
          // 直接在当前窗口跳转到支付页面
          window.location.href = data.checkout_url
        } else {
          alert('创建支付会话失败，未获取到支付链接')
        }
      } catch (error) {
        console.error('Checkout error:', error)
        alert('创建支付会话失败，请稍后重试')
      } finally {
        setIsLoading(false)
      }
    } else {
      // 降级到免费版
      setSelectedTier(tier)
      setShowConfirm(true)
    }
  }

  const handleConfirmSubscription = async () => {
    if (!selectedTier) return
    
    setIsLoading(true)
    try {
      // 只有降级到免费版时才直接更新
      const result = await updateSubscription(selectedTier)
      if ('error' in result) {
        console.error(result.error)
      } else {
        router.refresh()
        onClose?.()
      }
    } catch (error) {
      console.error('Subscription error:', error)
    } finally {
      setIsLoading(false)
      setShowConfirm(false)
    }
  }

  return (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        {(Object.entries(SUBSCRIPTION_TIERS) as [SubscriptionTier, typeof SUBSCRIPTION_TIERS[SubscriptionTier]][]).map(([tier, plan]) => {
          const Icon = TIER_ICONS[tier]
          const isCurrentPlan = tier === currentTier
          const isPremium = tier === 'premium'

          return (
            <Card 
              key={tier} 
              className={cn(
                'relative overflow-hidden transition-all duration-300',
                isPremium && 'border-2 border-amber-300 shadow-lg',
                isCurrentPlan && 'ring-2 ring-primary'
              )}
            >
              {isPremium && (
                <div className="absolute right-0 top-0">
                  <Badge className="rounded-bl-lg rounded-tr-md bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1 text-white">
                    推荐
                  </Badge>
                </div>
              )}
              
              <CardHeader className="pb-4">
                <div className={cn('mb-3 flex h-12 w-12 items-center justify-center rounded-xl', TIER_COLORS[tier])}>
                  <Icon className="h-6 w-6" />
                </div>
                <CardTitle className="text-xl">{plan.name}</CardTitle>
                <CardDescription className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-foreground">
                    {plan.price === 0 ? '免费' : `¥${plan.price}`}
                  </span>
                  {plan.price > 0 && <span className="text-muted-foreground">/月</span>}
                </CardDescription>
              </CardHeader>
              
              <CardContent className="pb-4">
                <ul className="space-y-3">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      <span className="text-sm text-muted-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              
              <CardFooter>
                <Button
                  className={cn('w-full', !isCurrentPlan && TIER_BUTTON_COLORS[tier])}
                  variant={isCurrentPlan ? 'outline' : 'default'}
                  disabled={isCurrentPlan || isLoading}
                  onClick={() => handleSelectPlan(tier)}
                >
                  {isLoading && selectedTier === tier ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      处理中...
                    </>
                  ) : isCurrentPlan ? (
                    '当前方案'
                  ) : tier === 'free' ? (
                    '降级到免费版'
                  ) : (
                    '立即订阅'
                  )}
                </Button>
              </CardFooter>
            </Card>
          )
        })}
      </div>

      {/* 降级确认对话框 */}
      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认订阅</DialogTitle>
            <DialogDescription>
              {selectedTier && (
                <>
                  您确定要{selectedTier === 'free' ? '降级到' : '升级到'}
                  <span className="font-semibold text-foreground">
                    {SUBSCRIPTION_TIERS[selectedTier].name}
                  </span>
                  吗？
                  {selectedTier !== 'free' && (
                    <span className="mt-2 block text-sm">
                      费用：{SUBSCRIPTION_TIERS[selectedTier].priceLabel}
                    </span>
                  )}
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirm(false)} disabled={isLoading}>
              取消
            </Button>
            <Button onClick={handleConfirmSubscription} disabled={isLoading}>
              {isLoading ? '处理中...' : '确认'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </>
  )
}
