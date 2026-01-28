-- Add Creem payment integration fields to user_subscriptions table

-- Add creem_subscription_id column
ALTER TABLE user_subscriptions 
ADD COLUMN IF NOT EXISTS creem_subscription_id TEXT;

-- Add creem_customer_id column
ALTER TABLE user_subscriptions 
ADD COLUMN IF NOT EXISTS creem_customer_id TEXT;

-- Add plan_type column (replacing tier for flexibility)
ALTER TABLE user_subscriptions 
ADD COLUMN IF NOT EXISTS plan_type TEXT DEFAULT 'free';

-- Add current_period_start column
ALTER TABLE user_subscriptions 
ADD COLUMN IF NOT EXISTS current_period_start TIMESTAMPTZ;

-- Add current_period_end column
ALTER TABLE user_subscriptions 
ADD COLUMN IF NOT EXISTS current_period_end TIMESTAMPTZ;

-- Create index on creem_subscription_id for faster webhook lookups
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_creem_subscription_id 
ON user_subscriptions(creem_subscription_id);

-- Create index on creem_customer_id for customer lookups
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_creem_customer_id 
ON user_subscriptions(creem_customer_id);

-- Add policy for service role to update subscriptions via webhooks
-- This allows the webhook handler to update any user's subscription
CREATE POLICY "Service role can manage all subscriptions" ON user_subscriptions
  FOR ALL USING (true) WITH CHECK (true);
