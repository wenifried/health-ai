import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import crypto from 'crypto'
import type { SubscriptionTier } from '@/lib/types'

// Create admin client that bypasses RLS
function getSupabaseAdmin() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase admin credentials')
  }
  
  return createAdminClient(supabaseUrl, supabaseServiceKey)
}

// Verify the token and extract user ID
function verifyToken(token: string): { userId: string; tier: string } | null {
  try {
    const secret = process.env.CREEM_WEBHOOK_SECRET || 'default-secret'
    // Convert URL-safe base64 back to standard base64
    const base64 = token.replace(/-/g, '+').replace(/_/g, '/') + '=='.slice(0, (4 - token.length % 4) % 4)
    const decoded = Buffer.from(base64, 'base64').toString()
    const parts = decoded.split(':')
    
    if (parts.length < 4) return null
    
    const userId = parts[0]
    const tier = parts[1]
    const timestamp = parts[2]
    const signature = parts[3]
    
    // Verify signature
    const data = `${userId}:${tier}:${timestamp}`
    const expectedSig = crypto.createHmac('sha256', secret).update(data).digest('hex').slice(0, 16)
    
    if (signature !== expectedSig) return null
    
    // Check if token is not too old (1 hour max)
    const tokenTime = parseInt(timestamp)
    if (Date.now() - tokenTime > 60 * 60 * 1000) return null
    
    return { userId, tier }
  } catch {
    return null
  }
}

// This endpoint allows manual verification and activation of subscriptions
// Useful when webhooks don't work (e.g., in preview environments)
export async function POST(request: NextRequest) {
  try {
    const { session_id, tier, token } = await request.json()
    console.log('[v0] Verify request - session_id:', session_id, 'tier:', tier)

    // Verify token to get user ID
    if (!token) {
      console.log('[v0] Missing token')
      return NextResponse.json({ error: '缺少验证令牌' }, { status: 400 })
    }

    const tokenData = verifyToken(token)
    console.log('[v0] Token verification result:', tokenData)
    
    if (!tokenData) {
      return NextResponse.json({ error: '验证令牌无效或已过期' }, { status: 400 })
    }

    const userId = tokenData.userId
    const subscriptionTier = tier || tokenData.tier
    console.log('[v0] User ID:', userId, 'Subscription tier:', subscriptionTier)

    if (!subscriptionTier || !['professional', 'premium'].includes(subscriptionTier)) {
      return NextResponse.json({ error: '无效的订阅等级' }, { status: 400 })
    }

    const supabase = getSupabaseAdmin()
    console.log('[v0] Supabase admin client created')

    // 计算到期时间（30天后）
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 30)

    // Deactivate existing subscriptions first
    console.log('[v0] Deactivating existing subscriptions for user:', userId)
    const { error: deactivateError } = await supabase
      .from('user_subscriptions')
      .update({ is_active: false })
      .eq('user_id', userId)
      .eq('is_active', true)
    
    if (deactivateError) {
      console.log('[v0] Deactivate error (may be OK if no existing subscriptions):', deactivateError)
    }

    // Create new subscription
    const insertData = {
      user_id: userId,
      tier: subscriptionTier as SubscriptionTier,
      plan_type: subscriptionTier,
      is_active: true,
      started_at: new Date().toISOString(),
      expires_at: expiresAt.toISOString(),
      creem_subscription_id: session_id || `manual_${Date.now()}`,
      current_period_start: new Date().toISOString(),
      current_period_end: expiresAt.toISOString(),
    }
    console.log('[v0] Inserting subscription:', insertData)
    
    const { data: insertedData, error } = await supabase
      .from('user_subscriptions')
      .insert(insertData)
      .select()

    console.log('[v0] Insert result - data:', insertedData, 'error:', error)

    if (error) {
      console.error('[v0] Error creating subscription:', error)
      return NextResponse.json({ error: '订阅激活失败: ' + error.message }, { status: 500 })
    }

    return NextResponse.json({ 
      success: true, 
      tier: subscriptionTier,
      expires_at: expiresAt.toISOString()
    })
  } catch (error) {
    console.error('Verify subscription error:', error)
    return NextResponse.json(
      { error: '订阅验证失败' },
      { status: 500 }
    )
  }
}
