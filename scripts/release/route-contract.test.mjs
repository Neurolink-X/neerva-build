import test from "node:test";
import ts from "typescript";
import assert from "node:assert/strict";
import {existsSync,readdirSync,readFileSync} from "node:fs";
import {join,relative,dirname,resolve,sep} from "node:path";

const app=resolve("src/app"),components=resolve("src/components"),publicDir=resolve("public");
function files(root){
 const all=[];
 for(const entry of readdirSync(root,{withFileTypes:true})){
  const full=join(root,entry.name);
  if(entry.isDirectory())all.push(...files(full));
  else if(entry.isFile())all.push(full);
 }
 return all;
}
const pageFiles=files(app).filter(f=>f.endsWith(sep+"page.tsx"));
const apiFiles=files(join(app,"api")).filter(f=>f.endsWith(sep+"route.ts"));
const sourceFiles=[...files(app),...files(components),...files(resolve("src/modules"))].filter(f=>/\.(tsx?|mjs|jsx?)$/.test(f));
function pathnameFor(file){
 const dir=relative(app,dirname(file)).split(sep).filter(segment=>!segment.startsWith("("));
 const path="/"+dir.join("/");
 return path==="/api"?"":path.replace(/\/$/,"")||"/";
}
const pages=new Set(pageFiles.map(pathnameFor));
const api=new Map(apiFiles.map(f=>[pathnameFor(f),f]));
function isDynamicMatch(route,target){
 const expr=route.split("/").map(segment=>{
  if(/^\[\[\.\.\.[^\]]+\]\]$/.test(segment))return ".*";
  if(/^\[\.\.\.[^\]]+\]$/.test(segment))return ".+";
  if(/^\[[^\]]+\]$/.test(segment))return "[^/]+";
  return segment.replace(/[.*+?^$()|[\]{}\\]/g,"\\$&");
 }).join("/");
 return new RegExp("^"+expr+"/?$").test(target);
}
function isKnownPage(target){
 if(pages.has(target)||target==="/")return true;
 if([...pages].some(route=>route.includes("[")&&isDynamicMatch(route,target)))return true;
 const asset=join(publicDir,target.replace(/^\/+/,""));
 return existsSync(asset)||/^(?:\/(?:icon|apple-icon|opengraph-image|robots\.txt|sitemap\.xml|manifest\.webmanifest))$/.test(target);
}
function normalize(path){
 if(!path.startsWith("/")||path.startsWith("//"))return null;
 try{return decodeURIComponent(path.split(/[?#]/,1)[0]).replace(/\/+$/,"")||"/";}
 catch{return null;}
}
const manifest={
 "/api/admin/account-recovery":["POST"],
 "/api/admin/appearance":["GET","PATCH"],
 "/api/admin/dealer-members":["GET","POST"],
 "/api/dealer/overview":["GET"],
 "/api/dealer/onboarding":["GET","POST"],
 "/api/admin/audit":["GET"],
 "/api/admin/blog":["GET","POST","PATCH"],
 "/api/admin/catalog/campaigns":["GET","POST","PATCH"],
 "/api/admin/catalog":["GET","POST","PATCH"],
 "/api/admin/dealers":["GET","PATCH"],
 "/api/admin/overview":["GET"],
 "/api/admin/marketplace-readiness":["GET"],
 "/api/admin/fulfilment":["GET","PATCH"],
 "/api/admin/orders":["GET","PATCH"],
 "/api/admin/direct-orders":["GET","PATCH"],
 "/api/admin/direct-order-operations":["GET","POST"],
 "/api/admin/pricing":["GET","POST","PATCH"],
 "/api/admin/marketplace-fees":["GET","POST"],
 "/api/admin/delivery-settings":["GET","PATCH"],
 "/api/admin/sku-tax":["GET","POST"],
 "/api/dealer/delivery-settings":["GET","POST"],
 "/api/dealer/pricing":["GET","POST"],
 "/api/dealer/listings":["GET","POST","PATCH"],
 "/api/dealer/settlements":["GET"],
 "/api/admin/dealer-settlements":["GET","POST"],
 "/api/admin/product-requests":["GET","PATCH"],
 "/api/customer/dealer-comparison":["GET"],
 "/api/admin/rfqs":["GET","POST"],
 "/api/admin/studio-payments":["GET","PATCH"],
 "/api/admin/studio-settings":["GET","PATCH"],
 "/api/admin/studio-support":["GET","PATCH"],
 "/api/admin/system-incidents":["GET","PATCH"],
 "/api/admin/users":["GET","POST","PATCH"],
 "/api/catalog/offers":["GET"],
 "/api/catalog/prices":["GET"],
 "/api/catalog":["GET"],
 "/api/customer/quotes":["GET"],
 "/api/dealer/inventory":["GET","POST"],
 "/api/dealer/orders":["GET","PATCH"],
 "/api/dealer/orders/stock":["GET","POST"],
 "/api/dealer/quotes":["GET","POST"],
 "/api/orders":["GET","POST","PATCH"],
 "/api/order-cases":["GET","POST","PATCH"],
 "/api/inventory-forecast":["GET"],
 "/api/direct-orders":["GET","POST","PATCH"],
 "/api/rfqs":["POST"],
 "/api/studio/city-rules":["GET"],
 "/api/studio/config":["GET"],
 "/api/studio/payments/claim":["POST"],
 "/api/studio/payments":["GET","POST","DELETE"],
 "/api/studio/premium-report":["POST"],
 "/api/studio/projects":["GET","POST"],
 "/api/studio/commercial-projects":["GET","POST"],
 "/api/studio/projects/[id]":["GET"],
 "/api/studio/support":["GET","POST"]
};
const clientRoutes=Object.keys(manifest).sort();
const knownRoutes=[...api.keys()].sort();
test("every API route is accounted for by the role and method contract",()=>{
 assert.deepEqual(knownRoutes,clientRoutes,"Review each added or removed API route; never silently skip its role contract");
 for(const [route,expectedMethods] of Object.entries(manifest)){
  const code=readFileSync(api.get(route),"utf8");
  const actual=new Set([...code.matchAll(/export\s+(?:async\s+)?function\s+(GET|POST|PATCH|PUT|DELETE)\b/g)].map(m=>m[1]));
  for(const match of code.matchAll(/export\s+const\s+(GET|POST|PATCH|PUT|DELETE)\s*=/g))actual.add(match[1]);
  assert.deepEqual([...actual].sort(),[...expectedMethods].sort(),route+": declared HTTP methods differ");
  if(route.startsWith("/api/admin/")){
   assert.match(code,/requireAdmin|has_platform_role/,route+" must verify server-side administrator authorization");
  }else if(route==="/api/dealer/onboarding"){
   assert.match(code,/requireAuth/,route+" must authenticate applicants before approval");
   assert.match(code,/neerva_save_dealer_application/);
  }else if(route.startsWith("/api/dealer/")){
   assert.match(code,/requireDealer/,route+" must check approved dealer + tenant roles");
  }else if(route.startsWith("/api/customer/")||route==="/api/orders"||route==="/api/order-cases"||route==="/api/inventory-forecast"||route==="/api/direct-orders"||route==="/api/rfqs"||
   /^\/api\/studio\/(?:payments|projects|commercial-projects|support|premium-report)(?:\/|$)/.test(route)){
   assert.match(code,/requireAuth/,route+" must authenticate the caller");
  }
 }
});
test("literal internal navigation links resolve to existing Next.js page or public asset",()=>{
 const missing=[],checked=new Set();
 // Dynamic href={...} expressions are separately covered by browser-flow tests.
 const href=/\bhref\s*=\s*(?:"([^"]+)"|'([^']+)'|\{\s*["'\x60]([^"'\x60]+)["'\x60]\s*\})/g;
 for(const file of sourceFiles){
  const content=readFileSync(file,"utf8");
  for(const match of content.matchAll(href)){
   const raw=match[1]??match[2]??match[3];
   const path=normalize(raw);
   if(path===null)continue;
   checked.add(path);
   if(!isKnownPage(path)&&!api.has(path))missing.push(relative(resolve("."),file)+" → "+path);
  }
 }
 assert.ok(checked.size>25,"Too few literal internal links scanned; scanner may have stopped recognizing JSX");
 assert.deepEqual(missing,[],"Broken internal navigation destination(s)");
});
test("literal client fetch URL targets resolve to declared API routes",()=>{
 const invalid=[],checked=new Set();
 const pattern=/\bfetch\s*\(\s*["'\x60](\/api\/[^"'\x60]+)["'\x60]/g;
 for(const file of sourceFiles){
  const content=readFileSync(file,"utf8");
  for(const match of content.matchAll(pattern)){
   const raw=match[1],path=normalize(raw);
   if(path===null)continue;
   checked.add(path);
   if(!api.has(path)&&!(raw.endsWith("/")&&[...api.keys()].some(r=>isDynamicMatch(r,path+"/fixture-id"))))invalid.push(relative(resolve("."),file)+" → "+path);
  }
 }
 assert.ok(checked.size>=8,"Too few API consumers scanned");
 assert.deepEqual(invalid,[],"Client requests point to missing API handlers");
});
test("order and paid-access routes never issue backend success without identity checks",()=>{
 for(const route of ["/api/orders","/api/admin/orders","/api/direct-orders","/api/admin/direct-orders","/api/studio/payments","/api/studio/premium-report"]){
  const code=readFileSync(api.get(route),"utf8");
  assert.match(code,/requireAuth|requireAdmin/,route+": identity gate missing");
 }
 const orderApi=readFileSync(api.get("/api/orders"),"utf8");
 assert.match(orderApi,/from\("orders"\)/,"Orders must query real PostgreSQL rows via the customer JWT and RLS");
 assert.match(orderApi,/acceptOfferInput/,"Buyer order POST validates server-trusted offer references");
 assert.doesNotMatch(orderApi,/springOrders|ORDER_SERVICE_URL/,"Live orders must not depend on a missing Java upstream");
 const dealerApi=readFileSync(api.get("/api/dealer/orders"),"utf8");
 assert.match(dealerApi,/in\("tenant_id",auth.tenantIds\)/,"Dealer order responses must be tenant scoped");
 const adminApi=readFileSync(api.get("/api/admin/orders"),"utf8");
 assert.match(adminApi,/requireAdmin/,"Platform order changes require admin identity");
});


test("blog and buying guides remain discoverable from home, shared navigation and article pages",()=>{
 for(const f of ["src/components/premium-home.tsx","src/components/site-chrome.tsx"]){const code=readFileSync(f,"utf8");assert.match(code,/Blog & guides/);assert.match(code,/href="\/blog"/);}
 for(const f of ["src/app/blog/page.tsx","src/app/blog/[slug]/page.tsx"]){assert.match(readFileSync(f,"utf8"),/<SiteFooter\s*\/>/);}
});

test("API literals across frontend and shared modules resolve to real handlers",()=>{
 const missing=[],consumers=new Map();
 // Include helper calls, path constants, arrays and template literals, not only fetch("...").
 const literal=/["'\x60](\/api\/[a-z0-9/_-]+)(?=[?"'\x60#])/g;
 for(const file of sourceFiles){
  if(/\.test\.[cm]?[jt]sx?$/.test(file))continue;
  const content=readFileSync(file,"utf8");
  for(const match of content.matchAll(literal)){
   const target=normalize(match[1]);
   if(!target||target.endsWith("/")||match[1].endsWith("/"))continue;
   if(api.has(target)){const list=consumers.get(target)??new Set();list.add(relative(resolve("."),file));consumers.set(target,list);}
   else if(![...api.keys()].some(r=>r.startsWith(target+"/")||isDynamicMatch(r,target)))missing.push(relative(resolve("."),file)+" → "+target);
  }
 }
 assert.deepEqual([...new Set(missing)],[],"Unresolved internal API references");
 assert.ok(consumers.size>=30,"API scan unexpectedly incomplete");
 console.log("API consumer coverage: "+consumers.size+"/"+api.size+" routes have literal references; dynamic consumers require runtime verification.");
});

// Vercel builds are budgeted for production; browser tests still run in GitHub CI.
test("automatic Vercel deployments are restricted to main",()=>{
 const config=JSON.parse(readFileSync(resolve("vercel.json"),"utf8"));
 assert.deepEqual(config.git?.deploymentEnabled,{"**":false,main:true},"Do not spend Vercel deployment quota on feature branches; explicit preview deployment requires a separate decision.");
});

test("customer account menu destinations and helper API consumers resolve",()=>{
 const hub=readFileSync(resolve("src/components/customer-account-hub.tsx"),"utf8");
 const links=[...hub.matchAll(/href:"(\/[^"]+)"/g)].map(m=>normalize(m[1]));
 assert.ok(links.length>=16);
 for(const link of links)assert.ok(isKnownPage(link),"Missing customer account page: "+link);
 const feed=readFileSync(resolve("src/components/account-private-feed.tsx"),"utf8");
 for(const route of ["/api/studio/projects","/api/direct-orders","/api/customer/quotes"]) {
  assert.ok(api.has(route),route+" must exist");
  assert.ok(feed.includes(route),route+" must be connected");
 }
 const detail=readFileSync(api.get("/api/studio/projects/[id]"),"utf8");
 assert.match(detail,/requireAuth/);assert.match(detail,/\.eq\("owner_id",auth\.userId\)/);
 assert.match(detail,/validatePlan/);assert.match(detail,/private, no-store/);
});
test("production UI never embeds obvious demo contacts or hardcoded contact destinations",()=>{
 const violations=[];
 for(const file of sourceFiles){
  if(/\.test\.[cm]?[jt]sx?$/.test(file))continue;
  if(!file.startsWith(app+sep)&&!file.startsWith(components+sep))continue;
  const source=readFileSync(file,"utf8");
  // Only explicit rendered contacts / input defaults and contact links, not
  // isolated validation patterns, test data, or user-supplied values.
  const suspicious=/(?:mailto:|tel:|https?:\/\/(?:wa\.me\/|api\.whatsapp\.com\/send\?phone=))\s*(?:[^\s"'{}<>]*@(?:example\.(?:com|org|net)|test\.com)|(?:\+?91[- ]?)?(?:9876543210|9999999999|1234567890|0000000000))\b|(?:placeholder|defaultValue|value)\s*=\s*["'](?:[^"'\s]+@(?:example\.(?:com|org|net)|test\.com)|9876543210|9999999999|1234567890|0000000000)["']/gi;
  if(suspicious.test(source))violations.push(relative(resolve("."),file));
 }
 assert.deepEqual(violations,[],"Remove demo contact details from production UI; use actual account data or the support form");
});

test("commercial project storage is authenticated, owner-scoped and disabled until rollout",()=>{
 const code=readFileSync(api.get("/api/studio/commercial-projects"),"utf8");
 assert.match(code,/requireAuth/);assert.match(code,/COMMERCIAL_PROJECT_STORAGE_ENABLED/);assert.match(code,/\.eq\("owner_id",auth\.userId\)/);assert.match(code,/owner_id:auth\.userId/);assert.match(code,/rebuildCommercialSnapshot/);
});

/** React's SVG/HTML title serialization requires one text child. Multiple JSX
 * children may introduce hydration separators that the HTML parser handles
 * differently from ordinary elements. Check syntax, not fragile string matches.
 * Apply to every JSX title, including shared components outside studio routes. */
function titleHydrationIssues(code,file){
 const source=ts.createSourceFile(file,code,ts.ScriptTarget.Latest,true,file.endsWith(".jsx")?ts.ScriptKind.JSX:ts.ScriptKind.TSX);
 const issues=[];
 function walk(node){
  if(ts.isJsxElement(node)&&node.openingElement.tagName.getText(source)==="title"){
   const children=node.children.filter(child=>!ts.isJsxExpression(child)||child.expression!==undefined).filter(child=>!ts.isJsxText(child)||child.getText(source).trim().length>0||!/[\r\n]/.test(child.getText(source)));
   const only=children[0];
   if(children.length!==1||!(ts.isJsxText(only)||ts.isJsxExpression(only))){
    const {line,character}=source.getLineAndCharacterOfPosition(node.getStart(source));
    issues.push(file+":"+(line+1)+":"+(character+1)+" — <title> must contain exactly one text expression (use a template literal for combined labels)");
   }
  }
  ts.forEachChild(node,walk);
 }
 walk(source);
 return issues;
}
test("SVG and document title hydration guard detects mixed children and accepts normalized text",()=>{
 assert.equal(titleHydrationIssues("const v=<svg><title>{label} · furniture</title></svg>","fixture.tsx").length,1);
 assert.equal(titleHydrationIssues("const v=<svg><title>{label}{size}</title></svg>","fixture.tsx").length,1);
 assert.equal(titleHydrationIssues("const v=<svg><title><b>Invalid</b></title></svg>","fixture.tsx").length,1);
 assert.deepEqual(titleHydrationIssues("const v=<svg><title>{"+String.fromCharCode(96)+"${label} · furniture"+String.fromCharCode(96)+"}</title><title>Fixed label</title><title>{label}</title></svg>","fixture.tsx"),[]);
});
test("all application JSX title elements use hydration-safe single-child text",()=>{
 const jsxFiles=files(resolve("src")).filter(file=>/\.[jt]sx$/.test(file));
 assert.ok(jsxFiles.length>20,"JSX source inventory must not be empty");
 const issues=jsxFiles.flatMap(file=>titleHydrationIssues(readFileSync(file,"utf8"),relative(resolve("."),file)));
 assert.deepEqual(issues,[],"Normalize title labels at source; do not disable SSR or suppress hydration warnings");
});

test("account administration shortcuts and private design library preserve protected workflows",()=>{
 const hub=readFileSync(resolve("src/components/customer-account-hub.tsx"),"utf8");
 const access=readFileSync(resolve("src/components/account-access.tsx"),"utf8");
 const workspace=readFileSync(resolve("src/components/admin-workspace.tsx"),"utf8");
 const feed=readFileSync(resolve("src/components/account-private-feed.tsx"),"utf8");
 for(const route of ["/admin","/admin/orders","/admin/users","/admin/appearance","/admin/rfqs","/admin/catalog","/admin/dealers"]){assert.ok(isKnownPage(route));assert.ok(hub.includes(route));}
 assert.match(hub,/admin&&<section className="naccount-admin-panel"/);
 assert.match(hub,/roleStatus==="error"/);
 for(const code of [access,workspace]){assert.match(code,/auth\.getUser/);assert.match(code,/has_platform_role/);assert.match(code,/neerva_account_access_allowed/);}
 assert.match(feed,/\/api\/studio\/projects/);assert.match(feed,/session\.user\.id!==owner/);assert.match(feed,/OrientedPlanDrawing/);assert.match(feed,/selectedFloor=\{floor\}/);
 assert.match(feed,/Create a house design/);assert.match(feed,/No matching designs/);
});
