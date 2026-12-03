begin;
create table if not exists public.gg_cash_registers(
 owner_id uuid not null default auth.uid() references auth.users(id),
 id uuid not null default gen_random_uuid(),
 opened_at timestamptz not null default now(), opening_amount bigint not null check(opening_amount>=0),
 closed_at timestamptz, counted_amount bigint check(counted_amount>=0), expected_amount bigint,
 primary key(owner_id,id),
 check ((closed_at is null and counted_amount is null and expected_amount is null) or (closed_at is not null and counted_amount is not null and expected_amount is not null))
);
create unique index if not exists gg_one_open_cash on public.gg_cash_registers(owner_id) where closed_at is null;
create table if not exists public.gg_cash_movements(
 owner_id uuid not null default auth.uid(), id uuid not null default gen_random_uuid(), register_id uuid not null,
 kind text not null check(kind in ('suprimento','sangria')), amount bigint not null check(amount>0),
 reason text not null check(length(trim(reason)) between 1 and 300), created_at timestamptz not null default now(),
 primary key(owner_id,id), foreign key(owner_id,register_id) references public.gg_cash_registers(owner_id,id)
);
alter table public.gg_sales add column if not exists register_id uuid;
do $$ begin if not exists(select 1 from pg_constraint where conname='gg_sale_register_fk' and conrelid='public.gg_sales'::regclass) then alter table public.gg_sales add constraint gg_sale_register_fk foreign key(owner_id,register_id) references public.gg_cash_registers(owner_id,id); end if; end $$;
create index if not exists gg_sales_register_idx on public.gg_sales(owner_id,register_id);
create index if not exists gg_movements_register_idx on public.gg_cash_movements(owner_id,register_id);
alter table public.gg_cash_registers enable row level security;
alter table public.gg_cash_movements enable row level security;
revoke all on public.gg_cash_registers, public.gg_cash_movements from public,anon,authenticated;
grant select,insert on public.gg_cash_registers,public.gg_cash_movements to authenticated;
grant update(closed_at,counted_amount,expected_amount) on public.gg_cash_registers to authenticated;
create policy gg_cash_owner on public.gg_cash_registers for all to authenticated using(owner_id=(select auth.uid()) and exists(select 1 from public.gg_members where user_id=(select auth.uid()))) with check(owner_id=(select auth.uid()) and exists(select 1 from public.gg_members where user_id=(select auth.uid())));
create policy gg_movement_owner on public.gg_cash_movements for all to authenticated using(owner_id=(select auth.uid()) and exists(select 1 from public.gg_members where user_id=(select auth.uid()))) with check(owner_id=(select auth.uid()) and exists(select 1 from public.gg_members where user_id=(select auth.uid())));
create function public.gg_cash_expected(p_owner uuid,p_register uuid) returns bigint language sql stable security invoker set search_path='' as $$
 select r.opening_amount+coalesce((select sum(s.total) from public.gg_sales s where s.owner_id=r.owner_id and s.register_id=r.id and s.method='Dinheiro'),0)+coalesce((select sum(case when m.kind='suprimento' then m.amount else -m.amount end) from public.gg_cash_movements m where m.owner_id=r.owner_id and m.register_id=r.id),0) from public.gg_cash_registers r where r.owner_id=p_owner and r.id=p_register
$$;
create function public.gg_cash_guard() returns trigger language plpgsql security invoker set search_path='' as $$
declare r public.gg_cash_registers%rowtype;
begin
 if tg_table_name='gg_cash_registers' then
  if tg_op='INSERT' then
   if new.closed_at is not null or new.counted_amount is not null or new.expected_amount is not null then raise exception 'Abra o caixa antes de fechar'; end if;
   new.opened_at:=clock_timestamp(); return new;
  end if;
  if old.closed_at is not null or new.closed_at is null or new.counted_amount is null then raise exception 'Fechamento inválido'; end if;
  new.closed_at:=clock_timestamp(); new.expected_amount:=public.gg_cash_expected(old.owner_id,old.id); return new;
 end if;
 if tg_table_name='gg_sales' and exists(select 1 from public.gg_sales s where s.owner_id=new.owner_id and s.id=new.id) then return null; end if;
 if tg_table_name='gg_sales' and new.register_id is null then
  select id into new.register_id from public.gg_cash_registers where owner_id=new.owner_id and closed_at is null;
 end if;
 select * into r from public.gg_cash_registers where owner_id=new.owner_id and id=new.register_id for update;
 if not found or r.closed_at is not null then raise exception 'Abra um caixa antes de registrar a operação'; end if;
 if tg_table_name='gg_cash_movements' then
  if new.kind='sangria' and new.amount>public.gg_cash_expected(new.owner_id,new.register_id) then raise exception 'Sangria superior ao saldo em dinheiro'; end if;
  new.created_at:=clock_timestamp();
 else
  new.date:=clock_timestamp();
 end if;
 return new;
end $$;
revoke execute on function public.gg_cash_expected(uuid,uuid),public.gg_cash_guard() from public,anon;
grant execute on function public.gg_cash_expected(uuid,uuid),public.gg_cash_guard() to authenticated;
create trigger gg_register_guard before insert or update on public.gg_cash_registers for each row execute function public.gg_cash_guard();
create trigger gg_movement_guard before insert on public.gg_cash_movements for each row execute function public.gg_cash_guard();
create trigger gg_sale_guard before insert on public.gg_sales for each row execute function public.gg_cash_guard();
commit;