import {canonicalPublicOrigin} from "@/modules/seo/site-origin";
import {launchBrand} from "@/modules/pwa/launch-brand";
import {startupImages} from "@/modules/pwa/startup-images";
import type { Metadata, Viewport } from "next";
import {Suspense} from "react";
import Script from "next/script";
import {RealWebVitals} from "@/components/real-web-vitals";
import {NavigationFeedback} from "@/components/navigation-feedback";
import "./globals.css";
import "./typography.css";
import "./interaction-quality.css";
import "./site-footer.css";
import "./mobile-navigation.css";
import "./navigation-feedback.css";
import "./brand-theme.css";
import "./neerva-identity.css";
import {BrandThemeSync} from "@/components/brand-theme-sync";
import {PlatformIncidentMonitor} from "@/components/platform-incident-monitor";
import {InstallExperience} from "@/components/install-experience";
import {publicIndexingEnabled} from "@/modules/seo/indexing";

const siteUrl = canonicalPublicOrigin(process.env);
const isIndexable = publicIndexingEnabled(process.env);

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "NEERVA BUILD — Construction Materials & Home Planning", template: "%s | NEERVA BUILD" },
  description: "Plan your dream home and explore Indian construction materials with NEERVA BUILD. Compare specifications and prepare honest quote drafts; real dealer supply is confirmed locally.",
  applicationName: launchBrand.name,
  appleWebApp: { capable: true, title: launchBrand.name, statusBarStyle: "default", startupImage: startupImages.map(({url,media})=>({url,media})) },
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "NEERVA BUILD",
    title: "Build better. Buy smarter.",
    description: "Compare construction material specifications, request private dealer quotations and plan your home.",
    images: [{url:"/opengraph-image",width:1200,height:630,alt:"NEERVA BUILD construction and home planning"}],
  },
  twitter: { card: "summary_large_image", title: "NEERVA BUILD — Build better. Buy smarter.", description: "Construction materials, dealer quotations and home planning in one place.", images:["/opengraph-image"] },
  // Explicit production opt-in; previews and account areas remain excluded.
  robots: { index: isIndexable, follow: isIndexable },
};

export const viewport: Viewport = { themeColor: launchBrand.theme, width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-IN" style={{backgroundColor:launchBrand.background}}><body style={{backgroundColor:launchBrand.background}}><Script src="/pwa-install-bootstrap.js" strategy="beforeInteractive"/><Suspense fallback={null}><NavigationFeedback/></Suspense>{children}<BrandThemeSync/><InstallExperience/><PlatformIncidentMonitor/><RealWebVitals/></body></html>;
}
