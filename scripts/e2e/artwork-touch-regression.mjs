import assert from "node:assert/strict";

export async function verifyArtworkTouch(browser,base){
    // Real touch input, not locator mouse click: reproduce Android selection from
    // a scrolled gallery and check that subsequent manual scrolling is unrestricted.
    const artTouch=await browser.newContext({viewport:{width:360,height:740},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:"block"});
    try{const tp=await artTouch.newPage();await tp.goto(base+"/design-studio/visualizer",{waitUntil:"load"});
      const cv=tp.locator(".paint-canvas-frame[aria-busy=false] canvas");await cv.waitFor();
      await tp.getByRole("button",{name:"Paint + design",exact:true}).tap();
      assert.equal(await tp.getByRole("button",{name:"All walls",exact:true}).getAttribute("aria-pressed"),"true");
      await tp.getByRole("group",{name:"Choose which wall gets the design"}).getByRole("button",{name:"Sofa wall",exact:true}).tap();
      assert.equal(await tp.getByRole("button",{name:"Sofa wall",exact:true}).getAttribute("aria-pressed"),"true");
      for(const [group,name] of [["Signature","Luxury orbit rings"],["Architectural","Limestone · carved pilaster gallery"],["Architectural","Walnut · fluted joinery illusion"],["Modern","Ink atelier · sweeping pigment"]]){
        await tp.getByRole("button",{name:group,exact:true}).tap();
        const card=tp.getByRole("button",{name,exact:true});
        await card.evaluate(e=>e.scrollIntoView({block:"center",behavior:"instant"}));
        const box=await card.boundingBox();assert.ok(box);
        const y=await tp.evaluate(()=>window.scrollY);
        const old=await cv.evaluate(c=>c.toDataURL());
        await tp.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
        await tp.waitForFunction(({name,old})=>{const c=document.querySelector(".paint-canvas-frame canvas"),b=[...document.querySelectorAll(".wall-pattern-options button")].find(e=>e.textContent?.includes(name));return b?.getAttribute("aria-pressed")==="true"&&c?.toDataURL()!==old},{name,old});
        await tp.waitForFunction(()=>document.querySelector(".paint-canvas-frame canvas")?.getAttribute("data-wall-texture")!=="loading");
        await tp.waitForTimeout(750);
        assert.ok(Math.abs(await tp.evaluate(()=>window.scrollY)-y)<=4,"touch artwork selection must preserve scroll position: "+name);
      }
      const session=await artTouch.newCDPSession(tp);const beforeSwipe=await tp.evaluate(()=>window.scrollY);
      await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:180,y:280}]});
      for(let i=1;i<=6;i++)await session.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:180,y:280+i*45}]});
      await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
      await tp.waitForFunction(y=>Math.abs(window.scrollY-y)>20,beforeSwipe);
    }finally{await artTouch.close();}
}
