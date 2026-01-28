'use client'

import { useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { WeightRecord } from '@/lib/types'
import { cn } from '@/lib/utils'

interface WeightCalendarProps {
  records: WeightRecord[]
}

export function WeightCalendar({ records }: WeightCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date())

  // 获取每天的最低体重
  const dailyMinWeights = useMemo(() => {
    const weightMap = new Map<string, number>()
    
    for (const record of records) {
      const dateKey = new Date(record.recorded_at).toISOString().split('T')[0]
      const currentMin = weightMap.get(dateKey)
      if (!currentMin || record.weight_kg < currentMin) {
        weightMap.set(dateKey, record.weight_kg)
      }
    }
    
    return weightMap
  }, [records])

  // 获取当月的日期范围
  const { daysInMonth, firstDayOfWeek, monthName } = useMemo(() => {
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()
    
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    
    return {
      daysInMonth: lastDay.getDate(),
      firstDayOfWeek: firstDay.getDay(),
      monthName: currentDate.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long' }),
    }
  }, [currentDate])

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))
  }

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))
  }

  const weekDays = ['日', '一', '二', '三', '四', '五', '六']
  
  // 生成日历格子
  const calendarDays = useMemo(() => {
    const days: { day: number | null; weight: number | null; dateKey: string | null }[] = []
    
    // 填充月初的空白
    for (let i = 0; i < firstDayOfWeek; i++) {
      days.push({ day: null, weight: null, dateKey: null })
    }
    
    // 填充日期
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()
    
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      const weight = dailyMinWeights.get(dateKey) ?? null
      days.push({ day, weight, dateKey })
    }
    
    return days
  }, [currentDate, daysInMonth, firstDayOfWeek, dailyMinWeights])

  // 获取权重范围用于颜色渐变
  const { minWeight, maxWeight } = useMemo(() => {
    const weights = Array.from(dailyMinWeights.values())
    if (weights.length === 0) return { minWeight: 0, maxWeight: 0 }
    return {
      minWeight: Math.min(...weights),
      maxWeight: Math.max(...weights),
    }
  }, [dailyMinWeights])

  const getWeightColor = (weight: number | null) => {
    if (weight === null) return ''
    if (maxWeight === minWeight) return 'bg-primary/30'
    
    const ratio = (weight - minWeight) / (maxWeight - minWeight)
    if (ratio < 0.33) return 'bg-green-100 text-green-700'
    if (ratio < 0.66) return 'bg-amber-100 text-amber-700'
    return 'bg-red-100 text-red-700'
  }

  const today = new Date().toISOString().split('T')[0]

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-medium">体重日历</CardTitle>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={prevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="min-w-[100px] text-center text-sm font-medium">{monthName}</span>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={nextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* 星期标题 */}
        <div className="mb-2 grid grid-cols-7 gap-1">
          {weekDays.map((day) => (
            <div key={day} className="py-1 text-center text-xs font-medium text-muted-foreground">
              {day}
            </div>
          ))}
        </div>
        
        {/* 日历格子 */}
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((item, index) => (
            <div
              key={index}
              className={cn(
                'flex min-h-[48px] flex-col items-center justify-center rounded-md p-1 text-xs',
                item.day === null && 'bg-transparent',
                item.day !== null && 'border border-border bg-card',
                item.dateKey === today && 'ring-2 ring-primary',
                getWeightColor(item.weight)
              )}
            >
              {item.day !== null && (
                <>
                  <span className="font-medium">{item.day}</span>
                  {item.weight !== null && (
                    <span className="text-[10px] font-semibold">{item.weight}</span>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
        
        {/* 图例 */}
        <div className="mt-3 flex items-center justify-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <div className="h-3 w-3 rounded bg-green-100" />
            <span>较轻</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="h-3 w-3 rounded bg-amber-100" />
            <span>中等</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="h-3 w-3 rounded bg-red-100" />
            <span>较重</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
