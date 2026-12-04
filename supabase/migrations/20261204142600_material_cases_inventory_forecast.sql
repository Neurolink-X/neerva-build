begin;
set local lock_timeout='5s';
-- Private case data; only explicitly scoped RPCs can read or mutate it.
create table neerva_internal.material_cases(
 id uuid primary key default gen_random_uuid(),
 order_id uuid references public.orders(id), direct_order_id uuid references public.direct_orders(id),
 customer_id uuid not null references auth.users(id), tenant_id uuid references public.tenants(id),
 order_code text not null, kind text not null check(kind in ('return','dispute')),
 reason text not null check(length(reason) between 10 and 1500),
 status text not null default 'submitted' check(status in ('submitted','reviewing','awaiting_customer','accepted','rejected','resolved','withdrawn')),
 version integer not null default 1, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check((order_id is not null and direct_order_id is null) or (order_id is null and direct_order_id is not null))
);
create unique index material_case_open_dealer_order on neerva_internal.material_cases(order_id) where status in ('submitted','reviewing','awaiting_customer','accepted');
create unique index material_case_open_direct_order on neerva_internal.material_cases(direct_order_id) where status in ('submitted','reviewing','awaiting_customer','accepted');
create table neerva_internal.material_case_events(
 id bigint generated always as identity primary key, case_id uuid not null references neerva_internal.material_cases(id),
 actor_id uuid not null references auth.users(id), actor_scope text not null check(actor_scope in ('customer','dealer','admin')),
 status text not null, note text not null check(length(note) between 3 and 1500), created_at timestamptz not null default now()
);
create index material_cases_customer_idx on neerva_internal.material_cases(customer_id,updated_at desc);
create index material_cases_tenant_idx on neerva_internal.material_cases(tenant_id,updated_at desc);
create index material_case_events_idx on neerva_internal.material_case_events(case_id,id desc);
alter table neerva_internal.material_cases enable row level security;
alter table neerva_internal.material_case_events enable row level security;
revoke all on neerva_internal.material_cases,neerva_internal.material_case_events from public,anon,authenticated;
create function neerva_internal.material_scope_allowed(p_scope text,p_tenant uuid default null)
returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and not exists(select 1 from public.account_access_restrictions where user_id=auth.uid() and suspended)
 and case p_scope
 when 'customer' then true
 when 'admin' then neerva_internal.has_platform_role(array['admin','super_admin']::public.platform_role[])
 when 'dealer' then exists(select 1 from public.tenant_memberships m join public.tenants t on t.id=m.tenant_id where m.user_id=auth.uid() and m.active and m.role in ('owner','manager') and t.status='active' and (p_tenant is null or m.tenant_id=p_tenant))
 else false end
$$;
create function neerva_internal.material_cases_list(p_scope text,p_offset integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare answer jsonb;
begin
 if not neerva_internal.material_scope_allowed(p_scope) then raise exception 'CASE_ACCESS_DENIED' using errcode='42501';end if;
 if p_offset is null or p_offset<0 or p_offset>500000 or p_offset%50<>0 then raise exception 'INVALID_OFFSET' using errcode='22023';end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.updated_at desc,x.id desc),'[]'::jsonb) into answer from (
  select c.id,c.order_id,c.direct_order_id,c.order_code,c.kind,c.reason,c.status,c.version,c.created_at,c.updated_at,
   (select coalesce(jsonb_agg(to_jsonb(e) order by e.id desc),'[]'::jsonb) from (select id,actor_scope,status,note,created_at from neerva_internal.material_case_events where case_id=c.id order by id desc limit 30)e) events
  from neerva_internal.material_cases c
  where (p_scope='customer' and c.customer_id=auth.uid()) or p_scope='admin' or (p_scope='dealer' and c.tenant_id is not null and neerva_internal.material_scope_allowed('dealer',c.tenant_id))
  order by c.updated_at desc,c.id desc offset p_offset limit 51
 )x;
 return answer;
