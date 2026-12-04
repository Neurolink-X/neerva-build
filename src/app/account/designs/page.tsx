import type {Metadata} from "next";
import Link from "next/link";
import {SiteHeader,SiteFooter} from "@/components/site-chrome";
import {AccountPrivateFeed} from "@/components/account-private-feed";
import "../account-hub.css";
import "@/app/design-studio/studio.css";
import "@/app/design-studio/road-planner/road-planner.css";
export const metadata:Metadata={title:"Saved house designs",robots:{index:false,follow:false}};
export default function AccountPage(){return <main className="catalog-page"><SiteHeader/><section className="section naccount-page naccount-subpage"><header className="naccount-subpage-heading"><Link href="/account" className="naccount-back">← My account</Link><span className="eyebrow">Your private design library</span><h1>Saved house designs</h1><p>Save your favourite layouts from Home Studio. Reopen the exact saved geometry in 2D or 3D on any signed-in device.</p></header><AccountPrivateFeed mode="designs"/></section><SiteFooter/></main>}
