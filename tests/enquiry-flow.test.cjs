const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
require.extensions['.ts']=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);

const flow=require('../src/lib/enquiry-flow.ts');
const {blank,normalizeDraft,applyLessonDefault,messageFor}=require('../src/lib/concierge.ts');
const {enquiryCopy}=require('../src/lib/enquiry-copy.ts');
const {trackEnquiry}=require('../src/lib/enquiry-events.ts');

// Service context removes the service question. A final review is still explicit.
for(const service of [1,2,3])assert.deepEqual(flow.flowSteps(service),['date','party','review']);
assert.deepEqual(flow.flowSteps(5),['rental-date','rental-boards','review']);
assert.deepEqual(flow.flowSteps(4),['purchase-kind','purchase-details','review']);
assert.equal(flow.initialStep(0),'service');
assert.equal(flow.previousStep(1,'date'),'date');
assert.equal(flow.nextStep(1,'party'),'review');
assert.equal(flow.nextStep(5,'rental-date'),'rental-boards');

// Date presets use the school's local calendar, including UTC midnight and rollover.
assert.equal(flow.localDate(0,new Date('2026-12-05T02:30:00Z')),'2026-12-04');
assert.equal(flow.localDate(1,new Date('2026-12-05T02:30:00Z')),'2026-12-05');
assert.equal(flow.localDate(1,new Date('2026-12-31T23:30:00Z')),'2027-01-01');
assert.equal(flow.localDate(1,new Date('2028-02-28T20:00:00Z')),'2028-02-29');

// The calendar accepts real ISO dates only; legacy prose/ranges stay outside its value.
assert.equal(flow.calendarDateValue('2028-02-29'),'2028-02-29');
for(const value of ['2027-02-29','2027-04-31','2027-13-01','Flexible','next week','2027-01-08..2027-01-10',''])assert.equal(flow.calendarDateValue(value),'');
assert.equal(flow.calendarDateValue('2027-01-08'),'2027-01-08');
const chosenDate={...blank(1),date:'2027-01-08',quantity:'2',level:'beginner'};
const wrongHelp={...chosenDate,date:'2027-02-09',time:'Morning'};
const mergedHelp=flow.mergeHelpDraft('en',chosenDate,wrongHelp,true);
assert.equal(mergedHelp.date,chosenDate.date,'A visitor-selected date cannot be overwritten by optional AI help');
assert.equal(mergedHelp.time,'Morning','Other legitimate help details remain available');
assert.equal(flow.mergeHelpDraft('en',chosenDate,wrongHelp,false).date,wrongHelp.date,'Help can still fill dates before the visitor selects one');
assert.equal(flow.mergeHelpDraft('en',{...chosenDate,date:'Flexible'},wrongHelp,true).date,'Flexible');
assert.equal(flow.mergeHelpDraft('en',{...chosenDate,date:''},wrongHelp,true).date,wrongHelp.date,'A cleared date does not block new details');
assert.equal(wrongHelp.date,'2027-02-09','Merging must not mutate the server response');
for(const service of [1,2,3,4,5,6]){
 const steps=flow.flowSteps(service);
 assert.equal(flow.previousStep(service,'review'),steps[steps.length-2],'Back from review returns to the last question');
}

// Default duration and corrections survive only where field meanings stay the same.
assert.equal(flow.draftForService('en',1).duration,'2 hours');
assert.equal(flow.draftForService('es',2).duration,'2 horas');
assert.equal(flow.draftForService('fr',5).duration,'');
assert.equal(flow.draftForService('en',3).duration,'');
const lesson={...blank(1),date:'2027-01-08',time:'Morning',quantity:'3',level:'mixed',duration:'3 hours by arrangement',format:'private',details:'One guest needs a larger board'};
const coaching=flow.draftForService('en',2,lesson);
assert.equal(coaching.duration,lesson.duration);
assert.equal(coaching.quantity,'3');
assert.equal(coaching.format,'private');
const rental=flow.draftForService('en',5,lesson);
assert.equal(rental.date,lesson.date);
assert.equal(rental.quantity,'','A people count must not silently become a board count');
assert.equal(rental.duration,'');
assert.equal(rental.format,'');
assert.equal(rental.level,'');
assert.equal(rental.details,lesson.details);
const returned=flow.draftForService('en',1,{...rental,quantity:'2',duration:'Full day'});
assert.equal(returned.quantity,'');
assert.equal(returned.duration,'2 hours');
assert.equal(flow.draftForService('en',3,lesson).format,'');
assert.equal(lesson.duration,'3 hours by arrangement','Service switching must not mutate its input');

