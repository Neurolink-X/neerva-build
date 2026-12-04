begin;
create function neerva_internal.report_route_incident(p_route text,p_code text) returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); n integer; k text; a text; summary text;
begin
 if actor is null or not public.neerva_account_access_allowed() then return false;end if;
 if p_route is null or p_route not in ('/api/admin/account-recovery','/api/admin/appearance','/api/admin/dealer-members','/api/dealer/overview','/api/dealer/onboarding','/api/admin/audit','/api/admin/blog','/api/admin/catalog/campaigns','/api/admin/catalog','/api/admin/dealers','/api/admin/overview','/api/admin/marketplace-readiness','/api/admin/fulfilment','/api/admin/orders','/api/admin/direct-orders','/api/admin/direct-order-operations','/api/admin/pricing','/api/admin/marketplace-fees','/api/admin/delivery-settings','/api/admin/sku-tax','/api/dealer/delivery-settings','/api/dealer/pricing','/api/dealer/listings','/api/dealer/settlements','/api/admin/dealer-settlements','/api/admin/product-requests','/api/customer/dealer-comparison','/api/admin/rfqs','/api/admin/studio-payments','/api/admin/studio-settings','/api/admin/studio-support','/api/admin/users','/api/catalog/offers','/api/catalog/prices','/api/catalog','/api/customer/quotes','/api/dealer/inventory','/api/dealer/orders','/api/dealer/orders/stock','/api/dealer/quotes','/api/orders','/api/order-cases','/api/inventory-forecast','/api/direct-orders','/api/rfqs','/api/studio/city-rules','/api/studio/config','/api/studio/payments/claim','/api/studio/payments','/api/studio/premium-report','/api/studio/projects','/api/studio/commercial-projects','/api/studio/support') or p_code is null or p_code not in ('API_5XX','NETWORK_FAILURE') then raise exception 'Invalid incident category' using errcode='22023';end if;
 insert into neerva_internal.incident_report_budget as b(user_id,window_start,hits) values(actor,now(),1)
 on conflict(user_id) do update set window_start=case when b.window_start<now()-interval '1 minute' then now() else b.window_start end,hits=case when b.window_start<now()-interval '1 minute' then 1 else least(b.hits+1,13) end returning hits into n;
 if n>12 then return false;end if;
 a:=case when p_route like '/api/admin/%' then 'admin' when p_route like '/api/dealer/%' then 'dealer' when p_route like '/api/studio/%' then 'studio' when p_route like '/api/catalog%' then 'catalog' when p_route like '%order%' or p_route like '%forecast%' or p_route='/api/rfqs' then 'customer' else 'platform' end;
 summary:=case p_code when 'API_5XX' then 'Browser observed an unsuccessful API response.' else 'Browser could not reach the API.' end;
 k:=encode(sha256(convert_to('client-route-v1:'||p_route||':'||p_code,'UTF8')),'hex');
 insert into public.system_incidents(incident_key,module,severity,error_code,route,safe_summary,impact,status,occurrence_count,first_seen_at,last_seen_at)
 values(k,a,'warning',p_code,p_route,summary,'Client-reported signal; verify server logs before diagnosing an outage.','open',1,now(),now())
 on conflict(incident_key) do update set occurrence_count=public.system_incidents.occurrence_count+1,last_seen_at=now(),status=case when public.system_incidents.status='resolved' then 'open' else public.system_incidents.status end,resolved_at=case when public.system_incidents.status='resolved' then null else public.system_incidents.resolved_at end,resolved_by=case when public.system_incidents.status='resolved' then null else public.system_incidents.resolved_by end;
 return true;
end $$;
create function public.neerva_report_route_incident(p_route text,p_code text) returns boolean language sql set search_path='' as $$select neerva_internal.report_route_incident(p_route,p_code)$$;
revoke all on function neerva_internal.report_route_incident(text,text),public.neerva_report_route_incident(text,text) from public,anon,authenticated;
grant execute on function neerva_internal.report_route_incident(text,text),public.neerva_report_route_incident(text,text) to authenticated;
commit;
