// Authenticated API sweep against the disposable local stack. Dynamic routes
// use real fixture records created through their public contracts, never literal brackets.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {randomUUID} from "node:crypto";
import {createClient} from "@supabase/supabase-js";
import {generateSpatialPortfolio} from "../../src/modules/studio/road-generator.ts";
const url=process.env.NEERVA_E2E_SUPABASE_URL;
assert.equal(url,"http://127.0.0.1:54321");
assert.equal(process.env.NEERVA_E2E_DISPOSABLE,"yes");
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,url);
const key=process.env.NEERVA_E2E_SUPABASE_ANON_KEY;
async function login(role){
 const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await client.auth.signInWithPassword({email:process.env["NEERVA_E2E_"+role+"_EMAIL"],password:process.env["NEERVA_E2E_"+role+"_PASSWORD"]});
 assert.ok(!error&&data.session,role+" login unavailable");return {token:data.session.access_token,client};
}
const [adminIdentity,dealerIdentity,customerIdentity]=await Promise.all(["ADMIN","DEALER_A","CUSTOMER"].map(login));
const admin=adminIdentity.token,dealer=dealerIdentity.token,customer=customerIdentity.token;
const membership=await dealerIdentity.client.from("tenant_memberships").select("tenant_id").eq("active",true).limit(1).single();assert.ifError(membership.error);assert.ok(membership.data.tenant_id);
const source=readFileSync("scripts/release/route-contract.test.mjs","utf8");
const manifest=[...source.matchAll(/^\s*"(\/api\/[^"]+)":\[(.*?)\]/gm)].map(m=>({path:m[1],methods:JSON.parse("["+m[2]+"]")}));
assert.ok(manifest.length>=50);
const query={"/api/admin/dealer-members":"?tenant="+membership.data.tenant_id,"/api/inventory-forecast":"?scope=dealer","/api/catalog":"?limit=1","/api/admin/direct-order-operations":"?orderId="+randomUUID(),"/api/customer/dealer-comparison":"?category=cement&slug=ppc-cement-50kg&pin=208001&qty=1","/api/studio/city-rules":"?city=kanpur","/api/studio/payments":"?product=home_studio"};
const publicPaths=new Set(["/api/catalog","/api/catalog/prices","/api/catalog/offers","/api/studio/config","/api/studio/city-rules"]);
const results=[];
const dynamicPaths=new Map();
const detailRoute="/api/studio/projects/[id]";
let savedProjectId=null;
if(manifest.some(r=>r.path===detailRoute)){
 const brief={widthFt:18,depthFt:50,roadSide:"N",floors:2,bedrooms:3,parking:true,setbacks:{frontFt:0,rearFt:0,leftFt:0,rightFt:0}};
 const plan=generateSpatialPortfolio(brief,24).plans[0];assert.ok(plan,"real validated fixture geometry required");
 const response=await fetch("http://127.0.0.1:3000/api/studio/projects",{method:"POST",redirect:"error",signal:AbortSignal.timeout(20000),headers:{Authorization:"Bearer "+customer,"Content-Type":"application/json"},body:JSON.stringify({idempotencyKey:randomUUID(),title:"Isolated API test concept",brief,variant:plan.variant,planId:plan.id})});
 assert.equal(response.status,201,"saved-design fixture must be created through the authenticated API");
 const data=await response.json();savedProjectId=data.project?.id;assert.match(savedProjectId??"",/^[0-9a-f-]{36}$/i);
 dynamicPaths.set(detailRoute,"/api/studio/projects/"+savedProjectId);
}
function resolvedPath(path){
 if(dynamicPaths.has(path))return dynamicPaths.get(path);
 assert.ok(!path.includes("["),"No concrete fixture resolver registered for "+path);
 return path;
}
async function check(path,method,token,expected,scope,override){
 try{
 const r=await fetch("http://127.0.0.1:3000"+(override??resolvedPath(path))+(query[path]??""),{method,redirect:"error",signal:AbortSignal.timeout(20000),headers:{Accept:"application/json",...(token?{Authorization:"Bearer "+token}:{})}});
 const json=(r.headers.get("content-type")??"").includes("application/json");await r.arrayBuffer();
 const ok=expected.includes(r.status)&&json;
 results.push({path,method,scope,status:r.status,ok});
 }catch{results.push({path,method,scope,status:"network_or_response_error",ok:false})}
}
for(const {path,methods} of manifest){
 const isPublic=publicPaths.has(path),isAdmin=path.startsWith("/api/admin/"),isDealer=path.startsWith("/api/dealer/")&&path!=="/api/dealer/onboarding";
 for(const method of methods){
  if(!isPublic)await check(path,method,null,[401],"guest_denied");
 }
 if(methods.includes("GET")){
  await check(path,"GET",isPublic?null:isAdmin?admin:isDealer||path==="/api/inventory-forecast"?dealer:customer,[200],"authorized_read");
  if(isAdmin||isDealer)await check(path,"GET",customer,[403],"wrong_role_denied");
 }
}
if(savedProjectId){
 await check(detailRoute,"GET",dealer,[404],"cross_owner_denied");
 await check(detailRoute,"GET",customer,[404],"missing_record","/api/studio/projects/"+randomUUID());
 await check(detailRoute,"GET",customer,[404],"invalid_id","/api/studio/projects/invalid-id");
 const detail=await fetch("http://127.0.0.1:3000"+resolvedPath(detailRoute),{headers:{Authorization:"Bearer "+customer},signal:AbortSignal.timeout(20000)});
 assert.equal(detail.status,200);assert.match(detail.headers.get("cache-control")??"",/private, no-store/);
 const body=await detail.json();assert.equal(body.project.id,savedProjectId);assert.equal(body.project.plan.conceptOnly,true);
 assert.equal(body.project.plan.plot.widthFt,18);assert.equal(body.project.plan.floors,2);
}
// Server filters apply to the entire data set, not only the loaded batch.
for(const [route,key,expected] of [["/api/admin/catalog?status=draft","products","draft"],["/api/admin/pricing?status=pending_approval","prices","pending_approval"]]){
 const response=await fetch("http://127.0.0.1:3000"+route,{headers:{Authorization:"Bearer "+admin}});
 assert.equal(response.status,200);const data=await response.json();
 assert.ok(data[key].every(row=>row.status===expected));assert.ok(data.total>=data[key].length);
}
for(const route of ["/api/admin/catalog?status=invalid","/api/admin/catalog?category=bad","/api/admin/pricing?page=0","/api/admin/pricing?variant=bad"]){
 assert.equal((await fetch("http://127.0.0.1:3000"+route,{headers:{Authorization:"Bearer "+admin}})).status,400);
}
// Exercise non-empty and literal-wildcard searches, not just status filters.
const filterHeaders={Authorization:"Bearer "+admin};
for(const [route,key,param,field] of [["/api/admin/catalog","products","q","name"],["/api/admin/pricing","prices","city","city"]]){
 const initial=await fetch("http://127.0.0.1:3000"+route,{headers:filterHeaders});assert.equal(initial.status,200);
 const source=(await initial.json())[key];if(source.length){
  const term=source[0][field];const found=await fetch("http://127.0.0.1:3000"+route+"?"+new URLSearchParams({[param]:term}),{headers:filterHeaders});
  assert.equal(found.status,200);const matches=(await found.json())[key];assert.ok(matches.length>0);assert.ok(matches.every(row=>row[field].toLowerCase().includes(term.toLowerCase())));
 }
 const literal=await fetch("http://127.0.0.1:3000"+route+"?"+new URLSearchParams({[param]:"%_"}),{headers:filterHeaders});
 assert.equal(literal.status,200);assert.ok((await literal.json())[key].every(row=>row[field].includes("%_")));
}
// Existing price audit records are readable by authorized operations staff only.
const historyBase="http://127.0.0.1:3000/api/admin/pricing";
const currentRates=await fetch(historyBase,{headers:{Authorization:"Bearer "+admin}});
assert.equal(currentRates.status,200);
const firstRate=(await currentRates.json()).prices[0];
if(firstRate){
 const historyUrl=historyBase+"?history="+encodeURIComponent(firstRate.id);
 const result=await fetch(historyUrl,{headers:{Authorization:"Bearer "+admin}});
 assert.equal(result.status,200);const history=await result.json();
 assert.ok(Array.isArray(history.history));assert.ok(history.total>=history.history.length);
 assert.equal((await fetch(historyUrl,{headers:{Authorization:"Bearer "+dealer}})).status,403);
 assert.equal((await fetch(historyUrl,{headers:{Authorization:"Bearer "+customer}})).status,403);
}
assert.equal((await fetch(historyBase+"?history=invalid",{headers:{Authorization:"Bearer "+admin}})).status,400);
// Material cases are independent of fulfillment and funds.
const caseBase="http://127.0.0.1:3000/api/order-cases";
const forecastBase="http://127.0.0.1:3000/api/inventory-forecast";
const authenticated=(token,method="GET",body)=>({method,headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(20000)});
for(const [token,scope,status] of [[customer,"customer",200],[admin,"admin",200],[dealer,"dealer",200],[customer,"admin",403],[customer,"dealer",403]]){
 assert.equal((await fetch(caseBase+"?scope="+scope,authenticated(token))).status,status);
}
for(const [token,scope,status] of [[admin,"admin",200],[dealer,"dealer",200],[customer,"dealer",403],[dealer,"admin",403]]){
 const response=await fetch(forecastBase+"?scope="+scope,authenticated(token));assert.equal(response.status,status);
 if(status===200){const data=await response.json();assert.equal(data.windowDays,30);assert.ok(data.rows.every(row=>Number(row.samples)>=0&&Number(row.available_quantity)>=0));}
}
const ownOrders=await fetch("http://127.0.0.1:3000/api/orders",authenticated(customer));assert.equal(ownOrders.status,200);
const ownDirect=await fetch("http://127.0.0.1:3000/api/direct-orders",authenticated(customer));assert.equal(ownDirect.status,200);
const acceptedOrders=(await ownOrders.json()).orders,directRows=(await ownDirect.json()).orders;
const candidate=acceptedOrders.length?{id:acceptedOrders[0].id,source:"dealer"}:directRows.length?{id:directRows[0].id,source:"direct"}:null;
const payload={orderId:randomUUID(),source:"dealer",kind:"dispute",reason:"Isolated test for order access controls"};
assert.equal((await fetch(caseBase,authenticated(customer,"POST",payload))).status,403);
if(candidate){
 const body={...payload,orderId:candidate.id,source:candidate.source};
 const created=await fetch(caseBase,authenticated(customer,"POST",body));assert.equal(created.status,200);const {id}=await created.json();assert.ok(id);
 assert.equal((await fetch(caseBase,authenticated(customer,"POST",body))).status,409);
 assert.equal((await fetch(caseBase,authenticated(customer,"PATCH",{caseId:id,scope:"admin",version:1,action:"accepted",note:"Unauthorized decision"}))).status,403);
 assert.equal((await fetch(caseBase,authenticated(admin,"PATCH",{caseId:id,scope:"admin",version:1,action:"reviewing",note:"Checking order details"}))).status,200);
 assert.equal((await fetch(caseBase,authenticated(admin,"PATCH",{caseId:id,scope:"admin",version:1,action:"accepted",note:"Stale decision"}))).status,409);
 assert.equal((await fetch(caseBase,authenticated(admin,"PATCH",{caseId:id,scope:"admin",version:2,action:"accepted",note:"Approved for manual resolution"}))).status,200);
 const resolution=await fetch(caseBase,authenticated(admin,"PATCH",{caseId:id,scope:"admin",version:3,action:"resolved",note:"Manual resolution recorded in test"}));assert.equal(resolution.status,200);assert.equal((await resolution.json()).refundIssued,false);
 const list=await fetch(caseBase+"?scope=customer",authenticated(customer));assert.equal(list.status,200);assert.ok((await list.json()).cases.some(c=>c.id===id&&c.status==="resolved"));
}
// Route incident signals are constrained to known API paths and visible only to the owner.
const signal=await customerIdentity.client.rpc("neerva_report_route_incident",{p_route:"/api/order-cases",p_code:"API_5XX"});assert.ifError(signal.error);assert.equal(signal.data,true);
const invalidSignal=await customerIdentity.client.rpc("neerva_report_route_incident",{p_route:"/api/orders?private=value",p_code:"API_5XX"});assert.ok(invalidSignal.error);
const ownerIncidents=await fetch("http://127.0.0.1:3000/api/admin/system-incidents",{headers:{Authorization:"Bearer "+admin}});assert.equal(ownerIncidents.status,200);
const incidentSnapshot=await ownerIncidents.json();assert.ok(incidentSnapshot.incidents.some(i=>i.route==="/api/order-cases"&&i.error_code==="API_5XX"));assert.ok(incidentSnapshot.counts.active>=1);
assert.equal((await fetch("http://127.0.0.1:3000/api/admin/system-incidents",{headers:{Authorization:"Bearer "+dealer}})).status,403);
// Work queues expose real role-scoped counts, never fabricated fallback values.
const dealerOverviewResponse=await fetch("http://127.0.0.1:3000/api/dealer/overview",{headers:{Authorization:"Bearer "+dealer}});
assert.equal(dealerOverviewResponse.status,200);
const dealerOverview=await dealerOverviewResponse.json();
const ownTenants=new Set(dealerOverview.memberships.map(m=>m.tenant_id));
assert.ok(ownTenants.has(membership.data.tenant_id));
assert.ok(dealerOverview.branches.every(b=>ownTenants.has(b.tenant_id)));
assert.equal(typeof dealerOverview.capabilities.orders,"boolean");
const dealerGate=await fetch("http://127.0.0.1:3000/api/dealer/overview?view=access",{headers:{Authorization:"Bearer "+dealer}});
assert.equal(dealerGate.status,200);const gate=await dealerGate.json();
assert.deepEqual(gate.capabilities,dealerOverview.capabilities);assert.deepEqual(Object.keys(gate),["capabilities"]);
assert.equal((await fetch("http://127.0.0.1:3000/api/dealer/overview?view=access",{headers:{Authorization:"Bearer "+customer}})).status,403);

