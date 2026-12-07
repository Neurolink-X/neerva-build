import {ImageResponse} from "next/og";
import {launchBrand} from "./launch-brand";
export function BrandSymbol({size}:{size:number}){
 return <svg width={size} height={size} viewBox="0 0 180 183" xmlns="http://www.w3.org/2000/svg"><path fill="#075BBE" d="M0 183V83Q0 66 14 57L44 42Q56 36 70 45L180 128V183L68 103Z"/><path fill="#084487" d="M114 45 180 0V129L114 79Z"/><path fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" d="M139 50V91M153 38V101M167 25V112"/><path fill="#063673" d="M1 73Q8 57 24 68L180 183V136L70 45Q56 36 44 42L14 57Q4 63 1 73Z"/><path fill="#F5AE1A" d="M0 148 68 94 180 183H151L74 117 36 151V183H0Z"/><g fill="#F5AE1A"><rect x="60" y="140" width="13" height="13" rx="1.7"/><rect x="78" y="140" width="13" height="13" rx="1.7"/><rect x="60" y="158" width="13" height="13" rx="1.7"/><rect x="78" y="158" width="13" height="13" rx="1.7"/></g></svg>;
}
/** The whole mark fits inside the maskable central circle (radius 40%). */
export function brandIcon(size:number,maskable=false){
 const art=Math.round(size*(maskable ? .54 : .78));
 return new ImageResponse(<div style={{width:"100%",height:"100%",display:"flex",alignItems:"center",justifyContent:"center",backgroundColor:"#fff"}}>
 <BrandSymbol size={art}/>
 </div>,{width:size,height:size});
}
export function startupImage(width:number,height:number){
 const art=Math.round(Math.min(width,height)*.25);
 return new ImageResponse(<div style={{width:"100%",height:"100%",background:launchBrand.background,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:Math.round(art*.19)}}>
 <BrandSymbol size={art}/>
 <div style={{display:"flex",fontSize:Math.round(art*.39),fontWeight:800,color:"#083B86",fontFamily:"sans-serif",letterSpacing:-Math.round(art*.014)}}>{launchBrand.name}</div>
 </div>,{width,height});
}
