-- 健康管理系统数据库表结构

-- 用户健康档案表
create table if not exists public.health_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  birth_date date,
  gender text,
  height_cm numeric(5,2),
  target_weight_kg numeric(5,2),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.health_profiles enable row level security;

create policy "health_profiles_select_own" on public.health_profiles for select using (auth.uid() = id);
create policy "health_profiles_insert_own" on public.health_profiles for insert with check (auth.uid() = id);
create policy "health_profiles_update_own" on public.health_profiles for update using (auth.uid() = id);
create policy "health_profiles_delete_own" on public.health_profiles for delete using (auth.uid() = id);

-- 体重体脂记录表
create table if not exists public.weight_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recorded_at date not null default current_date,
  weight_kg numeric(5,2) not null,
  body_fat_percentage numeric(4,2),
  muscle_mass_kg numeric(5,2),
  bmi numeric(4,2),
  notes text,
  created_at timestamptz default now()
);

alter table public.weight_records enable row level security;

create policy "weight_records_select_own" on public.weight_records for select using (auth.uid() = user_id);
create policy "weight_records_insert_own" on public.weight_records for insert with check (auth.uid() = user_id);
create policy "weight_records_update_own" on public.weight_records for update using (auth.uid() = user_id);
create policy "weight_records_delete_own" on public.weight_records for delete using (auth.uid() = user_id);

-- 饮食记录表
create table if not exists public.diet_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recorded_at date not null default current_date,
  meal_type text not null, -- breakfast, lunch, dinner, snack
  food_name text not null,
  calories integer,
  protein_g numeric(5,2),
  carbs_g numeric(5,2),
  fat_g numeric(5,2),
  quantity text,
  notes text,
  created_at timestamptz default now()
);

alter table public.diet_records enable row level security;

create policy "diet_records_select_own" on public.diet_records for select using (auth.uid() = user_id);
create policy "diet_records_insert_own" on public.diet_records for insert with check (auth.uid() = user_id);
create policy "diet_records_update_own" on public.diet_records for update using (auth.uid() = user_id);
create policy "diet_records_delete_own" on public.diet_records for delete using (auth.uid() = user_id);

-- 运动计划表
create table if not exists public.exercise_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scheduled_date date not null,
  exercise_type text not null, -- cardio, strength, flexibility, sports
  exercise_name text not null,
  duration_minutes integer,
  calories_burned integer,
  sets integer,
  reps integer,
  weight_kg numeric(5,2),
  distance_km numeric(6,2),
  is_completed boolean default false,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.exercise_plans enable row level security;

create policy "exercise_plans_select_own" on public.exercise_plans for select using (auth.uid() = user_id);
create policy "exercise_plans_insert_own" on public.exercise_plans for insert with check (auth.uid() = user_id);
create policy "exercise_plans_update_own" on public.exercise_plans for update using (auth.uid() = user_id);
create policy "exercise_plans_delete_own" on public.exercise_plans for delete using (auth.uid() = user_id);

-- 自动创建用户健康档案的触发器函数
create or replace function public.handle_new_user_health_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.health_profiles (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_health_profile on auth.users;

create trigger on_auth_user_created_health_profile
  after insert on auth.users
  for each row
  execute function public.handle_new_user_health_profile();

-- 创建索引优化查询
create index if not exists idx_weight_records_user_date on public.weight_records(user_id, recorded_at desc);
create index if not exists idx_diet_records_user_date on public.diet_records(user_id, recorded_at desc);
create index if not exists idx_exercise_plans_user_date on public.exercise_plans(user_id, scheduled_date desc);