end $$;
create function neerva_internal.material_case_create(p_order uuid,p_source text,p_kind text,p_reason text)
returns uuid language plpgsql security definer set search_path='' as $$
declare customer uuid; tenant uuid; code text; state text; result uuid;
begin
 if not neerva_internal.material_scope_allowed('customer') then raise exception 'CASE_ACCESS_DENIED' using errcode='42501';end if;
 if p_kind is null or p_kind not in ('return','dispute') or p_reason is null or length(btrim(p_reason)) not between 10 and 1500 then raise exception 'INVALID_CASE' using errcode='22023';end if;
 if p_source='dealer' then select o.customer_id,o.tenant_id,o.code,o.status into customer,tenant,code,state from public.orders o where o.id=p_order and o.customer_id=auth.uid() for share;
 elsif p_source='direct' then select o.customer_id,o.code,o.status into customer,code,state from public.direct_orders o where o.id=p_order and o.customer_id=auth.uid() for share;
 else raise exception 'INVALID_SOURCE' using errcode='22023';end if;
 if customer is null then raise exception 'ORDER_ACCESS_DENIED' using errcode='42501';end if;
 if p_kind='return' and state<>'delivered' then raise exception 'RETURN_REQUIRES_DELIVERY' using errcode='23514';end if;
 insert into neerva_internal.material_cases(order_id,direct_order_id,customer_id,tenant_id,order_code,kind,reason) values(case when p_source='dealer' then p_order end,case when p_source='direct' then p_order end,customer,tenant,code,p_kind,btrim(p_reason)) returning id into result;
 insert into neerva_internal.material_case_events(case_id,actor_id,actor_scope,status,note) values(result,auth.uid(),'customer','submitted','Case submitted for review.');
 return result;
end $$;
create function neerva_internal.material_case_action(p_case uuid,p_scope text,p_version integer,p_action text,p_note text)
returns integer language plpgsql security definer set search_path='' as $$
declare c neerva_internal.material_cases%rowtype; next_state text;
begin
 if not neerva_internal.material_scope_allowed(p_scope) then raise exception 'CASE_ACCESS_DENIED' using errcode='42501';end if;
 if p_note is null or length(btrim(p_note)) not between 3 and 1500 then raise exception 'INVALID_NOTE' using errcode='22023';end if;
 select * into c from neerva_internal.material_cases where id=p_case for update;
 if not found or (p_scope='customer' and c.customer_id<>auth.uid()) or (p_scope='dealer' and (c.tenant_id is null or not neerva_internal.material_scope_allowed('dealer',c.tenant_id))) then raise exception 'CASE_ACCESS_DENIED' using errcode='42501';end if;
 if p_version is distinct from c.version then raise exception 'STALE_CASE' using errcode='23514';end if;
 next_state:=c.status;
 if c.status in ('resolved','rejected','withdrawn') then raise exception 'CASE_CLOSED' using errcode='23514';end if;
 if p_scope='customer' and p_action='reply' then if c.status='awaiting_customer' then next_state:='reviewing';end if;
 elsif p_scope='customer' and p_action='withdraw' and c.status in ('submitted','reviewing','awaiting_customer') then next_state:='withdrawn';
 elsif p_scope='dealer' and p_action='reply' then null;
 elsif p_scope='admin' and p_action in ('reviewing','awaiting_customer','accepted','rejected') and c.status in ('submitted','reviewing','awaiting_customer') then next_state:=p_action;
 elsif p_scope='admin' and p_action='resolved' and c.status='accepted' then next_state:='resolved';
 elsif p_scope='admin' and p_action='reply' then null;
 else raise exception 'INVALID_CASE_TRANSITION' using errcode='23514';end if;
 update neerva_internal.material_cases set status=next_state,version=version+1,updated_at=now() where id=c.id;
 insert into neerva_internal.material_case_events(case_id,actor_id,actor_scope,status,note) values(c.id,auth.uid(),p_scope,next_state,btrim(p_note));
 return c.version+1;
