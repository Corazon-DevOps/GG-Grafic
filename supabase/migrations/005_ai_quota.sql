begin;
create table public.gg_ai_quota(owner_id uuid not null references auth.users(id), day date not null, calls integer not null default 0 check(calls between 0 and 40), primary key(owner_id,day));
alter table public.gg_ai_quota enable row level security;
revoke all on public.gg_ai_quota from public,anon,authenticated;
grant select,insert,update on public.gg_ai_quota to service_role;
create function public.gg_ai_reserve(p_owner uuid) returns boolean language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
insert into public.gg_ai_quota(owner_id,day,calls) values(p_owner,(now() at time zone 'America/Sao_Paulo')::date,1)
on conflict(owner_id,day) do update set calls=gg_ai_quota.calls+1 where gg_ai_quota.calls<40 returning calls into n;
return n is not null;
end $$;
revoke all on function public.gg_ai_reserve(uuid) from public,anon,authenticated;
grant execute on function public.gg_ai_reserve(uuid) to service_role;
commit;