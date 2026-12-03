begin;
create table public.gg_finance_entries(
 owner_id uuid not null default auth.uid() references auth.users(id),
 id uuid not null default gen_random_uuid(),
 kind text not null check(kind in ('receita','despesa')),
 description text not null check(length(trim(description)) between 1 and 180),
 category text not null check(length(trim(category)) between 1 and 80),
 amount bigint not null check(amount between 1 and 99999999999),
 due_date date not null,
 settled_at timestamptz,
 created_at timestamptz not null default now(),
 primary key(owner_id,id)
);
create index gg_finance_due_idx on public.gg_finance_entries(owner_id,due_date);
alter table public.gg_finance_entries enable row level security;
revoke all on public.gg_finance_entries from public,anon,authenticated;
grant select,insert on public.gg_finance_entries to authenticated;
grant update(settled_at) on public.gg_finance_entries to authenticated;
create policy gg_finance_owner on public.gg_finance_entries for all to authenticated using(owner_id=(select auth.uid()) and exists(select 1 from public.gg_members where user_id=(select auth.uid()))) with check(owner_id=(select auth.uid()) and exists(select 1 from public.gg_members where user_id=(select auth.uid())));
create function public.gg_finance_guard() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='UPDATE' then
  if old.settled_at is not null or new.settled_at is null then raise exception 'Lançamento já baixado ou operação inválida'; end if;
 else new.created_at:=clock_timestamp();
 end if;
 if new.settled_at is not null then new.settled_at:=clock_timestamp(); end if;
 return new;
end $$;
revoke execute on function public.gg_finance_guard() from public,anon;
grant execute on function public.gg_finance_guard() to authenticated;
create trigger gg_finance_guard_trigger before insert or update on public.gg_finance_entries for each row execute function public.gg_finance_guard();
commit;