import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import Site from '../../../components/Site';
import {locales,paths,school,type Locale,type Page} from '../../../lib/content';
import {baseUrl,indexable,pageSeo,pageSocialImage,urlPath} from '../../../lib/seo';
import {profileCopy} from '../../../lib/profile';
import {yogaImage} from '../../../lib/yoga';

type Params={locale:string;slug?:string[]};
function resolve({locale,slug}:Params){if(!locales.includes(locale as Locale)||(slug?.length??0)>1)notFound();const lang=locale as Locale;const page=(Object.keys(paths[lang]) as Page[]).find(p=>paths[lang][p]===(slug?.[0]??''));if(!page)notFound();return {locale:lang,page};}
export function generateStaticParams({params}:{params:{locale:string}}){return Object.values(paths[params.locale as Locale]).map(slug=>({slug:slug?[slug]:[]}));}
export async function generateMetadata({params}:{params:Promise<Params>}):Promise<Metadata>{const {locale,page}=resolve(await params);const {title,description}=pageSeo(locale,page);const base=baseUrl();const url=(l:Locale)=>urlPath(l,page);const social=pageSocialImage(locale,page);return {title,description,robots:{index:indexable(),follow:indexable()},icons:{icon:'/brand/favicon.png'},...(base?{metadataBase:new URL(base),alternates:{canonical:url(locale),languages:{en:url('en'),es:url('es'),fr:url('fr'),'x-default':url('en')}}}:{}),openGraph:{title,description,type:'website',...(base?{url:url(locale)}:{}),images:base?[social]:undefined},twitter:{card:'summary_large_image',title,description,...(base?{images:[social.url]}:{})}};}
export default async function PageRoute({params}:{params:Promise<Params>}){
 const {locale,page}=resolve(await params);const base=baseUrl();const meta=pageSeo(locale,page);const graph:Record<string,unknown>[]=[];
 if(base){
  const schoolId=base+'/#school';const personId=base+'/#cristian-padilla';const pageUrl=base+urlPath(locale,page);
  const founder={'@type':'Person','@id':personId,name:'Cristian Padilla',alternateName:'Cristian Pichardo Padilla',url:base+urlPath(locale,'profile'),description:profileCopy[locale].description,jobTitle:locale==='es'?'Surfista profesional e instructor de surf':locale==='fr'?'Surfeur professionnel et moniteur de surf':'Professional surfer and surf instructor',image:base+'/media/cristian.webp',sameAs:[school.founderInstagram]};
  const business={'@type':'SportsActivityLocation','@id':schoolId,name:'Península Surf School',url:base+urlPath(locale,'home'),telephone:'+'+school.phone,email:school.email,address:{'@type':'PostalAddress',addressLocality:'Las Terrenas',addressRegion:'Samaná',addressCountry:'DO'},areaServed:'Playa Bonita, Cosón, Las Terrenas, Samaná',sameAs:[school.instagram],image:base+'/media/coast.webp',founder:{'@id':personId}};
  if(page==='home')graph.push(business,founder,{'@type':'WebSite','@id':base+'/#website',url:base,name:'Península Surf School',publisher:{'@id':schoolId},inLanguage:locales});
  else if(page==='yoga')graph.push({'@type':'WebPage','@id':pageUrl+'#webpage',url:pageUrl,name:meta.title,description:meta.description,inLanguage:locale,primaryImageOfPage:{'@type':'ImageObject',url:base+yogaImage},about:[{'@type':'Thing',name:'Yoga'},{'@type':'Place',name:'Las Terrenas'},{'@type':'Place',name:'Samaná Peninsula'}]});
  else if(page==='profile')graph.push(founder,{'@type':'ProfilePage','@id':pageUrl+'#webpage',url:pageUrl,name:meta.title,description:meta.description,inLanguage:locale,mainEntity:{'@id':personId}});
  else if(page==='surfSpots')graph.push(business,founder,{'@type':'Article','@id':pageUrl+'#guide',url:pageUrl,headline:meta.title,description:meta.description,inLanguage:locale,author:{'@id':personId},publisher:{'@id':schoolId},mainEntityOfPage:pageUrl,about:['Playa Bonita','Playa Cosón','Surfing in Las Terrenas']});
  else if(['beginner','coaching','rental','guided'].includes(page))graph.push(business,{'@type':'Service','@id':pageUrl+'#service',name:meta.title,description:meta.description,url:pageUrl,provider:{'@id':schoolId},areaServed:'Playa Bonita, Cosón, Las Terrenas, Samaná'});
  if(page!=='home')graph.push({'@type':'BreadcrumbList','@id':pageUrl+'#breadcrumb',itemListElement:[{'@type':'ListItem',position:1,name:'Península Surf School',item:base+urlPath(locale,'home')},{'@type':'ListItem',position:2,name:meta.title.replace(/ \| Península$/,''),item:pageUrl}]});
 }
 return <>{graph.length>0&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')}}/>}<Site locale={locale} page={page}/></>;
}
