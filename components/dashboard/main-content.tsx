'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { StatsCard } from './stats-card'
import { WeightVisualization } from './weight-visualization'
import { HealthTracker } from './health-tracker'
import { AIChat } from './ai-chat'
import { Scale, Target, Utensils, Dumbbell, Bot, LayoutDashboard } from 'lucide-react'
import type { WeightRecord, DietRecord, ExercisePlan, HealthProfile, UserSubscription, AIChatUsage } from '@/lib/types'

interface MainContentProps {
  user: {
    email?: string
  }
  weightRecords: WeightRecord[]
  dietRecords: DietRecord[]
  exercisePlans: ExercisePlan[]
  healthProfile: HealthProfile | null
  subscription: UserSubscription | null
  chatUsage: AIChatUsage | null
}

export function MainContent({
  user,
  weightRecords,
  dietRecords,
  exercisePlans,
  healthProfile,
  subscription,
  chatUsage,
}: MainContentProps) {
  const [showAI, setShowAI] = useState(false)

  const latestWeight = weightRecords[0]
  const previousWeight = weightRecords[1]
  const weightChange = latestWeight && previousWeight 
    ? ((latestWeight.weight_kg - previousWeight.weight_kg) / previousWeight.weight_kg * 100).toFixed(1)
    : null

  const todayCalories = dietRecords.reduce((sum, r) => sum + (r.calories || 0), 0)
  const completedExercises = exercisePlans.filter(p => p.is_completed).length
  const totalExerciseCalories = exercisePlans
    .filter(p => p.is_completed)
    .reduce((sum, p) => sum + (p.calories_burned || 0), 0)

  return (
    <main className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col px-4 py-4 sm:px-6">
      {/* Header Section with Toggle */}
      <div className="mb-4 flex shrink-0 items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">
            你好，{healthProfile?.display_name || user.email?.split('@')[0]}
          </h2>
          <p className="text-sm text-muted-foreground">
            {new Date().toLocaleDateString('zh-CN', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric',
              weekday: 'long'
            })}
          </p>
        </div>
        
        {/* View Toggle */}
        <div className="inline-flex rounded-lg border border-border bg-muted/50 p-1">
          <Button
            variant={!showAI ? "default" : "ghost"}
            size="sm"
            className="gap-1.5 px-3 text-xs"
            onClick={() => setShowAI(false)}
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            数据展示
          </Button>
          <Button
            variant={showAI ? "default" : "ghost"}
            size="sm"
            className="gap-1.5 px-3 text-xs"
            onClick={() => setShowAI(true)}
          >
            <Bot className="h-3.5 w-3.5" />
            AI助手
          </Button>
        </div>
      </div>

      {showAI ? (
        /* AI Assistant View */
        <div className="min-h-0 flex-1">
          <AIChat subscription={subscription} usage={chatUsage} />
        </div>
      ) : (
        /* Data Display View */
        <>
          {/* Stats Cards */}
          <div className="mb-4 grid shrink-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatsCard
              title="当前体重"
              value={latestWeight?.weight_kg ?? '--'}
              unit="kg"
              subtitle={latestWeight 
                ? `${new Date(latestWeight.recorded_at).toLocaleString('zh-CN', { 
                    month: 'numeric', 
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}${latestWeight.body_fat_percentage ? ` · 体脂 ${latestWeight.body_fat_percentage}%` : ''}`
                : undefined}
              icon={Scale}
              trend={weightChange ? {
                value: Number(weightChange),
                isPositive: Number(weightChange) < 0
              } : undefined}
              extraInfo={latestWeight && healthProfile?.height_cm ? {
                height: healthProfile.height_cm,
                bmi: latestWeight.weight_kg / Math.pow(healthProfile.height_cm / 100, 2)
              } : undefined}
            />
            <StatsCard
              title="目标体重"
              value={healthProfile?.target_weight_kg ?? '--'}
              unit="kg"
              subtitle={healthProfile?.target_weight_kg && latestWeight 
                ? `距目标 ${Math.abs(latestWeight.weight_kg - healthProfile.target_weight_kg).toFixed(1)} kg`
                : '在健康追踪中设置目标'}
              icon={Target}
            />
            <StatsCard
              title="今日摄入"
              value={todayCalories}
              unit="kcal"
              subtitle={`已记录 ${dietRecords.length} 餐`}
              icon={Utensils}
            />
            <StatsCard
              title="今日运动"
              value={completedExercises}
              unit={`/ ${exercisePlans.length}`}
              subtitle={totalExerciseCalories > 0 ? `消耗 ${totalExerciseCalories} kcal` : '开始运动吧'}
              icon={Dumbbell}
            />
          </div>

          {/* Main Content - Full height remaining */}
          <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-2">
            <div className="flex min-h-0 flex-col">
              <WeightVisualization records={weightRecords} />
            </div>
            <div className="min-h-0">
              <HealthTracker 
                dietRecords={dietRecords} 
                exercisePlans={exercisePlans} 
                profile={healthProfile} 
              />
            </div>
          </div>
        </>
      )}
    </main>
  )
}
