-- Ajustes de Fase 2.
-- 1) user_id por defecto = usuario autenticado: los servicios no lo envían.
-- 2) Las transferencias necesitan cuenta destino para calcular saldos.

alter table public.accounts alter column user_id set default auth.uid();
alter table public.categories alter column user_id set default auth.uid();
alter table public.credit_cards alter column user_id set default auth.uid();
alter table public.recurring_payments alter column user_id set default auth.uid();
alter table public.installment_plans alter column user_id set default auth.uid();
alter table public.transactions alter column user_id set default auth.uid();
alter table public.budgets alter column user_id set default auth.uid();

alter table public.transactions
  add column cuenta_destino_id uuid references public.accounts (id) on delete set null;

comment on column public.transactions.cuenta_destino_id is
  'Solo para tipo=transferencia: cuenta que recibe el monto; account_id es el origen';

-- Una transferencia siempre tiene origen y destino distintos.
alter table public.transactions
  add constraint transactions_no_transferencia_sin_destino_check
  check (tipo = 'transferencia' or cuenta_destino_id is null);
alter table public.transactions
  add constraint transactions_transferencia_destino_check
  check (tipo <> 'transferencia' or cuenta_destino_id is not null);
alter table public.transactions
  add constraint transactions_transferencia_distinta_check
  check (tipo <> 'transferencia' or cuenta_destino_id is null or cuenta_destino_id <> account_id);
