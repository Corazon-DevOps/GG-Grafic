begin;
create table public.gg_quotes(
 owner_id uuid not null default auth.uid() references auth.users(id),
 id uuid not null default gen_random_uuid(),
 customer_id text not null,
 customer_name text not null,
 title text not null check(length(trim(title)) between 1 and 160),
 lines jsonb not null check(jsonb_typeof(lines)='array' and jsonb_array_length(lines) between 1 and 100),
 subtotal bigint not null check(subtotal>=0),
 discount bigint not null default 0 check(discount>=0 and discount<=subtotal),
 total bigint generated always as (subtotal-discount) stored,
 due_date date not null,
 notes text not null default '' check(length(notes)<=2000),
 status text not null default 'Orçamento' check(status in ('Orçamento','Aguardando aprovação','Aprovado','Em produção','Pronto para entrega','Concluído','Cancelado')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 primary key(owner_id,id),
 foreign key(owner_id,customer_id) references public.gg_customers(owner_id,id)
);
create index gg_quotes_customer_idx on public.gg_quotes(owner_id,customer_id);
create index gg_quotes_status_idx on public.gg_quotes(owner_id,status,due_date);
alter table public.gg_quotes enable row level security;
revoke all on public.gg_quotes from public,anon,authenticated;
grant select,insert on public.gg_quotes to authenticated;
grant update(status) on public.gg_quotes to authenticated;
create policy gg_quotes_owner on public.gg_quotes for all to authenticated using(owner_id=(select auth.uid()) and exists(select 1 from public.gg_members where user_id=(select auth.uid()))) with check(owner_id=(select auth.uid()) and exists(select 1 from public.gg_members where user_id=(select auth.uid())));
create function public.gg_quote_guard() returns trigger language plpgsql security invoker set search_path='' as $$
declare item jsonb; product public.gg_products%rowtype; normalized jsonb:='[]'::jsonb; sum_value bigint:=0; qty integer;
begin
 if tg_op='UPDATE' then
  if not ((old.status='Orçamento' and new.status in ('Aguardando aprovação','Cancelado')) or (old.status='Aguardando aprovação' and new.status in ('Aprovado','Cancelado')) or (old.status='Aprovado' and new.status in ('Em produção','Cancelado')) or (old.status='Em produção' and new.status in ('Pronto para entrega','Cancelado')) or (old.status='Pronto para entrega' and new.status='Concluído')) then raise exception 'Transição de status inválida'; end if;
  new.updated_at:=clock_timestamp();return new;
 end if;
 if new.status<>'Orçamento' then raise exception 'Novo registro deve iniciar como orçamento';end if;
 select name into new.customer_name from public.gg_customers where owner_id=new.owner_id and id=new.customer_id;
 if not found then raise exception 'Cliente não encontrado';end if;
 for item in select value from jsonb_array_elements(new.lines) loop
  if coalesce(item->>'qty','') !~ '^[0-9]{1,5}$' then raise exception 'Quantidade inválida';end if;
  qty:=(item->>'qty')::integer;
  if qty<1 or qty>9999 then raise exception 'Quantidade inválida';end if;
  select * into product from public.gg_products where owner_id=new.owner_id and id=item->>'id' and active;
  if not found then raise exception 'Produto indisponível';end if;
  normalized:=normalized||jsonb_build_array(jsonb_build_object('id',product.id,'name',product.name,'price',product.price,'qty',qty));
  sum_value:=sum_value+product.price::bigint*qty;
 end loop;
 if sum_value<>new.subtotal then raise exception 'Preços alterados. Atualize o catálogo antes de salvar';end if;
 new.lines:=normalized;new.subtotal:=sum_value;new.created_at:=clock_timestamp();new.updated_at:=new.created_at;return new;
end $$;
revoke execute on function public.gg_quote_guard() from public,anon;
grant execute on function public.gg_quote_guard() to authenticated;
create trigger gg_quote_guard_trigger before insert or update on public.gg_quotes for each row execute function public.gg_quote_guard();
commit;