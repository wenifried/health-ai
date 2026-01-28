'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { WeightRecord, DietRecord, ExercisePlan, HealthProfile, UserSubscription, AIChatUsage, SubscriptionTier } from './types'

// 获取当前用户ID的辅助函数
async function getCurrentUserId(): Promise<string | null> {
  try {
    const supabase = await createClient()
    const { data: { user }, error } = await supabase.auth.getUser()
    if (error || !user) return null
    return user.id
  } catch {
    return null
  }
}

// Health Profile Actions
export async function getHealthProfile(userId?: string) {
  try {
    const supabase = await createClient()
    
    // 如果没有传入 userId，则获取当前用户
    let uid = userId
    if (!uid) {
      const { data: { user } } = await supabase.auth.getUser()
      uid = user?.id
    }
    if (!uid) return null

    const { data, error } = await supabase
      .from('health_profiles')
      .select('*')
      .eq('id', uid)
      .single()

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching health profile:', error)
      return null
    }

    return data as HealthProfile | null
  } catch (error) {
    console.error('Error in getHealthProfile:', error)
    return null
  }
}

export async function updateHealthProfile(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return { error: '请先登录' }

  const height = formData.get('height') ? Number(formData.get('height')) : null
  const targetWeight = formData.get('target_weight') ? Number(formData.get('target_weight')) : null
  const displayName = formData.get('display_name') as string | null

  const { error } = await supabase
    .from('health_profiles')
    .upsert({
      id: user.id,
      height_cm: height,
      target_weight_kg: targetWeight,
      display_name: displayName || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'id' })

  if (error) {
    console.error('Error updating health profile:', error)
    return { error: '更新失败' }
  }

  revalidatePath('/')
  return { success: true }
}

// Weight Records Actions
export async function getWeightRecords(limit = 30, userId?: string) {
  try {
    const supabase = await createClient()
    
    let uid = userId
    if (!uid) {
      const { data: { user } } = await supabase.auth.getUser()
      uid = user?.id
    }
    if (!uid) return []

    const { data, error } = await supabase
      .from('weight_records')
      .select('*')
      .eq('user_id', uid)
      .order('recorded_at', { ascending: false })
      .limit(limit)

    if (error) {
      console.error('Error fetching weight records:', error)
      return []
    }

    return (data || []) as WeightRecord[]
  } catch (error) {
    console.error('Error in getWeightRecords:', error)
    return []
  }
}

export async function addWeightRecord(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return { error: '请先登录' }

  const weight = Number(formData.get('weight'))
  const bodyFat = formData.get('body_fat') ? Number(formData.get('body_fat')) : null
  const muscleMass = formData.get('muscle_mass') ? Number(formData.get('muscle_mass')) : null
  const notes = formData.get('notes') as string | null
  
  // 处理记录时间：直接存储用户输入的本地时间（数据库使用 timestamp 不带时区）
  // datetime-local 返回格式如 "2024-01-27T14:30:00"，直接存储即可
  const recordedAtInput = formData.get('recorded_at') as string
  // 如果用户输入了时间，直接使用；否则使用当前本地时间
  const recordedAt = recordedAtInput || new Date().toLocaleString('sv-SE').replace(' ', 'T')

  const { error } = await supabase
    .from('weight_records')
    .insert({
      user_id: user.id,
      weight_kg: weight,
      body_fat_percentage: bodyFat,
      muscle_mass_kg: muscleMass,
      notes,
      recorded_at: recordedAt,
    })

  if (error) {
    console.error('Error adding weight record:', error)
    return { error: '添加失败' }
  }

  revalidatePath('/')
  return { success: true }
}

export async function deleteWeightRecord(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return { error: '请先登录' }

  const { error } = await supabase
    .from('weight_records')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    console.error('Error deleting weight record:', error)
    return { error: '删除失败' }
  }

  revalidatePath('/')
  return { success: true }
}

