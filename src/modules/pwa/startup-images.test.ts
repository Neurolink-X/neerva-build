import test from "node:test";
import assert from "node:assert/strict";
import {startupImages,startupSizes} from "./startup-images.ts";
import {launchBrand} from "./launch-brand.ts";
test("native startup preserves identity and finite image dimensions",()=>{
 assert.equal(launchBrand.name,"Neerva");
 assert.equal(launchBrand.manifestName,"Neerva");
 assert.ok(startupImages.length>=12);
 assert.equal(new Set(startupImages.map(i=>i.media)).size,startupImages.length);
 for(const image of startupImages){assert.ok(image.width>0&&image.height>0&&image.width<=3000&&image.height<=3000);assert.ok(startupSizes.includes(image.width+"x"+image.height));assert.equal(image.url,"/pwa-startup-v3/"+image.width+"x"+image.height);}
 assert.ok(!startupSizes.includes("99999x99999"));
});
