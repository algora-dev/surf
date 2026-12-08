const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {publicationSettings,PRODUCTION_ORIGIN}=require('../src/lib/publication.ts');
const {indexable,baseUrl,urlPath}=require('../src/lib/seo.ts');
const {paths,locales}=require('../src/lib/content.ts');
const sitemap=require('../src/app/sitemap.ts').default,robots=require('../src/app/robots.ts').default;
const {spawnSync}=require('node:child_process');
const nextConfig=require('../next.config.ts').default;
// Metadata-only test: replace unused page-rendering imports so this can also
// run without a browser/Next runtime. No rendered-page result is claimed.
require.extensions['.tsx']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
const Module=require('node:module'),load=Module._load;let generateMetadata;
try{Module._load=function(request,parent,...rest){if(parent?.filename?.endsWith('[[...slug]]/page.tsx')){if(request==='../../../components/Site')return ()=>null;if(request==='react/jsx-runtime')return {};if(request==='next/navigation')return {notFound(){throw Error('not found');}};}return load.call(this,request,parent,...rest);};({generateMetadata}=require('../src/app/[locale]/[[...slug]]/page.tsx'));}finally{Module._load=load;}
const keys=['NODE_ENV','VERCEL_ENV','NEXT_PUBLIC_SITE_URL','SITE_INDEXABLE'];
const saved=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
const live={NODE_ENV:'production',VERCEL_ENV:'production',NEXT_PUBLIC_SITE_URL:PRODUCTION_ORIGIN,SITE_INDEXABLE:'true'};
const cases=[
 ['Vercel production, explicit configuration',live,true],
 ['Vercel production, no opt-in flag',{...live,SITE_INDEXABLE:undefined},true],
 ['Vercel production, known-origin fallback',{...live,NEXT_PUBLIC_SITE_URL:undefined,SITE_INDEXABLE:undefined},true],
 ['Vercel production, explicit hold',{...live,SITE_INDEXABLE:'false'},false],
 ['Vercel production, malformed flag',{...live,SITE_INDEXABLE:'yes'},false],
 ['Vercel production, placeholder origin',{...live,NEXT_PUBLIC_SITE_URL:'https://example.com'},false],
 ['Vercel production, wrong host',{...live,NEXT_PUBLIC_SITE_URL:'https://surf-preview.vercel.app'},false],
 ['Vercel production, non-HTTPS',{...live,NEXT_PUBLIC_SITE_URL:'http://www.peninsulasurfschool.com'},false],
 ['Vercel production, path in origin',{...live,NEXT_PUBLIC_SITE_URL:PRODUCTION_ORIGIN+'/en'},false],
 ['Vercel production, trailing slash',{...live,NEXT_PUBLIC_SITE_URL:PRODUCTION_ORIGIN+'/'},true],
 ['Vercel preview, accidental opt-in',{...live,VERCEL_ENV:'preview'},false],
 ['Vercel development, accidental opt-in',{...live,VERCEL_ENV:'development'},false],
 ['Unknown Vercel environment',{...live,VERCEL_ENV:'staging'},false],
 ['Local development, accidental opt-in',{...live,VERCEL_ENV:undefined,NODE_ENV:'development'},false],
 ['Non-Vercel production, explicit opt-in',{...live,VERCEL_ENV:undefined},true],
 ['Non-Vercel production, no opt-in',{...live,VERCEL_ENV:undefined,SITE_INDEXABLE:undefined},false],
 ['Non-Vercel production, missing origin',{...live,VERCEL_ENV:undefined,NEXT_PUBLIC_SITE_URL:undefined},false],
];
function setEnv(env){for(const k of keys){if(env[k]===undefined)delete process.env[k];else process.env[k]=env[k];}}
async function run(){try{
 const expected=locales.flatMap(l=>Object.keys(paths[l]).map(p=>PRODUCTION_ORIGIN+urlPath(l,p))).sort();
 assert.equal(expected.length,36);assert.equal(new Set(expected).size,36);
 for(const [label,env,allowed] of cases){
  setEnv(env);assert.equal(publicationSettings(env).indexable,allowed,label);assert.equal(indexable(),allowed,label);
  const sm=sitemap(),r=robots();assert.equal(r.rules.allow,'/',label);assert.ok(r.rules.disallow.includes('/api/'),label);
  assert.deepEqual(sm.map(x=>x.url).sort(),allowed?expected:[],label);
  assert.equal(r.sitemap,allowed?PRODUCTION_ORIGIN+'/sitemap.xml':undefined,label);
  if(allowed){assert.equal(baseUrl(),PRODUCTION_ORIGIN,label);for(const entry of sm)assert.deepEqual(Object.keys(entry.alternates.languages).sort(),['en','es','fr']);}
  for(const l of locales)for(const [p,slug] of Object.entries(paths[l])){
   const meta=await generateMetadata({params:Promise.resolve({locale:l,slug:slug?[slug]:[]})});
   assert.deepEqual(meta.robots,{index:allowed,follow:allowed},label+' '+l+'/'+p);
   if(allowed){assert.equal(meta.metadataBase.origin,PRODUCTION_ORIGIN);assert.equal(meta.alternates.canonical,urlPath(l,p));}
  }
  console.log('PASS '+label+' (36 metadata results)');
 }
 for(const [label,env,code] of [['prod valid',live,0],['prod stale false',{...live,SITE_INDEXABLE:'false'},1],['prod bad origin',{...live,NEXT_PUBLIC_SITE_URL:'https://example.com'},1],['preview remains protected',{...live,VERCEL_ENV:'preview',SITE_INDEXABLE:'false'},0]]){
  setEnv(env);const result=spawnSync(process.execPath,[path.resolve(__dirname,'../scripts/check-indexing-config.cjs')],{encoding:'utf8',env:process.env});assert.equal(result.status,code,label+' '+result.stderr);console.log('PASS prebuild '+label);if(code===1)assert.throws(()=>nextConfig('phase-production-build'),/Production indexing is blocked/);else assert.ok(nextConfig('phase-production-build'));console.log('PASS Next build gate '+label);
 }
 const page=fs.readFileSync(path.resolve(__dirname,'../src/app/[locale]/[[...slug]]/page.tsx'),'utf8');assert.ok(page.includes('robots:{index:indexable(),follow:indexable()}'));
 const admin=fs.readFileSync(path.resolve(__dirname,'../src/app/(root)/admin/page.tsx'),'utf8');assert.ok(admin.includes('robots:{index:false,follow:false}'));
 for(const locale of locales)assert.equal(paths[locale].yoga,'yoga-las-terrenas');console.log('PASS shared metadata wiring, admin noindex, Yoga included in every locale');
 console.log(`${cases.length} publication scenarios, 4 prebuild scenarios, and 36 canonical sitemap URLs passed.`);
}finally{setEnv(saved);}}
run().catch(error=>{console.error(error);process.exitCode=1;});
