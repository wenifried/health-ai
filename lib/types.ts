export interface HealthProfile {
  id: string
  display_name: string | null
  birth_date: string | null
  gender: string | null
  height_cm: number | null
  target_weight_kg: number | null
  created_at: string
  updated_at: string
}

export interface WeightRecord {
  id: string
  user_id: string
  weight_kg: number
  body_fat_percentage: number | null
  muscle_mass_kg: number | null
  bmi: number | null
  recorded_at: string
  notes: string | null
  created_at: string
}

export interface DietRecord {
  id: string
  user_id: string
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  food_name: string
  calories: number | null
  protein_g: number | null
  carbs_g: number | null
  fat_g: number | null
  quantity: string | null
  recorded_at: string
  notes: string | null
  created_at: string
}

export interface ExercisePlan {
  id: string
  user_id: string
  exercise_type: string
  exercise_name: string
  duration_minutes: number | null
  calories_burned: number | null
  sets: number | null
  reps: number | null
  weight_kg: number | null
  distance_km: number | null
  scheduled_date: string
  is_completed: boolean
  notes: string | null
  created_at: string
  updated_at: string
}

export const MEAL_TYPES = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
  snack: '加餐',
} as const

export const INTENSITY_LEVELS = {
  low: '低强度',
  medium: '中等强度',
  high: '高强度',
} as const

// 订阅相关类型
export type SubscriptionTier = 'free' | 'professional' | 'premium'

export interface UserSubscription {
  id: string
  user_id: string
  tier: SubscriptionTier
  started_at: string
  expires_at: string | null
  is_active: boolean
  // Creem 支付相关字段
  creem_subscription_id: string | null
  creem_customer_id: string | null
  plan_type: 'one_time' | 'subscription' | null
  current_period_start: string | null
  current_period_end: string | null
  created_at: string
  updated_at: string
}

export interface AIChatUsage {
  id: string
  user_id: string
  date: string
  message_count: number
  created_at: string
  updated_at: string
}

export const SUBSCRIPTION_TIERS = {
  free: {
    name: '免费版',
    price: 0,
    priceLabel: '免费',
    dailyLimit: 5,
    features: [
      '每日 5 次 AI 对话',
      '基础健康建议',
      '通用运动推荐',
      '基础饮食指导',
    ],
  },
  professional: {
    name: '专业版',
    price: 19.9,
    priceLabel: '¥19.9/月',
    dailyLimit: 50,
    features: [
      '每日 50 次 AI 对话',
      '个性化 AI 计划定制',
      '基础身体数据分析',
      '智能饮食方案',
      '运动计划优化',
    ],
  },
  premium: {
    name: '尊享版',
    price: 29.9,
    priceLabel: '¥29.9/月',
    dailyLimit: -1, // 无限制
    features: [
      '无限 AI 对话',
      '专家级健康咨询',
      '深度专业数据解读',
      '一对一定制方案',
      '优先响应服务',
      '高级健康报告',
    ],
  },
} as const
