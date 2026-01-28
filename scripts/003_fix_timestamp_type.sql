-- 将 timestamptz 改为 timestamp (不带时区)
-- 这样可以直接存储用户输入的本地时间，不做时区转换

ALTER TABLE weight_records 
ALTER COLUMN recorded_at TYPE timestamp USING recorded_at::timestamp;

ALTER TABLE diet_records 
ALTER COLUMN recorded_at TYPE timestamp USING recorded_at::timestamp;
