import {NeervaIdentity} from "@/components/neerva-identity";
export default function Loading(){
 return <main className="neerva-route-loading" aria-busy="true" role="status"><NeervaIdentity/><h1>Opening Design Studio</h1><p>Preparing your design tools. Interactive previews load separately.</p><div className="neerva-loading-placeholder" aria-hidden="true"><span/><span/><span/></div></main>;
}
