import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { UserAccessPanel } from "@/components/user-access-panel";

export const metadata: Metadata = { title: "User access management", description: "Audited role-based access management for NEERVA BUILD platform administrators.", robots: { index: false, follow: false }, alternates: { canonical: "/admin/users" } };

export default function AdminUsersPage() {
  return <main className="catalog-page"><SiteHeader /><section className="page-hero page-hero-compact"><h1>Users & access</h1><p>Manage accounts and approved staff access.</p></section><section className="section ops-content"><UserAccessPanel /></section><SiteFooter /></main>;
}