end $$;
-- Forecast only verified SKU-level delivered stock holds. Missing coverage is not zero demand.
create function neerva_internal.inventory_forecast(p_scope text,p_branch uuid,p_offset integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare answer jsonb;
begin
 if p_scope is null or p_scope not in ('admin','dealer') or auth.uid() is null or exists(select 1 from public.account_access_restrictions where user_id=auth.uid() and suspended) then raise exception 'FORECAST_ACCESS_DENIED' using errcode='42501';end if;
 if p_scope='admin' and not neerva_internal.material_scope_allowed('admin') then raise exception 'FORECAST_ACCESS_DENIED' using errcode='42501';end if;
 if p_scope='dealer' and not exists(select 1 from public.tenant_memberships m join public.tenants t on t.id=m.tenant_id where m.user_id=auth.uid() and m.active and m.role in ('owner','manager','inventory') and t.status='active') then raise exception 'FORECAST_ACCESS_DENIED' using errcode='42501';end if;
 if p_offset is null or p_offset<0 or p_offset>500000 or p_offset%100<>0 then raise exception 'INVALID_OFFSET' using errcode='22023';end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.branch_id,x.variant_id),'[]'::jsonb) into answer from (
  select i.branch_id,i.variant_id,b.name branch_name,v.sku,p.name product_name,i.unit,i.available_quantity,i.updated_at,
  h.observed_quantity,h.samples
  from public.inventory i join public.merchant_branches b on b.id=i.branch_id join public.tenants t on t.id=b.tenant_id
  join public.product_variants v on v.id=i.variant_id join public.products p on p.id=v.product_id
  left join lateral(select sum(s.quantity) observed_quantity,count(distinct s.order_id) samples from neerva_internal.stock_holds s join public.orders o on o.id=s.order_id where s.branch_id=i.branch_id and s.variant_id=i.variant_id and s.unit=i.unit and s.state='consumed' and o.status='delivered' and o.updated_at>=now()-interval '30 days')h on true
  where b.approved and t.status='active' and (p_branch is null or i.branch_id=p_branch)
   and (p_scope='admin' or exists(select 1 from public.tenant_memberships m where m.user_id=auth.uid() and m.tenant_id=b.tenant_id and m.active and m.role in ('owner','manager','inventory')))
  order by i.branch_id,i.variant_id offset p_offset limit 101
 )x;
 return answer;
end $$;
create function public.neerva_material_cases(p_scope text,p_offset integer) returns jsonb language sql stable set search_path='' as $$select neerva_internal.material_cases_list(p_scope,p_offset)$$;
create function public.neerva_open_material_case(p_order uuid,p_source text,p_kind text,p_reason text) returns uuid language sql set search_path='' as $$select neerva_internal.material_case_create(p_order,p_source,p_kind,p_reason)$$;
create function public.neerva_update_material_case(p_case uuid,p_scope text,p_version integer,p_action text,p_note text) returns integer language sql set search_path='' as $$select neerva_internal.material_case_action(p_case,p_scope,p_version,p_action,p_note)$$;
create function public.neerva_inventory_forecast(p_scope text,p_branch uuid,p_offset integer) returns jsonb language sql stable set search_path='' as $$select neerva_internal.inventory_forecast(p_scope,p_branch,p_offset)$$;
revoke all on function neerva_internal.material_scope_allowed(text,uuid),neerva_internal.material_cases_list(text,integer),neerva_internal.material_case_create(uuid,text,text,text),neerva_internal.material_case_action(uuid,text,integer,text,text),neerva_internal.inventory_forecast(text,uuid,integer),public.neerva_material_cases(text,integer),public.neerva_open_material_case(uuid,text,text,text),public.neerva_update_material_case(uuid,text,integer,text,text),public.neerva_inventory_forecast(text,uuid,integer) from public,anon;
grant execute on function neerva_internal.material_cases_list(text,integer),neerva_internal.material_case_create(uuid,text,text,text),neerva_internal.material_case_action(uuid,text,integer,text,text),neerva_internal.inventory_forecast(text,uuid,integer),public.neerva_material_cases(text,integer),public.neerva_open_material_case(uuid,text,text,text),public.neerva_update_material_case(uuid,text,integer,text,text),public.neerva_inventory_forecast(text,uuid,integer) to authenticated;
commit;
