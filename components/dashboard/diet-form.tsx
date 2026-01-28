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
import { addDietRecord } from '@/lib/actions'
import { MEAL_TYPES } from '@/lib/types'

export function DietForm() {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  function handleSubmit(formData: FormData) {
    // 立即关闭对话框，提升用户体验
    setOpen(false)
    startTransition(async () => {
      const result = await addDietRecord(formData)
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
          记录饮食
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>记录饮食</DialogTitle>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="meal_type">餐类 *</Label>
              <Select name="meal_type" required defaultValue="lunch">
                <SelectTrigger>
                  <SelectValue placeholder="选择餐类" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(MEAL_TYPES).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="food_name">食物名称 *</Label>
              <Input
                id="food_name"
                name="food_name"
                required
                placeholder="鸡胸肉沙拉"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="calories">热量 (kcal)</Label>
              <Input
                id="calories"
                name="calories"
                type="number"
                placeholder="350"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="protein">蛋白质 (g)</Label>
              <Input
                id="protein"
                name="protein"
                type="number"
                step="0.1"
                placeholder="30"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="carbs">碳水 (g)</Label>
              <Input
                id="carbs"
                name="carbs"
                type="number"
                step="0.1"
                placeholder="20"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fat">脂肪 (g)</Label>
              <Input
                id="fat"
                name="fat"
                type="number"
                step="0.1"
                placeholder="15"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="recorded_at">记录时间</Label>
            <Input
              id="recorded_at"
              name="recorded_at"
              type="datetime-local"
              defaultValue={new Date().toISOString().slice(0, 16)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">备注</Label>
            <Textarea
              id="notes"
              name="notes"
              placeholder="食材来源、口感..."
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
