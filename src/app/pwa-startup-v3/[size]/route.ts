import {startupImage} from "@/modules/pwa/brand-icon";
import {startupSizes} from "@/modules/pwa/startup-images";
export const dynamic="force-static";
export const dynamicParams=false;
export function generateStaticParams(){return startupSizes.map(size=>({size}));}
export async function GET(_request:Request,{params}:{params:Promise<{size:string}>}){
 const {size}=await params;
 if(!startupSizes.includes(size))return new Response("Not found",{status:404});
 const [width,height]=size.split("x").map(Number);
 return startupImage(width,height);
}
