import assert from "node:assert/strict";
export async function verifyNeervaIdentity(page,base){
    for(const w of [320,360,390,768,1024,1440]){
     await page.setViewportSize({width:w,height:900});
     for(const route of ["/","/materials","/account"]){
      await page.goto(base+route,{waitUntil:"domcontentloaded"});
      const logo=page.locator("header .neerva-identity img").first();
      await logo.waitFor({state:"visible"});
      await logo.evaluate(el=>el.decode());
      const rect=await logo.boundingBox();
      assert.ok(rect&&rect.width>=80&&rect.x>=0&&rect.x+rect.width<=w+1,"Neerva logo fits "+route+" at "+w);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"responsive page "+route+" at "+w);
     }
    }
    await page.setViewportSize({width:390,height:844});
    await page.goto(base+"/",{waitUntil:"domcontentloaded"});
    for(const asset of ["neerva-symbol-v2.svg","neerva-primary-v2.svg","neerva-horizontal-v2.svg"]){
     const result=await page.request.get(base+"/brand/"+asset);assert.equal(result.status(),200);assert.match(result.headers()["content-type"],/image\/svg\+xml/);assert.ok((await result.body()).length<8000,"small vector brand asset");
    }

}
