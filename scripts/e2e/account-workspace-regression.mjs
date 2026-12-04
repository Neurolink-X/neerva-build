import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {execFileSync} from "node:child_process";
export async function verifyAccountWorkspace(browser,base){
 const url=process.env.NEERVA_E2E_SUPABASE_URL,db=new URL(process.env.DB_URL??"postgresql://invalid.invalid"),secret=process.env.SERVICE_ROLE_KEY;
 assert.equal(base,"http://127.0.0.1:3000");assert.equal(url,"http://127.0.0.1:54321");
 assert.equal(db.hostname,"127.0.0.1");assert.equal(db.port,"54322");assert.equal(db.pathname,"/postgres");
 assert.equal(process.env.NEERVA_E2E_DISPOSABLE,"yes");assert.equal(process.env.NEERVA_E2E_LOCAL,"yes");assert.ok(secret);
 const users=[];
 async function fixture(role){
  const email="account-"+randomUUID()+"@example.test",password="Local!"+randomUUID();
  const response=await fetch(url+"/auth/v1/admin/users",{method:"POST",headers:{apikey:secret,Authorization:"Bearer "+secret,"Content-Type":"application/json"},body:JSON.stringify({email,password,email_confirm:true,user_metadata:{display_name:role?"Isolated "+role:"Isolated customer"}}),signal:AbortSignal.timeout(15000)});
  assert.ok(response.ok,"Disposable account creation");const result=await response.json();assert.match(result.id,/^[0-9a-f-]{36}$/i);users.push(result.id);
  if(role)execFileSync("psql",[db.toString(),"-v","ON_ERROR_STOP=1","-c","insert into public.platform_role_grants(user_id,role) values ('"+result.id+"','"+role+"')"],{stdio:"pipe"});
  return {email,password};
 }
 async function login(context,account,entry="/account",destination="/"){
  const page=await context.newPage();await page.goto(base+entry,{waitUntil:"networkidle"});
  await page.getByLabel("Email address",{exact:true}).fill(account.email);
  await page.getByLabel("Password",{exact:true}).fill(account.password);
  await page.getByRole("button",{name:"Sign in securely →",exact:true}).click();
  await page.waitForURL(u=>u.pathname+u.search===destination,{timeout:30000});return page;
 }
 const adminContext=await browser.newContext({viewport:{width:390,height:844}}),customerContext=await browser.newContext({viewport:{width:390,height:844}});
 try{
  const admin=await login(adminContext,await fixture("super_admin"),"/account?next=%2Fadmin","/admin");
  await admin.getByRole("heading",{name:"Control centre",exact:true}).waitFor();
  await admin.getByLabel("Work alerts",{exact:true}).click();
  await admin.getByRole("heading",{name:"Action centre",exact:true}).waitFor();
  await admin.keyboard.press("Escape");
  await admin.getByRole("heading",{name:"Action centre",exact:true}).waitFor({state:"hidden"});
  await admin.goto(base+"/account");
  const panel=admin.getByRole("region",{name:"Administrator workspace"});
  await panel.waitFor({timeout:30000});
  for(const [label,path] of [["Manage orders","/admin/orders"],["Users & roles","/admin/users"],["Brand appearance","/admin/appearance"]]){
   assert.equal(await panel.getByRole("link",{name:new RegExp(label)}).getAttribute("href"),path);
  }
  await panel.getByRole("link",{name:/Brand appearance/}).click();
  await admin.getByRole("heading",{name:"Brand appearance"}).waitFor();
  const publish=admin.getByRole("button",{name:"Publish theme"});
  await admin.getByRole("button",{name:"Midnight & copper"}).click({timeout:30000});
  if(await publish.isEnabled()){
   await publish.click();await admin.getByText("Theme published.",{exact:false}).waitFor();
  }
  await admin.waitForFunction(()=>document.documentElement.style.getPropertyValue("--brand-primary")==="#173653");
  await admin.getByRole("button",{name:"Restore original"}).click();
  await publish.click();await admin.getByText("Theme published.",{exact:false}).waitFor();
  await admin.waitForFunction(()=>!document.documentElement.dataset.brandTheme);
  const staffContext=await browser.newContext({viewport:{width:390,height:844}});
  try{
   const staffAccount=await fixture("admin");
   const staff=await login(staffContext,staffAccount,"/account?next=%2Fadmin","/admin");
   const anon=process.env.ANON_KEY;assert.ok(anon);
   const authResponse=await fetch(url+"/auth/v1/token?grant_type=password",{method:"POST",headers:{apikey:anon,"Content-Type":"application/json"},body:JSON.stringify(staffAccount),signal:AbortSignal.timeout(15000)});
   assert.equal(authResponse.status,200);
   const {access_token:token}=await authResponse.json();assert.ok(token);
   const headers={Authorization:"Bearer "+token,apikey:anon,"Content-Type":"application/json"};
   for(const route of ["/api/admin/appearance","/api/admin/users","/api/admin/audit","/api/admin/studio-settings","/api/admin/dealers"]){
    const response=await fetch(base+route,{headers,signal:AbortSignal.timeout(15000)});assert.equal(response.status,403,route+" must deny operational staff");
   }
   const overview=await fetch(base+"/api/admin/overview",{headers,signal:AbortSignal.timeout(15000)});assert.equal(overview.status,200);
   const snapshot=await overview.json();assert.equal(snapshot.scopeRole,"admin");assert.ok(!("urgentIncidents" in snapshot.counts));
   assert.equal((await fetch(base+"/api/admin/system-incidents",{headers})).status,403);assert.equal(snapshot.studio,null);assert.ok(!("customers" in snapshot.counts));
   const catalog=await fetch(base+"/api/admin/catalog",{headers,signal:AbortSignal.timeout(15000)});assert.equal(catalog.status,200);
   const write=await fetch(url+"/rest/v1/brand_theme_settings?id=eq.1",{method:"PATCH",headers:{...headers,Prefer:"return=representation"},body:JSON.stringify({primary_color:"#173653"}),signal:AbortSignal.timeout(15000)});
   if(write.ok)assert.deepEqual(await write.json(),[],"Direct database theme writes must affect no records");
   else assert.ok([401,403].includes(write.status),"Expected database authorization denial");
   const privateRead=await fetch(url+"/rest/v1/profiles?select=id",{headers,signal:AbortSignal.timeout(15000)});assert.equal(privateRead.status,200);const profiles=await privateRead.json();assert.ok(profiles.length<=1,"Staff cannot enumerate customer profiles");
   await staff.locator('[data-admin-scope="admin"]').waitFor();
   await staff.getByRole("button",{name:"Menu ☰",exact:true}).click();
   const nav=staff.getByRole("navigation",{name:"Admin modules"});
   await nav.getByRole("link",{name:"Materials",exact:true}).waitFor();
   assert.equal(await nav.getByRole("link",{name:"Brand appearance"}).count(),0);
   assert.equal(await nav.getByRole("link",{name:"Users & access"}).count(),0);
   await staff.goto(base+"/admin/appearance");
   await staff.getByRole("heading",{name:"Access restricted"}).waitFor();
   await staff.goto(base+"/admin/users");
   await staff.getByRole("heading",{name:"Access restricted"}).waitFor();
   await staff.goto(base+"/account");
   await staff.getByRole("region",{name:"Administrator workspace"}).waitFor();
   assert.equal(await staff.getByRole("link",{name:/Brand appearance/}).count(),0);
   assert.equal(await staff.getByText("Personal shopping & saved designs").locator("..").getAttribute("open"),null);
  }finally{await staffContext.close()}
  const customerAccount=await fixture(false);
  const customer=await login(customerContext,customerAccount);
  await customer.locator(".nbh-hero h1").waitFor();
  await customer.locator(".nbh-mobile-shop-nav").getByRole("link",{name:"Account",exact:true}).click();
  await customer.locator(".naccount-profile").waitFor({timeout:30000});
  await customer.getByRole("link",{name:"Continue shopping",exact:true}).click();
  await customer.waitForURL(u=>u.pathname==="/");
  await customer.locator(".nbh-search input").fill("cement");
  const documentStart=await customer.evaluate(()=>performance.timeOrigin);
  await customer.locator(".nbh-search button[type=submit]").click();
  await customer.waitForURL(u=>u.pathname==="/materials"&&u.searchParams.get("search")==="cement");
  await customer.locator("#catalog-results").waitFor();
  assert.equal(await customer.evaluate(()=>performance.timeOrigin),documentStart,"Home search must not reload the document");

  await customer.goto(base+"/account");
  await customer.getByRole("navigation",{name:"Quick account actions"}).waitFor();
  await customer.getByText("Checking approved account permissions…").waitFor({state:"detached"});
  assert.equal(await customer.getByRole("region",{name:"Administrator workspace"}).count(),0);
  const checkoutContext=await browser.newContext();
  try{await login(checkoutContext,customerAccount,"/account?next=%2Fcheckout%3Fcart%3D1","/checkout?cart=1");}finally{await checkoutContext.close()}
  await customer.goto(base+"/admin/appearance");await customer.getByRole("heading",{name:"Administrator access required"}).waitFor();
  await customer.goto(base+"/account/designs");
  await customer.getByRole("heading",{name:"Your first design starts here"}).waitFor();
  await customer.goto(base+"/design-studio/portfolio?width=18&depth=50&floors=2&bedrooms=3&road=N&parking=true&option=0");
  await customer.getByRole("button",{name:"Save this plot-specific concept privately",exact:true}).click({timeout:45000});
  await customer.getByText("Private concept saved.",{exact:false}).waitFor({timeout:30000});
  await customer.goto(base+"/account/designs");
  await customer.getByRole("button",{name:"Open 2D / 3D design →",exact:true}).click({timeout:30000});
  const preview=customer.getByRole("region",{name:"Saved design preview"});await preview.waitFor();
  await preview.getByRole("button",{name:"Floor 1",exact:true}).click();
  assert.equal(await preview.getByRole("button",{name:"Floor 1",exact:true}).getAttribute("aria-pressed"),"true");
  assert.ok(await preview.locator("svg").count()>0);
  await preview.getByRole("button",{name:"Load matching 3D"}).click();
  await preview.getByRole("button",{name:"Close preview"}).click();
  await preview.waitFor({state:"detached"});
 }finally{await adminContext.close();await customerContext.close();}
 console.log("Isolated account browser role, theme and saved design flows passed.");
}
