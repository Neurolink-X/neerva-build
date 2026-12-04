"use client";
import {useRef,useState} from "react";
import {parseBulkCsv,requireUniqueRows} from "@/modules/catalog/bulk-csv";
type Prepared={key:string;label:string;body:Record<string,unknown>};
type Result={label:string;status:string};
export function BulkManagementPanel({title,description,headers,template,prepare,send,onBusy,after,disabled=false}:{title:string;description:string;headers:readonly string[];template:string;prepare:(row:Record<string,string>)=>Prepared;send:(body:Record<string,unknown>)=>Promise<unknown>;onBusy:(busy:boolean)=>void;after:()=>Promise<unknown>;disabled?:boolean}){
 const [raw,setRaw]=useState(""),[preview,setPreview]=useState<Prepared[]>([]),[results,setResults]=useState<Result[]>([]),[error,setError]=useState(""),[running,setRunning]=useState(false);
 const lock=useRef(false);
 function reset(value:string){setRaw(value);setPreview([]);setResults([]);setError("")}
 function validate(){setError("");setResults([]);try{const rows=parseBulkCsv(raw,headers).map((row,i)=>{try{return prepare(row)}catch(e){throw Error("Row "+(i+2)+": "+(e instanceof Error?e.message:"Invalid entry"))}});setPreview(requireUniqueRows(rows,r=>r.key))}catch(e){setPreview([]);setError(e instanceof Error?e.message:"Invalid CSV")}}
 async function run(){
  if(lock.current||disabled||!preview.length)return;
  if(!window.confirm("Save "+preview.length+" reviewed rows individually? The batch is not an atomic transaction."))return;
  lock.current=true;setRunning(true);onBusy(true);setError("");setResults([]);
  const batch=preview;setPreview([]);
  let stopped=false;
  try{
   for(const row of batch){
    if(stopped){setResults(r=>[...r,{label:row.label,status:"Not attempted"}]);continue}
    try{await send(row.body);setResults(r=>[...r,{label:row.label,status:"Saved"}])}
    catch(e){stopped=true;setResults(r=>[...r,{label:row.label,status:"Not confirmed: "+(e instanceof Error?e.message:"Request failed")}]);}
   }
   if(stopped)setError("Batch stopped at first unconfirmed row. Refresh and reconcile before retrying; earlier saved rows remain saved.");
   await after();
  }catch(e){setError(e instanceof Error?e.message:"Refresh failed. Reconcile before retrying.")}
  finally{lock.current=false;setRunning(false);onBusy(false)}
 }
 function download(){const blob=new Blob([template],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="neerva-batch.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 return <details className="admin-box bulk-management"><summary>{title}</summary><p>{description} Maximum 30 rows. Preview first; each save uses existing permissions and validation.</p>
 <div className="admin-inline"><button type="button" disabled={disabled||running} onClick={download}>Download CSV template</button><label>Upload CSV<input type="file" accept=".csv,text/csv" disabled={disabled||running} onChange={async e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>100000){reset("");setError("CSV exceeds 100 KB.");return}try{reset(await file.text())}catch{setError("Could not read CSV.")}}}/></label></div>
 <label>CSV content<textarea rows={5} value={raw} disabled={disabled||running} onChange={e=>reset(e.target.value)} placeholder={headers.join(",")}/></label>
 <button type="button" disabled={disabled||running||!raw.trim()} onClick={validate}>Preview batch</button>
 {error&&<p className="admin-error" role="alert">{error}</p>}
 {preview.length>0&&<><h3>{preview.length} rows ready for review</h3><div className="bulk-preview">{preview.map(r=><p key={r.key}>{r.label}</p>)}</div><button type="button" disabled={disabled||running} onClick={()=>void run()}>Confirm and save batch</button></>}
 {running&&<p role="status">Saving reviewed rows…</p>}
 {results.length>0&&<section aria-label="Batch results"><h3>Batch results</h3>{results.map((r,i)=><p key={i}>{r.label} — {r.status}</p>)}</section>}
 </details>
}
