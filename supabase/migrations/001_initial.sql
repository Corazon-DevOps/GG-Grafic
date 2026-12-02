-- GG-Grafic: etapa 1, autenticação e estrutura isolada por proprietário.
-- Execute no SQL Editor do projeto. Não contém senhas nem chaves privadas.
begin;
create table if not exists public.gg_members (
 user_id uuid primary key references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
alter table public.gg_members enable row level security;
revoke all on public.gg_members from anon, authenticated;
grant select on public.gg_members to authenticated;
drop policy if exists gg_member_read on public.gg_members;
create policy gg_member_read on public.gg_members for select to authenticated using (user_id = (select auth.uid()));
create table if not exists public.gg_products (
 owner_id uuid not null default auth.uid() references auth.users(id),
 id text not null, name text not null check(length(name) between 1 and 100),
 category text not null, price integer not null check(price>=0),
 unit text not null, active boolean not null default true,
 primary key(owner_id,id)
);
create table if not exists public.gg_customers (
 owner_id uuid not null default auth.uid() references auth.users(id),
 id text not null, name text not null, contact text not null default '',
 date timestamptz not null default now(), primary key(owner_id,id)
);
create table if not exists public.gg_orders (
 owner_id uuid not null default auth.uid() references auth.users(id),
 id text not null, name text not null, client text not null default '',
 status text not null check(status in ('Aberto','Em produção','Concluído')),
 primary key(owner_id,id)
);
create table if not exists public.gg_sales (
 owner_id uuid not null default auth.uid() references auth.users(id),
 id text not null, date timestamptz not null default now(),
 total bigint not null check(total>=0),
 method text not null check(method in ('Dinheiro','Pix','Débito','Crédito')),
 received bigint not null check(received>=total), change bigint not null check(change=received-total),
 lines jsonb not null check(jsonb_typeof(lines)='array' and jsonb_array_length(lines)>0),
 primary key(owner_id,id)
);
do $$
declare t text;
begin
 foreach t in array array['gg_products','gg_customers','gg_orders','gg_sales'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon, authenticated',t);
  execute format('grant select, insert, update on public.%I to authenticated',t);
  execute format('drop policy if exists gg_owner_access on public.%I',t);
  execute format('create policy gg_owner_access on public.%I for all to authenticated using (owner_id = (select auth.uid()) and exists(select 1 from public.gg_members where user_id=(select auth.uid()))) with check (owner_id = (select auth.uid()) and exists(select 1 from public.gg_members where user_id=(select auth.uid())))',t);
 end loop;
end $$;
-- Vendas não podem ser editadas pelo cliente.
revoke update on public.gg_sales from authenticated;
commit;
-- Após criar o usuário administrador em Authentication > Users,
-- substitua o e-mail abaixo e execute separadamente:
-- insert into public.gg_members(user_id)
-- select id from auth.users where email = 'SEU_EMAIL' on conflict do nothing;
