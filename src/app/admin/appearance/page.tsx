import type {Metadata} from "next";
import {AdminAppearance} from "@/components/admin-appearance";
export const metadata:Metadata={title:"Brand appearance",robots:{index:false,follow:false}};
export default function AppearancePage(){return <AdminAppearance/>}
