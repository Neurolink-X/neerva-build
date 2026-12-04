/** Bounded RFC-style CSV parser. No automatic writes or spreadsheet formula evaluation. */
export function parseBulkCsv(raw:string,headers:readonly string[],maxRows=30):Record<string,string>[]{
 if(raw.length>100000)throw Error("CSV exceeds 100 KB.");
 const rows:string[][]=[];let row:string[]=[],cell="",quoted=false,closed=false;
 const endCell=()=>{row.push(cell);cell="";closed=false;};
 const endRow=()=>{endCell();if(row.some(x=>x.trim()))rows.push(row);row=[];if(rows.length>maxRows+1)throw Error("Maximum "+maxRows+" data rows per batch.");};
 const text=raw.replace(/^\uFEFF/,"");
 for(let i=0;i<text.length;i++){const ch=text[i];
  if(quoted){if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=ch;continue;}
  if(ch===","){endCell();continue;}
  if(ch==="\r"||ch==="\n"){if(ch==="\r"&&text[i+1]==="\n")i++;endRow();continue;}
  if(closed)throw Error("Unexpected characters after a quoted cell.");
  if(ch==='"'){if(cell.length)throw Error("Unexpected quote in CSV.");quoted=true;}else cell+=ch;
 }
 if(quoted)throw Error("Unclosed quoted cell.");if(cell.length||row.length||closed)endRow();
 const head=rows.shift();if(!head||head.length!==headers.length||head.some((h,i)=>h.trim()!==headers[i]))throw Error("Expected columns: "+headers.join(", "));
 if(!rows.length)throw Error("Add at least one data row.");
 return rows.map((values,i)=>{if(values.length!==headers.length)throw Error("Row "+(i+2)+" has the wrong number of columns.");return Object.fromEntries(headers.map((h,j)=>[h,values[j].trim()]));});
}
export function csvLine(values:readonly (string|number|null|undefined)[]){return values.map(v=>{const s=String(v??"");return '"'+s.replaceAll('"','""')+'"';}).join(",");}
export function exactAmountPaise(value:string){if(!/^\d{1,8}(?:\.\d{1,2})?$/.test(value))throw Error("Use a nonnegative rupee amount with up to two decimal places.");const [whole,fraction=""]=value.split(".");const paise=Number(whole)*100+Number(fraction.padEnd(2,"0"));if(!Number.isSafeInteger(paise)||paise>5000000000)throw Error("Amount exceeds allowed maximum.");return paise;}
export function requireUniqueRows<T>(rows:T[],key:(row:T)=>string){const seen=new Set<string>();for(const row of rows){const id=key(row);if(seen.has(id))throw Error("Duplicate entry: "+id);seen.add(id);}return rows;}
