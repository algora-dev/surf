const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);

const {businessFacts}=require('../src/lib/business-facts.ts');
const {blank,missing,enquiryReady,ui,messageFor,rentalDurationError,rentalDurationMinutes}=require('../src/lib/concierge.ts');
const {enquiryCopy}=require('../src/lib/enquiry-copy.ts');

// Known chip strings, typed units, fractions and common natural wording must all
// enforce the same owner-approved minimum without rewriting the customer text.
const shortDurations=['30 minutes','30min','45 minutos','0.5 hours','0,5 horas','0,5 heure','half an hour','half-hour','media hora','une demi-heure','un cuarto de hora','un quart d’heure','1/2 hour','1/2h','3/4 of an hour','¾ hora','00:30','30 mn','45 seconds','45 segundos','45 secondes','½ h','¼ hora','thirty minutes','treinta minutos','trente minutes','30–90 minutes','30 minutes or 1 hour','under an hour','menos de una hora','moins d’une heure','0 hours'];
for(const locale of ['en','es','fr']){
 for(const duration of shortDurations)assert.equal(rentalDurationError(locale,5,duration),businessFacts[locale].rentalMinimum,duration);
 for(const duration of ['1 hour','1 hora','1 heure','60 min','1 h 30 min','1h30','Half day','Medio día','Demi-journée','3 days','Flexible',''])assert.equal(rentalDurationError(locale,5,duration),null,duration);
 assert.equal(rentalDurationError(locale,1,'30 minutes'),null,'A nonstandard lesson remains a request for Cristian.');
 assert.equal(ui[locale].faq.equipment,businessFacts[locale].lessonInclusions);
 assert.equal(ui[locale].faq.children,businessFacts[locale].children);
 assert.equal(ui[locale].faq.weather,businessFacts[locale].weatherCancellation);
 assert.equal(ui[locale].faq.custom,businessFacts[locale].customBoards);
 assert.equal(ui[locale].faq.repairs,businessFacts[locale].repairs);
 assert.ok(!/saved|guardad|enregistr/i.test(ui[locale].delayed),'Pre-submit expectations cannot claim a save.');
}
assert.equal(rentalDurationMinutes('30 minutes'),30);
assert.equal(rentalDurationMinutes('1 hour 30 minutes'),90);
assert.equal(rentalDurationMinutes('Flexible'),null);
const completeLesson={...blank(1),date:'2026-12-20',quantity:'2',level:'first'};
assert.deepEqual(missing(completeLesson),[],'Format and time are optional.');
assert.equal(enquiryReady(completeLesson,1,false),true,'No additional recap yes is required.');
assert.equal(enquiryReady(blank(0),4,false),false,'A greeting alone cannot become an enquiry.');

const route=require('../src/app/api/concierge/route.ts');
const submit=require('../src/app/api/concierge/submit/route.ts');
const legacy=require('../src/app/api/enquiries/route.ts');
Object.assign(process.env,{SUPABASE_URL:'https://example.invalid',SUPABASE_SERVICE_ROLE_KEY:'test-only',SUPABASE_ANON_KEY:'test-only',ADMIN_USER_ID:'owner',OPENAI_API_KEY:'test-only'});
let model,writes=0,stored;
global.fetch=async(url,init)=>{
 if(url.includes('business_settings'))return Response.json([{enquiry_mode:'smart',whatsapp_alerts:false}]);
 if(url.includes('allow_concierge_turn'))return Response.json(true);
 if(url.includes('calendar_blocks')||url.includes('operating_hours'))return Response.json([]);
 if(url.includes('api.openai.com'))return Response.json({output:[{content:[{type:'output_text',text:JSON.stringify(model)}]}]});
 if(url.includes('rpc/submit_concierge')){writes++;stored=JSON.parse(init.body).p_payload;return Response.json({id:'test-saved',created:true});}
 if(url.includes('rpc/submit_enquiry')){writes++;stored=JSON.parse(init.body).p_payload;return Response.json({id:'legacy-test-saved'});}
 throw Error('Unmocked network request: '+url);
};
const request=(path,body)=>new Request('https://test.invalid'+path,{method:'POST',headers:{Origin:'https://test.invalid','Content-Type':'application/json'},body:JSON.stringify(body)});
const contact={name:'',phone:'',email:''};
const request_id='00000000-0000-4000-8000-000000000027';

