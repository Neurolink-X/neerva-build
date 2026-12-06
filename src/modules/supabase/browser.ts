"use client";

import { createClient } from "@supabase/supabase-js";
import type { NeervaDatabase } from "@/modules/supabase/database";

let singleton: ReturnType<typeof createClient<NeervaDatabase>> | null = null;
export function createNeervaBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  singleton ??= createClient<NeervaDatabase>(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: typeof window!=="undefined"&&window.location.pathname==="/account/google/callback"?"pkce":"implicit" } });
  return singleton;
}

// Start Google PKCE with the same Supabase session storage key. No secret is sent to the browser.
export function createNeervaGoogleClient(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!url||!key)return null;
 return createClient<NeervaDatabase>(url,key,{auth:{flowType:"pkce",persistSession:true,autoRefreshToken:false,detectSessionInUrl:false}});
}
