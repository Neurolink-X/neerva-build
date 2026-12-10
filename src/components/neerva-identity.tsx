import Image from "next/image";
export function NeervaIdentity({stacked=false}:{stacked?:boolean}){
 return <span className={stacked?"neerva-identity neerva-identity-stacked":"neerva-identity"}><Image src={stacked?"/brand/neerva-primary-v3.svg":"/brand/neerva-horizontal-v3.svg"} alt="Neerva" width={stacked?420:505} height={stacked?280:104} unoptimized loading="eager" draggable={false}/></span>;
}
