'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Settings } from 'lucide-react'
import { updateHealthProfile } from '@/lib/actions'
import type { HealthProfile } from '@/lib/types'

interface ProfileSettingsProps {
  profile: HealthProfile | null
}

export function ProfileSettings({ profile }: ProfileSettingsProps) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await updateHealthProfile(formData)
      if (result.success) {
        setOpen(false)
        router.refresh()
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1 bg-transparent">
          <Settings className="h-4 w-4" />
          设置目标
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>健康目标设置</DialogTitle>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4">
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
