const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
for(const extension of ['.ts','.tsx'])require.extensions[extension]=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,file);
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const {paths,locales}=require('../src/lib/content.ts');
const {baseUrl,indexable,pageSeo}=require('../src/lib/seo.ts');
const {landing}=require('../src/lib/landing.ts');
const {yogaCopy,yogaImage}=require('../src/lib/yoga.ts');
const {default:PageRoute,generateMetadata}=require('../src/app/[locale]/[[...slug]]/page.tsx');
const root=path.resolve(__dirname,'..');
const saved={NODE_ENV:process.env.NODE_ENV,NEXT_PUBLIC_SITE_URL:process.env.NEXT_PUBLIC_SITE_URL,SITE_INDEXABLE:process.env.SITE_INDEXABLE,VERCEL_ENV:process.env.VERCEL_ENV};
async function run(){
 delete process.env.VERCEL_ENV;process.env.NODE_ENV='production';delete process.env.NEXT_PUBLIC_SITE_URL;process.env.SITE_INDEXABLE='true';
 assert.equal(indexable(),false,'A production origin is required to enable indexing');
 process.env.NEXT_PUBLIC_SITE_URL='http://example.com';assert.equal(baseUrl(),null);assert.equal(indexable(),false);
 process.env.NEXT_PUBLIC_SITE_URL='https://www.peninsulasurfschool.com';process.env.SITE_INDEXABLE='false';assert.equal(indexable(),false);
 process.env.SITE_INDEXABLE='true';process.env.VERCEL_ENV='preview';assert.equal(indexable(),false,'Preview deployments must stay noindex');
 process.env.VERCEL_ENV='production';assert.equal(indexable(),true);process.env.SITE_INDEXABLE='false';
 const titles=new Set();let count=0;
 for(const locale of locales){
  assert.equal(paths[locale].yoga,'yoga-las-terrenas');
  assert.equal(landing[locale].beginner.sections.length,3,'Beginner page remains concise');
  assert.equal(landing[locale].rental.sections.length,2,'Rental page remains concise');
  for(const [page,slug] of Object.entries(paths[locale])){
   const params=Promise.resolve({locale,slug:slug?[slug]:[]});
   const meta=await generateMetadata({params});assert.equal(meta.robots.index,false);assert.equal(meta.robots.follow,false);
   assert.ok(meta.title);assert.ok(meta.description);assert.ok(!titles.has(meta.title),'Titles are distinct');titles.add(meta.title);
   const pathname=`/${locale}${slug?'/'+slug:''}`;assert.equal(meta.alternates.canonical,pathname);
   for(const lang of locales)assert.equal(meta.alternates.languages[lang],`/${lang}${paths[lang][page]?'/'+paths[lang][page]:''}`);
   assert.equal(meta.alternates.languages['x-default'],`/en${paths.en[page]?'/'+paths.en[page]:''}`);
   const html=renderToStaticMarkup(await PageRoute({params}));assert.equal((html.match(/<h1\b/g)||[]).length,1,`${pathname}: one H1`);
   assert.ok(!/three-time|tricampeón|triple champion|3×/.test(html),'No unsupported championship count');
   for(const [,src] of html.matchAll(/src="([^"]+)"/g))if(src.startsWith('/'))assert.ok(fs.existsSync(root+'/public'+src),`${pathname}: ${src}`);
   for(const [,href] of html.matchAll(/href="([^"]+)"/g)){
    if(!/^\/(en|es|fr)(\/|$|#)/.test(href))continue;
    const [lang,...parts]=href.split('#')[0].split('/').filter(Boolean);assert.ok(Object.values(paths[lang]).includes(parts.join('/')),`Unregistered internal route: ${href}`);
   }
   const data=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
   assert.equal(data['@context'],'https://schema.org');
   const graph=data['@graph'];assert.ok(graph.length>0);
   assert.ok(!graph.some(node=>node['@type']==='FAQPage'||node.aggregateRating),'No fabricated rich result claims');
   if(page==='home'){
    assert.ok(graph.some(node=>node['@id'].endsWith('/#school')));
    assert.doesNotMatch(html,/Arantzi|Ondina/i,'Teacher names belong only on the dedicated Yoga page');
    assert.ok(html.includes(`href="/${locale}/${paths[locale].yoga}"`),'Yoga page is linked from the homepage');
   }
   else assert.ok(graph.some(node=>node['@type']==='BreadcrumbList'));
   if(page==='profile')assert.ok(graph.some(node=>node['@type']==='ProfilePage'&&node.mainEntity['@id'].endsWith('/#cristian-padilla')));
   if(page==='surfSpots')assert.ok(graph.some(node=>node['@type']==='Article'&&node.author['@id'].endsWith('/#cristian-padilla')));
   if(page==='yoga'){
    assert.equal(meta.title,yogaCopy[locale].seoTitle+' | Península');
    assert.match(meta.title,/Las Terrenas/);assert.match(meta.title,/Samaná/);
    assert.equal(meta.openGraph.images[0].url,yogaImage);
    assert.match(html,/Arantzi/);assert.match(html,/Ondina/);
    assert.ok(html.includes('https://wa.me/18295865262?text='),'Direct contact with Cristian is available');
    const yogaNode=graph.find(node=>node['@type']==='WebPage');
    assert.ok(yogaNode);assert.equal(yogaNode.url,'https://www.peninsulasurfschool.com'+pathname);
    assert.equal(yogaNode.inLanguage,locale);
    assert.deepEqual(yogaNode.about.map(item=>item.name),['Yoga','Las Terrenas','Samaná Peninsula']);
    assert.ok(!graph.some(node=>['YogaStudio','Event','Course','Offer'].includes(node['@type'])),'No unconfirmed yoga venue, timetable or offer is asserted');
   }
   count++;
  }
 }
 assert.equal(count,36);
 console.log(`Public discovery: ${count} localized pages, preview/production indexing gates, canonical/alternate URLs, linked structured data, local assets and compact content passed.`);
}
run().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{for(const[key,value]of Object.entries(saved)){if(value===undefined)delete process.env[key];else process.env[key]=value;}});
