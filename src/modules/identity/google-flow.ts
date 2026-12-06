import {safeCheckoutReturn} from "../orders/checkout-return.ts";
export const googleCallbackPath="/account/google/callback";
export const googleIntentKey="neerva-google-intent";
export function safeAccountReturn(value:unknown):string{
 return value==="/admin"||value==="/account/orders"||value==="/dealer"?value:safeCheckoutReturn(value)??"";
}
export function googleCallbackUrl(origin:string):string{
 const u=new URL(origin);
 if(u.origin!==origin||!(["https://neerva.in","https://www.neerva.in","https://neerva-build.vercel.app"].includes(origin)||/^http:\/\/localhost(?::\d+)?$/.test(origin)))throw Error("Open the official Neerva website to sign in.");
 return origin+googleCallbackPath;
}
export function parseGoogleIntent(raw:string|null,now=Date.now()):{next:string}|null{
 try{const data=JSON.parse(raw??"null");if(!data||typeof data.createdAt!=="number"||!Number.isFinite(data.createdAt)||data.createdAt>now||now-data.createdAt>600000)return null;return {next:safeAccountReturn(data.next)};}catch{return null;}
}
export function googleDestination(next:unknown,roles:{admin:boolean;dealer:boolean}):string{
 const path=safeAccountReturn(next);
 if(roles.admin)return "/admin";
 if(path==="/admin")return "/account";
 if(path==="/dealer")return roles.dealer?"/dealer":"/account";
 if(path)return path;
 return roles.dealer?"/dealer":"/";
}