(async()=>{
 for(const locale of ['en','es','fr']){
  // Compound information answers stay informational while including every
  // approved fact, without trusting arbitrary generated prose as policy.
  model={...blank(1),faq:'duration',faqs:['duration','equipment','children'],followup:'Unapproved text must not appear.',intent:'information',finish:true,askField:'none'};
  let res=await route.POST(request('/api/concierge',{locale,index:0,draft:blank(0),history:['How long is a lesson, what is included, and can my seven-year-old join?']}));
  assert.equal(res.status,200);let out=await res.json();
  assert.equal(out.ready,false);assert.equal(out.intent,'information');assert.equal(out.informationOnly,true);assert.deepEqual(out.draft,blank(0));assert.equal(out.suggestedService,1);
  for(const fact of ['lesson','lessonInclusions','children'])assert.ok(out.reply.includes(businessFacts[locale][fact]));
  assert.ok(!out.reply.includes('Unapproved text'));assert.equal(out.answeredFaqs.length,3);

  for(const [faq,fact] of [['swimming','swimming'],['bring','bring'],['languages','languages'],['season','season'],['weather','weatherCancellation'],['notice','advanceNotice'],['custom','customBoards'],['repairs','repairs']]){
   model={...blank(1),faq,faqs:[faq],followup:'',intent:'information',finish:false,askField:'none'};
   out=await (await route.POST(request('/api/concierge',{locale,index:1,draft:blank(1),history:['An information question.']}))).json();
   assert.equal(out.reply,businessFacts[locale][fact]);assert.equal(out.ready,false);
  }

  model={...completeLesson,faq:'none',faqs:[],followup:'Would you like a private lesson?',intent:'enquiry',finish:false,askField:'format'};
  out=await (await route.POST(request('/api/concierge',{locale,index:1,draft:blank(1),history:['Two first-time surfers on December 20.']}))).json();
  assert.equal(out.ready,true);assert.equal(out.intent,'enquiry');assert.equal(out.informationOnly,false);assert.equal(out.question,'');assert.equal(out.draft.format,'');
  assert.equal(out.draft.duration,businessFacts[locale].lessonDuration);

  const duration=locale==='en'?'30 minutes':locale==='es'?'media hora':'une demi-heure';
  const rental={...blank(5),date:'2026-12-20',quantity:'1',duration};
  model={...rental,faq:'none',faqs:[],followup:'',intent:'enquiry',finish:true,askField:'none'};
  out=await (await route.POST(request('/api/concierge',{locale,index:5,draft:blank(5),history:['Please send the rental enquiry.']}))).json();
  assert.equal(out.ready,false);assert.equal(out.quickField,'duration');assert.equal(out.draft.duration,duration);
  assert.equal(out.policyError,businessFacts[locale].rentalMinimum);

  const message=messageFor(locale,rental,enquiryCopy[locale].services,contact)+'\nRef: '+request_id.slice(0,12);
  const payload={locale,draft:rental,...contact,extra:'',message,request_id,channel:'whatsapp',consent:true};
  const before=writes;
  res=await submit.POST(request('/api/concierge/submit',payload));
  assert.equal(res.status,400);assert.equal((await res.json()).code,'rental_minimum');assert.equal(writes,before);
  res=await legacy.POST(request('/api/enquiries',{locale,service:5,name:'Test',phone:'+18295550123',preferred_date:'2026-12-20',preferred_time:'',duration,group_size:'1',experience:'',notes:'Keep my other details.',consent:true}));
  assert.equal(res.status,400);assert.equal((await res.json()).code,'rental_minimum');assert.equal(writes,before);
 }

 // Valid one-hour requests still use the exact approved message/save boundary.
 const rental={...blank(5),date:'2026-12-20',quantity:'1',duration:'1 hour'};
 const message=messageFor('en',rental,enquiryCopy.en.services,contact)+'\nRef: '+request_id.slice(0,12);
 const payload={locale:'en',draft:rental,...contact,extra:'',message,request_id,channel:'whatsapp',consent:true};
 let res=await submit.POST(request('/api/concierge/submit',payload));
 assert.equal(res.status,201);assert.equal(stored.duration,'1 hour');assert.equal(stored.message,message);
 const before=writes;
 res=await submit.POST(request('/api/concierge/submit',{...payload,message:'Changed without review'}));
 assert.equal(res.status,400);assert.equal(writes,before);
 res=await submit.POST(request('/api/concierge/submit',{...payload,consent:false}));
 assert.equal(res.status,400);assert.equal(writes,before);
 console.log('Audit patch: approved multilingual facts, compound FAQ answers, direct-to-review flow, rental minimum in chat/submission/legacy, and exact approval guards passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
