// One publication policy for page metadata, canonicals, robots.txt and sitemap.
// The approved live origin is a site constant, never a preview or request host.
export const PRODUCTION_ORIGIN='https://www.peninsulasurfschool.com';
type Env=Record<string,string|undefined>;
export function publicationSettings(env:Env=process.env){
 const vercelProduction=env.VERCEL_ENV==='production';
 const production=vercelProduction||(!env.VERCEL_ENV&&env.NODE_ENV==='production');
 const configuredOrigin=env.NEXT_PUBLIC_SITE_URL?.trim();
 const raw=configuredOrigin||(vercelProduction?PRODUCTION_ORIGIN:'');
 let base:string|null=null;
 try{const u=new URL(raw);if(u.origin===PRODUCTION_ORIGIN&&u.pathname==='/'&&!u.search&&!u.hash&&!u.username&&!u.password)base=u.origin;}catch{/* invalid or missing configuration */}
 const flag=env.SITE_INDEXABLE?.trim();
 // Vercel Production is public by default. An explicit false remains a hold.
 // Non-Vercel production requires explicit opt-in; previews/dev never index.
 const enabled=flag==='true'||(vercelProduction&&(flag===undefined||flag===''));
 return {base,indexable:!!base&&production&&enabled,vercelProduction};
}
