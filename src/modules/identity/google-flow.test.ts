import test from "node:test";
import assert from "node:assert/strict";
import {googleCallbackUrl,googleDestination,parseGoogleIntent,safeAccountReturn} from "./google-flow.ts";
test("only reviewed origins and internal return paths are accepted",()=>{assert.equal(googleCallbackUrl("https://neerva.in"),"https://neerva.in/account/google/callback");assert.throws(()=>googleCallbackUrl("https://attacker.example"));for(const value of ["//evil.example","https://evil.example","/admin/users","/account/google/callback"])assert.equal(safeAccountReturn(value),"");assert.equal(safeAccountReturn("/checkout?cart=1"),"/checkout?cart=1");});
test("expired or malformed browser intent is rejected",()=>{assert.equal(parseGoogleIntent(null,1000),null);assert.equal(parseGoogleIntent('{"createdAt":1}',700000),null);assert.deepEqual(parseGoogleIntent('{"createdAt":1,"next":"//evil.example"}',1000),{next:""});});
test("database-derived roles control destination and customer checkout is preserved",()=>{assert.equal(googleDestination("/admin",{admin:false,dealer:false}),"/account");assert.equal(googleDestination("",{admin:true,dealer:false}),"/admin");assert.equal(googleDestination("",{admin:false,dealer:true}),"/dealer");assert.equal(googleDestination("/checkout?cart=1",{admin:false,dealer:true}),"/checkout?cart=1");assert.equal(googleDestination("",{admin:false,dealer:false}),"/");});

test("non-finite and future callback intents are rejected",()=>{assert.equal(parseGoogleIntent('{"createdAt":1e309}',1000),null);assert.equal(parseGoogleIntent('{"createdAt":1001}',1000),null);});
