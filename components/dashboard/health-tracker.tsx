'use client'

import { useTransition, useOptimistic, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Trash2, Flame, Clock, Zap, Utensils, Dumbbell, User } from 'lucide-react'
import type { DietRecord, ExercisePlan, HealthProfile } from '@/lib/types'
import { MEAL_TYPES } from '@/lib/types'
import { deleteDietRecord, deleteExercisePlan, toggleExerciseComplete, updateHealthProfile } from '@/lib/actions'
import { DietForm } from './diet-form'
import { ExerciseForm } from './exercise-form'
import { cn } from '@/lib/utils'

interface HealthTrackerProps {
  dietRecords: DietRecord[]
  exercisePlans: ExercisePlan[]
  profile: HealthProfile | null
}

const mealColors = {
  breakfast: 'bg-amber-100 text-amber-700',
  lunch: 'bg-emerald-100 text-emerald-700',
  dinner: 'bg-blue-100 text-blue-700',
  snack: 'bg-pink-100 text-pink-700',
}

type ExerciseOptimisticAction = 
  | { type: 'delete'; id: string }
  | { type: 'toggle'; id: string; completed: boolean }

export function HealthTracker({ dietRecords, exercisePlans, profile }: HealthTrackerProps) {
  const [isPending, startTransition] = useTransition()
  const [isProfilePending, startProfileTransition] = useTransition()
  const router = useRouter()
  
  // Diet optimistic updates
  const [optimisticDiet, removeDiet] = useOptimistic(
    dietRecords,
    (state, deletedId: string) => state.filter(r => r.id !== deletedId)
  )

  // Exercise optimistic updates
  const [optimisticExercise, updateExercise] = useOptimistic(
    exercisePlans,
    (state, action: ExerciseOptimisticAction) => {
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

  function handleDeleteDiet(id: string) {
    startTransition(async () => {
      removeDiet(id)
      await deleteDietRecord(id)
      router.refresh()
    })
  }

  function handleToggleExercise(id: string, completed: boolean) {
    startTransition(async () => {
      updateExercise({ type: 'toggle', id, completed })
      await toggleExerciseComplete(id, completed)
      router.refresh()
    })
  }

  function handleDeleteExercise(id: string) {
    startTransition(async () => {
      updateExercise({ type: 'delete', id })
      await deleteExercisePlan(id)
      router.refresh()
    })
  }

  function handleProfileSubmit(formData: FormData) {
    startProfileTransition(async () => {
      await updateHealthProfile(formData)
      router.refresh()
    })
  }

  const totalCalories = optimisticDiet.reduce((sum, r) => sum + (r.calories || 0), 0)
  const totalProtein = optimisticDiet.reduce((sum, r) => sum + (r.protein_g || 0), 0)
  
  const completedCount = optimisticExercise.filter((p) => p.is_completed).length
  const totalExerciseCalories = optimisticExercise
    .filter((p) => p.is_completed)
    .reduce((sum, p) => sum + (p.calories_burned || 0), 0)

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <Tabs defaultValue="diet" className="flex h-full flex-col">
        <CardHeader className="shrink-0 pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold tracking-tight">健康追踪</CardTitle>
            <TabsList className="h-8">
              <TabsTrigger value="diet" className="gap-1 px-2 text-xs">
                <Utensils className="h-3.5 w-3.5" />
                饮食
              </TabsTrigger>
              <TabsTrigger value="exercise" className="gap-1 px-2 text-xs">
                <Dumbbell className="h-3.5 w-3.5" />
                运动
              </TabsTrigger>
              <TabsTrigger value="profile" className="gap-1 px-2 text-xs">
                <User className="h-3.5 w-3.5" />
                档案
              </TabsTrigger>
            </TabsList>
          </div>
        </CardHeader>
        <CardContent className="min-h-0 flex-1 overflow-hidden pt-2">
          {/* Diet Tab */}
          <TabsContent value="diet" className="mt-0 flex h-full flex-col">
            <div className="mb-3 flex shrink-0 items-center justify-between">
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Flame className="h-3.5 w-3.5" />
                  {totalCalories} kcal
                </span>
                <span>蛋白质 {totalProtein}g</span>
              </div>
              <DietForm />
            </div>
            {optimisticDiet.length === 0 ? (
              <div className="flex flex-1 items-center justify-center text-muted-foreground">
                今天还没有记录饮食
              </div>
            ) : (
              <ScrollArea className="min-h-0 flex-1 pr-4">
                <div className="space-y-2">
                  {optimisticDiet.map((record) => (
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
                        onClick={() => handleDeleteDiet(record.id)}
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
          
          {/* Exercise Tab */}
          <TabsContent value="exercise" className="mt-0 flex h-full flex-col">
            <div className="mb-3 flex shrink-0 items-center justify-between">
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <span>已完成 {completedCount}/{exercisePlans.length}</span>
                {totalExerciseCalories > 0 && (
                  <span className="flex items-center gap-1">
                    <Zap className="h-3.5 w-3.5" />
                    {totalExerciseCalories} kcal
                  </span>
                )}
              </div>
              <ExerciseForm />
            </div>
            {optimisticExercise.length === 0 ? (
              <div className="flex flex-1 items-center justify-center text-muted-foreground">
                今天还没有运动计划
              </div>
            ) : (
              <ScrollArea className="min-h-0 flex-1 pr-4">
                <div className="space-y-2">
                  {optimisticExercise.map((plan) => (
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
                            handleToggleExercise(plan.id, checked as boolean)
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
                          onClick={() => handleDeleteExercise(plan.id)}
                          disabled={isPending}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </TabsContent>
          
          {/* Profile Tab */}
          <TabsContent value="profile" className="mt-0">
            <form action={handleProfileSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="height">身高 (cm)</Label>
                <Input
                  id="height"
                  name="height"
                  type="number"
                  step="0.1"
                  placeholder="170"
                  defaultValue={profile?.height_cm ?? ''}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="target_weight">目标体重 (kg)</Label>
                <Input
                  id="target_weight"
                  name="target_weight"
                  type="number"
                  step="0.1"
                  placeholder="65"
                  defaultValue={profile?.target_weight_kg ?? ''}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="display_name">显示名称</Label>
                <Input
                  id="display_name"
                  name="display_name"
                  type="text"
                  placeholder="您的昵称"
                  defaultValue={profile?.display_name ?? ''}
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={isProfilePending}>
                  {isProfilePending ? '保存中...' : '保存设置'}
                </Button>
              </div>
            </form>
          </TabsContent>
        </CardContent>
      </Tabs>
    </Card>
  )
}
