-- 修复 weight_records 表的 recorded_at 字段类型
-- 从 date 改为 timestamptz 以支持存储精确的时分秒

-- 修改 weight_records 表
ALTER TABLE public.weight_records 
ALTER COLUMN recorded_at TYPE timestamptz 
USING recorded_at::timestamptz;

-- 设置默认值为当前时间戳
ALTER TABLE public.weight_records 
ALTER COLUMN recorded_at SET DEFAULT now();

-- 同样修复 diet_records 表
ALTER TABLE public.diet_records 
ALTER COLUMN recorded_at TYPE timestamptz 
USING recorded_at::timestamptz;

ALTER TABLE public.diet_records 
ALTER COLUMN recorded_at SET DEFAULT now();

-- 重建索引以优化查询性能
DROP INDEX IF EXISTS idx_weight_records_user_date;
DROP INDEX IF EXISTS idx_diet_records_user_date;

CREATE INDEX idx_weight_records_user_date ON public.weight_records(user_id, recorded_at DESC);
CREATE INDEX idx_diet_records_user_date ON public.diet_records(user_id, recorded_at DESC);
