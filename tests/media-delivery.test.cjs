const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
for(const extension of ['.ts','.tsx']) require.extensions[extension]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,f);
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const {default:Carousel,lessonSlides,boardSlides,tripSlides,CAROUSEL_INTERVAL}=require('../src/components/LessonCarousel.tsx');
const {responsiveMedia}=require('../src/lib/responsive-media-data.ts');
const {responsiveImage}=require('../src/lib/responsive-media.ts');
const asset=p=>p;
const imageSources=html=>[...new Set([...html.matchAll(/<img[^>]+src="([^"]+)"/g)].map(m=>m[1]))];
assert.equal(CAROUSEL_INTERVAL,3575,'Preserve the approved carousel speed');
for(const [gallery,slides] of [['lessons',lessonSlides('en')],['boards',boardSlides('en')],['trips',tripSlides('en')]]){
 const carousel=new Carousel({locale:'en',asset,gallery});
 const initial=renderToStaticMarkup(carousel.render());
 assert.deepEqual(imageSources(initial),[slides[0].src],`${gallery}: server HTML must only request the first photo`);
 assert.match(initial,/srcSet=/i,'Responsive candidate sizes must be available before hydration');
 carousel.state={index:0,playing:false,ready:true};
 const hydrated=imageSources(renderToStaticMarkup(carousel.render()));
 assert.equal(hydrated.length,Math.min(3,slides.length),'Preload only the current and adjacent photos');
 assert.ok(hydrated.includes(slides[0].src)&&hydrated.includes(slides[1].src)&&hydrated.includes(slides.at(-1).src),'Both arrow directions have a neighbour available');
 if(slides.length>3)assert.ok(!hydrated.includes(slides[2].src),'Distant slide must have no image/background request');
 for(let index=0;index<slides.length;index++){
  carousel.state={index,playing:false,ready:true};
  const html=renderToStaticMarkup(carousel.render());
  const visible=imageSources(html);
  assert.ok(visible.includes(slides[index].src),'Every slide remains renderable on manual navigation');
  assert.ok(visible.length<=3,'Navigation must not accumulate all image sources');
  assert.ok(html.includes(`${index+1} / ${slides.length}`),'Slide counter remains correct');
 }
}
for(const [source,entry] of Object.entries(responsiveMedia)){
 assert.ok(fs.existsSync('public'+source),'Original retained');
 assert.ok(entry.width>0&&entry.height>0);
 assert.ok(entry.variants.every(v=>fs.existsSync('public'+v.src)),'All srcset assets are included in patch');
 assert.ok(entry.variants.every((v,i)=>!i||v.width>entry.variants[i-1].width),'Candidate widths increase');
 assert.equal(entry.variants.at(-1).src,source,'Original full-size source remains the largest option');
}
const embedded=responsiveImage('/media/instruction.webp',p=>p==='/media/instruction.webp'?'data:image/webp;base64,preview':p,'100vw');
assert.equal(embedded.src,'data:image/webp;base64,preview');
assert.equal(embedded.srcSet,undefined,'Embedded standalone previews must not request unavailable derivatives');
console.log('Media delivery: first-photo HTML, bounded neighbour loading, all slides, responsive assets and embedded previews passed.');
