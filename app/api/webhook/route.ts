import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import type { WebhookEvent } from '@/lib/creem'

// Use service role for webhook handling (server-side only)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(request: NextRequest) {
  try {
    const payload = await request.text()
    const signature = request.headers.get('creem-signature') || ''

    // Verify webhook signature
    const crypto = require('crypto')
    const secret = process.env.CREEM_WEBHOOK_SECRET!
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex')

    // Use timing-safe comparison
    const isValid = signature.length === expectedSignature.length &&
      crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))

    if (!isValid) {
      console.error('Invalid webhook signature')
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }

    const event: WebhookEvent = JSON.parse(payload)
    console.log('Webhook event received:', event.type, event.id)

    switch (event.type) {
      case 'checkout.completed': {
        const { object } = event.data
        const userId = object.metadata?.user_id
        const planType = object.metadata?.plan_type || 'professional'

        if (!userId) {
          console.error('No user_id in webhook metadata')
          return NextResponse.json({ error: 'Missing user_id' }, { status: 400 })
        }

        // Map plan_type to tier
        const tier = planType === 'premium' ? 'premium' : 'professional'

        // 计算到期时间（30天后）
        const expiresAt = new Date()
        expiresAt.setDate(expiresAt.getDate() + 30)

        // Deactivate existing subscriptions first
        await supabaseAdmin
          .from('user_subscriptions')
          .update({ is_active: false })
          .eq('user_id', userId)
          .eq('is_active', true)

        // Create new subscription in database
        const { error } = await supabaseAdmin
          .from('user_subscriptions')
          .insert({
            user_id: userId,
            tier: tier,
            plan_type: planType,
            is_active: true,
            started_at: new Date().toISOString(),
            expires_at: expiresAt.toISOString(),
            creem_subscription_id: object.subscription?.id || object.id,
            creem_customer_id: object.customer?.id,
            current_period_start: object.subscription?.current_period_start || new Date().toISOString(),
            current_period_end: object.subscription?.current_period_end || expiresAt.toISOString(),
          })

        if (error) {
          console.error('Error creating subscription:', error)
          return NextResponse.json({ error: 'Database error' }, { status: 500 })
        }

        console.log('Subscription created for user:', userId, 'tier:', tier)
        break
      }

      case 'subscription.active':
      case 'subscription.renewed': {
        const { object } = event.data
        const subscription = object.subscription

        if (subscription) {
          const { error } = await supabaseAdmin
            .from('user_subscriptions')
            .update({
              is_active: true,
              current_period_start: subscription.current_period_start,
              current_period_end: subscription.current_period_end,
              updated_at: new Date().toISOString(),
            })
            .eq('creem_subscription_id', subscription.id)

          if (error) {
            console.error('Error updating subscription:', error)
          }
        }
        break
      }

      case 'subscription.canceled':
      case 'subscription.past_due':
      case 'subscription.paused': {
        const { object } = event.data
        const subscription = object.subscription

        if (subscription) {
          const { error } = await supabaseAdmin
            .from('user_subscriptions')
            .update({
              is_active: event.type === 'subscription.paused' ? true : false,
              updated_at: new Date().toISOString(),
            })
            .eq('creem_subscription_id', subscription.id)

          if (error) {
            console.error('Error updating subscription status:', error)
          }
        }
        break
      }

      default:
        console.log('Unhandled webhook event type:', event.type)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    )
  }
}

// Disable body parsing for webhook signature verification
export const config = {
  api: {
    bodyParser: false,
  },
}
