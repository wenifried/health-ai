'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { 
  Bot, 
  User, 
  Send, 
  Sparkles, 
  Dumbbell, 
  Utensils,
  Loader2,
  MessageSquare,
  Crown,
  AlertCircle
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { SUBSCRIPTION_TIERS, type SubscriptionTier, type UserSubscription, type AIChatUsage } from '@/lib/types'
import { SubscriptionPlans } from './subscription-plans'
import { incrementAIChatUsage } from '@/lib/actions'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
}

interface AIChatProps {
  subscription: UserSubscription | null
  usage: AIChatUsage | null
}

const QUICK_PROMPTS = [
  { icon: Dumbbell, text: '推荐一个适合初学者的运动计划', tier: 'free' as SubscriptionTier },
  { icon: Utensils, text: '如何制定健康的减脂饮食计划？', tier: 'free' as SubscriptionTier },
  { icon: Sparkles, text: '根据我的数据制定个性化训练计划', tier: 'professional' as SubscriptionTier },
]

const TIER_BADGES = {
  free: { label: '免费版', className: 'bg-slate-100 text-slate-700' },
  professional: { label: '专业版', className: 'bg-blue-100 text-blue-700' },
  premium: { label: '尊享版', className: 'bg-amber-100 text-amber-700' },
}

