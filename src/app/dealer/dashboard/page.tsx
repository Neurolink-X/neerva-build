import {DirectSourcingPanel} from "@/components/direct-sourcing-panel";
import {DealerOverview} from "@/components/dealer-overview";
export const metadata={title:"Dealer business centre",robots:{index:false,follow:false}};
export default function Page(){return <main><DealerOverview/><div id="supply-requests"><DirectSourcingPanel/></div></main>}
