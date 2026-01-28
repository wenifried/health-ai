'use client'

import { useTransition, useOptimistic } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Trash2, Clock, Zap } from 'lucide-react'
import type { ExercisePlan } from '@/lib/types'
import { deleteExercisePlan, toggleExerciseComplete } from '@/lib/actions'
import { ExerciseForm } from './exercise-form'
import { cn } from '@/lib/utils'

interface ExerciseListProps {
  plans: ExercisePlan[]
}

type OptimisticAction = 
  | { type: 'delete'; id: string }
  | { type: 'toggle'; id: string; completed: boolean }

export function ExerciseList({ plans }: ExerciseListProps) {
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  
  // 乐观更新
  const [optimisticPlans, updatePlans] = useOptimistic(
    plans,
    (state, action: OptimisticAction) => {
      if (action.type === 'delete') {
        return state.filter(p => p.id !== action.id)
      }
      if (action.type === 'toggle') {
        return state.map(p => 
          p.id === action.id ? { ...p, is_completed: action.completed } : p
        )
      }
      return state
    }
  )

  function handleToggle(id: string, completed: boolean) {
    startTransition(async () => {
      updatePlans({ type: 'toggle', id, completed })
      await toggleExerciseComplete(id, completed)
      router.refresh()
    })
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      updatePlans({ type: 'delete', id })
      await deleteExercisePlan(id)
      router.refresh()
    })
  }

  const completedCount = optimisticPlans.filter((p) => p.is_completed).length
  const totalCalories = optimisticPlans
    .filter((p) => p.is_completed)
    .reduce((sum, p) => sum + (p.calories_burned || 0), 0)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div>
          <CardTitle className="text-base font-medium">运动计划</CardTitle>
          <div className="mt-1 flex items-center gap-3 text-sm text-muted-foreground">
            <span>已完成 {completedCount}/{plans.length}</span>
            {totalCalories > 0 && (
              <span className="flex items-center gap-1">
                <Zap className="h-3.5 w-3.5" />
                {totalCalories} kcal
              </span>
            )}
          </div>
        </div>
        <ExerciseForm />
      </CardHeader>
      <CardContent>
        {optimisticPlans.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">
            今天还没有运动计划
          </div>
        ) : (
          <div className="space-y-3">
            {optimisticPlans.map((plan) => (
                <div
                key={plan.id}
                className={cn(
                  'flex items-center justify-between rounded-lg border border-border bg-card p-3 transition-opacity',
                  plan.is_completed && 'opacity-60'
                )}
              >
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={plan.is_completed}
                    onCheckedChange={(checked) =>
                      handleToggle(plan.id, checked as boolean)
                    }
                    disabled={isPending}
                  />
                  <div>
                    <p
                      className={cn(
                        'font-medium text-foreground',
                        plan.is_completed && 'line-through'
                      )}
                    >
                      {plan.exercise_name || plan.exercise_type}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      {plan.duration_minutes && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {plan.duration_minutes}分钟
                        </span>
                      )}
                      {plan.calories_burned && (
                        <span>{plan.calories_burned} kcal</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">
                    {plan.exercise_type}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => handleDelete(plan.id)}
                    disabled={isPending}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
