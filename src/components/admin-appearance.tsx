"use client";
import {useEffect,useState} from "react";
import {accentColors,primaryColors,themePresets,defaultTheme,type BrandTheme} from "@/modules/theme/brand-theme";
import {createNeervaBrowserClient} from "@/modules/supabase/browser";
async function requestTheme(method:"GET"|"PATCH",theme?:BrandTheme){
 const session=await createNeervaBrowserClient()?.auth.getSession();const token=session?.data.session?.access_token;
 if(!token)throw Error("Sign in again to manage appearance.");
 const response=await fetch("/api/admin/appearance",{method,cache:"no-store",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:theme?JSON.stringify({primary_color:theme.primary,accent_color:theme.accent,version:theme.version}):undefined});
 const result=await response.json();if(!response.ok||!result.theme)throw Error(result.error||"Theme service unavailable.");
 return result.theme as BrandTheme;
}
export function AdminAppearance(){
 const [draft,setDraft]=useState<BrandTheme>(defaultTheme),[published,setPublished]=useState<BrandTheme|null>(null),[busy,setBusy]=useState(true),[message,setMessage]=useState(""),[revision,setRevision]=useState(0);
 useEffect(()=>{let active=true;void requestTheme("GET").then(theme=>{if(active){setDraft(theme);setPublished(theme)}}).catch(e=>{if(active)setMessage(e instanceof Error?e.message:"Theme unavailable.")}).finally(()=>{if(active)setBusy(false)});return()=>{active=false}},[revision]);
 const changed=published!==null&&(draft.primary!==published.primary||draft.accent!==published.accent);
 function select(primary:string,accent:string){setDraft(v=>({...v,primary,accent}));setMessage("")}
 async function publish(){if(busy||!changed)return;setBusy(true);setMessage("");try{const theme=await requestTheme("PATCH",draft);setDraft(theme);setPublished(theme);setMessage("Theme published. Open storefronts refresh their colours automatically.");window.dispatchEvent(new Event("neerva-brand-theme-published"))}catch(e){setMessage(e instanceof Error?e.message:"Publish failed. No success confirmed.")}finally{setBusy(false)}}
 return <main className="admin-box brand-appearance"><h1>Brand appearance</h1><p>Choose two coordinated colours. Preview changes here before publishing. Product images, paint studio swatches and status colours stay unchanged.</p>
 <div className="brand-theme-presets">{themePresets.map(p=><button type="button" key={p.name} disabled={busy||!published} aria-pressed={draft.primary===p.primary&&draft.accent===p.accent} onClick={()=>select(p.primary,p.accent)}><span aria-hidden="true" className="brand-palette-swatch"><i style={{background:p.primary}}/><i style={{background:p.accent}}/></span>{p.name}</button>)}</div>
 <div className="brand-theme-fields"><label>Primary colour<select value={draft.primary} disabled={busy||!published} onChange={e=>select(e.target.value,draft.accent)}>{primaryColors.map(c=><option key={c.value} value={c.value}>{c.name} ({c.value})</option>)}</select></label><label>Accent colour<select value={draft.accent} disabled={busy||!published} onChange={e=>select(draft.primary,e.target.value)}>{accentColors.map(c=><option key={c.value} value={c.value}>{c.name} ({c.value})</option>)}</select></label></div>
 <div className="brand-theme-preview"><strong style={{color:draft.primary}}>Build your dream home.</strong><strong style={{color:draft.accent}}>Build a stronger India.</strong><div><span style={{background:draft.primary}}>Browse materials</span><span style={{background:draft.accent}}>Explore designs</span></div></div>
 <p role="status">{message||(!published?"Loading saved theme…":changed?"Unpublished changes":"Published theme · revision "+published.version)}</p>
 <div className="admin-inline"><button type="button" disabled={busy||!changed} onClick={()=>void publish()}>{busy?"Working…":"Publish theme"}</button><button type="button" disabled={busy||!published} onClick={()=>select(defaultTheme.primary,defaultTheme.accent)}>Restore original</button><button type="button" disabled={busy} onClick={()=>{setBusy(true);setMessage("");setPublished(null);setRevision(v=>v+1)}}>Refresh settings</button></div>
 </main>
}
