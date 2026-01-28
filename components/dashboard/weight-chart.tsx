'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Area,
  ComposedChart,
} from 'recharts'
import type { WeightRecord } from '@/lib/types'
import { TrendingDown, TrendingUp, Minus } from 'lucide-react'

interface WeightChartProps {
  records: WeightRecord[]
}

// 自定义 Tooltip 组件
function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; dataKey: string; color: string; payload: { fullDate: string } }>; label?: string }) {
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

export function WeightChart({ records }: WeightChartProps) {
  // 按日期分组，每天取最低体重
  const dailyMinWeights = records.reduce((acc, record) => {
    const date = new Date(record.recorded_at)
    const dateKey = date.toISOString().split('T')[0]
    
    if (!acc[dateKey] || record.weight_kg < acc[dateKey].weight_kg) {
      acc[dateKey] = record
    }
    return acc
  }, {} as Record<string, WeightRecord>)

  // 转为数组并按日期正序排列，取最近30天
  const chartData = Object.entries(dailyMinWeights)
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

  // 计算趋势
  const getTrend = () => {
    if (chartData.length < 2) return { type: 'neutral', value: 0 }
    const first = chartData[0].体重
    const last = chartData[chartData.length - 1].体重
    const diff = last - first
    const percentage = ((diff / first) * 100).toFixed(1)
    if (diff < -0.1) return { type: 'down', value: percentage }
    if (diff > 0.1) return { type: 'up', value: percentage }
    return { type: 'neutral', value: '0.0' }
  }

  const trend = getTrend()

  if (chartData.length === 0) {
    return (
      <Card className="overflow-hidden border-border/50 bg-gradient-to-br from-card to-card/80">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-semibold tracking-tight">体重趋势</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-[280px] flex-col items-center justify-center gap-3 text-muted-foreground">
            <div className="rounded-full bg-muted/50 p-4">
              <TrendingUp className="h-8 w-8 text-muted-foreground/50" />
            </div>
            <p className="text-sm">暂无数据，开始记录您的体重吧</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="overflow-hidden border-border/50 bg-gradient-to-br from-card to-card/80">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-semibold tracking-tight">体重趋势</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              近 {chartData.length} 天每日最低体重
            </p>
          </div>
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
      </CardHeader>
      <CardContent className="pt-4">
        <ResponsiveContainer width="100%" height={300}>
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
      </CardContent>
    </Card>
  )
}
