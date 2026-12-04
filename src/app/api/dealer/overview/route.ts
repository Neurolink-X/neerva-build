import {apiData,apiFailed,requireDealer} from "@/modules/identity/server-auth";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const auth=await requireDealer(request);if(auth instanceof Response)return auth;
 try{
  const accessOnly=new URL(request.url).searchParams.get("view")==="access";
  const [members,branches]=await Promise.all([
   auth.client.from("tenant_memberships").select("tenant_id,role,tenants(business_name,status)").eq("user_id",auth.userId).in("tenant_id",auth.tenantIds).eq("active",true),
   accessOnly?Promise.resolve({data:[],error:null}):auth.client.from("merchant_branches").select("id,name,city,pincode,tenant_id").in("tenant_id",auth.tenantIds).eq("approved",true)
  ]);
  if(members.error||branches.error)return apiFailed();
  const ids=(branches.data??[]).map(b=>b.id);
  const orderTenants=(members.data??[]).filter(m=>["owner","manager","dispatch"].includes(m.role)).map(m=>m.tenant_id);
  const capabilities={orders:orderTenants.length>0,settlements:(members.data??[]).some(m=>["owner","manager"].includes(m.role))};
  if(accessOnly)return apiData({capabilities});
  const empty={count:0,error:null},hidden={count:null,error:null};
  const orderCount=(statuses?:string[],before?:string)=>{if(!orderTenants.length)return Promise.resolve(hidden);let q=auth.client.from("orders").select("id",{count:"exact",head:true}).in("tenant_id",orderTenants);if(statuses)q=q.in("status",statuses);if(before)q=q.lt("created_at",before);return q;};
  const [overdueConfirmation,orders,pendingOrders,activeOrders,deliveredOrders,invites,offers,stock,zeroStock,assignedSupply,priceReview,productReview]=await Promise.all([
   orderCount(["pending_confirmation"],new Date(Date.now()-24*60*60*1000).toISOString()),orderCount(),orderCount(["pending_confirmation"]),orderCount(["confirmed","preparing","out_for_delivery"]),orderCount(["delivered"]),
   auth.client.from("quote_invites").select("quote_request_id",{count:"exact",head:true}).in("tenant_id",auth.tenantIds).in("status",["invited","viewed"]),
   auth.client.from("quote_offers").select("id",{count:"exact",head:true}).in("tenant_id",auth.tenantIds),
   ids.length?auth.client.from("inventory").select("variant_id",{count:"exact",head:true}).in("branch_id",ids):empty,
   ids.length?auth.client.from("inventory").select("variant_id",{count:"exact",head:true}).in("branch_id",ids).eq("available_quantity",0):empty,
   ids.length?auth.client.from("direct_order_sourcing").select("order_id",{count:"exact",head:true}).in("tenant_id",auth.tenantIds).in("branch_id",ids).eq("status","assigned"):empty,
   auth.client.from("pricing_rules").select("id",{count:"exact",head:true}).in("tenant_id",auth.tenantIds).eq("status","pending_approval"),
   auth.client.from("dealer_product_requests").select("id",{count:"exact",head:true}).in("tenant_id",auth.tenantIds).eq("status","pending")
  ]);
  const value=(r:{error:unknown;count:number|null})=>r.error?null:r.count;
  return apiData({memberships:members.data??[],branches:branches.data??[],counts:{overdueConfirmation:value(overdueConfirmation),orders:value(orders),invites:value(invites),offers:value(offers),stock:value(stock),pendingOrders:value(pendingOrders),activeOrders:value(activeOrders),deliveredOrders:value(deliveredOrders),zeroStock:value(zeroStock),assignedSupply:value(assignedSupply),priceReview:value(priceReview),productReview:value(productReview)},capabilities,updatedAt:new Date().toISOString()});
 }catch{return apiFailed()}
}
