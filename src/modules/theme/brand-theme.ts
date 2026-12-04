/** Approved dark brand colours for white controls and light surfaces. */
export const primaryColors=[
 {name:"Forest",value:"#254538"},{name:"Midnight navy",value:"#173653"},
 {name:"Graphite",value:"#303942"},{name:"Deep teal",value:"#12504C"},
 {name:"Royal indigo",value:"#373B73"},{name:"Espresso",value:"#50372E"},
] as const;
export const accentColors=[
 {name:"Original terracotta",value:"#BA5736"},{name:"Burnt copper",value:"#9B432A"},
 {name:"Antique bronze",value:"#855819"},{name:"Brick red",value:"#9C363A"},
 {name:"Ocean blue",value:"#245F83"},{name:"Deep emerald",value:"#28644C"},
] as const;
export const themePresets=[
 {name:"Neerva original",primary:"#254538",accent:"#BA5736"},
 {name:"Midnight & copper",primary:"#173653",accent:"#9B432A"},
 {name:"Graphite & bronze",primary:"#303942",accent:"#855819"},
 {name:"Teal & brick",primary:"#12504C",accent:"#9C363A"},
 {name:"Indigo & ocean",primary:"#373B73",accent:"#245F83"},
 {name:"Espresso & emerald",primary:"#50372E",accent:"#28644C"},
] as const;
export type BrandTheme={primary:string;accent:string;version:number};
export const defaultTheme:BrandTheme={primary:"#254538",accent:"#BA5736",version:1};
export function parseBrandTheme(value:unknown):BrandTheme|null{
 if(!value||typeof value!=="object")return null;
 const row=value as Record<string,unknown>;
 if(typeof row.primary_color!=="string"||typeof row.accent_color!=="string"||
    !primaryColors.some(x=>x.value===row.primary_color)||!accentColors.some(x=>x.value===row.accent_color)||
    typeof row.version!=="number"||!Number.isSafeInteger(row.version)||row.version<1)return null;
 return {primary:row.primary_color,accent:row.accent_color,version:row.version};
}
