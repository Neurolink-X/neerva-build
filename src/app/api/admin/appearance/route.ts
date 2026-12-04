import {apiData,apiFailed,requireAdmin} from "@/modules/identity/server-auth";
import {parseBrandTheme} from "@/modules/theme/brand-theme";
export const dynamic="force-dynamic";
const fail=(status:number,error:string)=>Response.json({error},{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(request:Request){
 const auth=await requireAdmin(request);if(auth instanceof Response)return auth;
 const {data,error}=await auth.client.from("brand_theme_settings").select("primary_color,accent_color,version").eq("id",1).maybeSingle();
 const theme=error?null:parseBrandTheme(data);return theme?apiData({theme}):apiFailed();
}
export async function PATCH(request:Request){
 const auth=await requireAdmin(request);if(auth instanceof Response)return auth;
 if(!request.headers.get("content-type")?.includes("application/json"))return fail(415,"JSON required.");
 let input:unknown;try{const body=await request.text();input=body.length<=1000?JSON.parse(body):null}catch{return fail(400,"Invalid theme request.");}
 const theme=parseBrandTheme(input);if(!theme)return fail(400,"Choose approved primary and accent colours.");
 const {data,error}=await auth.client.from("brand_theme_settings").update({primary_color:theme.primary,accent_color:theme.accent,version:theme.version+1,updated_at:new Date().toISOString()}).eq("id",1).eq("version",theme.version).select("primary_color,accent_color,version").maybeSingle();
 if(error)return apiFailed();
 if(!data)return fail(409,"Theme changed since opening settings. Refresh and retry.");
 const published=parseBrandTheme(data);return published?apiData({theme:published}):apiFailed();
}
