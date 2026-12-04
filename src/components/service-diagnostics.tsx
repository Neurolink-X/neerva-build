"use client";
import {useState,useRef} from "react";
import {operationsRequest} from "./operations-request";
const publicTargets=[{name:"Published catalog",path:"/api/catalog?limit=1",ok:(v:Record<string,unknown>)=>v.source==="published_database"&&Array.isArray(v.products)},{name:"Studio configuration",path:"/api/studio/config",ok:(v:Record<string,unknown>)=>v.ready===true&&v.unavailable!==true}];
const privateTargets=[{name:"Order management",path:"/api/admin/direct-orders",ok:(v:Record<string,unknown>)=>Array.isArray(v.orders)},{name:"Price management",path:"/api/admin/pricing?page=1",ok:(v:Record<string,unknown>)=>Array.isArray(v.prices)},{name:"Inventory planning",path:"/api/inventory-forecast?scope=admin",ok:(v:Record<string,unknown>)=>Array.isArray(v.rows)},{name:"Returns & disputes",path:"/api/order-cases?scope=admin",ok:(v:Record<string,unknown>)=>Array.isArray(v.cases)},{name:"Incident monitoring",path:"/api/admin/system-incidents",ok:(v:Record<string,unknown>)=>Array.isArray(v.incidents)}];
type Result={name:string;state:string;detail:string};
export function ServiceDiagnostics(){
 const [results,setResults]=useState<Result[]>([]),[busy,setBusy]=useState(false),[checked,setChecked]=useState<number|null>(null);const lock=useRef(false);
 async function check(){if(lock.current)return;lock.current=true;setBusy(true);setResults([]);try{
  for(const [targets,protectedRead] of [[publicTargets,false],[privateTargets,true]] as const){
   const rows=await Promise.all(targets.map(async t=>{try{
    let v:Record<string,unknown>;
    if(protectedRead)v=await operationsRequest<Record<string,unknown>>(t.path);
    else{const r=await fetch(t.path,{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000)});if(!r.ok)return {name:t.name,state:"Unavailable",detail:"HTTP "+r.status+" — review hosting and database logs."};v=await r.json();}
    return v&&typeof v==="object"&&t.ok(v)?{name:t.name,state:"Responding",detail:"Verified expected response shape."}:{name:t.name,state:"Degraded",detail:"Live data shape could not be verified."};
   }catch{return {name:t.name,state:"Unverified",detail:"Check connection, deployment, database migrations and permissions."}}}));
   setResults(prev=>[...prev,...rows]);
  }
  setChecked(Date.now());
 }finally{lock.current=false;setBusy(false)}}
 return <section className="admin-record"><h3>Service connectivity</h3><p>Read-only checks for public services and your protected management APIs. No customer details are displayed and no records are modified.</p><button type="button" disabled={busy} onClick={()=>void check()}>{busy?"Checking services…":"Run service checks"}</button>{checked&&<p>Last completed {new Date(checked).toLocaleString("en-IN")}</p>}<div role="status">{results.map(r=><p key={r.name}><strong>{r.name}: {r.state}</strong> — {r.detail}</p>)}</div><small>Successful reads do not prove all write paths, payment providers or external infrastructure are healthy.</small></section>
}
