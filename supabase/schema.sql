-- ROYO.LOG Supabase 資料表結構
-- 使用方式：到 Supabase 左側選單「SQL Editor」→ New query → 貼上整段 → 按 Run。

create table if not exists public.posts (
  id text primary key,
  cat text not null default 'diary',
  title text not null,
  date date not null default current_date,
  read_mins integer not null default 1,
  excerpt text not null default '',
  lead text not null default '',
  cover text,
  movie jsonb,
  body_md text not null default '',
  draft boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_posts_date on public.posts (date desc);
create index if not exists idx_posts_draft_date on public.posts (draft, date desc);

create table if not exists public.journeys (
  slug text primary key,
  name text not null,
  place text not null,
  scope text not null default 'overseas',
  start_date date not null,
  end_date date not null,
  tone text not null default 'forest',
  cover text,
  excerpt text not null default '',
  tags text[] not null default '{}',
  data jsonb not null default '{}'::jsonb,
  draft boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_journeys_start_date on public.journeys (start_date desc);

-- 開啟 Row Level Security（只允許後端 Secret Key 讀寫，外部無法直接操作）
alter table public.posts enable row level security;
alter table public.journeys enable row level security;
