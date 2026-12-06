"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {createNeervaGoogleClient} from "@/modules/supabase/browser";
import {googleDestination,googleIntentKey,parseGoogleIntent} from "@/modules/identity/google-flow";
let operation:Promise<string>|null=null;
async function completeGoogle(){
 const url=new URL(window.location.href);
 const intent=parseGoogleIntent(sessionStorage.getItem(googleIntentKey));
 sessionStorage.removeItem(googleIntentKey);
 if(!intent||url.searchParams.has("error")||new URLSearchParams(url.hash.slice(1)).has("error")||!url.searchParams.get("code"))throw Error("Google sign-in was cancelled or expired. Start again from your account.");
 const client=createNeervaGoogleClient();
 if(!client)throw Error("Account service unavailable.");
 // Exchange this one-time code explicitly; an existing local session is not proof of OAuth success.
 const code=url.searchParams.get("code");
 window.history.replaceState(null,"","/account/google/callback");
 const {data,error}=await client.auth.exchangeCodeForSession(code!);
 if(error||!data.session)throw Error("Google session could not be verified. Please sign in again.");
 const identity=await client.auth.getUser();
 if(identity.error||identity.data.user?.id!==data.session.user.id||!identity.data.user.email_confirmed_at||identity.data.user.is_anonymous)throw Error("A verified Google email is required.");
 const user=identity.data.user;
 const [access,admin,membership]=await Promise.all([client.rpc("neerva_account_access_allowed"),client.rpc("has_platform_role",{p_roles:["admin","super_admin"]}),client.from("tenant_memberships").select("tenant_id").eq("user_id",user.id).eq("active",true)]);
 if(access.error||admin.error||membership.error)throw Error("Account permissions could not be verified. Please retry from your account.");
 if(access.data!==true){await client.auth.signOut({scope:"local"});throw Error("Account restricted. Contact Neerva support.");}
 const ids=(membership.data??[]).map(m=>String(m.tenant_id));
 const tenants=ids.length?await client.from("tenants").select("id").in("id",ids).eq("status","active").limit(1):null;
 if(tenants?.error)throw Error("Dealer approval could not be verified.");
 return googleDestination(intent.next,{admin:admin.data===true,dealer:Boolean(tenants?.data?.length)});
}
export function GoogleAccountCallback(){
 const [error,setError]=useState("");
 useEffect(()=>{let active=true;operation??=completeGoogle();operation.then(path=>{if(active)window.location.replace(path);}).catch((e:unknown)=>{if(active){window.history.replaceState(null,"","/account/google/callback");setError(e instanceof Error?e.message:"Google sign-in could not be completed.");}});return()=>{active=false};},[]);
 return <div className="account-access-card" aria-busy={!error}><h1>{error?"Google sign-in needs attention":"Completing secure sign-in…"}</h1>{error?<><p role="alert">{error}</p><Link className="button button-dark" href="/account">Back to sign in</Link><Link href="/support">Contact support</Link></>:<p role="status">Verifying your account and approved permissions.</p>}</div>;
}
