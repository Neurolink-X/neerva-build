"use client";
import {failureMessage} from "@/modules/observability/error-guidance";
import {trustedApiPath,readWithRecovery} from "@/modules/observability/recovery";
import {createNeervaBrowserClient} from "@/modules/supabase/browser";
import {InFlightReads} from "@/modules/observability/inflight-reads";
const overviewReads=new InFlightReads();
export async function operationsRequest<T>(path:string,method="GET",body?:unknown,expectedUserId?:string):Promise<T>{
 const destination=trustedApiPath(path,window.location.origin);
 if(!destination)throw Error("Unsafe request destination.");
 const client=createNeervaBrowserClient();
 if(!client)throw Error("Account service is not configured.");
 const session=await client.auth.getSession();
 if(session.error)throw Error("Account service is temporarily unavailable. Please retry.");
 const current=session.data.session;
 if(!current)throw Error("Sign in using an approved account.");
 if(expectedUserId&&current.user.id!==expectedUserId)throw Error("Your account changed. Review your details before continuing.");
 const verb=method.toUpperCase();
 const request=(token:string)=>fetch(destination,{method:verb,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(verb==="GET"?12000:20000),headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const execute=async():Promise<T>=>{
 let retried=false;
 let response:Response;
 try{response=await readWithRecovery(verb,()=>request(current.access_token),async()=>{if(navigator.onLine===false||document.visibilityState==="hidden")return false;try{const latest=await client.auth.getSession();const active=latest.data.session;const same=!latest.error&&active?.user.id===current.user.id&&active.access_token===current.access_token;if(same)retried=true;return same}catch{return false}},()=>new Promise(resolve=>setTimeout(resolve,350+Math.random()*350)),r=>{void r.body?.cancel().catch(()=>undefined)});

 // Only retry read-only requests after an explicit 401; never replay a financial
 // or order mutation after a lost response or silently switch account identities.
 if(response.status===401&&verb==="GET"&&!retried){
  const refreshed=await client.auth.refreshSession();
  if(!refreshed.error&&refreshed.data.session?.user.id===current.user.id)response=await request(refreshed.data.session.access_token);
 }
 }catch{throw Error(failureMessage(0,verb,null))}
 const d=await response.json().catch(()=>null);
 if(!response.ok)throw Error(failureMessage(response.status,verb,d));
 if(d===null)throw Error(failureMessage(0,verb,null));
 return d as T;
 };
 // Token-bound and path-bound; no persistent protected cache, no mutation sharing.
 if(verb==="GET"&&body===undefined&&["/api/admin/overview","/api/dealer/overview"].includes(destination))return overviewReads.run(current.access_token+"|"+destination,execute);
 return execute();
}
