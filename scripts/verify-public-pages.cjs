/* Read-only release check. Does not change indexing or submit any enquiry.
 * node scripts/verify-public-pages.cjs http://127.0.0.1:3000 preview
 * node scripts/verify-public-pages.cjs https://your-approved-domain.example production
 */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {paths,locales}=require('../src/lib/content.ts');
const {PRODUCTION_ORIGIN}=require('../src/lib/publication.ts');
const origin=process.argv[2],mode=process.argv[3];
if(!origin||!['preview','production'].includes(mode)){
 console.error('Usage: node scripts/verify-public-pages.cjs BASE_URL preview|production');process.exit(2);
}
const base=new URL(origin);assert.ok(['http:','https:'].includes(base.protocol));
if(mode==='production')assert.equal(base.origin,PRODUCTION_ORIGIN,'Run production verification on the approved custom domain, not a deployment URL');
const readAttribute=(tag,name)=>tag.match(new RegExp('(?:^|\\s)'+name+'=["\']([^"\']*)["\']','i'))?.[1];
const decode=s=>s.replace(/&amp;/g,'&').replace(/&#x27;/g,"'").replace(/&quot;/g,'"');
const tags=(html,name)=>html.match(new RegExp('<'+name+'\\b[^>]*>','gi'))||[];
const report={mode,base:base.origin,pages:[],failures:[]};
const blocked=value=>/\b(?:noindex|none)\b/i.test(value||'');
function directives(html,headers){
 const meta=tags(html,'meta').filter(t=>/^(robots|googlebot)$/i.test(readAttribute(t,'name')||'')).map(t=>readAttribute(t,'content')||'');
 return {meta,header:headers.get('x-robots-tag')||''};
}
function robotsBlocks(rule,path){
 if(!rule)return false;
 const escaped=rule.replace(/[.+?^{}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*');
 return new RegExp('^'+escaped).test(path);
}
async function get(path){return fetch(new URL(path,base),{redirect:'manual',signal:AbortSignal.timeout(15000)});}
(async()=>{
 for(const locale of locales) for(const [page,slug] of Object.entries(paths[locale])){
  const path=`/${locale}${slug?'/'+slug:''}`;
  try{
   const res=await get(path);assert.equal(res.status,200,`${path}: HTTP status`);const html=await res.text();
   const title=html.match(/<title>([\s\S]*?)<\/title>/i)?.[1];assert.ok(title,`${path}: title`);
   assert.equal(readAttribute(tags(html,'html')[0]||'','lang'),locale,`${path}: HTML language`);
   assert.equal(tags(html,'h1').length,1,`${path}: one H1`);
   const metas=tags(html,'meta'),links=tags(html,'link');
   const description=metas.find(t=>readAttribute(t,'name')==='description');assert.ok(readAttribute(description||'','content'),`${path}: description`);
   const d=directives(html,res.headers);
   const robots=d.meta.join('; ');
   const noindex=d.meta.some(blocked)||blocked(d.header);
   assert.equal(noindex,mode==='preview',`${path}: expected ${mode} indexing; meta=${robots}; X-Robots-Tag=${d.header}`);
   const canonical=readAttribute(links.find(t=>readAttribute(t,'rel')==='canonical')||'','href');assert.ok(canonical,`${path}: canonical`);
   assert.equal(new URL(decode(canonical)).pathname,path,`${path}: self-canonical path`);
   if(mode==='production'){assert.equal(new URL(decode(canonical)).origin,base.origin,`${path}: canonical host`);assert.equal(new URL(canonical).protocol,'https:');}
   for(const lang of locales){
    const equivalent=readAttribute(links.find(t=>readAttribute(t,'hreflang')===lang)||'','href');assert.ok(equivalent,`${path}: ${lang} alternate`);
    assert.equal(new URL(decode(equivalent)).pathname,`/${lang}${paths[lang][page]?'/'+paths[lang][page]:''}`);
   }
   assert.ok(links.some(t=>readAttribute(t,'hreflang')==='x-default'),`${path}: default alternate`);
   for(const match of html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g))JSON.parse(match[1]);
   report.pages.push({path,title:decode(title),canonical:decode(canonical),robots,xRobotsTag:d.header});
  }catch(error){report.failures.push({path,error:String(error)});}
 }
 const titles=report.pages.map(p=>p.title);assert.equal(new Set(titles).size,titles.length,'Distinct titles across all page/language variants');
 const sm=await get('/sitemap.xml');assert.equal(sm.status,200);const xml=await sm.text();
 const sitemapUrls=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>decode(m[1]));
 const expected=locales.flatMap(l=>Object.values(paths[l]).map(slug=>PRODUCTION_ORIGIN+'/'+l+(slug?'/'+slug:''))).sort();
 assert.deepEqual(sitemapUrls.sort(),mode==='production'?expected:[],'Sitemap must contain exactly the registered public routes in production; empty on preview');
 const robotRes=await get('/robots.txt');assert.equal(robotRes.status,200);const robotText=await robotRes.text();
 const sitemapLines=[...robotText.matchAll(/^\s*Sitemap:\s*(\S+)/gmi)].map(m=>m[1]);
 if(mode==='production'){
  assert.ok(sitemapLines.includes(PRODUCTION_ORIGIN+'/sitemap.xml'),'robots.txt must advertise canonical sitemap');
  // The expected policy permits all public paths. Conservatively flag any
  // matching Disallow across groups for manual review (including custom rules).
  const restrictions=[...robotText.matchAll(/^\s*Disallow:\s*([^\r\n#]*)/gmi)].map(m=>m[1].trim()).filter(Boolean);
  for(const url of expected)for(const rule of restrictions)assert.ok(!robotsBlocks(rule,new URL(url).pathname),`robots.txt Disallow ${rule} matches ${url}`);
 }else assert.equal(sitemapLines.length,0,'Preview must not advertise sitemap');
 const admin=await get('/admin');assert.equal(admin.status,200,'Admin shell should be accessible for login');const ad=directives(await admin.text(),admin.headers);
 assert.ok(ad.meta.some(blocked)||blocked(ad.header),'Admin must remain noindex');
 report.indexing={sitemapCount:sitemapUrls.length,robotsTxt:robotText,adminNoindex:true};
 for(const path of ['/en/does-not-exist','/de','/en/beginner-surf-lessons/extra'])assert.equal((await get(path)).status,404,`${path}: genuine 404`);
 for(const [path,target] of [['/index.html','/en'],['/privacy.html','/en/privacy'],['/terms.html','/en/service-information']]){
  const response=await get(path);assert.ok([301,308].includes(response.status),`${path}: permanent redirect`);assert.equal(new URL(response.headers.get('location'),base).pathname,target);
 }
 console.log(JSON.stringify(report,null,2));
 if(report.failures.length)process.exitCode=1;
})().catch(error=>{console.error(error);console.log(JSON.stringify(report,null,2));process.exitCode=1;});
