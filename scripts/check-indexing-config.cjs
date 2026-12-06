/* Production release gate. Run with the same environment as next build. */
const fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {publicationSettings,PRODUCTION_ORIGIN}=require('../src/lib/publication.ts');
const state=publicationSettings();
if(state.vercelProduction&&!state.indexable){
 console.error('Production SEO gate failed: set NEXT_PUBLIC_SITE_URL='+PRODUCTION_ORIGIN+' and SITE_INDEXABLE=true (or remove SITE_INDEXABLE). Do not deploy a noindex public site. Preview deployments are unaffected.');
 process.exitCode=1;
}else console.log(`Indexing configuration: ${state.indexable?'public indexing enabled':'non-indexable preview/local build'}; canonical origin ${state.base||'unset'}.`);
