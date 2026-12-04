-- Narrow owner-only policies without changing public, personal or tenant predicates.
-- Rehearse on a disposable database before applying in production.
begin;
set local lock_timeout = '5s';
set local search_path = public, pg_catalog;
do $scope$
declare target record; existing record; q text; c text; ddl text;
begin
 for target in select * from (values
 ('public','account_access_restrictions','account_restriction_read'),
 ('public','audit_logs','audit_read_admin'),
 ('public','brand_theme_settings','brand_theme_admin_update'),
 ('public','dealer_applications','dealer_application_read'),
 ('public','dealer_order_settlements','dealer_settlement_read'),
 ('public','dealer_settlement_events','dealer_settlement_event_insert'),
 ('public','editorial_posts','editorial_admin_insert'),
 ('public','editorial_posts','editorial_admin_update'),
 ('public','editorial_posts','editorial_signed_read'),
 ('public','marketplace_fee_versions','marketplace_fee_publish'),
 ('public','platform_role_grants','role_grants_read_self_or_admin'),
 ('public','profiles','profile_read_platform_admin'),
 ('public','studio_city_rules','studio_city_admin_insert'),
 ('public','studio_city_rules','studio_city_admin_read'),
 ('public','studio_city_rules','studio_city_admin_update'),
 ('public','studio_design_assets','studio_assets_admin_update'),
 ('public','studio_design_assets','studio_assets_staff_draft'),
 ('public','studio_design_assets','studio_assets_staff_read'),
 ('public','studio_design_audit','studio_audit_admin_append'),
 ('public','studio_design_audit','studio_audit_admin_read'),
 ('public','studio_design_records','studio_design_admin_update'),
 ('public','studio_design_records','studio_design_staff_create_draft'),
 ('public','studio_design_records','studio_design_staff_read'),
 ('public','studio_feature_settings','studio_settings_read'),
 ('public','studio_feature_settings','studio_settings_update'),
 ('public','studio_feature_settings_audit','studio_settings_audit_admin'),
 ('public','studio_paid_access','studio_access_read'),
 ('public','studio_paid_orders','studio_orders_read'),
 ('public','studio_payment_audit','studio_audit_admin_read'),
 ('public','studio_payment_claims','studio_claims_read'),
 ('public','studio_support_tickets','studio_support_admin_update'),
 ('public','studio_support_tickets','studio_support_read'),
 ('public','system_incidents','incident_read_admin'),
 ('public','catalog_campaigns','catalog_campaign_admin_all'),
 ('public','checkout_coupons','coupon_admin_create'),
 ('public','checkout_coupons','coupon_admin_disable'),
 ('public','checkout_coupons','coupon_admin_read'),
 ('public','dealer_delivery_versions','dealer_delivery_review'),
 ('public','sku_tax_versions','sku_tax_admin_publish'),
 ('storage','objects','dealer_kyc_admin_read')
 ) as t(sch,tbl,pol) loop
  select * into strict existing from pg_policies where schemaname=target.sch and tablename=target.tbl and policyname=target.pol;
  q:=regexp_replace(existing.qual, '''admin''::(public[.])?platform_role,[[:space:]]*', '', 'g');
  c:=regexp_replace(existing.with_check, '''admin''::(public[.])?platform_role,[[:space:]]*', '', 'g');
  if q is not distinct from existing.qual and c is not distinct from existing.with_check then
   raise exception 'Unexpected owner policy contract: %',target.pol;
  end if;
  if position('super_admin' in coalesce(q,'')||coalesce(c,''))=0 then raise exception 'Owner predicate missing: %',target.pol;end if;
  ddl:=format('alter policy %I on %I.%I',target.pol,target.sch,target.tbl);
  if q is not null then ddl:=ddl||format(' using (%s)',q);end if;
  if c is not null then ddl:=ddl||format(' with check (%s)',c);end if;
  execute ddl;
 end loop;
end $scope$;
-- Restrict explicitly reviewed privileged RPCs, including direct PostgREST access.
do $rpc$
declare target record; definition text; revised text;
begin
 for target in select * from (values
 ('neerva_internal','account_diagnostic'),
 ('neerva_internal','review_dealer'),
 ('neerva_internal','review_self_service_dealer'),
 ('neerva_internal','review_incident'),
 ('neerva_internal','neerva_review_studio_payment'),
 ('public','neerva_admin_access_allowed'),
 ('public','neerva_admin_snapshot'),
 ('public','neerva_dealer_settlement_guard')
 ) as t(sch,fn) loop
  select pg_get_functiondef(p.oid) into strict definition from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname=target.sch and p.proname=target.fn;
  revised:=regexp_replace(definition, '''admin''[[:space:]]*,[[:space:]]*''super_admin''', '''super_admin''','g');
  if definition=revised then raise exception 'Unexpected owner RPC contract: %',target.fn;end if;
  execute revised;
 end loop;
end $rpc$;
-- Never promote active tenant members into platform staff through role grants.
do $grant$
declare definition text; revised text;
begin
 select pg_get_functiondef(p.oid) into strict definition from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='neerva_internal' and p.proname='manage_staff_role';
 revised:=replace(definition,'if p_action=''grant'' then','if p_action=''grant'' and exists(select 1 from public.tenant_memberships where user_id=p_user and active) then raise exception ''Dealer accounts must use their own workspace'' using errcode=''42501''; end if;'||chr(10)||' if p_action=''grant'' then');
 if definition=revised then raise exception 'Unexpected staff role grant contract';end if;
 execute revised;
end $grant$;
commit;
