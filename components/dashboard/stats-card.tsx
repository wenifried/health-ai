import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'

interface StatsCardProps {
  title: string
  value: string | number
  unit?: string
  subtitle?: string
  icon: LucideIcon
  trend?: {
    value: number
    isPositive: boolean
  }
  extraInfo?: {
    bmi?: number | null
    height?: number | null
  }
  className?: string
}

export function StatsCard({
  title,
  value,
  unit,
  subtitle,
  icon: Icon,
  trend,
  extraInfo,
  className,
}: StatsCardProps) {
  // 获取BMI等级和颜色
  const getBmiInfo = (bmi: number) => {
    if (bmi < 18.5) return { label: '偏瘦', color: 'text-blue-600' }
    if (bmi < 24) return { label: '正常', color: 'text-green-600' }
    if (bmi < 28) return { label: '偏胖', color: 'text-amber-600' }
    return { label: '肥胖', color: 'text-red-600' }
  }

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-foreground">{value}</span>
              {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
            </div>
            {subtitle && (
              <p className="text-xs text-muted-foreground">{subtitle}</p>
            )}
            {extraInfo && (extraInfo.bmi || extraInfo.height) && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {extraInfo.height && (
                  <span className="text-xs text-muted-foreground">
                    身高 {extraInfo.height} cm
                  </span>
                )}
                {extraInfo.bmi && (
                  <span className={cn('text-xs font-medium', getBmiInfo(extraInfo.bmi).color)}>
                    BMI {extraInfo.bmi.toFixed(1)} ({getBmiInfo(extraInfo.bmi).label})
                  </span>
                )}
              </div>
            )}
            {trend && (
              <p
                className={cn(
                  'text-xs font-medium',
                  trend.isPositive ? 'text-primary' : 'text-destructive'
                )}
              >
                {trend.isPositive ? '+' : ''}{trend.value}%
              </p>
            )}
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Icon className="h-5 w-5 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