export function AIChat({ subscription, usage }: AIChatProps) {
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showPlans, setShowPlans] = useState(false)
  const [currentUsage, setCurrentUsage] = useState(usage?.message_count || 0)
  const scrollRef = useRef<HTMLDivElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const currentTier: SubscriptionTier = subscription?.tier || 'free'
  const tierConfig = SUBSCRIPTION_TIERS[currentTier]
  const dailyLimit = tierConfig.dailyLimit
  const isLimitReached = dailyLimit !== -1 && currentUsage >= dailyLimit

  // 滚动到底部
  const scrollToBottom = useCallback(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isLoading) return

    // 检查使用限制
    if (isLimitReached) {
      setShowPlans(true)
      return
    }

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
    }

    setMessages(prev => [...prev, userMessage])
    setIsLoading(true)

    // 增加使用计数
    const usageResult = await incrementAIChatUsage()
    if ('messageCount' in usageResult) {
      setCurrentUsage(usageResult.messageCount)
    }

    const assistantMessage: Message = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: '',
    }
    setMessages(prev => [...prev, assistantMessage])

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage].map(m => ({
            role: m.role,
            parts: [{ type: 'text', text: m.content }],
          })),
          tier: currentTier,
        }),
      })

      if (!response.ok) throw new Error('Failed to send message')

      const reader = response.body?.getReader()
      if (!reader) throw new Error('No response body')

      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          const trimmed = line.trim()
          if (trimmed.startsWith('data:')) {
            const data = trimmed.slice(5).trim()
            if (data === '[DONE]') continue
            try {
              const parsed = JSON.parse(data)
              if (parsed.type === 'text-delta' && parsed.delta) {
                setMessages(prev => {
                  const newMessages = [...prev]
                  const lastMessage = newMessages[newMessages.length - 1]
                  if (lastMessage && lastMessage.role === 'assistant') {
                    lastMessage.content += parsed.delta
                  }
                  return newMessages
                })
              }
            } catch {
              // Skip invalid JSON
            }
          }
        }
      }
    } catch (error) {
      console.error('Chat error:', error)
      setMessages(prev => {
        const newMessages = [...prev]
        const lastMessage = newMessages[newMessages.length - 1]
        if (lastMessage && lastMessage.role === 'assistant' && !lastMessage.content) {
          lastMessage.content = '抱歉，发生了错误。请稍后再试。'
        }
        return newMessages
      })
    } finally {
      setIsLoading(false)
    }
  }, [messages, isLoading, isLimitReached, currentTier])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return
    sendMessage(input)
    setInput('')
  }

  const handleQuickPrompt = (prompt: string, requiredTier: SubscriptionTier) => {
    if (isLoading) return
    
    const tierOrder = { free: 0, professional: 1, premium: 2 }
    if (tierOrder[requiredTier] > tierOrder[currentTier]) {
      setShowPlans(true)
      return
    }
    
    sendMessage(prompt)
  }

  return (
    <>
      <Card className="flex h-full flex-col overflow-hidden border-border/50 bg-gradient-to-br from-card to-card/80">
        <CardHeader className="shrink-0 border-b border-border/50 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                <Bot className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle className="text-lg font-semibold">AI 健康助手</CardTitle>
                  <Badge className={cn('text-xs', TIER_BADGES[currentTier].className)}>
                    {TIER_BADGES[currentTier].label}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {dailyLimit === -1 
                    ? '无限对话' 
                    : `今日已用 ${currentUsage}/${dailyLimit} 次`}
                </p>
              </div>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setShowPlans(true)}
              className="gap-1.5"
            >
              <Crown className="h-3.5 w-3.5" />
              升级
            </Button>
          </div>
        </CardHeader>

        <CardContent className="flex min-h-0 flex-1 flex-col overflow-hidden p-0">
          {/* 消息区域 */}
          <div 
            ref={scrollRef}
            className="flex-1 overflow-y-auto overscroll-contain p-4"
            style={{ scrollBehavior: 'smooth' }}
          >
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-6 py-8">
                <div className="rounded-full bg-muted/50 p-6">
                  <MessageSquare className="h-10 w-10 text-muted-foreground/50" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-foreground">开始对话</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    向 AI 助手咨询运动和饮食建议
                  </p>
                </div>
                
                {/* 快速提示 */}
                <div className="mt-4 flex w-full max-w-sm flex-col gap-2">
                  {QUICK_PROMPTS.map((prompt, index) => {
                    const tierOrder = { free: 0, professional: 1, premium: 2 }
                    const isLocked = tierOrder[prompt.tier] > tierOrder[currentTier]
                    
                    return (
                      <button
                        key={index}
                        onClick={() => handleQuickPrompt(prompt.text, prompt.tier)}
                        disabled={isLoading}
                        className={cn(
                          "flex items-center gap-3 rounded-lg border border-border/50 bg-card p-3 text-left text-sm transition-colors hover:bg-muted/50 disabled:opacity-50",
                          isLocked && "opacity-60"
                        )}
                      >
                        <prompt.icon className="h-4 w-4 text-primary" />
                        <span className="flex-1 text-muted-foreground">{prompt.text}</span>
                        {isLocked && (
                          <Badge variant="secondary" className="text-xs">
                            {SUBSCRIPTION_TIERS[prompt.tier].name}
                          </Badge>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      'flex gap-3',
                      message.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                    )}
                  >
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarFallback
                        className={cn(
                          message.role === 'user'
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted'
                        )}
                      >
                        {message.role === 'user' ? (
                          <User className="h-4 w-4" />
                        ) : (
                          <Bot className="h-4 w-4" />
                        )}
                      </AvatarFallback>
                    </Avatar>
                    <div
                      className={cn(
                        'max-w-[80%] rounded-2xl px-4 py-2.5',
                        message.role === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted'
                      )}
                    >
                      <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                        {message.content || (message.role === 'assistant' && isLoading ? (
                          <span className="flex items-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            正在思考...
                          </span>
                        ) : null)}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* 使用限制提示 */}
          {isLimitReached && (
            <div className="mx-4 mb-2 flex items-center gap-2 rounded-lg bg-amber-50 p-3 text-amber-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span className="text-sm">今日对话次数已用完，升级以获取更多对话机会</span>
              <Button 
                size="sm" 
                variant="outline"
                className="ml-auto shrink-0 bg-transparent"
                onClick={() => setShowPlans(true)}
              >
                立即升级
              </Button>
            </div>
          )}

          {/* 输入区域 */}
          <div className="shrink-0 border-t border-border/50 p-4">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isLimitReached ? "升级以继续对话..." : "输入您的问题..."}
                disabled={isLoading || isLimitReached}
                className="flex-1 border-border/50 bg-background/50"
              />
              <Button 
                type="submit" 
                size="icon"
                disabled={!input.trim() || isLoading || isLimitReached}
                className="shrink-0"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </form>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              AI 建议仅供参考，如有健康问题请咨询专业医生
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 订阅计划弹窗 */}
      <Dialog open={showPlans} onOpenChange={setShowPlans}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="text-center text-2xl">选择您的订阅计划</DialogTitle>
          </DialogHeader>
          <SubscriptionPlans 
            currentSubscription={subscription} 
            onClose={() => setShowPlans(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}
