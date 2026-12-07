import type {MetadataRoute} from "next";
import {launchBrand} from "@/modules/pwa/launch-brand";
export default function manifest():MetadataRoute.Manifest{
 return {
  id:"/",name:launchBrand.manifestName,short_name:launchBrand.name,
  description:launchBrand.tagline+" Plan your home, compare materials and prepare dealer quotations.",
  start_url:"/",scope:"/",display:"standalone",display_override:["standalone","minimal-ui"],
  background_color:launchBrand.background,theme_color:launchBrand.theme,
  lang:"en-IN",
  icons:[
   {src:`/pwa-icon?v=${launchBrand.iconVersion}`,sizes:"192x192",type:"image/png",purpose:"any"},
   {src:`/pwa-icon/large?v=${launchBrand.iconVersion}`,sizes:"512x512",type:"image/png",purpose:"any"},
   {src:`/pwa-maskable-v3?v=${launchBrand.iconVersion}`,sizes:"512x512",type:"image/png",purpose:"maskable"}
  ]
 };
}
