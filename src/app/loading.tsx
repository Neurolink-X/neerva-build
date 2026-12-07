import {NeervaIdentity} from "@/components/neerva-identity";
// Render only while Next actually waits for content. Never delay a ready page.
export default function Loading(){
 return <main className="neerva-startup" role="status" aria-label="Neerva loading"><NeervaIdentity stacked/><p>Neerva</p><span>Opening your page…</span></main>;
}
