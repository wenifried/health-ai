'use client'

import { useTransition, useOptimistic } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Trash2, Flame } from 'lucide-react'
import type { DietRecord } from '@/lib/types'
import { MEAL_TYPES } from '@/lib/types'
import { deleteDietRecord } from '@/lib/actions'
import { DietForm } from './diet-form'

interface DietListProps {
  records: DietRecord[]
}

const mealColors = {
  breakfast: 'bg-amber-100 text-amber-700',
  lunch: 'bg-emerald-100 text-emerald-700',
  dinner: 'bg-blue-100 text-blue-700',
  snack: 'bg-pink-100 text-pink-700',
}

export function DietList({ records }: DietListProps) {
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
      await deleteDietRecord(id)
      router.refresh()
    })
  }

  const totalCalories = optimisticRecords.reduce((sum, r) => sum + (r.calories || 0), 0)
  const totalProtein = optimisticRecords.reduce((sum, r) => sum + (r.protein_g || 0), 0)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div>
          <CardTitle className="text-base font-medium">今日饮食</CardTitle>
          <div className="mt-1 flex items-center gap-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Flame className="h-3.5 w-3.5" />
              {totalCalories} kcal
            </span>
            <span>蛋白质 {totalProtein}g</span>
          </div>
        </div>
        <DietForm />
      </CardHeader>
      <CardContent>
        {optimisticRecords.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">
            今天还没有记录饮食
          </div>
        ) : (
          <div className="space-y-3">
            {optimisticRecords.map((record) => (
              <div
                key={record.id}
                className="flex items-center justify-between rounded-lg border border-border bg-card p-3"
              >
                <div className="flex items-center gap-3">
                  <Badge
                    variant="secondary"
                    className={mealColors[record.meal_type]}
                  >
                    {MEAL_TYPES[record.meal_type]}
                  </Badge>
                  <div>
                    <p className="font-medium text-foreground">{record.food_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {record.calories ? `${record.calories} kcal` : ''}
                      {record.protein_g ? ` · 蛋白质 ${record.protein_g}g` : ''}
                    </p>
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
        )}
      </CardContent>
    </Card>
  )
}
