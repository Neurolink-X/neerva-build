import type {Metadata} from "next";
import Link from "next/link";
import {SiteHeader,SiteFooter} from "@/components/site-chrome";
import {SavedAddressBook} from "@/components/saved-address-book";
import "../account-hub.css";
export const metadata:Metadata={title:"My delivery addresses",robots:{index:false,follow:false}};
export default function AddressesPage(){return <main className="catalog-page"><SiteHeader/><section className="section naccount-page naccount-subpage"><header className="naccount-subpage-heading"><Link href="/account" className="naccount-back">← My account</Link><span className="eyebrow">Your delivery locations</span><h1>My addresses</h1><p>Manage construction sites and delivery locations. Saving an address never submits an order or changes a previous order.</p></header><SavedAddressBook/></section><SiteFooter/></main>}
