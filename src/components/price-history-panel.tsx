"use client";
import {useState,useRef} from "react";
import {operationsRequest} from "./operations-request";
type Revision={version:number;prior_amount_paise:number|null;new_amount_paise:number;reason:string;created_at:string};
const money=(n:number|null)=>n===null?"—":new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n/100);
export function PriceHistoryPanel({ruleId}:{ruleId:string}){
 const [rows,setRows]=useState<Revision[]|null>(null),[total,setTotal]=useState<number|null>(null),[error,setError]=useState(""),[loading,setLoading]=useState(false);const busy=useRef(false);
 async function load(){if(busy.current)return;busy.current=true;setLoading(true);setError("");try{const result=await operationsRequest<{history:Revision[];total:number|null}>("/api/admin/pricing?history="+encodeURIComponent(ruleId));setRows(result.history);setTotal(result.total)}catch(e){setRows(null);setError(e instanceof Error?e.message:"History unavailable.")}finally{busy.current=false;setLoading(false)}}
 return <details className="price-history"><summary>Price revision history</summary><button type="button" disabled={loading} onClick={()=>void load()}>{loading?"Loading…":rows?"Refresh history":"Load price history"}</button>{error&&<p role="alert">{error}</p>}{rows&&<><p>{rows.length} of {total??rows.length} revisions</p>{!rows.length&&<p>No recorded revisions.</p>}{rows.map((r,i)=><article className="admin-record" key={r.version+"-"+i}><strong>{money(r.prior_amount_paise)} → {money(r.new_amount_paise)}</strong><small>Revision {r.version} · {new Date(r.created_at).toLocaleString("en-IN")}</small><p>{r.reason}</p></article>)}</>}</details>
}
