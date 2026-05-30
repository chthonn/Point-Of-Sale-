-- ============================================================
-- ZimPOS Database Schema for Supabase
-- Run this in Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ─── USERS (extends auth.users) ─────────────────────────────
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  business_name text,
  role text not null default 'admin' check (role in ('admin', 'cashier')),
  subscription_status text not null default 'trial' check (subscription_status in ('trial', 'active', 'expired')),
  plan_type text not null default 'trial' check (plan_type in ('trial', 'basic', 'pro')),
  created_at timestamptz not null default now()
);

-- ─── SUBSCRIPTIONS ──────────────────────────────────────────
create table if not exists public.subscriptions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  plan_type text not null default 'trial' check (plan_type in ('trial', 'basic', 'pro')),
  status text not null default 'trial' check (status in ('trial', 'active', 'expired', 'cancelled')),
  start_date timestamptz not null default now(),
  end_date timestamptz not null,
  created_at timestamptz not null default now()
);

-- ─── PRODUCTS ───────────────────────────────────────────────
create table if not exists public.products (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null,
  buy_price numeric(10,2) not null default 0,
  sell_price numeric(10,2) not null,
  stock integer not null default 0,
  low_stock_alert integer not null default 5,
  barcode text,
  category text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ─── SALES ──────────────────────────────────────────────────
create table if not exists public.sales (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  total numeric(10,2) not null default 0,
  profit numeric(10,2) not null default 0,
  payment_method text not null default 'cash' check (payment_method in ('cash', 'ecocash', 'card', 'transfer')),
  currency text not null default 'USD' check (currency in ('USD', 'ZIG')),
  status text not null default 'completed' check (status in ('completed', 'offline', 'synced', 'refunded')),
  created_at timestamptz not null default now()
);

-- ─── SALE ITEMS ─────────────────────────────────────────────
create table if not exists public.sale_items (
  id uuid primary key default uuid_generate_v4(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  quantity integer not null,
  price numeric(10,2) not null,
  buy_price numeric(10,2) not null default 0,
  created_at timestamptz not null default now()
);

-- ─── INDEXES ────────────────────────────────────────────────
create index if not exists idx_products_user_id on public.products(user_id);
create index if not exists idx_sales_user_id on public.sales(user_id);
create index if not exists idx_sales_created_at on public.sales(created_at desc);
create index if not exists idx_sale_items_sale_id on public.sale_items(sale_id);
create index if not exists idx_subscriptions_user_id on public.subscriptions(user_id);

-- ─── AUTO UPDATE updated_at ─────────────────────────────────
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger products_updated_at
  before update on public.products
  for each row execute function update_updated_at();

-- ─── ROW LEVEL SECURITY ─────────────────────────────────────
alter table public.users enable row level security;
alter table public.subscriptions enable row level security;
alter table public.products enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;

-- Users: can only access own row
create policy "users_own" on public.users
  for all using (auth.uid() = id);

-- Subscriptions: own rows only
create policy "subscriptions_own" on public.subscriptions
  for all using (auth.uid() = user_id);

-- Products: own rows only
create policy "products_own" on public.products
  for all using (auth.uid() = user_id);

-- Sales: own rows only
create policy "sales_own" on public.sales
  for all using (auth.uid() = user_id);

-- Sale items: accessible via sale ownership
create policy "sale_items_own" on public.sale_items
  for all using (
    exists (
      select 1 from public.sales
      where sales.id = sale_items.sale_id
        and sales.user_id = auth.uid()
    )
  );

-- ─── SEED SAMPLE DATA (optional) ────────────────────────────
-- Uncomment and replace <YOUR_USER_ID> with a real user UUID after registering:
/*
insert into public.products (user_id, name, buy_price, sell_price, stock, low_stock_alert) values
  ('<YOUR_USER_ID>', 'Coca Cola 500ml', 0.50, 0.80, 50, 10),
  ('<YOUR_USER_ID>', 'Bread (700g)', 0.80, 1.20, 20, 5),
  ('<YOUR_USER_ID>', 'Sugar (2kg)', 1.50, 2.00, 30, 5),
  ('<YOUR_USER_ID>', 'Cooking Oil 750ml', 1.80, 2.50, 15, 3),
  ('<YOUR_USER_ID>', 'Fanta 500ml', 0.50, 0.80, 40, 10),
  ('<YOUR_USER_ID>', 'Mazoe Orange 2L', 2.00, 3.00, 12, 3);
*/
