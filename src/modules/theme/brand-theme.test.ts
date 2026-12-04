import {test} from "node:test";
import assert from "node:assert/strict";
import {parseBrandTheme,primaryColors,accentColors,defaultTheme} from "./brand-theme.ts";
test("all approved dual-colour pairs parse",()=>{for(const p of primaryColors)for(const a of accentColors)assert.deepEqual(parseBrandTheme({primary_color:p.value,accent_color:a.value,version:1}),{primary:p.value,accent:a.value,version:1})});
test("original theme remains the default",()=>assert.deepEqual(parseBrandTheme({primary_color:defaultTheme.primary,accent_color:defaultTheme.accent,version:1}),defaultTheme));
test("unsafe values and stale format rejected",()=>{for(const row of [null,{}, {primary_color:"#FFFFFF",accent_color:defaultTheme.accent,version:1},{primary_color:defaultTheme.primary,accent_color:"red;display:none",version:1},{primary_color:defaultTheme.primary,accent_color:defaultTheme.accent,version:0}])assert.equal(parseBrandTheme(row),null)});
