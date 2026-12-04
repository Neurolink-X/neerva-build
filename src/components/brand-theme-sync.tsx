"use client";
import {useEffect} from "react";
import {createNeervaBrowserClient} from "@/modules/supabase/browser";
import {defaultTheme,parseBrandTheme} from "@/modules/theme/brand-theme";
export function BrandThemeSync(){
 useEffect(()=>{
  let active=true;let pending=false;let last=0;let refreshAgain=false;
  const root=document.documentElement;
  async function refresh(force=false){
   if(pending){if(force)refreshAgain=true;return}
   if(!force&&Date.now()-last<60000)return;
   const client=createNeervaBrowserClient();if(!client)return;
   pending=true;last=Date.now();
   const controller=new AbortController();const timeout=window.setTimeout(()=>controller.abort(),5000);
   try{
    const {data,error}=await client.from("brand_theme_settings").select("primary_color,accent_color,version").eq("id",1).abortSignal(controller.signal).maybeSingle();
    const theme=error?null:parseBrandTheme(data);if(!active||!theme)return;
    if(theme.primary===defaultTheme.primary&&theme.accent===defaultTheme.accent){
     delete root.dataset.brandTheme;root.style.removeProperty("--brand-primary");root.style.removeProperty("--brand-accent");
    }else{
     root.style.setProperty("--brand-primary",theme.primary);root.style.setProperty("--brand-accent",theme.accent);root.dataset.brandTheme="custom";
    }
   }catch{/* Retain current safe palette if the database is unavailable. */}
   finally{window.clearTimeout(timeout);pending=false;if(active&&refreshAgain){refreshAgain=false;void refresh(true)}}
  }
  const onVisible=()=>{if(document.visibilityState==="visible")void refresh()};
  const onPublish=()=>{void refresh(true)};
  void refresh(true);document.addEventListener("visibilitychange",onVisible);window.addEventListener("neerva-brand-theme-published",onPublish);
  const timer=window.setInterval(onVisible,60000);
  return()=>{active=false;window.clearInterval(timer);document.removeEventListener("visibilitychange",onVisible);window.removeEventListener("neerva-brand-theme-published",onPublish)};
 },[]);
 return null;
}
