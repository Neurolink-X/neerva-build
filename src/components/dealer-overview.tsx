"use client";
import Link from "@/components/intent-link";
import {useEffect,useState} from "react";
import {operationsRequest} from "./operations-request";
type Data={memberships:{tenant_id:string;role:string;tenants:{business_name:string;status:string}|{business_name:string;status:string}[]|null}[];branches:{id:string;name:string;city:string;pincode:string}[];counts:Record<string,number|null>;capabilities:{orders:boolean;settlements:boolean};updatedAt:string};
const actions=[
 ["Orders to confirm","pendingOrders","/dealer/orders","Confirm stock and order acceptance"],
 ["Active deliveries","activeOrders","/dealer/orders","Prepare and dispatch accepted orders"],
 ["New supply requests","assignedSupply","/dealer/dashboard#supply-requests","Review assigned cart requirements"],
 ["Quotation invitations","invites","/dealer/quotes","Review requests and submit offers"],
 ["Out-of-stock records","zeroStock","/dealer/inventory","Recount or replenish reported stock"],
 ["Prices under review","priceReview","/dealer/pricing","Track approval of submitted prices"],
 ["Product requests","productReview","/dealer/products","Track requested additions to catalog"]
] as const;
export function DealerOverview(){
 const [data,setData]=useState<Data|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[revision,setRevision]=useState(0);
 useEffect(()=>{let active=true,busy=false;
  async function load(){if(busy)return;busy=true;try{const d=await operationsRequest<Data>("/api/dealer/overview");if(active){setData(d);setError("")}}catch(e){if(active){setData(null);setError(e instanceof Error?e.message:"Overview unavailable")}}finally{busy=false;if(active)setLoading(false)}}
  void load();const timer=window.setInterval(()=>{if(document.visibilityState==="visible")void load()},30000);
  const resume=()=>{if(document.visibilityState==="visible")void load()};document.addEventListener("visibilitychange",resume);
  return()=>{active=false;clearInterval(timer);document.removeEventListener("visibilitychange",resume)}
 },[revision]);
 const permitted=(key:string)=>!["pendingOrders","activeOrders","orders","deliveredOrders"].includes(key)||data?.capabilities?.orders===true;
 const tiles=[["Orders","orders","/dealer/orders"],["Delivered orders","deliveredOrders","/dealer/orders"],["Submitted offers","offers","/dealer/quotes"],["Stock records","stock","/dealer/inventory"]];
 return <div className="admin-catalog-workbench dealer-overview">
  <section className="admin-box"><div className="admin-inline admin-overview-head"><div><h1>Business overview</h1><p>Manage your approved business and branches.</p></div><button disabled={loading} onClick={()=>{setLoading(true);setRevision(n=>n+1)}}>{loading?"Loading…":"Refresh"}</button></div>
  {error&&<p role="alert" className="admin-error">{error} <Link href="/account">Check your account</Link>.</p>}
  {data&&<><div className="business-identity">{data.memberships.map(m=><p key={m.tenant_id}><strong>{(Array.isArray(m.tenants)?m.tenants[0]:m.tenants)?.business_name??"Approved business"}</strong> · {m.role.replaceAll("_"," ")}</p>)}</div><small role="status">Updated {new Date(data.updatedAt).toLocaleTimeString("en-IN")} · Refreshes every 30 seconds while open</small><div className="admin-overview-grid">{tiles.filter(([,key])=>permitted(key)).map(([label,key,href])=><Link key={key} href={href} className="admin-record admin-overview-tile"><small>{label}</small><strong>{data.counts[key]??"Unavailable"}</strong><span>View →</span></Link>)}</div></>}
  </section>
  {data&&<section className="admin-box"><h2>Work queue</h2><div className="business-queue">{actions.filter(([,key])=>permitted(key)).map(([label,key,href,description])=><Link className="business-queue-row" key={key} href={href}><span><strong>{label}</strong><small>{description}</small></span><span className="business-count" data-pending={(data.counts[key]??0)>0}>{data.counts[key]??"—"}</span></Link>)}</div><small>Counts reflect permitted records, not guaranteed stock or sales. — means unavailable.</small></section>}
  {data&&<section className="admin-box"><h2>Approved branches</h2>{data.branches.map(b=><article className="admin-record" key={b.id}><strong>{b.name}</strong><small>{b.city} · {b.pincode}</small></article>)}{!data.branches.length&&<p>No approved branch. Contact support.</p>}</section>}
  <section className="admin-box"><h2>Business tools</h2><div className="business-queue"><Link className="business-queue-row" href="/dealer/products">My products <span>→</span></Link><Link className="business-queue-row" href="/dealer/pricing">Pricing & delivery settings <span>→</span></Link>{data?.capabilities?.settlements&&<Link className="business-queue-row" href="/dealer/settlements">Commission & payout history <span>→</span></Link>}<Link className="business-queue-row" href="/account">Profile & account help <span>→</span></Link></div></section>
 </div>
}
