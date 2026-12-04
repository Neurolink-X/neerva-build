import {apiData,apiFailed,requireAdmin} from "@/modules/identity/server-auth";
import {studioPaymentEnabled} from "@/modules/studio/paid-products";
export const dynamic="force-dynamic";
export const runtime="nodejs";
// Every count is computed under the caller's RLS policies, never from mock data.
export async function GET(request:Request){
 const auth=await requireAdmin(request);if(auth instanceof Response)return auth;
 try{
  const tables={orders:"orders",directOrders:"direct_orders",requests:"quote_requests",products:"products",variants:"product_variants",...(auth.scope==="super_admin"?{dealers:"tenants",customers:"profiles"}:{})} as const;
  const countsTask=Promise.all(Object.entries(tables).map(async ([key,table])=>{
   try{const {count,error}=await auth.client.from(table).select("id",{count:"exact",head:true});
    return [key,error||count===null?null:count] as const;
   }catch{return [key,null] as const;}
  }));
  const reviewCutoff=new Date(Date.now()-24*60*60*1000).toISOString();
  const queueQueries=[
   ["overdueDirectReview",auth.client.from("direct_orders").select("id",{count:"exact",head:true}).in("status",["received","sourcing"]).lt("created_at",reviewCutoff)],
   ["overdueConfirmation",auth.client.from("orders").select("id",{count:"exact",head:true}).eq("status","pending_confirmation").lt("created_at",reviewCutoff)],
   ["newDirectOrders",auth.client.from("direct_orders").select("id",{count:"exact",head:true}).in("status",["received","sourcing"])],
   ["pendingOrders",auth.client.from("orders").select("id",{count:"exact",head:true}).eq("status","pending_confirmation")],
   ["activeOrders",auth.client.from("orders").select("id",{count:"exact",head:true}).in("status",["confirmed","preparing","out_for_delivery"])],
   ["activeDirectOrders",auth.client.from("direct_orders").select("id",{count:"exact",head:true}).in("status",["confirmed","preparing","out_for_delivery"])],
   ["sourcingCases",auth.client.from("admin_sourcing_cases").select("id",{count:"exact",head:true}).in("status",["needs_dealer","checking_suppliers"])],
   ["productReview",auth.client.from("dealer_product_requests").select("id",{count:"exact",head:true}).eq("status","pending")],
   ["priceReview",auth.client.from("pricing_rules").select("id",{count:"exact",head:true}).eq("status","pending_approval")]
  ] as const;
  const queueTask=Promise.all(queueQueries.map(async ([key,query])=>{try{const {error,count}=await query;return [key,error?null:count] as const}catch{return [key,null] as const}}));
  const incidentTask=auth.scope==="super_admin"?Promise.all([auth.client.from("system_incidents").select("id",{count:"exact",head:true}).in("status",["open","investigating"]).in("severity",["critical","error"]),auth.client.from("system_incidents").select("id",{count:"exact",head:true}).in("status",["open","investigating"])]):[null,null];
  const settingsTask=auth.scope==="super_admin"?auth.client.from("studio_feature_settings").select("product_code,access_mode,checkout_enabled,is_published,price_paise"):null;
  const [counts,queue,[incidentCount,activeIncidents],settings]=await Promise.all([countsTask,queueTask,incidentTask,settingsTask]);
  return apiData({counts:{...Object.fromEntries([...counts,...queue]),...(auth.scope==="super_admin"?{urgentIncidents:incidentCount?.error?null:incidentCount?.count??null,activeIncidents:activeIncidents?.error?null:activeIncidents?.count??null}:{})},scopeRole:auth.scope,studio:!settings||settings.error?null:settings.data??[],paymentInfrastructureEnabled:auth.scope==="super_admin"&&studioPaymentEnabled(process.env),scope:"RLS-visible records",updatedAt:new Date().toISOString()});
 }catch{return apiFailed();}
}
