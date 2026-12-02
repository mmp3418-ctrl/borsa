-- Borsa platform schema (run in Supabase SQL Editor)
-- Matches src/types/platform.ts + news visibility settings.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Platform / currency / news master settings (singleton row id = 'default')
-- ---------------------------------------------------------------------------
create table if not exists public.platform_settings (
  id text primary key default 'default',
  platform_name_ar text not null default 'منصة التحليل المالي',
  platform_name_en text not null default 'Financial Analysis Platform',
  hero_subtitle_ar text not null default 'متابعة الأسواق العالمية وتحليل الأسهم لحظياً',
  hero_subtitle_en text not null default 'Track global markets and stocks in real time',
  usd_to_lyd_rate numeric not null default 7.5,
  news_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id)
values ('default')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Active / enabled watchlist stocks (Admin-managed)
-- ---------------------------------------------------------------------------
create table if not exists public.watchlist_stocks (
  id text primary key,
  symbol text not null,
  name_ar text not null,
  name_en text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create index if not exists watchlist_stocks_active_sort_idx
  on public.watchlist_stocks (is_active, sort_order);

-- ---------------------------------------------------------------------------
-- Per-stock analysis / notes / predictions
-- ---------------------------------------------------------------------------
create table if not exists public.market_predictions (
  id text primary key,
  asset_name_ar text not null,
  asset_name_en text not null default '',
  symbol text not null default '',
  signal text not null check (signal in ('buy', 'sell', 'watch')),
  entry_price numeric not null default 0,
  target_price numeric not null default 0,
  stop_loss numeric not null default 0,
  note_ar text not null default '',
  note_en text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create index if not exists market_predictions_symbol_idx
  on public.market_predictions (symbol);

create index if not exists market_predictions_active_sort_idx
  on public.market_predictions (is_active, sort_order);

-- ---------------------------------------------------------------------------
-- Hidden Finnhub news item ids (stringified)
-- ---------------------------------------------------------------------------
create table if not exists public.hidden_news_items (
  news_id text primary key,
  headline text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- updated_at helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists platform_settings_set_updated_at on public.platform_settings;
create trigger platform_settings_set_updated_at
before update on public.platform_settings
for each row execute function public.set_updated_at();

drop trigger if exists watchlist_stocks_set_updated_at on public.watchlist_stocks;
create trigger watchlist_stocks_set_updated_at
before update on public.watchlist_stocks
for each row execute function public.set_updated_at();

drop trigger if exists market_predictions_set_updated_at on public.market_predictions;
create trigger market_predictions_set_updated_at
before update on public.market_predictions
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Realtime publication
-- ---------------------------------------------------------------------------
alter table public.platform_settings replica identity full;
alter table public.watchlist_stocks replica identity full;
alter table public.market_predictions replica identity full;
alter table public.hidden_news_items replica identity full;

do $$
begin
  begin
    alter publication supabase_realtime add table public.platform_settings;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.watchlist_stocks;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.market_predictions;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.hidden_news_items;
  exception when duplicate_object then null;
  end;
end $$;

-- ---------------------------------------------------------------------------
-- RLS: public read + write via publishable key (Admin is client-side today).
-- Tighten with auth later if you add signed-in admins.
-- ---------------------------------------------------------------------------
alter table public.platform_settings enable row level security;
alter table public.watchlist_stocks enable row level security;
alter table public.market_predictions enable row level security;
alter table public.hidden_news_items enable row level security;

drop policy if exists "platform_settings_public_all" on public.platform_settings;
create policy "platform_settings_public_all"
  on public.platform_settings for all
  using (true) with check (true);

drop policy if exists "watchlist_stocks_public_all" on public.watchlist_stocks;
create policy "watchlist_stocks_public_all"
  on public.watchlist_stocks for all
  using (true) with check (true);

drop policy if exists "market_predictions_public_all" on public.market_predictions;
create policy "market_predictions_public_all"
  on public.market_predictions for all
  using (true) with check (true);

drop policy if exists "hidden_news_items_public_all" on public.hidden_news_items;
create policy "hidden_news_items_public_all"
  on public.hidden_news_items for all
  using (true) with check (true);
