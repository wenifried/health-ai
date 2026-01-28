// Creem Payment Integration
// Documentation: https://docs.creem.io

const CREEM_API_KEY = process.env.CREEM_API_KEY!
const CREEM_API_BASE_URL = process.env.CREEM_API_BASE_URL || 'https://test-api.creem.io'

interface CreateCheckoutParams {
  product_id: string
  success_url: string
  request_id?: string
  customer_id?: string
  metadata?: Record<string, string>
}

interface CheckoutSession {
  id: string
  checkout_url: string
  status: string
  expires_at: string
}

interface CreemCustomer {
  id: string
  email: string
  name?: string
}

interface CreemSubscription {
  id: string
  status: 'active' | 'canceled' | 'past_due' | 'paused'
  product_id: string
  current_period_start: string
  current_period_end: string
  customer: CreemCustomer
}

export async function createCheckoutSession(params: CreateCheckoutParams): Promise<CheckoutSession> {
  const response = await fetch(`${CREEM_API_BASE_URL}/v1/checkouts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': CREEM_API_KEY,
    },
    body: JSON.stringify(params),
  })

  if (!response.ok) {
    const error = await response.text()
    console.error('Creem checkout error:', error)
    throw new Error(`Failed to create checkout session: ${error}`)
  }

  return response.json()
}

export async function getSubscription(subscriptionId: string): Promise<CreemSubscription> {
  const response = await fetch(`${CREEM_API_BASE_URL}/v1/subscriptions/${subscriptionId}`, {
    method: 'GET',
    headers: {
      'x-api-key': CREEM_API_KEY,
    },
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to get subscription: ${error}`)
  }

  return response.json()
}

export async function cancelSubscription(subscriptionId: string): Promise<CreemSubscription> {
  const response = await fetch(`${CREEM_API_BASE_URL}/v1/subscriptions/${subscriptionId}/cancel`, {
    method: 'POST',
    headers: {
      'x-api-key': CREEM_API_KEY,
    },
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to cancel subscription: ${error}`)
  }

  return response.json()
}

// Webhook signature verification
export function verifyWebhookSignature(payload: string, signature: string): boolean {
  const crypto = require('crypto')
  const secret = process.env.CREEM_WEBHOOK_SECRET!
  
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex')
  
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  )
}

// Webhook event types
export type WebhookEventType = 
  | 'checkout.completed'
  | 'subscription.active'
  | 'subscription.canceled'
  | 'subscription.past_due'
  | 'subscription.paused'
  | 'subscription.renewed'

export interface WebhookEvent {
  id: string
  type: WebhookEventType
  data: {
    object: {
      id: string
      customer: CreemCustomer
      product: {
        id: string
        name: string
      }
      subscription?: CreemSubscription
      metadata?: Record<string, string>
    }
  }
  created_at: string
}
