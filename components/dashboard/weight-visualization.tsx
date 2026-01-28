'use client'

import { useTransition, useOptimistic } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ChevronLeft, ChevronRight, TrendingDown, TrendingUp, Minus, LineChart, CalendarDays, List, Trash2 } from 'lucide-react'
import {
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ComposedChart,
} from 'recharts'
import { useState, useMemo } from 'react'
import type { WeightRecord } from '@/lib/types'
import { cn } from '@/lib/utils'
import { deleteWeightRecord } from '@/lib/actions'
import { WeightForm } from './weight-form'

interface WeightVisualizationProps {
  records: WeightRecord[]
}

// 自定义 Tooltip 组件
function CustomTooltip({ active, payload }: { active?: boolean; payload?: Array<{ value: number; dataKey: string; color: string; payload: { fullDate: string } }> }) {
  if (!active || !payload || payload.length === 0) return null
  
  return (
    <div className="rounded-xl border border-border/50 bg-card/95 p-3 shadow-lg backdrop-blur-sm">
      <p className="mb-2 text-sm font-medium text-foreground">{payload[0]?.payload?.fullDate}</p>
      <div className="space-y-1.5">
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center gap-2">
            <div 
              className="h-2.5 w-2.5 rounded-full" 
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-xs text-muted-foreground">{entry.dataKey}:</span>
            <span className="text-sm font-semibold text-foreground">
              {entry.value}{entry.dataKey === '体重' ? ' kg' : '%'}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// 自定义图例组件
function CustomLegend({ payload }: { payload?: Array<{ value: string; color: string }> }) {
  if (!payload) return null
  
  return (
    <div className="mt-4 flex items-center justify-center gap-6">
      {payload.map((entry, index) => (
        <div key={index} className="flex items-center gap-2">
          <div 
            className="h-3 w-3 rounded-full shadow-sm" 
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-sm text-muted-foreground">{entry.value}</span>
        </div>
      ))}
    </div>
  )
}

export function WeightVisualization({ records }: WeightVisualizationProps) {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  
  // 乐观更新：立即从UI中移除被删除的记录
  const [optimisticRecords, removeRecord] = useOptimistic(
    records,
    (state, deletedId: string) => state.filter(r => r.id !== deletedId)
  )

  function handleDelete(id: string) {
    startTransition(async () => {
      removeRecord(id)
      await deleteWeightRecord(id)
      router.refresh()
    })
  }

  // 按日期分组，每天取最低体重
  const dailyMinWeights = useMemo(() => {
    const weightMap = new Map<string, WeightRecord>()
    
    for (const record of records) {
      const dateKey = new Date(record.recorded_at).toISOString().split('T')[0]
      const current = weightMap.get(dateKey)
      if (!current || record.weight_kg < current.weight_kg) {
        weightMap.set(dateKey, record)
      }
    }
    
    return weightMap
  }, [records])

  // 图表数据
  const chartData = useMemo(() => {
    return Array.from(dailyMinWeights.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-30)
      .map(([dateKey, record]) => {
        const date = new Date(dateKey)
        return {
          fullDate: date.toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          }),
          displayDate: date.toLocaleDateString('zh-CN', {
            month: 'numeric',
            day: 'numeric',
          }),
          体重: record.weight_kg,
          体脂率: record.body_fat_percentage,
          dateKey,
        }
      })
  }, [dailyMinWeights])

  // 计算趋势
  const trend = useMemo(() => {
    if (chartData.length < 2) return { type: 'neutral', value: '0.0' }
    const first = chartData[0].体重
    const last = chartData[chartData.length - 1].体重
    const diff = last - first
    const percentage = ((diff / first) * 100).toFixed(1)
    if (diff < -0.1) return { type: 'down', value: percentage }
    if (diff > 0.1) return { type: 'up', value: percentage }
    return { type: 'neutral', value: '0.0' }
  }, [chartData])

  // 日历相关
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
      const record = dailyMinWeights.get(dateKey)
      const weight = record?.weight_kg ?? null
      days.push({ day, weight, dateKey })
    }
    
    return days
  }, [currentDate, daysInMonth, firstDayOfWeek, dailyMinWeights])

  // 获取权重范围用于颜色渐变
  const { minWeight, maxWeight } = useMemo(() => {
    const weights = Array.from(dailyMinWeights.values()).map(r => r.weight_kg)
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
    <Card className="flex h-full flex-col overflow-hidden border-border/50 bg-gradient-to-br from-card to-card/80">
      <Tabs defaultValue="chart" className="flex h-full flex-col">
        <CardHeader className="shrink-0 pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold tracking-tight">体重数据</CardTitle>
            <TabsList className="h-8">
              <TabsTrigger value="chart" className="gap-1 px-2 text-xs">
                <LineChart className="h-3.5 w-3.5" />
                趋势
              </TabsTrigger>
              <TabsTrigger value="calendar" className="gap-1 px-2 text-xs">
                <CalendarDays className="h-3.5 w-3.5" />
                日历
              </TabsTrigger>
              <TabsTrigger value="records" className="gap-1 px-2 text-xs">
                <List className="h-3.5 w-3.5" />
                记录
              </TabsTrigger>
            </TabsList>
          </div>
        </CardHeader>
        <CardContent className="min-h-0 flex-1 overflow-hidden pt-2">
          <TabsContent value="chart" className="mt-0 h-full">
            {chartData.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-muted-foreground">
                <div className="rounded-full bg-muted/50 p-4">
                  <TrendingUp className="h-8 w-8 text-muted-foreground/50" />
                </div>
                <p className="text-sm">暂无数据，开始记录您的体重吧</p>
              </div>
            ) : (
              <div className="flex h-full flex-col">
                <div className="mb-3 flex shrink-0 items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    近 {chartData.length} 天每日最低体重
                  </p>
                  <Badge 
                    variant="secondary" 
                    className={`flex items-center gap-1 px-2.5 py-1 ${
                      trend.type === 'down' 
                        ? 'bg-emerald-100 text-emerald-700' 
                        : trend.type === 'up' 
                          ? 'bg-rose-100 text-rose-700' 
                          : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {trend.type === 'down' && <TrendingDown className="h-3.5 w-3.5" />}
                    {trend.type === 'up' && <TrendingUp className="h-3.5 w-3.5" />}
                    {trend.type === 'neutral' && <Minus className="h-3.5 w-3.5" />}
                    <span className="text-xs font-medium">{trend.value}%</span>
                  </Badge>
                </div>
                <div className="min-h-0 flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="weightGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0d9488" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="fatGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid 
                      strokeDasharray="3 3" 
                      stroke="hsl(var(--border))" 
                      strokeOpacity={0.5}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="displayDate"
                      tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                      axisLine={{ stroke: 'hsl(var(--border))', strokeOpacity: 0.5 }}
                      tickLine={false}
                      dy={10}
                    />
                    <YAxis
                      yAxisId="weight"
                      tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                      axisLine={false}
                      tickLine={false}
                      domain={['dataMin - 1', 'dataMax + 1']}
                      tickFormatter={(value) => `${value}`}
                    />
                    <YAxis
                      yAxisId="fat"
                      orientation="right"
                      tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                      axisLine={false}
                      tickLine={false}
                      domain={[0, 40]}
                      tickFormatter={(value) => `${value}%`}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend content={<CustomLegend />} />
                    <Line
                      yAxisId="weight"
                      type="monotone"
                      dataKey="体重"
                      stroke="#0d9488"
                      strokeWidth={2.5}
                      dot={{ r: 0 }}
                      activeDot={{ 
                        r: 6, 
                        fill: '#0d9488',
                        stroke: '#fff',
                        strokeWidth: 2,
                      }}
                    />
                    <Line
                      yAxisId="fat"
                      type="monotone"
                      dataKey="体脂率"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={{ r: 0 }}
                      activeDot={{ 
                        r: 5, 
                        fill: '#f59e0b',
                        stroke: '#fff',
                        strokeWidth: 2,
                      }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
                </div>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="calendar" className="mt-0 h-full overflow-auto">
            <div className="mb-3 flex items-center justify-between">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={prevMonth}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm font-medium">{monthName}</span>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={nextMonth}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            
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
          </TabsContent>
          
          <TabsContent value="records" className="mt-0 flex h-full flex-col">
            <div className="mb-3 flex shrink-0 items-center justify-between">
              <p className="text-xs text-muted-foreground">
                共 {optimisticRecords.length} 条记录
              </p>
              <WeightForm />
            </div>
            {optimisticRecords.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 text-muted-foreground">
                <div className="rounded-full bg-muted/50 p-4">
                  <List className="h-8 w-8 text-muted-foreground/50" />
                </div>
                <p className="text-sm">暂无体重记录</p>
              </div>
            ) : (
              <ScrollArea className="min-h-0 flex-1">
                <div className="space-y-2 pr-4">
                  {optimisticRecords.map((record) => (
                    <div
                      key={record.id}
                      className="flex items-center justify-between rounded-lg border border-border bg-card p-3"
                    >
                      <div className="flex items-center gap-4">
                        <div className="text-center">
                          <p className="text-xs text-muted-foreground">
                            {new Date(record.recorded_at).toLocaleDateString('zh-CN', {
                              month: 'numeric',
                              day: 'numeric',
                            })}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(record.recorded_at).toLocaleTimeString('zh-CN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                        <div>
                          <p className="font-semibold text-foreground">
                            {record.weight_kg} <span className="text-sm font-normal">kg</span>
                          </p>
                          <div className="flex gap-3 text-xs text-muted-foreground">
                            {record.body_fat_percentage && <span>体脂 {record.body_fat_percentage}%</span>}
                            {record.muscle_mass_kg && <span>肌肉 {record.muscle_mass_kg}kg</span>}
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => handleDelete(record.id)}
                        disabled={isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </TabsContent>
        </CardContent>
      </Tabs>
    </Card>
  )
}
