-- 修复 ai_chat_usage 表结构
-- 删除旧表（如果存在）
DROP TABLE IF EXISTS ai_chat_usage;

-- 重新创建 ai_chat_usage 表，使用 date 字段
CREATE TABLE ai_chat_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  message_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- 启用 RLS
ALTER TABLE ai_chat_usage ENABLE ROW LEVEL SECURITY;

-- AI 使用记录策略
DROP POLICY IF EXISTS "Users can view own usage" ON ai_chat_usage;
CREATE POLICY "Users can view own usage" ON ai_chat_usage
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own usage" ON ai_chat_usage;
CREATE POLICY "Users can insert own usage" ON ai_chat_usage
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own usage" ON ai_chat_usage;
CREATE POLICY "Users can update own usage" ON ai_chat_usage
  FOR UPDATE USING (auth.uid() = user_id);

-- 更新时间触发器
DROP TRIGGER IF EXISTS update_ai_chat_usage_updated_at ON ai_chat_usage;
CREATE TRIGGER update_ai_chat_usage_updated_at
  BEFORE UPDATE ON ai_chat_usage
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 同时修复 user_subscriptions 表的唯一约束（改为允许多条记录）
ALTER TABLE user_subscriptions DROP CONSTRAINT IF EXISTS user_subscriptions_user_id_key;
