import type {Metadata} from "next";
import {GoogleAccountCallback} from "@/components/google-account-callback";
import "../../account-hub.css";
export const metadata:Metadata={title:"Completing Google sign-in",robots:{index:false,follow:false},referrer:"no-referrer"};
export default function GoogleCallbackPage(){return <main className="section naccount-page"><GoogleAccountCallback/></main>}
