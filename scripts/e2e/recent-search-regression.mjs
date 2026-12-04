import assert from "node:assert/strict";
export async function verifyRecentSearch(browser,base){
  const searchContext=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  try{
   await searchContext.addInitScript(()=>{if(!sessionStorage.getItem("search-regression-seeded")){localStorage.setItem("neerva-home-search-v1",JSON.stringify(["Brick","Cement"]));localStorage.setItem("neerva-home-lang","en");sessionStorage.setItem("search-regression-seeded","1")}});
   const page=await searchContext.newPage();await page.goto(base+"/",{waitUntil:"domcontentloaded"});
   const input=page.locator(".nbh-search input"),history=page.locator(".nbh-recent"),toggle=page.getByRole("button",{name:"Show recent searches",exact:true});
   await toggle.waitFor({state:"visible"});assert.equal(await history.count(),0);
   await input.click();assert.equal(await history.count(),0);
   const focus=await input.evaluate(el=>({width:getComputedStyle(el).outlineWidth,offset:getComputedStyle(el).outlineOffset,radius:getComputedStyle(el).borderRadius}));
   assert.equal(focus.width,"2px");assert.equal(focus.offset,"-2px");assert.equal(focus.radius,"8px");
   await toggle.click();await history.getByRole("button",{name:"Brick",exact:true}).waitFor({state:"visible"});
   await toggle.press("Escape");await history.waitFor({state:"detached"});
   await toggle.click();await history.waitFor({state:"visible"});
   await page.locator(".nbh-hero h1").click();await history.waitFor({state:"detached"});
   await toggle.click();await history.getByRole("button",{name:"Brick",exact:true}).click();
   assert.equal(await input.inputValue(),"Brick");await history.waitFor({state:"detached"});
   await input.fill("");assert.equal(await history.count(),0);
   await toggle.click();await history.getByRole("button",{name:"Clear history",exact:true}).click();
   assert.equal(await page.evaluate(()=>localStorage.getItem("neerva-home-search-v1")),null);
   await history.waitFor({state:"detached"});await toggle.waitFor({state:"detached"});
   await input.fill("Brick");await page.locator(".nbh-search button[type=submit]").click();
   await page.waitForURL(url=>url.pathname==="/materials"&&url.searchParams.get("search")==="Brick");
   await page.goBack({waitUntil:"domcontentloaded"});await input.waitFor({state:"visible"});assert.equal(await history.count(),0);
  }finally{await searchContext.close()}
}
