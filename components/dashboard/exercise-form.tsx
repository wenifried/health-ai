'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Plus } from 'lucide-react'
import { addExercisePlan } from '@/lib/actions'

const EXERCISE_TYPES = {
  cardio: '有氧运动',
  strength: '力量训练',
  flexibility: '柔韧训练',
  sports: '球类运动',
}

const COMMON_EXERCISES = [
  '跑步',
  '健走',
  '游泳',
  '骑行',
  '瑜伽',
  '力量训练',
  'HIIT',
  '跳绳',
  '篮球',
  '羽毛球',
]

const INTENSITY_LEVELS = {
  low: '低',
  medium: '中',
  high: '高',
}

export function ExerciseForm() {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  function handleSubmit(formData: FormData) {
    // 立即关闭对话框，提升用户体验
    setOpen(false)
    startTransition(async () => {
      const result = await addExercisePlan(formData)
      if (result.error) {
        setOpen(true)
      }
      router.refresh()
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1">
          <Plus className="h-4 w-4" />
          添加运动
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>添加运动计划</DialogTitle>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="exercise_type">运动分类 *</Label>
            <Select name="exercise_type" required defaultValue="cardio">
              <SelectTrigger>
                <SelectValue placeholder="选择运动分类" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(EXERCISE_TYPES).map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="exercise_name">运动名称 *</Label>
            <Select name="exercise_name" required defaultValue="跑步">
              <SelectTrigger>
                <SelectValue placeholder="选择运动项目" />
              </SelectTrigger>
              <SelectContent>
                {COMMON_EXERCISES.map((exercise) => (
                  <SelectItem key={exercise} value={exercise}>
                    {exercise}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="duration_minutes">时长 (分钟)</Label>
              <Input
                id="duration_minutes"
                name="duration_minutes"
                type="number"
                placeholder="30"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="calories_burned">消耗热量 (kcal)</Label>
              <Input
                id="calories_burned"
                name="calories_burned"
                type="number"
                placeholder="200"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="scheduled_date">计划日期</Label>
            <Input
              id="scheduled_date"
              name="scheduled_date"
              type="date"
              defaultValue={new Date().toISOString().split('T')[0]}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">备注</Label>
            <Textarea
              id="notes"
              name="notes"
              placeholder="运动地点、注意事项..."
              rows={2}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? '保存中...' : '保存'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
