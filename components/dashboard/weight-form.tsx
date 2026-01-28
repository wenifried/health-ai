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
import { Plus } from 'lucide-react'
import { addWeightRecord } from '@/lib/actions'

export function WeightForm() {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  function handleSubmit(formData: FormData) {
    // 立即关闭对话框，提升用户体验
    setOpen(false)
    startTransition(async () => {
      const result = await addWeightRecord(formData)
      if (result.error) {
        // 如果出错，重新打开对话框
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
          记录体重
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>记录体重</DialogTitle>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="weight">体重 (kg) *</Label>
              <Input
                id="weight"
                name="weight"
                type="number"
                step="0.1"
                required
                placeholder="60.5"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="body_fat">体脂率 (%)</Label>
              <Input
                id="body_fat"
                name="body_fat"
                type="number"
                step="0.1"
                placeholder="18.5"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="muscle_mass">肌肉量 (kg)</Label>
            <Input
              id="muscle_mass"
              name="muscle_mass"
              type="number"
              step="0.1"
              placeholder="45.0"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="recorded_at">记录时间</Label>
            <Input
              id="recorded_at"
              name="recorded_at"
              type="datetime-local"
              step="1"
              defaultValue={(() => {
                const now = new Date()
                // 转换为本地时间格式 YYYY-MM-DDTHH:mm:ss
                const year = now.getFullYear()
                const month = String(now.getMonth() + 1).padStart(2, '0')
                const day = String(now.getDate()).padStart(2, '0')
                const hours = String(now.getHours()).padStart(2, '0')
                const minutes = String(now.getMinutes()).padStart(2, '0')
                const seconds = String(now.getSeconds()).padStart(2, '0')
                return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`
              })()}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">备注</Label>
            <Textarea
              id="notes"
              name="notes"
              placeholder="今日状态..."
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