// Diet Records Actions
export async function getDietRecords(date?: string, userId?: string) {
  try {
    const supabase = await createClient()
    
    let uid = userId
    if (!uid) {
      const { data: { user } } = await supabase.auth.getUser()
      uid = user?.id
    }
    if (!uid) return []

    let query = supabase
      .from('diet_records')
      .select('*')
      .eq('user_id', uid)
      .order('recorded_at', { ascending: false })

    if (date) {
      const startOfDay = new Date(date)
      startOfDay.setHours(0, 0, 0, 0)
      const endOfDay = new Date(date)
      endOfDay.setHours(23, 59, 59, 999)
      
      query = query
        .gte('recorded_at', startOfDay.toISOString())
        .lte('recorded_at', endOfDay.toISOString())
    } else {
      query = query.limit(50)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching diet records:', error)
      return []
    }

    return (data || []) as DietRecord[]
  } catch (error) {
    console.error('Error in getDietRecords:', error)
    return []
  }
}

export async function addDietRecord(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return { error: '请先登录' }

  const mealType = formData.get('meal_type') as DietRecord['meal_type']
  const foodName = formData.get('food_name') as string
  const calories = formData.get('calories') ? Number(formData.get('calories')) : null
  const protein = formData.get('protein') ? Number(formData.get('protein')) : null
  const carbs = formData.get('carbs') ? Number(formData.get('carbs')) : null
  const fat = formData.get('fat') ? Number(formData.get('fat')) : null
  const notes = formData.get('notes') as string | null
  const recordedAt = (formData.get('recorded_at') as string) || new Date().toISOString()

  const { error } = await supabase
    .from('diet_records')
    .insert({
      user_id: user.id,
      meal_type: mealType,
      food_name: foodName,
      calories,
      protein_g: protein,
      carbs_g: carbs,
      fat_g: fat,
      notes,
      recorded_at: recordedAt,
    })

  if (error) {
    console.error('Error adding diet record:', error)
    return { error: '添加失败' }
  }

  revalidatePath('/')
  return { success: true }
}

export async function deleteDietRecord(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return { error: '请先登录' }

  const { error } = await supabase
    .from('diet_records')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    console.error('Error deleting diet record:', error)
    return { error: '删除失败' }
  }

  revalidatePath('/')
  return { success: true }
}

// Exercise Plans Actions
export async function getExercisePlans(date?: string, userId?: string) {
  try {
    const supabase = await createClient()
    
    let uid = userId
    if (!uid) {
      const { data: { user } } = await supabase.auth.getUser()
      uid = user?.id
    }
    if (!uid) return []

    let query = supabase
      .from('exercise_plans')
      .select('*')
      .eq('user_id', uid)
      .order('scheduled_date', { ascending: true })

    if (date) {
      query = query.eq('scheduled_date', date)
    } else {
      query = query.limit(30)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching exercise plans:', error)
      return []
    }

    return (data || []) as ExercisePlan[]
  } catch (error) {
    console.error('Error in getExercisePlans:', error)
    return []
  }
}

export async function addExercisePlan(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return { error: '请先登录' }

  const exerciseType = formData.get('exercise_type') as string
  const exerciseName = formData.get('exercise_name') as string
  const durationMinutes = formData.get('duration_minutes') ? Number(formData.get('duration_minutes')) : null
  const caloriesBurned = formData.get('calories_burned') ? Number(formData.get('calories_burned')) : null
  const notes = formData.get('notes') as string | null
  const scheduledDate = (formData.get('scheduled_date') as string) || new Date().toISOString().split('T')[0]

  const { error } = await supabase
    .from('exercise_plans')
    .insert({
      user_id: user.id,
      exercise_type: exerciseType,
      exercise_name: exerciseName,
      duration_minutes: durationMinutes,
      calories_burned: caloriesBurned,
      notes,
      scheduled_date: scheduledDate,
      is_completed: false,
    })

  if (error) {
    console.error('Error adding exercise plan:', error)
    return { error: '添加失败' }
  }

  revalidatePath('/')
  return { success: true }
}

export async function toggleExerciseComplete(id: string, isCompleted: boolean) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return { error: '请先登录' }

  const { error } = await supabase
    .from('exercise_plans')
    .update({ is_completed: isCompleted })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    console.error('Error updating exercise plan:', error)
    return { error: '更新失败' }
  }

  revalidatePath('/')
  return { success: true }
}

