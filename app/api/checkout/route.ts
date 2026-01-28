import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createCheckoutSession } from '@/lib/creem'
import crypto from 'crypto'

// Generate a simple verification token using URL-safe base64
function generateVerificationToken(userId: string, tier: string): string {
  const secret = process.env.CREEM_WEBHOOK_SECRET || 'default-secret'
  const data = `${userId}:${tier}:${Date.now()}`
  const signature = crypto.createHmac('sha256', secret).update(data).digest('hex').slice(0, 16)
  // Base64 encode and make URL-safe by replacing + with - and / with _
  const base64 = Buffer.from(`${data}:${signature}`).toString('base64')
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: '请先登录' }, { status: 401 })
    }

    const body = await request.json()
    const { product_id, plan_type } = body

    if (!product_id) {
      return NextResponse.json({ error: '缺少产品ID，请确保已配置 NEXT_PUBLIC_CREEM_PRODUCT_PROFESSIONAL 或 NEXT_PUBLIC_CREEM_PRODUCT_PREMIUM 环境变量' }, { status: 400 })
    }

    // Get the base URL for success redirect
    const baseUrl = request.headers.get('origin') || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

    // Create checkout session with Creem
    const tier = plan_type || 'professional'
    
    // Generate verification token that includes user ID
    const verifyToken = generateVerificationToken(user.id, tier)
    
    const checkout = await createCheckoutSession({
      product_id,
      success_url: `${baseUrl}/checkout/success?session_id={CHECKOUT_ID}&tier=${tier}&token=${verifyToken}`,
      request_id: `${user.id}-${Date.now()}`,
      metadata: {
        user_id: user.id,
        user_email: user.email || '',
        plan_type: tier,
      },
    })

    return NextResponse.json({ 
      checkout_url: checkout.checkout_url,
      session_id: checkout.id 
    })
  } catch (error) {
    console.error('Checkout error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '创建支付会话失败' },
      { status: 500 }
    )
  }
}
