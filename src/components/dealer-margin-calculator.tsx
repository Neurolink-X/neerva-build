"use client";
import {useState} from "react";
import {exactAmountPaise} from "@/modules/catalog/bulk-csv";
const money=(n:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n/100);
export function DealerMarginCalculator(){
 const [cost,setCost]=useState(""),[selling,setSelling]=useState(""),[other,setOther]=useState("0"),[commission,setCommission]=useState("0"),[target,setTarget]=useState("10");
 let result:null|{net:number;profit:number;margin:number|null;suggested:number|null}=null;
 try{
  const c=exactAmountPaise(cost)+exactAmountPaise(other),s=exactAmountPaise(selling);
  const rate=Number(commission),goal=Number(target);
  if(!commission.trim()||!target.trim()||!Number.isFinite(rate)||!Number.isFinite(goal)||rate<0||rate>100||goal<0||goal>100)throw Error();
  const fee=Math.round(s*rate/100),net=s-fee,profit=net-c;
  const divisor=1-(rate+goal)/100,suggested=divisor>0?Math.ceil(c/divisor):null;
  result={net,profit,margin:s>0?100*profit/s:null,suggested:suggested!==null&&Number.isSafeInteger(suggested)&&suggested<=5000000000?suggested:null};
 }catch{}
 return <details className="admin-box"><summary>Margin & selling price calculator</summary><p>Private estimate per unit, before GST. Enter your own actual costs and applicable commission. This calculator never changes published prices.</p><div className="catalog-admin-form"><label>Purchase cost (₹)<input type="number" min="0" step=".01" value={cost} onChange={e=>setCost(e.target.value)}/></label><label>Proposed selling price (₹)<input type="number" min="0" step=".01" value={selling} onChange={e=>setSelling(e.target.value)}/></label><label>Other cost per unit (₹)<input type="number" min="0" step=".01" value={other} onChange={e=>setOther(e.target.value)}/></label><label>Commission (%)<input type="number" min="0" max="100" step=".01" value={commission} onChange={e=>setCommission(e.target.value)}/></label><label>Target margin (%)<input type="number" min="0" max="100" step=".01" value={target} onChange={e=>setTarget(e.target.value)}/></label></div>{result?<div className="admin-metrics"><div><small>Net after commission</small><strong>{money(result.net)}</strong></div><div><small>Estimated contribution</small><strong>{money(result.profit)}</strong></div><div><small>Margin on selling price</small><strong>{result.margin===null?"—":result.margin.toFixed(2)+"%"}</strong></div><div><small>Target selling price</small><strong>{result.suggested===null?"Not feasible":money(result.suggested)}</strong></div></div>:<p>Enter valid costs and selling price to calculate.</p>}<small>Planning only; excludes taxes, returns and expenses not entered here. Actual platform fees and settlement calculations are separate.</small></details>
}
