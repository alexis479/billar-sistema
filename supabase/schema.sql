-- ============================================================================
-- Billiards Pro Admin — Esquema de Base de Datos para Supabase (PostgreSQL)
-- Ejecuta este archivo en: Supabase Dashboard > SQL Editor > New query
-- ============================================================================

-- Extensión para UUIDs
create extension if not exists "pgcrypto";

-- Helper para updated_at automático
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- 1. Configuración general del negocio (fila única id = 1)
create table if not exists public.settings (
  id integer primary key check (id = 1),
  business_name text not null default 'Billiards Pro Admin',
  address text not null default 'Av. Principal #124, Centro',
  phone text not null default '+52 55 1234 5678',
  tax_id text not null default 'BPA-240101-XYZ',
  currency text not null default 'MXN',
  currency_symbol text not null default '$',
  language text not null default 'es',
  dark_mode boolean not null default true,
  tax_rate numeric(5,2) not null default 0.00,
  rate_base numeric(10,2) not null default 120.00,
  rate_weekend numeric(10,2) not null default 160.00,
  rate_vip numeric(10,2) not null default 220.00,
  receipt_header text not null default '¡Gracias por visitar Billiards Pro!',
  receipt_footer text not null default 'Conserva tu ticket para cualquier aclaración.',
  points_per_100 integer not null default 10,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_settings_updated_at on public.settings;
create trigger trg_settings_updated_at
  before update on public.settings
  for each row execute function public.handle_updated_at();

-- 2. Clientes y Membresías
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null default '',
  email text not null default '',
  tier text not null default 'Regular' check (tier in ('Oro', 'Plata', 'Bronce', 'Regular')),
  points integer not null default 0,
  visits integer not null default 0,
  total_spent numeric(12,2) not null default 0,
  last_visit timestamptz not null default now(),
  notes text not null default '',
  avatar_color text not null default '#0ea5e9',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_customers_updated_at on public.customers;
create trigger trg_customers_updated_at
  before update on public.customers
  for each row execute function public.handle_updated_at();

create index if not exists idx_customers_name on public.customers (name);
create index if not exists idx_customers_tier on public.customers (tier);

-- 3. Mesas de Billar
create table if not exists public.billiard_tables (
  id uuid primary key default gen_random_uuid(),
  number integer unique not null,
  name text not null,
  table_type text not null default 'Pool' check (table_type in ('Pool', 'Carambola', 'Snooker', 'VIP')),
  status text not null default 'disponible' check (status in ('disponible', 'ocupada', 'reservada', 'mantenimiento')),
  rate_tier text not null default 'base' check (rate_tier in ('base', 'weekend', 'vip')),
  hourly_rate numeric(10,2) not null default 120.00,
  session_started_at timestamptz,
  session_customer_id uuid references public.customers(id) on delete set null,
  session_customer_name text,
  session_notes text,
  reserved_for text,
  reserved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_billiard_tables_updated_at on public.billiard_tables;
create trigger trg_billiard_tables_updated_at
  before update on public.billiard_tables
  for each row execute function public.handle_updated_at();

create index if not exists idx_billiard_tables_status on public.billiard_tables (status);

-- 4. Productos e Inventario
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sku text not null default '',
  category text not null default 'Bebidas' check (category in ('Bebidas', 'Comida', 'Botanas', 'Accesorios')),
  stock integer not null default 0,
  min_stock integer not null default 15,
  purchase_price numeric(10,2) not null default 0,
  sale_price numeric(10,2) not null default 0,
  image_url text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.handle_updated_at();

create index if not exists idx_products_category on public.products (category);
create index if not exists idx_products_active on public.products (active);

-- 5. Comandas Abiertas (consumo cargado a cada mesa antes de cobrar)
create table if not exists public.active_orders (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references public.billiard_tables(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  category text not null default 'Bebidas',
  quantity integer not null check (quantity > 0),
  unit_price numeric(10,2) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_active_orders_updated_at on public.active_orders;
create trigger trg_active_orders_updated_at
  before update on public.active_orders
  for each row execute function public.handle_updated_at();

create index if not exists idx_active_orders_table_id on public.active_orders (table_id);

-- 6. Reservas y Torneos
create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  table_id uuid references public.billiard_tables(id) on delete set null,
  table_label text not null default '',
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  customer_phone text not null default '',
  title text not null,
  reservation_type text not null default 'reserva' check (reservation_type in ('reserva', 'torneo', 'vip', 'evento')),
  day_date date not null,
  start_hour numeric(4,2) not null check (start_hour >= 0 and start_hour < 24),
  duration_hours numeric(4,2) not null default 1.5 check (duration_hours > 0),
  status text not null default 'confirmada' check (status in ('confirmada', 'pendiente', 'cancelada', 'completada')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_reservations_updated_at on public.reservations;
create trigger trg_reservations_updated_at
  before update on public.reservations
  for each row execute function public.handle_updated_at();

create index if not exists idx_reservations_day_date on public.reservations (day_date);

-- 7. Ventas y Tickets Cobrados
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  ticket_number text not null default '',
  table_id uuid references public.billiard_tables(id) on delete set null,
  table_number integer,
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null default 'Público General',
  sale_type text not null default 'pos' check (sale_type in ('mesa', 'pos', 'mixta')),
  table_minutes integer not null default 0,
  table_amount numeric(10,2) not null default 0,
  items_amount numeric(10,2) not null default 0,
  subtotal numeric(10,2) not null default 0,
  tax_rate numeric(5,2) not null default 0.00,
  tax_amount numeric(10,2) not null default 0,
  discount_amount numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0,
  payment_method text not null default 'efectivo' check (payment_method in ('efectivo', 'qr')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_sales_created_at on public.sales (created_at desc);

-- 8. Detalle de Ventas (Productos por ticket)
create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  category text not null default 'Bebidas',
  quantity integer not null check (quantity > 0),
  unit_price numeric(10,2) not null,
  subtotal numeric(10,2) not null
);

create index if not exists idx_sale_items_sale_id on public.sale_items (sale_id);

-- 9. Usuarios y Roles del Personal
create table if not exists public.staff_users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text unique not null,
  role text not null default 'Cajero' check (role in ('Admin', 'Cajero', 'Mesero')),
  active boolean not null default true,
  last_login timestamptz,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Permisos para roles anon / authenticated (requerido en proyectos nuevos de Supabase)
-- ============================================================================
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- ============================================================================
-- Row Level Security (RLS)
-- NOTA: Para inicio rápido con la clave anon en un panel privado/interno,
-- las siguientes políticas permiten lectura y escritura. Si habilitas
-- Supabase Auth en producción, cambia `using (true)` por `auth.role() = 'authenticated'`.
-- ============================================================================
alter table public.settings enable row level security;
alter table public.customers enable row level security;
alter table public.billiard_tables enable row level security;
alter table public.products enable row level security;
alter table public.active_orders enable row level security;
alter table public.reservations enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.staff_users enable row level security;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'settings', 'customers', 'billiard_tables', 'products',
    'active_orders', 'reservations', 'sales', 'sale_items', 'staff_users'
  ] loop
    execute format('drop policy if exists "allow_all_%s" on public.%I', tbl, tbl);
    execute format(
      'create policy "allow_all_%s" on public.%I for all using (true) with check (true)',
      tbl, tbl
    );
  end loop;
end $$;

-- ============================================================================
-- Realtime (opcional, para sincronizar múltiples pantallas en vivo)
-- ============================================================================
alter publication supabase_realtime add table public.billiard_tables;
alter publication supabase_realtime add table public.active_orders;
alter publication supabase_realtime add table public.reservations;
alter publication supabase_realtime add table public.products;
alter publication supabase_realtime add table public.sales;
