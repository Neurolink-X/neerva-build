"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {createNeervaBrowserClient} from "@/modules/supabase/browser";
import type {PlanModel} from "@/modules/studio/plan-model";
import {OrientedPlanDrawing} from "./oriented-plan-drawing";
import {studioDesignFromPlan} from "@/modules/studio/plan-model-adapter";
const Viewer=dynamic(()=>import("./studio-building-3d").then(m=>m.StudioBuilding3D),{ssr:false,loading:()=> <p role="status">Loading 3D preview…</p>});
const client=createNeervaBrowserClient();
type Item={id:string;title:string;detail:string;href:string;date:string;meta?:string};
type State={kind:"loading"|"guest"|"failed"|"ready";items:Item[];partial?:boolean};
type Project={id:string;title:string;updated_at:string;plot_width_ft:number;plot_depth_ft:number;bedrooms:number;floors:number;road_side:string;parking:boolean};
type Order={id:string;code:string;status:string;created_at:string;direct_order_events?:{status:string;created_at:string}[]};
type Quote={id:string;material_description:string;status:string;created_at:string;offers?:unknown[]};
const format=(value:unknown)=>String(value??"").replaceAll("_"," ");
const date=(value:string)=>Number.isFinite(Date.parse(value))?new Date(value).toLocaleString("en-IN"):"";
async function get<T>(path:string,token:string,signal:AbortSignal):Promise<T>{
 const response=await fetch(path,{headers:{Authorization:"Bearer "+token},cache:"no-store",signal});if(!response.ok)throw Error("Private data unavailable");return response.json() as Promise<T>;
}
export function AccountPrivateFeed({mode}:{mode:"designs"|"activity"}){
 const [owner,setOwner]=useState<string|null|undefined>(undefined);
 useEffect(()=>{if(!client){const t=setTimeout(()=>setOwner(null),0);return()=>clearTimeout(t)}let active=true,revision=0;
 const {data:listener}=client.auth.onAuthStateChange((_e,s)=>{revision++;if(active)setOwner(s?.user.id??null)});const initial=revision;
 void client.auth.getSession().then(({data,error})=>{if(active&&revision===initial)setOwner(error?null:data.session?.user.id??null)}).catch(()=>{if(active&&revision===initial)setOwner(null)});
 return()=>{active=false;listener.subscription.unsubscribe()}},[]);
 if(owner===undefined)return <p role="status">Checking account…</p>;
 if(!owner)return <section className="naccount-empty-panel"><h2>Sign in to your account</h2><p>Your private information stays linked to your account, not this device.</p><Link className="button button-dark" href="/account">Sign in →</Link></section>;
 return <PrivateFeed key={owner+mode} owner={owner} mode={mode}/>;
}
function PrivateFeed({owner,mode}:{owner:string;mode:"designs"|"activity"}){
 const [state,setState]=useState<State>({kind:"loading",items:[]}),[revision,setRevision]=useState(0);
 const [filter,setFilter]=useState(""),[sort,setSort]=useState<"recent"|"name">("recent");
 const [selection,setSelection]=useState<{id:string;title:string;plan:PlanModel}|null>(null),[opening,setOpening]=useState<string|null>(null),[notice,setNotice]=useState(""),[floor,setFloor]=useState(0),[three,setThree]=useState(false);
 useEffect(()=>{const abort=new AbortController();let active=true;
 void (async()=>{try{const session=(await client?.auth.getSession())?.data.session;if(!session||session.user.id!==owner){if(active)setState({kind:"guest",items:[]});return}
 if(mode==="designs"){const data=await get<{projects:Project[]}>("/api/studio/projects",session.access_token,abort.signal);
 if(active)setState({kind:"ready",items:data.projects.map(p=>({id:p.id,title:p.title,detail:p.plot_width_ft+" × "+p.plot_depth_ft+" ft · "+p.bedrooms+" BHK",href:"",date:p.updated_at,meta:p.floors+" "+(p.floors===1?"floor":"floors")+" · "+p.road_side+" facing · "+(p.parking?"Parking":"No parking")}))});return;}
 const [orders,quotes]=await Promise.allSettled([get<{orders:Order[]}>("/api/direct-orders?page=1",session.access_token,abort.signal),get<{requests:Quote[]}>("/api/customer/quotes",session.access_token,abort.signal)]);
 const items:Item[]=[];
 if(orders.status==="fulfilled")for(const o of orders.value.orders){const latest=[...(o.direct_order_events??[])].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at))[0];items.push({id:"order-"+o.id,title:"Order "+o.code,detail:format(latest?.status??o.status),href:"/account/orders",date:latest?.created_at??o.created_at});}
 if(quotes.status==="fulfilled")for(const q of quotes.value.requests)items.push({id:"quote-"+q.id,title:q.material_description,detail:format(q.status)+" · "+(q.offers?.length??0)+" dealer offers",href:"/account/quotes",date:q.created_at});
 if(active)setState({kind:orders.status==="rejected"&&quotes.status==="rejected"?"failed":"ready",items:items.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,50),partial:orders.status==="rejected"||quotes.status==="rejected"});
 }catch{if(active)setState({kind:"failed",items:[]})}})();
 return()=>{active=false;abort.abort()};},[owner,mode,revision]);
 async function open(id:string){if(opening)return;setOpening(id);setNotice("");setSelection(null);setFloor(0);setThree(false);
 try{const session=(await client?.auth.getSession())?.data.session;if(!session||session.user.id!==owner)throw Error("Session changed");
 const result=await get<{project:{id:string;title:string;plan:PlanModel}}>("/api/studio/projects/"+encodeURIComponent(id),session.access_token,AbortSignal.timeout(15000));setSelection(result.project);
 }catch{setNotice("Could not reopen this saved concept. Try again.");}finally{setOpening(null)}}
 const visible=state.items.filter(item=>mode!=="designs"||(item.title+" "+item.detail+" "+(item.meta??"")).toLowerCase().includes(filter.trim().toLowerCase())).sort((a,b)=>sort==="name"?a.title.localeCompare(b.title):Date.parse(b.date)-Date.parse(a.date));
 return <div className="naccount-private-feed">
 <div className="naccount-feed-toolbar"><div><strong>{mode==="designs"?"Your design library":"Recent activity"}</strong>{state.kind==="ready"&&<small>{state.items.length} {mode==="designs"?"loaded saved designs":"recent updates"}</small>}</div><button type="button" className="button button-outline" disabled={state.kind==="loading"} onClick={()=>{setState({kind:"loading",items:[]});setRevision(x=>x+1)}}>Refresh {mode==="designs"?"saved designs":"updates"}</button></div>
 {state.kind==="loading"&&<p className="naccount-empty-panel" role="status">Loading your private information…</p>}
 {state.kind==="failed"&&<section className="naccount-empty-panel" role="alert"><h2>Could not load your information</h2><p>Your records have not been changed. Use the refresh button to retry.</p></section>}
 {state.kind==="guest"&&<Link href="/account">Sign in again →</Link>}
 {state.kind==="ready"&&!state.items.length&&<section className="naccount-empty-panel"><span className="naccount-empty-symbol" aria-hidden="true">{mode==="designs"?"⌂":"≡"}</span><h2>{mode==="designs"?"Your first design starts here":"No recent updates yet"}</h2><p>{mode==="designs"?"Choose your plot, explore layouts, and save a house concept in Home Studio. Saved designs will appear here and can be opened on another signed-in device.":"Your order status and quotation updates will appear here once you have activity."}</p><div className="naccount-empty-actions">{mode==="designs"?<><Link href="/design-studio" className="button button-dark">Create a house design →</Link><Link href="/inspiration" className="button button-outline">Explore inspiration</Link></>:<><Link href="/account/orders" className="button button-dark">My orders</Link><Link href="/account/quotes" className="button button-outline">My quotations</Link></>}</div></section>}
 {state.partial&&state.kind==="ready"&&<p role="status">Some account updates are unavailable.</p>}
 {mode==="designs"&&state.items.length>0&&<div className="naccount-feed-filters"><label>Find a design<input type="search" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Name, plot size or BHK"/></label><label>Sort by<select value={sort} onChange={e=>setSort(e.target.value==="name"?"name":"recent")}><option value="recent">Recently updated</option><option value="name">Name A–Z</option></select></label></div>}
 {state.items.length>0&&!visible.length&&<p className="naccount-empty-panel">No matching designs. Try another search.</p>}
 <div className="naccount-feed-grid">{visible.map(item=><article key={item.id} className="naccount-address naccount-library-card">{mode==="designs"&&<div className="naccount-plan-symbol" aria-hidden="true"><svg viewBox="0 0 100 64" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 8h80v48H10zM10 31h80M47 8v48M70 31v25M26 31v25"/><path d="M48 21h14M29 31v9" strokeDasharray="3 3"/></svg><small>Saved concept</small></div>}<strong>{item.title}</strong><p>{item.detail}</p>{item.meta&&<small>{item.meta}</small>}<small>{date(item.date)}</small>{mode==="designs"?<button type="button" aria-expanded={selection?.id===item.id} className="button button-outline" disabled={Boolean(opening)} onClick={()=>void open(item.id)}>{opening===item.id?"Opening…":selection?.id===item.id?"Reopen design":"Open 2D / 3D design →"}</button>:<Link href={item.href} className="button button-outline">View details →</Link>}</article>)}</div>
 {notice&&<p role="alert">{notice}</p>}{selection&&<section className="naccount-saved-plan" aria-label="Saved design preview"><div className="naccount-feed-toolbar"><h2>{selection.title}</h2><button className="button button-outline" type="button" onClick={()=>{setSelection(null);setThree(false)}}>Close preview</button></div><p>Saved geometry snapshot · concept only, not an approved construction drawing.</p><div className="naccount-address-actions">{Array.from({length:selection.plan.floors},(_,i)=><button key={i} type="button" aria-pressed={floor===i} onClick={()=>setFloor(i)} className="button button-outline">{i===0?"Ground floor":"Floor "+i}</button>)}</div><OrientedPlanDrawing plan={selection.plan} floor={floor}/>{three?<Viewer design={studioDesignFromPlan(selection.plan)} colour={selection.plan.facade.main} planModel={selection.plan} selectedFloor={floor}/>:<button type="button" className="button button-dark" onClick={()=>setThree(true)}>Load matching 3D</button>}</section>}
 </div>;
}
