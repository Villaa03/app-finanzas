-- Migración inicial: modelo de datos de Fase 1.
-- Convenciones:
--   * Todos los montos son BIGINT en CENTAVOS (ej. $1.250.000 = 125000000).
--   * Tasas se guardan como fracción (0.24 = 24% EA; 0.02 = 2% mensual).
--   * Toda tabla tiene RLS. profiles se identifica por id = auth.uid();
--     el resto por user_id = auth.uid().

-- ---------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 80),
  moneda text not null default 'COP' check (moneda = 'COP'),
  created_at timestamptz not null default now()
);

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 80),
  tipo text not null check (tipo in ('efectivo', 'banco', 'billetera')),
  saldo_inicial bigint not null default 0,
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 60),
  tipo text not null check (tipo in ('ingreso', 'gasto')),
  icono text,
  color text,
  created_at timestamptz not null default now(),
  unique (user_id, nombre, tipo)
);

create table public.credit_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 80),
  cupo_total bigint not null check (cupo_total > 0),
  dia_corte smallint not null check (dia_corte between 1 and 31),
  dia_pago smallint not null check (dia_pago between 1 and 31),
  tasa_ea numeric(7, 4) not null default 0 check (tasa_ea >= 0),
  created_at timestamptz not null default now()
);

create table public.recurring_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 80),
  monto bigint not null check (monto > 0),
  frecuencia text not null check (
    frecuencia in ('diaria', 'semanal', 'quincenal', 'mensual', 'anual')
  ),
  dia_cobro smallint not null check (dia_cobro between 1 and 31),
  category_id uuid references public.categories (id) on delete set null,
  account_id uuid references public.accounts (id) on delete set null,
  card_id uuid references public.credit_cards (id) on delete set null,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.installment_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  card_id uuid not null references public.credit_cards (id) on delete cascade,
  descripcion text not null check (char_length(descripcion) between 1 and 120),
  monto_total bigint not null check (monto_total > 0),
  num_cuotas smallint not null check (num_cuotas between 1 and 360),
  tasa_mensual numeric(7, 4) not null default 0 check (tasa_mensual >= 0),
  fecha_compra date not null default current_date,
  created_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('ingreso', 'gasto', 'transferencia')),
  monto bigint not null check (monto > 0),
  fecha date not null default current_date,
  category_id uuid references public.categories (id) on delete set null,
  account_id uuid references public.accounts (id) on delete set null,
  card_id uuid references public.credit_cards (id) on delete set null,
  nota text,
  recurring_id uuid references public.recurring_payments (id) on delete set null,
  installment_plan_id uuid references public.installment_plans (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  monto_limite bigint not null check (monto_limite >= 0),
  mes date not null check (mes = date_trunc('month', mes)::date),
  created_at timestamptz not null default now(),
  unique (user_id, category_id, mes)
);

-- ---------------------------------------------------------------------------
-- Índices para las consultas habituales (por usuario y por fecha)
-- ---------------------------------------------------------------------------

create index accounts_user_id_idx on public.accounts (user_id);
create index categories_user_id_idx on public.categories (user_id);
create index credit_cards_user_id_idx on public.credit_cards (user_id);
create index transactions_user_fecha_idx on public.transactions (user_id, fecha desc);
create index transactions_category_idx on public.transactions (category_id);
create index transactions_card_idx on public.transactions (card_id);
create index recurring_user_activo_idx on public.recurring_payments (user_id, activo);
create index installment_plans_user_card_idx on public.installment_plans (user_id, card_id);
create index budgets_user_mes_idx on public.budgets (user_id, mes);

-- ---------------------------------------------------------------------------
-- Documentación de montos en centavos
-- ---------------------------------------------------------------------------

comment on column public.accounts.saldo_inicial is 'Centavos COP. Ej: 125000000 = $1.250.000';
comment on column public.credit_cards.cupo_total is 'Centavos COP';
comment on column public.credit_cards.tasa_ea is 'Tasa efectiva anual como fracción: 0.24 = 24%';
comment on column public.recurring_payments.monto is 'Centavos COP';
comment on column public.installment_plans.monto_total is 'Centavos COP';
comment on column public.installment_plans.tasa_mensual is 'Tasa mensual como fracción: 0.02 = 2%';
comment on column public.transactions.monto is 'Centavos COP, siempre positivo; el tipo define el signo';
comment on column public.budgets.monto_limite is 'Centavos COP';