// Skip acts on one missing field, leaving the other useful questions available.
let draft=flow.draftForService('en',1),state=flow.skipCurrentField('date',draft,[]);
assert.deepEqual(state,{skipped:['date'],step:'party'});
state=flow.skipCurrentField(state.step,draft,state.skipped);
assert.deepEqual(state,{skipped:['date','quantity'],step:'party'});
assert.deepEqual(flow.unansweredFields('party',draft,state.skipped),['level']);
state=flow.skipCurrentField(state.step,draft,state.skipped);
assert.deepEqual(state,{skipped:['date','quantity','level'],step:'review'});
assert.deepEqual(flow.skipCurrentField('rental-date',blank(5),[]),{skipped:['date'],step:'rental-date'});
assert.deepEqual(flow.unansweredFields('party',{...draft,quantity:' 2 '},[]),['level']);

// Language changes translate presets and intent labels while preserving customer prose.
const board=flow.localizeFlowDraft({...blank(5),duration:'Full day',details:'Soft top',date:'2027-01-08'},'en','fr');
assert.equal(board.duration,'Journée');
assert.equal(board.details,'Planche en mousse');
assert.equal(board.date,'2027-01-08');
const prose='A 6′2″ fish, if possible; my current board is 34 litres.';
assert.equal(flow.localizeFlowDraft({...blank(5),details:prose},'en','es').details,prose);
const order=flow.purchaseDetails('en','custom',prose);
const translated=flow.localizeFlowDraft({...blank(4),details:order},'en','es');
assert.equal(flow.getPurchaseKind(translated.details),'custom');
assert.equal(flow.purchaseNeeds(translated.details),prose);
assert.match(translated.details,/^Tabla a medida – /);
assert.equal(flow.getPurchaseKind('I want a repair for my board'),'');

// Unsent notes are kept without hidden truncation; oversized notes can be edited in UI.
assert.equal(flow.preserveUnsentNote('Need transport','We have a child'),'Need transport\nWe have a child');
assert.equal(flow.preserveUnsentNote('Need transport',' Need transport '),'Need transport');
assert.equal(flow.preserveUnsentNote('x'.repeat(950),'y'.repeat(100)).length,1051);
assert.equal(flow.childAgeNote('Children joining; ages',true,'4 and 8'),'Children joining; ages: 4 and 8');
assert.equal(flow.childAgeNote('Children joining; ages',false,'4 and 8'),'');

// Review and submit use exactly the server reconstruction, including whitespace cleanup.
const requestId='123e4567-e89b-42d3-a456-426614174000';
const raw={...lesson,date:' 2027-01-08 ',quantity:' 3 ',details:' Larger board please  '};
const approved=flow.buildEnquiryApproval('en',raw,'email',' person@example.test ',' Ask about pickup. ',requestId);
const normalized=applyLessonDefault('en',normalizeDraft(raw));
const reconstructed=messageFor('en',normalized,enquiryCopy.en.services,{name:'',phone:'',email:'person@example.test',extra:'Ask about pickup.'})+'\nRef: '+requestId.slice(0,12);
assert.equal(approved.message,reconstructed);
assert.equal(approved.draft.date,'2027-01-08');
assert.equal(approved.extra,'Ask about pickup.');
assert.equal(approved.consent,true);
assert.equal(approved.request_id,requestId);
assert.equal(raw.date,' 2027-01-08 ');
assert.equal(flow.buildEnquiryApproval('en',lesson,'whatsapp','ignored@example.test','',requestId).email,'');
assert.equal(approved.phone,'','WhatsApp enquiries must not invent or require a phone field');
// Changing editable draft after an approval cannot mutate that approved retry payload.
raw.details='Changed later';
assert.equal(approved.draft.details,'Larger board please');

// Analytics hooks accept fixed metadata only. Customer text, contact and IDs are omitted.
const events=[];
global.window={dispatchEvent:event=>events.push(event)};
global.CustomEvent=class{constructor(type,init){this.type=type;this.detail=init.detail;}};
trackEnquiry('review',{service:1,locale:'en',step:'review',channel:'whatsapp',email:'secret@example.test',message:'private note',request_id:requestId});
assert.equal(events[0].type,'peninsula:enquiry');
assert.deepEqual(events[0].detail,{event:'review',service:1,locale:'en',channel:'whatsapp',step:'review'});
trackEnquiry('customer_message',{service:1,locale:'en'});
trackEnquiry('opened',{service:99,locale:'en'});
trackEnquiry('opened',{service:1,locale:'xx'});
assert.equal(events.length,1);
trackEnquiry('step',{service:5,locale:'fr',step:'private note',channel:'sms'});
assert.deepEqual(events[1].detail,{event:'step',service:5,locale:'fr'});
delete global.window;
assert.doesNotThrow(()=>trackEnquiry('opened',{service:0,locale:'en'}));
console.log('Fast enquiry flow: contextual steps, field skips, service/language preservation, local dates, child ages, exact approval and private analytics hooks passed.');