for(const key of ["pendingOrders","activeOrders","deliveredOrders","assignedSupply","zeroStock","priceReview","productReview","overdueConfirmation"]){
 const value=dealerOverview.counts[key];assert.ok(value===null||Number.isSafeInteger(value)&&value>=0,key+" must be a scoped count or unavailable");
}
const ownerOverviewResponse=await fetch("http://127.0.0.1:3000/api/admin/overview",{headers:{Authorization:"Bearer "+admin}});
assert.equal(ownerOverviewResponse.status,200);
const ownerOverview=await ownerOverviewResponse.json();
assert.equal(ownerOverview.scopeRole,"super_admin");
for(const key of ["newDirectOrders","pendingOrders","activeOrders","activeDirectOrders","sourcingCases","productReview","priceReview","overdueDirectReview","overdueConfirmation"]){
 const value=ownerOverview.counts[key];assert.ok(value===null||Number.isSafeInteger(value)&&value>=0,key+" must be a scoped count or unavailable");
}
// Account directory pagination must remain scoped to administrator access.
const usersUrl="http://127.0.0.1:3000/api/admin/users";
const directory=await fetch(usersUrl+"?page=1",{headers:{Authorization:"Bearer "+admin}});
assert.equal(directory.status,200);const directoryBody=await directory.json();
assert.equal(directoryBody.page,1);assert.equal(directoryBody.pageSize,50);assert.ok(directoryBody.total>=directoryBody.users.length);
assert.ok(directoryBody.roles.every(r=>directoryBody.users.some(u=>u.id===r.user_id)));
const queryId=customerIdentity.client.auth.getUser? (await customerIdentity.client.auth.getUser()).data.user?.id:undefined;
assert.ok(queryId);
const matchUser=await fetch(usersUrl+"?q="+encodeURIComponent(queryId),{headers:{Authorization:"Bearer "+admin}});
assert.equal(matchUser.status,200);const matched=await matchUser.json();assert.equal(matched.total,1);assert.equal(matched.users[0].id,queryId);
assert.equal((await fetch(usersUrl+"?page=0",{headers:{Authorization:"Bearer "+admin}})).status,400);
assert.equal((await fetch(usersUrl+"?q="+encodeURIComponent(queryId),{headers:{Authorization:"Bearer "+customer}})).status,403);
// Exercise actual administrator theme writes and conflict protection, not only GET.
const appearanceUrl="http://127.0.0.1:3000/api/admin/appearance";
const themeHeaders=token=>({Authorization:"Bearer "+token,"Content-Type":"application/json"});
const initialThemeResponse=await fetch(appearanceUrl,{headers:themeHeaders(admin)});
assert.equal(initialThemeResponse.status,200);
const originalTheme=(await initialThemeResponse.json()).theme;
const updatedTheme={primary_color:originalTheme.primary==="#173653"?"#254538":"#173653",accent_color:"#9B432A",version:originalTheme.version};
const patchTheme=(token,body)=>fetch(appearanceUrl,{method:"PATCH",headers:themeHeaders(token),body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
assert.equal((await patchTheme(customer,updatedTheme)).status,403);
assert.equal((await patchTheme(admin,{...updatedTheme,primary_color:"#FFFFFF"})).status,400);
let published;
try{
 const response=await patchTheme(admin,updatedTheme);
 assert.equal(response.status,200);
 published=(await response.json()).theme;
 assert.equal(published.primary,updatedTheme.primary_color);
 assert.equal(published.accent,updatedTheme.accent_color);
 assert.equal(published.version,originalTheme.version+1);
 assert.equal((await patchTheme(admin,updatedTheme)).status,409,"Stale theme changes cannot overwrite current settings");
 const publicTheme=await customerIdentity.client.from("brand_theme_settings").select("primary_color,accent_color,version").eq("id",1).single();
 assert.ifError(publicTheme.error);assert.deepEqual(publicTheme.data,{primary_color:published.primary,accent_color:published.accent,version:published.version});
}finally{
 if(published){const restore=await patchTheme(admin,{primary_color:originalTheme.primary,accent_color:originalTheme.accent,version:published.version});assert.equal(restore.status,200);}
}
console.log("Isolated administrator theme publish, public read, customer denial and stale-write protection verified.");
// A feature intentionally disabled in this disposable environment must expose
// explicit availability and still reject writes, not masquerade as an empty live store.
const commercial=await fetch("http://127.0.0.1:3000/api/studio/commercial-projects",{headers:{Authorization:"Bearer "+customer},signal:AbortSignal.timeout(10000)});
assert.equal(commercial.status,200);assert.match(commercial.headers.get("cache-control")??"",/private, no-store/);
const availability=await commercial.json();
assert.equal(availability.enabled,false);assert.deepEqual(availability.projects,[]);assert.equal(availability.reason,"storage_not_enabled");
await check("/api/studio/commercial-projects","POST",customer,[503],"rollout_disabled");
// A direct request for bulk aggregate must use the quotation path even if
// the client is stale or calls the API directly.
const quoteOnlyKey=randomUUID();
const quoteOnly=await fetch("http://127.0.0.1:3000/api/direct-orders",{method:"POST",headers:{Authorization:"Bearer "+customer,"Content-Type":"application/json"},body:JSON.stringify({idempotencyKey:quoteOnlyKey,category:"aggregates",productSlug:"morang-coarse-sand",quantity:1,unit:"cubic_metre",contactName:"Isolated test",phone:"9876543210",city:"Kanpur",pincode:"208001",deliveryAddress:"Isolated test address only",notes:"",consent:true}),signal:AbortSignal.timeout(10000)});
assert.equal(quoteOnly.status,422);assert.equal((await quoteOnly.json()).code,"QUOTE_REQUIRED");
const rejected=await customerIdentity.client.from("direct_orders").select("id",{head:true,count:"exact"}).eq("idempotency_key",quoteOnlyKey);
assert.ifError(rejected.error);assert.equal(rejected.count,0,"quote-only rejection must not create an order");
for(const row of results)console.log(JSON.stringify(row));
assert.deepEqual(results.filter(r=>!r.ok),[],"API connectivity or authorization failure");
console.log(JSON.stringify({routes:manifest.length,methods:manifest.reduce((n,r)=>n+r.methods.length,0),checks:results.length,status:"passed"}));

// Bounded concurrent read smoke on the disposable stack only. No production traffic or writes.
// Verify the scoped API contract against the isolated database, not just mocks.
for(const kind of ["prices","offers"]){
 const route="http://127.0.0.1:3000/api/catalog/"+kind;
 const result=await fetch(route+"?limit=10&category=cement",{signal:AbortSignal.timeout(15000)});
 assert.equal(result.status,200,"Scoped "+kind+" must be connected");
 const payload=await result.json();
 assert.ok(Array.isArray(payload[kind])&&payload[kind].every(row=>row.category==="cement"),"Scoped "+kind+" must not return other categories");
 const invalid=await fetch(route+"?limit=10&category=not-a-category",{signal:AbortSignal.timeout(15000)});
 assert.equal(invalid.status,400,"Invalid category must fail closed");
}
const readPaths=["/api/catalog?limit=24","/api/catalog/prices?limit=250","/api/catalog/offers?limit=250","/api/direct-orders","/api/orders"];
for(const concurrency of [4,8]){
 const jobs=Array.from({length:concurrency*3},(_,i)=>readPaths[i%readPaths.length]);
 const times=[];let next=0;
 const started=performance.now();
 await Promise.all(Array.from({length:concurrency},async()=>{
  while(next<jobs.length){
   const path=jobs[next++],privateRead=path==="/api/direct-orders"||path==="/api/orders",t=performance.now();
   const r=await fetch("http://127.0.0.1:3000"+path,{signal:AbortSignal.timeout(15000),redirect:"error",headers:{Accept:"application/json",...(privateRead?{Authorization:"Bearer "+customer}:{})}});
   assert.equal(r.status,200,"concurrent "+path);
   assert.match(r.headers.get("content-type")??"",/application\/json/);
   if(privateRead)assert.match(r.headers.get("cache-control")??"",/no-store/);
   const body=await r.json();assert.ok(body&&typeof body==="object");
   times.push(performance.now()-t);
  }
 }));
 times.sort((a,b)=>a-b);
 console.log(JSON.stringify({scope:"local disposable read-load smoke, not production capacity",concurrency,requests:times.length,wallMs:Math.round(performance.now()-started),p50Ms:Math.round(times[Math.ceil(times.length*.5)-1]),p95Ms:Math.round(times[Math.ceil(times.length*.95)-1]),maxMs:Math.round(times.at(-1))}));
}
