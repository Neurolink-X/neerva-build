import assert from "node:assert/strict";
export async function verifyRecentSearch(browser,base){
  // Search history must never occupy the idle storefront.
  const searchContext=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  try{
   await searchContext.addInitScript(()=>{localStorage.setItem("neerva-home-search-v1",JSON.stringify(["Brick","Cement"]));localStorage.setItem("neerva-home-lang","en")});
   const page=await searchContext.newPage();await page.goto(base+"/",{waitUntil:"domcontentloaded"});
   const input=page.locator(".nbh-search input"),history=page.locator(".nbh-recent");
   await input.waitFor({state:"visible"});assert.equal(await history.count(),0);
   await input.click();await history.getByRole("button",{name:"Brick",exact:true}).waitFor({state:"visible"});
   await input.press("Escape");await history.waitFor({state:"detached"});
   await input.click();await history.waitFor({state:"visible"});
   await page.locator(".nbh-hero h1").click();await history.waitFor({state:"detached"});
   await input.click();await history.getByRole("button",{name:"Brick",exact:true}).click();
   assert.equal(await input.inputValue(),"Brick");await history.waitFor({state:"detached"});
   await input.fill("");await history.getByRole("button",{name:"Clear history",exact:true}).click();
   assert.equal(await page.evaluate(()=>localStorage.getItem("neerva-home-search-v1")),null);
   await history.waitFor({state:"detached"});
  }finally{await searchContext.close()}
}
