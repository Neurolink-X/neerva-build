import type {Metadata} from "next";
import Link from "next/link";
import {SiteHeader,SiteFooter} from "@/components/site-chrome";
import {AccountPrivateFeed} from "@/components/account-private-feed";
import "../account-hub.css";

export const metadata:Metadata={title:"Order & quote updates",robots:{index:false,follow:false}};
export default function AccountPage(){return <main className="catalog-page"><SiteHeader/><section className="section naccount-page naccount-subpage"><header className="naccount-subpage-heading"><Link href="/account" className="naccount-back">← My account</Link><span className="eyebrow">Your account activity</span><h1>Order & quote updates</h1><p>Review recent order status changes and dealer offers. These are in-account updates, not push notifications.</p></header><AccountPrivateFeed mode="activity"/></section><SiteFooter/></main>}
