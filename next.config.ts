import type {NextConfig} from 'next';
import {publicationSettings,PRODUCTION_ORIGIN} from './src/lib/publication';
const config:NextConfig={reactStrictMode:true,async redirects(){return [
 {source:"/index.html",destination:"/en",permanent:true},
 {source:"/privacy.html",destination:"/en/privacy",permanent:true},
 {source:"/terms.html",destination:"/en/service-information",permanent:true},
]}};
// Next loads its environment files before evaluating the config. Check here as
// well as npm prebuild, so a direct `next build` cannot silently ship noindex.
export default function nextConfig(phase:string):NextConfig{
 const publication=publicationSettings();
 if(phase==='phase-production-build'&&publication.vercelProduction&&!publication.indexable){
  throw new Error('Production indexing is blocked. Use NEXT_PUBLIC_SITE_URL='+PRODUCTION_ORIGIN+' and SITE_INDEXABLE=true.');
 }
 return config;
}
