import type {Pattern} from "./wall-patterns.ts";
/** Original optical architectural relief. A shaded material study, not actual installed geometry. */
export const architecturalRasterNames={archLimestone:"Limestone · carved pilaster gallery",archBronze:"Bronze · recessed shadow reveals",archVault:"Vaulted arcade · sculpted plaster",archTimber:"Walnut · fluted joinery illusion",archOnyx:"Onyx · bookmatched stone inlay",archDeco:"Art deco · stepped brass elevation",archConcrete:"Concrete · floating architectural planes",archParis:"Parisian · double-profile boiserie"} as const satisfies Partial<Record<Pattern,string>>;
export type ArchitecturalRaster=keyof typeof architecturalRasterNames;
export const isArchitecturalRaster=(p:Pattern):p is ArchitecturalRaster=>Object.hasOwn(architecturalRasterNames,p);
const clamp=(x:number)=>Math.min(1,Math.max(0,x)),fract=(x:number)=>x-Math.floor(x),smooth=(x:number)=>{const t=clamp(x);return t*t*(3-2*t);};
const ridge=(d:number,w:number)=>Math.exp(-((d/w)**2));
const rect=(x:number,y:number,cx:number,cy:number,w:number,h:number)=>Math.max(Math.abs(x-cx)-w/2,Math.abs(y-cy)-h/2);
const mould=(d:number)=>.012*ridge(d,.007)+.007*ridge(d-.013,.004)-.004*ridge(d+.012,.005);
const arch=(x:number,y:number,cx:number,rx:number,cy:number,ry:number)=>y<cy?Math.abs(Math.hypot((x-cx)/rx,(y-cy)/ry)-1)*rx:Math.abs(Math.abs(x-cx)-rx);
function height(k:ArchitecturalRaster,x:number,y:number){
 switch(k){
 case "archLimestone":{const u=fract(x*3),d=rect(u,y,.62,.49,.54,.75);return .028*smooth((.19-u)/.035)*smooth((u-.04)/.035)+mould(d)+.007*ridge(y-.87,.012)+.004*ridge(y-.12,.012);}
 case "archBronze":{const u=fract(x*5);return .022*smooth((u-.075)/.055)*smooth((.86-u)/.07)*smooth((y-.05)/.025)*smooth((.95-y)/.025)+.006*ridge(u-.88,.025);}
 case "archVault":{const u=fract(x*3);return .028*ridge(arch(u,y,.5,.34,.38,.24),.055)*smooth((.93-y)/.04)+.009*ridge(y-.92,.014);}
 case "archTimber":{const u=fract(x*20);return .016*Math.pow(Math.max(0,Math.sin(Math.PI*u)),.6)+.003*ridge(u-.12,.06);}
 case "archOnyx":return .008*ridge(x-.5,.0025)+.002*ridge(y-.95,.006);
 case "archDeco":{let h=0;for(let i=0;i<4;i++){const edge=.07+i*.093,top=.07+i*.12;const d=y<top+.20?Math.abs(y-top-.20*Math.abs(x-.5)/(.5-edge)):Math.abs(Math.abs(x-.5)-(.5-edge));h=Math.max(h,.015*ridge(d,.005)*smooth((.92-y)/.025));}return h+.009*ridge(y-.94,.009);}
 case "archConcrete":{const a=rect(x,y,.325,.24,.57,.38),b=rect(x,y,.675,.715,.57,.45),c=rect(x,y,.81,.24,.30,.38),d=rect(x,y,.19,.715,.30,.45);return .021*smooth(-a/.015)+.035*smooth(-b/.012)+.009*smooth(-c/.012)+.014*smooth(-d/.015);}
 case "archParis":{const u=fract(x*3);return mould(rect(u,y,.5,.365,.78,.56))+mould(rect(u,y,.5,.83,.69,.19))+.010*ridge(y-.69,.007)+.007*ridge(y-.705,.004);}
 }
}
export function architecturalWallShade(k:ArchitecturalRaster,x:number,y:number){
 const e=.0018,h=height(k,x,y),dx=(height(k,x+e,y)-height(k,x-e,y))/(2*e),dy=(height(k,x,y+e)-height(k,x,y-e))/(2*e);
 const light=clamp((.56*dx+.43*dy+.72)/Math.hypot(dx,dy,1));
 const grain=.009*Math.sin(x*191+y*87)*Math.cos(y*139-x*57);
 let v=.22+.67*light+.05*clamp(h*32)+grain;
 if(k==="archOnyx"){const a=Math.abs(x-.5),flow=y+.16*Math.sin(a*12)+.05*Math.sin(a*39+y*8);v=.43+.22*Math.sin(flow*15)+.13*Math.sin(flow*37)+.09*ridge(Math.sin(flow*65),.09)+grain-.19*ridge(x-.5,.002);}
 if(k==="archTimber")v+=.045*Math.sin(x*860+.8*Math.sin(y*14))+.022*Math.sin(x*230+y*4);
 if(k==="archLimestone"||k==="archConcrete")v+=.022*Math.sin(x*57+y*37)*Math.cos(y*63-x*19)+.018*Math.sin(x*17-y*8);
 if(k==="archBronze"||k==="archDeco")v+=.07*ridge(light-.86,.08)+.013*Math.sin(y*230+x*12);
 return clamp(v);
}
