import {isPublicConstructionProduct} from "@/modules/catalog/discovery-policy";
import {PublishedMaterials} from "@/components/published-materials";
import type { Metadata } from "next";
import Link from "@/components/intent-link";
import { MaterialsBrowser } from "@/components/materials-browser";
import { CatalogMaterialImage } from "@/components/catalog-material-image";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { catalogCategories } from "@/modules/catalog/catalog";
import { demoProducts } from "@/modules/catalog/marketplace";
import {categoryPreviewCredits} from "@/modules/catalog/category-discovery";

export const metadata: Metadata = { title: "Construction Materials & Brands", description: "Browse construction material categories, example specifications and brand options. Request dealer pricing after availability is confirmed.", alternates: { canonical: "/materials" } };

export default async function MaterialsPage({ searchParams }: { searchParams: Promise<{ search?: string; brand?:string; category?:string }> }) {
  const params = await searchParams;
  const search = typeof params.search==="string"?params.search.slice(0,100):"";
  const category = catalogCategories.some(c=>c.slug===params.category)?params.category!:"all";
  const brand = demoProducts.some(p=>p.brand===params.brand && (category==="all"||p.category===category))?params.brand!:"all";
  return <main className="catalog-page"><SiteHeader /><section className="page-hero"><span className="eyebrow">MATERIALS CATALOG</span><h1>Find the right material.<br /><em>Compare the details.</em></h1><p>Compare materials by brand, grade and size. Verified prices and stock appear when available.</p><Link className="button button-orange" href="/quotes">Request a private quote →</Link></section><section className="catalog-quote-cta" aria-label="Verified price and offer information"><div><h2>Compare the real delivered cost.</h2><p>Enter quantity and pincode. Review an itemised price with stock, GST, freight and unloading before approval. Only eligible, active offers apply.</p></div><Link href="/quotes">Compare delivered cost →</Link></section><section className="section catalog-content">{category==="all"&&<div className="catalog-categories"><h2>Shop by category</h2><div className="category-grid">{catalogCategories.map((item, index) => <Link href={`/materials/${item.slug}`} className="category-card" key={item.slug}><div className="category-top"><span className="category-icon">{String(index + 1).padStart(2,"0")}</span><span className="category-number">{item.quoteOnly ? "QUOTE" : "VIEW"}</span></div><CatalogMaterialImage category={item.slug} name={item.title} compact /><h3>{item.title}</h3><p>{item.description}</p><div className="category-bottom"><span>{item.quoteOnly ? "Private quotation" : "Browse examples"}</span><span className="arrow">↗</span></div></Link>)}</div><details className="catalog-category-credits"><summary>Category photo credits</summary>{Object.values(categoryPreviewCredits).flat().map(c=><p key={c.source}><a href={c.source} target="_blank" rel="noopener noreferrer">{c.author}</a> · <a href={c.licenseUrl} target="_blank" rel="noopener noreferrer">{c.license}</a> · resized/cropped preview</p>)}</details></div>}<div className="catalog-products-title"><span className="eyebrow">DISCOVERY CATALOG</span><h2>Brands, specs and variants</h2><p>Explore grades, sizes and verified product details. Reference listings are not stock guarantees.</p></div><PublishedMaterials category={category==="all"?undefined:category}/><MaterialsBrowser key={JSON.stringify([search,brand,category])} initialBrand={brand} initialCategory={category} products={demoProducts.filter(p=>isPublicConstructionProduct(p)&&(category==="all"||p.category===category))} categories={catalogCategories} initialQuery={search.slice(0,100)} scopedCategory={category!=="all"?category:undefined} /></section><SiteFooter /></main>;
}
