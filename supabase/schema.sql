-- ROYO.LOG Supabase 資料表結構（tb_ 前綴 + CHECK 約束 + 軟刪除 + 自動 updated_at）
-- 使用方式：到 Supabase 左側選單「SQL Editor」→ New query → 貼上整段 → 按 Run。

-- ── 1. 自動更新 updated_at 的 Trigger Function ─────────────
create or replace function public.fn_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ── 2. 旅遊行程表（tb_journeys） ───────────────────────────
create table if not exists public.tb_journeys (
  slug        text primary key,
  name        text not null,
  place       text not null,
  scope       text not null default 'overseas'
                check (scope in ('overseas', 'domestic')),
  start_date  date not null,
  end_date    date not null,
  tone        text not null default 'forest'
                check (tone in ('forest', 'wood', 'deep')),
  cover       text,
  excerpt     text not null default '',
  tags        text[] not null default '{}',
  data        jsonb not null default '{}'::jsonb,
  draft       boolean not null default false,
  deleted_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint chk_tb_journeys_date_range check (end_date >= start_date)
);

create index if not exists idx_tb_journeys_active_start
  on public.tb_journeys (start_date desc)
  where deleted_at is null;

drop trigger if exists trg_tb_journeys_updated_at on public.tb_journeys;
create trigger trg_tb_journeys_updated_at
  before update on public.tb_journeys
  for each row execute function public.fn_set_updated_at();

-- ── 3. 日誌與電影心得表（tb_posts） ────────────────────────
create table if not exists public.tb_posts (
  id           text primary key,
  cat          text not null default 'diary'
                 check (cat in ('diary', 'web', 'ai', 'unbox', 'movie')),
  title        text not null,
  date         date not null default current_date,
  read_mins    integer not null default 1
                 check (read_mins >= 1),
  excerpt      text not null default '',
  lead         text not null default '',
  cover        text,
  tags         text[] not null default '{}',
  journey_slug text references public.tb_journeys(slug) on delete set null,
  movie        jsonb,
  body_md      text not null default '',
  draft        boolean not null default false,
  deleted_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists idx_tb_posts_active_date
  on public.tb_posts (date desc, created_at desc)
  where deleted_at is null;

create index if not exists idx_tb_posts_journey_slug
  on public.tb_posts (journey_slug)
  where journey_slug is not null and deleted_at is null;

drop trigger if exists trg_tb_posts_updated_at on public.tb_posts;
create trigger trg_tb_posts_updated_at
  before update on public.tb_posts
  for each row execute function public.fn_set_updated_at();

-- ── 4. R2 上傳照片索引表（tb_media） ───────────────────────
create table if not exists public.tb_media (
  id           uuid primary key default gen_random_uuid(),
  r2_key       text not null unique,
  public_url   text not null,
  folder       text not null default 'journal'
                 check (folder in ('journal', 'journey', 'cover')),
  size_bytes   integer,
  post_id      text references public.tb_posts(id) on delete set null,
  journey_slug text references public.tb_journeys(slug) on delete set null,
  created_at   timestamptz not null default now()
);

create index if not exists idx_tb_media_created_at
  on public.tb_media (created_at desc);

-- ── 5. 開啟 Row Level Security（只允許後端 Secret Key 讀寫） ─
alter table public.tb_journeys enable row level security;
alter table public.tb_posts enable row level security;
alter table public.tb_media enable row level security;