-- ---------------------------------------------------------------------------
-- Perfil y categorías iniciales al crear usuario (SECURITY DEFINER para poder
-- insertar aunque RLS ya esté activo).
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nombre, moneda)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nombre', ''), split_part(new.email, '@', 1)),
    'COP'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.seed_default_categories(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.categories (user_id, nombre, tipo, icono, color) values
    (p_user, 'Nómina', 'ingreso', 'wallet', '#3ddc97'),
    (p_user, 'Freelance', 'ingreso', 'laptop', '#5aa9ff'),
    (p_user, 'Otros ingresos', 'ingreso', 'plus', '#8b9cad'),
    (p_user, 'Mercado', 'gasto', 'shopping-cart', '#f5b942'),
    (p_user, 'Transporte', 'gasto', 'bus', '#5aa9ff'),
    (p_user, 'Vivienda', 'gasto', 'home', '#a78bfa'),
    (p_user, 'Suscripciones', 'gasto', 'repeat', '#ff6b6b'),
    (p_user, 'Entretenimiento', 'gasto', 'film', '#f472b6'),
    (p_user, 'Salud', 'gasto', 'heart', '#34d399'),
    (p_user, 'Otros gastos', 'gasto', 'circle-dashed', '#8b9cad')
  on conflict (user_id, nombre, tipo) do nothing;
end;
$$;

create or replace function public.seed_categories_for_new_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.seed_default_categories(new.id);
  return new;
end;
$$;

create trigger on_profile_created
  after insert on public.profiles
  for each row execute function public.seed_categories_for_new_profile();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.credit_cards enable row level security;
alter table public.recurring_payments enable row level security;
alter table public.installment_plans enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- profiles: la llave primaria ES el usuario.
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = auth.uid());
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
-- Sin política de delete: el perfil se elimina por cascada al borrar el usuario.

-- accounts
create policy "accounts_select_own" on public.accounts
  for select to authenticated using (user_id = auth.uid());
create policy "accounts_insert_own" on public.accounts
  for insert to authenticated with check (user_id = auth.uid());
create policy "accounts_update_own" on public.accounts
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "accounts_delete_own" on public.accounts
  for delete to authenticated using (user_id = auth.uid());

-- categories
create policy "categories_select_own" on public.categories
  for select to authenticated using (user_id = auth.uid());
create policy "categories_insert_own" on public.categories
  for insert to authenticated with check (user_id = auth.uid());
create policy "categories_update_own" on public.categories
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "categories_delete_own" on public.categories
  for delete to authenticated using (user_id = auth.uid());

-- credit_cards
create policy "credit_cards_select_own" on public.credit_cards
  for select to authenticated using (user_id = auth.uid());
create policy "credit_cards_insert_own" on public.credit_cards
  for insert to authenticated with check (user_id = auth.uid());
create policy "credit_cards_update_own" on public.credit_cards
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "credit_cards_delete_own" on public.credit_cards
  for delete to authenticated using (user_id = auth.uid());

-- recurring_payments
create policy "recurring_payments_select_own" on public.recurring_payments
  for select to authenticated using (user_id = auth.uid());
create policy "recurring_payments_insert_own" on public.recurring_payments
  for insert to authenticated with check (user_id = auth.uid());
create policy "recurring_payments_update_own" on public.recurring_payments
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "recurring_payments_delete_own" on public.recurring_payments
  for delete to authenticated using (user_id = auth.uid());

-- installment_plans
create policy "installment_plans_select_own" on public.installment_plans
  for select to authenticated using (user_id = auth.uid());
create policy "installment_plans_insert_own" on public.installment_plans
  for insert to authenticated with check (user_id = auth.uid());
create policy "installment_plans_update_own" on public.installment_plans
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "installment_plans_delete_own" on public.installment_plans
  for delete to authenticated using (user_id = auth.uid());

-- transactions
create policy "transactions_select_own" on public.transactions
  for select to authenticated using (user_id = auth.uid());
create policy "transactions_insert_own" on public.transactions
  for insert to authenticated with check (user_id = auth.uid());
create policy "transactions_update_own" on public.transactions
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "transactions_delete_own" on public.transactions
  for delete to authenticated using (user_id = auth.uid());

-- budgets
create policy "budgets_select_own" on public.budgets
  for select to authenticated using (user_id = auth.uid());
create policy "budgets_insert_own" on public.budgets
  for insert to authenticated with check (user_id = auth.uid());
create policy "budgets_update_own" on public.budgets
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "budgets_delete_own" on public.budgets
  for delete to authenticated using (user_id = auth.uid());
