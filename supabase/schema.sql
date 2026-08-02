-- ============================================================
-- 木木识字 · Supabase 云端同步 表结构
-- 使用方式：登录 Supabase 控制台 -> SQL Editor -> 粘贴本文件 -> Run
-- 需要开启「Email 登录」（Authentication -> Providers -> Email 打开）
-- ============================================================

-- 生成 UUID 所需扩展（Supabase 默认已带，保险起见）
create extension if not exists "pgcrypto";

-- 每个「小朋友」一行；整库(sql.js 二进制)以 base64 文本存储
create table if not exists public.children (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null,
  avatar      text not null default '🌱',
  pin         text default '',
  db_base64   text,
  updated_at  timestamptz not null default now()
);

create index if not exists children_user_idx on public.children(user_id);

-- 行级安全：每个登录用户只能读写自己的数据
alter table public.children enable row level security;

drop policy if exists "children_owner" on public.children;
create policy "children_owner" on public.children
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
