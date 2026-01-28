import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Header } from '@/components/dashboard/header'
import { MainContent } from '@/components/dashboard/main-content'
import {
  getWeightRecords,
  getDietRecords,
  getExercisePlans,
  getHealthProfile,
  getUserSubscription,
  getAIChatUsage,
} from '@/lib/actions'

export default async function DashboardPage() {
  const supabase = await createClient()
  
  // 单次认证请求
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  
  if (authError || !user) {
    redirect('/auth/login')
  }

  const today = new Date().toISOString().split('T')[0]
  const userId = user.id
  
  // 并行获取所有数据，传递 userId 避免重复认证请求
  const [weightRecords, dietRecords, exercisePlans, healthProfile, subscription, chatUsage] = await Promise.all([
    getWeightRecords(100, userId).catch(() => []),
    getDietRecords(today, userId).catch(() => []),
    getExercisePlans(today, userId).catch(() => []),
    getHealthProfile(userId).catch(() => null),
    getUserSubscription(userId).catch(() => null),
    getAIChatUsage(userId).catch(() => null),
  ])

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      <Header userEmail={user.email} />
      <MainContent
        user={{ email: user.email }}
        weightRecords={weightRecords}
        dietRecords={dietRecords}
        exercisePlans={exercisePlans}
        healthProfile={healthProfile}
        subscription={subscription}
        chatUsage={chatUsage}
      />
    </div>
  )
}
