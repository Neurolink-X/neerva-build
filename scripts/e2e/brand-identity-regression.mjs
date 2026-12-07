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
    const manifest=await (await page.request.get(base+"/manifest.webmanifest")).json();
    assert.equal(manifest.name,"Neerva");assert.equal(manifest.short_name,"Neerva");
    const mask=manifest.icons.find(icon=>icon.purpose==="maskable");
    assert.ok(mask&&!manifest.icons.some(icon=>icon.purpose==="any"&&icon.src===mask.src),"independent maskable icon");
    const png=async(url,w,h)=>{const response=await page.request.get(new URL(url,base).href);assert.equal(response.status(),200);assert.match(response.headers()["content-type"],/image\/png/);const bytes=await response.body();assert.equal(bytes.subarray(1,4).toString(),"PNG");assert.equal(bytes.readUInt32BE(16),w);assert.equal(bytes.readUInt32BE(20),h);};
    await png(mask.src,512,512);
    // Verify rendered pixels, not merely PNG dimensions. The selected native
    // icons must include a readable lower wordmark and blend with the splash.
    for(const icon of manifest.icons){
     const metrics=await page.evaluate(async({src,masked})=>{
      const img=new Image();img.src=src;await img.decode();
      const canvas=document.createElement("canvas");canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
      const ctx=canvas.getContext("2d");ctx.drawImage(img,0,0);const {data}=ctx.getImageData(0,0,canvas.width,canvas.height);
      let lowerBlue=0,outerInk=0;
      for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
       const i=(y*canvas.width+x)*4,r=data[i],g=data[i+1],b=data[i+2];
       if(y>canvas.height*.60&&r<80&&g<110&&b>r+30)lowerBlue++;
       if(masked&&Math.hypot(x+.5-canvas.width/2,y+.5-canvas.height/2)>canvas.width*.40&&Math.max(Math.abs(r-245),Math.abs(g-244),Math.abs(b-239))>25)outerInk++;
      }
      return {corner:Array.from(data.slice(0,4)),lowerBlue,outerInk,area:canvas.width*canvas.height};
     },{src:icon.src,masked:icon.purpose==="maskable"});
     assert.deepEqual(metrics.corner,[245,244,239,255],"icon background matches native splash");
     assert.ok(metrics.lowerBlue>metrics.area*.004,"visible lower blue wordmark: "+icon.src);
     assert.equal(metrics.outerInk,0,"maskable artwork stays inside central safe circle");
    }
    assert.equal(await page.locator('meta[name="apple-mobile-web-app-title"]').getAttribute("content"),"Neerva");
    const launch=page.locator('link[rel="apple-touch-startup-image"]');assert.ok(await launch.count()>=12);
    for(const [w,h] of [[1170,2532],[2532,1170],[2048,2732]])await png("/pwa-startup-v3/"+w+"x"+h,w,h);
    assert.equal((await page.request.get(base+"/pwa-startup-v3/99999x99999")).status(),404);
}