export async function deleteExercisePlan(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return { error: '请先登录' }

  const { error } = await supabase
    .from('exercise_plans')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    console.error('Error deleting exercise plan:', error)
    return { error: '删除失败' }
  }

  revalidatePath('/')
  return { success: true }
}

// Subscription Actions
export async function getUserSubscription(userId?: string): Promise<UserSubscription | null> {
  try {
    const supabase = await createClient()
    
    let uid = userId
    if (!uid) {
      const { data: { user } } = await supabase.auth.getUser()
      uid = user?.id
    }
    if (!uid) return null

    const { data, error } = await supabase
      .from('user_subscriptions')
      .select('*')
      .eq('user_id', uid)
      .eq('is_active', true)
      .maybeSingle()

    if (error) {
      console.error('Error fetching subscription:', error)
      return null
    }

    // 检查订阅是否过期
    if (data && data.expires_at && new Date(data.expires_at) < new Date()) {
      // 订阅已过期，更新状态
      await supabase
        .from('user_subscriptions')
        .update({ is_active: false })
        .eq('id', data.id)
      return null
    }

    return data as UserSubscription | null
  } catch (error) {
    console.error('Error in getUserSubscription:', error)
    return null
  }
}

export async function getAIChatUsage(userId?: string): Promise<AIChatUsage | null> {
  try {
    const supabase = await createClient()
    
    let uid = userId
    if (!uid) {
      const { data: { user } } = await supabase.auth.getUser()
      uid = user?.id
    }
    if (!uid) return null

    const today = new Date().toISOString().split('T')[0]

    const { data, error } = await supabase
      .from('ai_chat_usage')
      .select('*')
      .eq('user_id', uid)
      .eq('date', today)
      .single()

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching chat usage:', error)
      return null
    }

    return data as AIChatUsage | null
  } catch (error) {
    console.error('Error in getAIChatUsage:', error)
    return null
  }
}

export async function incrementAIChatUsage(): Promise<{ success: boolean; messageCount: number } | { error: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return { error: '请先登录' }

  const today = new Date().toISOString().split('T')[0]

  // 先尝试获取今天的使用记录
  const { data: existingUsage } = await supabase
    .from('ai_chat_usage')
    .select('*')
    .eq('user_id', user.id)
    .eq('date', today)
    .single()

  if (existingUsage) {
    // 更新现有记录
    const { data, error } = await supabase
      .from('ai_chat_usage')
      .update({ 
        message_count: existingUsage.message_count + 1,
        updated_at: new Date().toISOString()
      })
      .eq('id', existingUsage.id)
      .select()
      .single()

    if (error) {
      console.error('Error updating chat usage:', error)
      return { error: '更新使用记录失败' }
    }

    return { success: true, messageCount: data.message_count }
  } else {
    // 创建新记录
    const { data, error } = await supabase
      .from('ai_chat_usage')
      .insert({
        user_id: user.id,
        date: today,
        message_count: 1,
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating chat usage:', error)
      return { error: '创建使用记录失败' }
    }

    return { success: true, messageCount: data.message_count }
  }
}

export async function updateSubscription(tier: SubscriptionTier): Promise<{ success: boolean } | { error: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return { error: '请先登录' }

  // 取消现有订阅
  await supabase
    .from('user_subscriptions')
    .update({ is_active: false })
    .eq('user_id', user.id)
    .eq('is_active', true)

  if (tier === 'free') {
    return { success: true }
  }

  // 创建新订阅（有效期30天）
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + 30)

  const { error } = await supabase
    .from('user_subscriptions')
    .insert({
      user_id: user.id,
      tier,
      started_at: new Date().toISOString(),
      expires_at: expiresAt.toISOString(),
      is_active: true,
    })

  if (error) {
    console.error('Error creating subscription:', error)
    return { error: '订阅创建失败' }
  }

  revalidatePath('/')
  return { success: true }
}
