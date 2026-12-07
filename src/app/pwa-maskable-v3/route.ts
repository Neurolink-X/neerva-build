import {brandedPwaIcon} from "@/modules/pwa/brand-icon";
export const dynamic="force-static";
export function GET(){return brandedPwaIcon(512,true);}
