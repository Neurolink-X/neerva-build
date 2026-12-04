/** Platform staff is not a dealer. Owner controls default to deny for operational staff. */
export type AdminScope="admin"|"super_admin";
const staffPages=new Set(["/admin","/admin/orders","/admin/rfqs","/admin/fulfilment","/admin/catalog","/admin/pricing","/admin/product-requests"]);
const staffApis=new Set(["/api/admin/overview","/api/admin/orders","/api/admin/direct-orders","/api/admin/direct-order-operations","/api/admin/rfqs","/api/admin/fulfilment","/api/admin/catalog","/api/admin/pricing","/api/admin/product-requests"]);
export function canOpenAdminPage(scope:AdminScope,path:string){return scope==="super_admin"?path==="/admin"||path.startsWith("/admin/"):staffPages.has(path);}
export function canUseAdminApi(scope:AdminScope,path:string){return scope==="super_admin"||staffApis.has(path);}
