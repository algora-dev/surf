'use client';
import React,{useEffect,useId,useRef,useState} from 'react';
import {assistantLanguages} from '../lib/assistant-language';
import {businessFacts} from '../lib/business-facts';
import {conciergeExtras} from '../lib/knowledge';
import {school,paths,type Locale} from '../lib/content';
import {enquiryCopy} from '../lib/enquiry-copy';
import {messageFor,quickChoices,isLessonService,rentalDurationError,type Draft,type PublicGroup} from '../lib/concierge';
import {isConfirmation} from '../lib/confirmation';
import {fastCopy} from '../lib/enquiry-flow-copy';
import {draftForService,flowSteps,initialStep,nextStep,previousStep,unansweredFields,skipCurrentField,localDate,calendarDateValue,mergeHelpDraft,getPurchaseKind,purchaseKinds,purchaseNeeds,purchaseDetails,localizeFlowDraft,preserveUnsentNote,buildEnquiryApproval,childAgeNote,type EnquiryApproval,type FlowStep,type SkippableField,type PurchaseKind} from '../lib/enquiry-flow';
import {trackEnquiry} from '../lib/enquiry-events';
import DirectContact from './DirectContact';
import type {Status} from '../lib/booking';

type Mode='flow'|'form'|'help';
type Saved={status:Status;message:string;emailState?:string};
type ChatMessage={role:'assistant'|'user';text:string};
type AcceptedGroup={date:string;time?:string};
type Props={locale:Locale;index:number;close:()=>void;startInForm?:boolean};
const levelValues=['first','beginner','intermediate','advanced','mixed'];

export default function Enquiry({locale:pageLocale,index,close,startInForm=false}:Props){
 const [locale,setLocale]=useState(pageLocale),[draft,setDraft]=useState<Draft>(()=>draftForService(pageLocale,index));
 const [step,setStep]=useState<FlowStep>(()=>initialStep(index)),[skipped,setSkipped]=useState<SkippableField[]>([]),[mode,setMode]=useState<Mode>(startInForm?'form':'flow');
 const [input,setInput]=useState(''),[extra,setExtra]=useState(''),[contact,setContact]=useState(''),[channel,setChannel]=useState<'whatsapp'|'email'>('whatsapp');
 const [hasChildren,setHasChildren]=useState(false),[childAges,setChildAges]=useState(''),[editFields,setEditFields]=useState<string[]>([]),[acceptedGroup,setAcceptedGroup]=useState<AcceptedGroup|null>(null);
 const [messages,setMessages]=useState<ChatMessage[]>([]),[question,setQuestion]=useState(''),[quick,setQuick]=useState<string|null>(null),[group,setGroup]=useState<PublicGroup|null>(null),[offered,setOffered]=useState(false),[offerKey,setOfferKey]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState<Saved|null>(null),[approval,setApproval]=useState<EnquiryApproval|null>(null),[suggestedService,setSuggestedService]=useState<number|null>(null);
 const ref=useRef<HTMLDialogElement>(null),titleRef=useRef<HTMLHeadingElement>(null),opener=useRef<HTMLElement|null>(null),mounted=useRef(true),lock=useRef(false),requestId=useRef('');
 const dateSelected=useRef(false),helpReturnMode=useRef<'flow'|'form'>('flow');
 const titleId=useId(),stepId=useId();
 const c=fastCopy[locale],x=conciergeExtras[locale],facts=businessFacts[locale];
 const frozen=approval!==null;
 const privacyHref=`/${locale}/${paths[locale].privacy}`;
 const email=channel==='email'?contact.trim():'';
 const contactOK=channel==='whatsapp'||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
 const policyError=rentalDurationError(locale,draft.service,draft.duration);
 const dateError=[1,2,3,5].includes(draft.service)&&calendarDateValue(draft.date)&&draft.date<localDate()?c.datePast:'';
 const validationError=policyError||dateError;
 const childNote=childAgeNote(c.childNote,hasChildren,childAges);
 const groupNote=acceptedGroup?`${c.groupDetails} ${acceptedGroup.date}${acceptedGroup.time?' '+acceptedGroup.time:''}`:'';
 const finalExtra=[extra.trim(),childNote,groupNote].filter(Boolean).join('\n');
 const prepared=buildEnquiryApproval(locale,draft,channel,email,finalExtra,requestId.current);
 const successfulHelp=messages.filter(m=>m.role==='user').map(m=>m.text);
 const directExtra=[...new Set([finalExtra.trim(),...successfulHelp,input.trim()].filter(Boolean))].join('\n');
 const directMessage=saved?.message||approval?.message||messageFor(locale,draft,enquiryCopy[locale].services,{name:'',phone:'',email,extra:directExtra});
 const displayedMessage=approval?.message||prepared.message;
 const purchaseKind=getPurchaseKind(draft.details);
 const history=messages.filter(m=>m.role==='user').map(m=>m.text);

 useEffect(()=>{
  mounted.current=true;if(!opener.current)opener.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
  if(!requestId.current)requestId.current=crypto.randomUUID();
  if(!ref.current?.open)ref.current?.showModal();
  ref.current?.querySelector<HTMLElement>('[data-first-field]')?.focus({preventScroll:true});
  trackEnquiry('opened',{service:index,locale:pageLocale});
  return ()=>{mounted.current=false;const previous=opener.current;if(previous?.isConnected)previous.focus({preventScroll:true});};
 },[index,pageLocale]);
 useEffect(()=>{if(ref.current)ref.current.scrollTop=0;},[step,mode]);
 useEffect(()=>{if(mode==='form')setEditFields([...(draft.time?['time']:[]),...(draft.duration&&(!isLessonService(draft.service)||draft.duration!==facts.lessonDuration)?['duration']:[]),...(draft.details?['details']:[])]);},[mode]);

 function dismiss(){
  ref.current?.close();const previous=opener.current;close();
  requestAnimationFrame(()=>{if(previous?.isConnected)previous.focus({preventScroll:true});});
 }
 function changeLanguage(next:Locale){
  if(next===locale||busy||frozen||saved)return;
  setDraft(old=>localizeFlowDraft(old,locale,next));setLocale(next);setError('');
 }
 function go(next:FlowStep){if(busy||frozen||saved)return;setStep(next);setMode('flow');setError('');trackEnquiry(next==='review'?'review':'step',{service:draft.service,locale,step:next});requestAnimationFrame(()=>titleRef.current?.focus({preventScroll:true}));}
 function update(field:Exclude<keyof Draft,'service'>,value:string){if(frozen||busy)return;if(field==='date')dateSelected.current=!!value;if(acceptedGroup&&['date','time','quantity','level','duration','format'].includes(field)&&draft[field].trim()!==value.trim())setAcceptedGroup(null);setDraft(old=>({...old,[field]:value}));setSkipped(old=>old.filter(k=>k!==field));setError('');}
 function selectService(service:number){
  if(frozen||busy)return;setDraft(old=>{const next=draftForService(locale,service,old);if(!next.date)dateSelected.current=false;return next;});setAcceptedGroup(null);setSkipped([]);setGroup(null);setQuick(null);setSuggestedService(null);setStep(initialStep(service));setMode('flow');setError('');trackEnquiry('step',{service,locale,step:initialStep(service)});
 }
 function retainInput(){const note=preserveUnsentNote(extra,input);setExtra(note);setInput('');return note;}
 function showReview(){
  if(busy||frozen)return;
  const note=retainInput();
  if([note.trim(),childNote,groupNote].filter(Boolean).join('\n').length>1000){setMode('form');setError(c.noteTooLong);return;}
  if(!draft.service&&!draft.details.trim()){
   const question=successfulHelp.at(-1)||note.trim();
   if(!question){setError(c.enterDetails);return;}
   setDraft(old=>({...old,details:question.slice(0,600)}));
  }
  if(validationError){setError(validationError);setMode('form');return;}
  setGroup(null);setQuick(null);go('review');
 }
 function advance(){if(validationError){setError(validationError);return;}const next=nextStep(draft.service,step);if(next==='review')showReview();else go(next);}
 function skip(){
  if(busy||frozen)return;if(validationError){setError(validationError);return;}const state=skipCurrentField(step,draft,skipped);setSkipped(state.skipped);
  if(state.step==='review')showReview();else go(state.step);
 }
 function simpleForm(){if(busy||frozen)return;retainInput();setMode('form');setError('');trackEnquiry('step',{service:draft.service,locale,step:'form'});}
 function openHelp(){if(busy||frozen)return;helpReturnMode.current=mode==='form'?'form':'flow';setMode('help');setError('');trackEnquiry('help_open',{service:draft.service,locale,step:'help'});}

 function backToAnswers(){
  if(busy||frozen||saved)return;
  if(mode==='help'){retainInput();setMode(helpReturnMode.current);setError('');return;}
  if(mode==='form'){setMode('flow');setError('');return;}
  go(step===initialStep(draft.service)?'service':previousStep(draft.service,step));
 }

 async function submit(){
  if(lock.current)return;
  if(!approval&&(!contactOK||validationError)){setError(validationError||c.invalidEmail);return;}
  if(!approval&&(!draft.service&&!draft.details.trim())){setError(c.enterDetails);return;}
  if(!approval&&finalExtra.length>1000){setError(c.noteTooLong);setMode('form');return;}
  const payload:EnquiryApproval=approval||prepared;
  lock.current=true;setBusy(true);setError('');setApproval(payload);
  try{
   const response=await fetch('/api/concierge/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(28000)});
   const data=await response.json().catch(()=>null);
   if(!response.ok){
    if(mounted.current){
     if(response.status===400||response.status===413){setApproval(null);setError(data?.code==='rental_minimum'?data.error:c.failed);if(data?.code==='rental_minimum')setMode('form');}
     else setError(c.uncertain);
    }
    trackEnquiry('submit_error',{service:payload.draft.service,locale:payload.locale,channel:payload.channel});return;
   }
   if(!data||typeof data.message!=='string')throw new Error('Invalid save response');
   if(!mounted.current)return;
   setSaved(data);trackEnquiry('saved',{service:payload.draft.service,locale:payload.locale,channel:payload.channel});
   if(payload.channel==='email'&&data.emailState==='accepted')trackEnquiry('email_accepted',{service:payload.draft.service,locale:payload.locale,channel:'email'});
   if(payload.channel==='whatsapp'){trackEnquiry('whatsapp_open',{service:payload.draft.service,locale:payload.locale,channel:'whatsapp'});window.location.assign(`https://wa.me/${school.phone}?text=${encodeURIComponent(data.message)}`);}
  }catch{if(mounted.current)setError(c.uncertain);trackEnquiry('submit_error',{service:payload.draft.service,locale:payload.locale,channel:payload.channel});}
  finally{lock.current=false;if(mounted.current)setBusy(false);}
 }
 async function send(text=input){
  const value=text.trim();if(!value||lock.current||frozen)return;
  if(group&&isConfirmation(value)){chooseGroup('join');setInput('');return;}
  lock.current=true;setBusy(true);setError('');
  try{
   const response=await fetch('/api/concierge',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({locale,index:draft.service,draft,conversation_id:requestId.current,history:[...history.slice(-7),value],question,offered,offerKey}),signal:AbortSignal.timeout(28000)});
   const data=await response.json().catch(()=>null);if(!response.ok||!data)throw new Error('Question failed');
   if(!mounted.current)return;
   const nextDraft=mergeHelpDraft(locale,draft,data.draft,dateSelected.current);
   const dateMismatch=dateSelected.current&&nextDraft.date!==data.draft?.date;
   if(acceptedGroup&&(['service','date','time','quantity','level','duration','format'] as const).some(field=>String(nextDraft[field]).trim()!==String(draft[field]).trim()))setAcceptedGroup(null);
   setInput('');setDraft(nextDraft);setQuestion(data.question||'');setMessages(old=>[...old,{role:'user',text:value},{role:'assistant',text:data.reply}]);
   if(data.intent==='information'&&(!data.answeredFaqs?.length||data.answeredFaqs.includes('other')))setExtra(old=>preserveUnsentNote(old,value));
   setOffered(data.offered===true);setOfferKey(data.offerKey||'');setGroup(dateMismatch?null:data.group||null);setQuick(data.quickField||null);setSuggestedService(Number.isInteger(data.suggestedService)&&data.suggestedService>0?data.suggestedService:null);
   const nextDateError=[1,2,3,5].includes(nextDraft.service)&&calendarDateValue(nextDraft.date)&&nextDraft.date<localDate()?c.datePast:'';
   if(data.policyError||nextDateError)setError(data.policyError||nextDateError);
   if(nextDateError)setMode('form');
   if(data.ready===true&&!data.policyError&&!nextDateError){setStep('review');setMode('flow');trackEnquiry('review',{service:data.draft.service,locale,step:'review'});}
  }catch{if(mounted.current){setInput(value);setError(c.failed);}}
  finally{lock.current=false;if(mounted.current)setBusy(false);}
 }
 function chooseGroup(choice:'join'|'private'|'no'){
  if(!group||lock.current||frozen)return;
  setAcceptedGroup(choice==='join'?{date:group.date,time:group.time}:null);
  setDraft(old=>({...old,format:choice==='join'?'shared':choice==='private'?'private':old.format}));setGroup(null);setQuick(null);setStep('review');setMode('flow');
  trackEnquiry('review',{service:draft.service,locale,step:'review'});
 }

 function chips(options:{value:string;label:string}[],value:string,choose:(value:string)=>void,first=false){return <div className="fast-choices">{options.map((option,i)=><button type="button" className="button light" data-first-field={first&&i===0?'true':undefined} key={option.value} aria-pressed={value===option.value} disabled={busy||frozen} onClick={()=>choose(option.value)}>{option.label}</button>)}</div>;}
 function dateFields(autoAdvance=false){return <div className="fast-field"><p className="fast-hint">{c.dateHint}</p>{chips([{value:localDate(),label:c.today},{value:localDate(1),label:c.tomorrow},{value:c.flexible,label:c.flexible}],draft.date,value=>{update('date',value);if(autoAdvance)go('party');},true)}<label><span>{enquiryCopy[locale].date}</span><input type="date" aria-label={enquiryCopy[locale].date} value={calendarDateValue(draft.date)} min={localDate()} onChange={e=>update('date',e.target.value)} disabled={busy||frozen} aria-invalid={!!dateError} aria-describedby={dateError?`${stepId}-date-error`:undefined}/></label>{draft.date&&!calendarDateValue(draft.date)&&<p className="fast-hint">{c.dateSaved}: {draft.date}</p>}{dateError&&<p id={`${stepId}-date-error`} role="alert" className="fast-error">{dateError}</p>}{draft.date&&<button type="button" className="text-link fast-simple" disabled={busy||frozen} onClick={()=>update('date','')}>{c.clearDate}</button>}</div>;}
 function durationFields(){return <div className="fast-field"><strong>{c.duration}</strong>{chips(quickChoices[locale].rental.slice(0,5).map(value=>({value,label:value})),draft.duration,value=>update('duration',value))}<label><span>{c.durationHint}</span><input aria-label={c.duration} value={draft.duration} maxLength={100} placeholder={c.durationPlaceholder} onChange={e=>update('duration',e.target.value)} disabled={busy||frozen} aria-invalid={!!policyError}/></label>{policyError&&<p role="alert" className="fast-error">{policyError}</p>}</div>;}
 function quantityFields(boards=false){return <fieldset className="fast-field"><legend>{boards?c.boardQuantity:c.quantity}</legend>{chips(['1','2','3','4','5+'].map(value=>({value,label:value==='1'&&!boards?c.one:value})),draft.quantity,value=>update('quantity',value),true)}<label className="fast-inline"><span>{c.change}</span><input inputMode="numeric" value={draft.quantity} maxLength={30} aria-label={boards?c.boardQuantity:c.quantity} onChange={e=>update('quantity',e.target.value)} disabled={busy||frozen}/></label></fieldset>;}
 function levelFields(){return <fieldset className="fast-field"><legend>{c.level}</legend>{chips(c.levels.map((label,i)=>({label,value:levelValues[i]})),draft.level,value=>update('level',value))}</fieldset>;}
 function noteField(){return <label className="fast-field"><span>{c.note}</span><textarea aria-label={c.note} rows={2} maxLength={Math.max(1000,extra.length)} value={extra} placeholder={c.notePlaceholder} onChange={e=>setExtra(e.target.value)} disabled={busy||frozen}/></label>;}
 function formatFields(){return isLessonService(draft.service)?<fieldset className="fast-field"><legend>{c.format}</legend>{chips(c.formats.map((label,i)=>({label,value:['private','shared','flexible'][i]})),draft.format,value=>update('format',value))}</fieldset>:null;}
 function contactFields(){return <div className="fast-field"><strong>{c.contact}</strong>{chips([{value:'whatsapp',label:c.whatsapp},{value:'email',label:c.email}],channel,value=>{setChannel(value as 'whatsapp'|'email');setError('');})}{channel==='email'&&<label><span>{c.emailLabel}</span><input aria-label={c.emailLabel} aria-describedby={contact&&!contactOK?`${titleId}-email-error`:undefined} type="email" autoComplete="email" value={contact} maxLength={254} onChange={e=>setContact(e.target.value)} disabled={busy||frozen} aria-invalid={!!contact&&!contactOK}/>{contact&&!contactOK&&<small id={`${titleId}-email-error`}>{c.invalidEmail}</small>}</label>}</div>;}
 function boardFields(){return <div className="fast-field"><label><span>{c.boardType}</span><select aria-label={c.boardType} value={c.boardTypes.includes(draft.details)?draft.details:''} onChange={e=>{if(draft.details&&!c.boardTypes.includes(draft.details))setExtra(old=>preserveUnsentNote(old,draft.details));update('details',e.target.value);}} disabled={busy||frozen}><option value="">{c.notSure}</option>{c.boardTypes.slice(0,4).map(value=><option key={value}>{value}</option>)}</select></label>{draft.details&&!c.boardTypes.includes(draft.details)&&<label><span>{enquiryCopy[locale].notes}</span><input value={draft.details} maxLength={600} onChange={e=>update('details',e.target.value)} aria-label={enquiryCopy[locale].notes} disabled={busy||frozen}/></label>}</div>;}
 function childrenFields(){return <div className="fast-field">{isLessonService(draft.service)&&<p className="fast-hint">{facts.swimming} {facts.children}</p>}<label className="fast-check"><input type="checkbox" checked={hasChildren} onChange={e=>setHasChildren(e.target.checked)} disabled={busy||frozen}/><span>{c.childrenJoining}</span></label>{hasChildren&&<label><span>{c.childAges}</span><input aria-label={c.childAges} value={childAges} maxLength={120} placeholder={c.childAgesHint} onChange={e=>setChildAges(e.target.value)} disabled={busy||frozen}/></label>}</div>;}
 function existingPreferences(timeOnly=false){return <>{(editFields.includes('time')||draft.time)&&<label><span>{enquiryCopy[locale].time} ({c.optional})</span><input aria-label={`${enquiryCopy[locale].time} (${c.optional})`} value={draft.time} maxLength={80} onChange={e=>update('time',e.target.value)} disabled={busy||frozen}/></label>}{!timeOnly&&(editFields.includes('duration')||(draft.duration&&(!isLessonService(draft.service)||draft.duration!==facts.lessonDuration)))&&<label><span>{enquiryCopy[locale].duration} ({c.optional})</span><input aria-label={`${enquiryCopy[locale].duration} (${c.optional})`} value={draft.duration} maxLength={100} onChange={e=>update('duration',e.target.value)} disabled={busy||frozen}/></label>}{!timeOnly&&(editFields.includes('details')||draft.details)&&<label><span>{enquiryCopy[locale].notes}</span><textarea aria-label={enquiryCopy[locale].notes} rows={2} value={draft.details} maxLength={600} onChange={e=>update('details',e.target.value)} disabled={busy||frozen}/></label>}</>;}
 function needsField(){return <label className="fast-field"><span>{draft.service===6?c.clothingHint:c.needs}</span><textarea aria-label={draft.service===6?c.clothingHint:c.needs} data-first-field rows={3} maxLength={550} value={draft.service===4?purchaseNeeds(draft.details):draft.details} placeholder={draft.service===4?c.needsPlaceholder:c.notePlaceholder} onChange={e=>update('details',draft.service===4&&purchaseKind?purchaseDetails(locale,purchaseKind,e.target.value):e.target.value)} disabled={busy||frozen}/></label>;}
 function direct(){return <details className="fast-direct"><summary>{c.sendDirect}</summary><div onClick={e=>{const a=(e.target as HTMLElement).closest('a');if(a)trackEnquiry('direct_contact',{service:draft.service,locale,channel:a.href.startsWith('mailto:')?'email':'whatsapp'});}}><DirectContact locale={locale} message={directMessage} showPreview={!!error}/></div></details>;}

 const stepTitle=step==='service'?c.service:step==='date'?c.date:step==='party'?c.party:step==='rental-date'?c.rentalDate:step==='rental-boards'?c.rentalBoards:step==='purchase-kind'?c.purchaseKind:step==='purchase-details'?c.purchaseDetails:step==='details'?c.clothing:c.review;
 const pending=unansweredFields(step,draft,skipped),sequence=flowSteps(draft.service),stepNumber=sequence.indexOf(step)+1;
 const helpChoices=quick==='date'?undefined:quick==='duration'&&draft.service===5?quickChoices[locale].rental:quick?quickChoices[locale][quick as keyof typeof quickChoices.en]:undefined;
 const topics=draft.service===4?[['purchase',facts.purchase],['custom',facts.customBoards],['repairs',facts.repairs]]:draft.service===5?[['rental',facts.rental],['season',facts.season]]:[['duration',facts.lesson],['equipment',facts.lessonInclusions+' '+facts.bring],['children',facts.children+' '+facts.swimming],['season',facts.season],['weather',facts.weatherCancellation],['languages',facts.languages]];

 return <dialog ref={ref} lang={locale} aria-labelledby={titleId} className="enquiry-dialog concierge-dialog enquiry-fast" onCancel={e=>{e.preventDefault();dismiss();}}>
  <div className="fast-header"><h2 id={titleId}>{c.title}</h2><button className="dialog-close" type="button" onClick={dismiss} aria-label={enquiryCopy[locale].close}>×</button></div>
  <div className="fast-toolbar"><span className="fast-context">{draft.service?c.services[draft.service-1]:c.intro}</span><div className="concierge-language" role="group" aria-label={locale==='es'?'Idioma':locale==='fr'?'Langue':'Language'}>{assistantLanguages.map(lang=><button type="button" key={lang.id} lang={lang.id} title={lang.name} aria-label={lang.name} aria-pressed={locale===lang.id} disabled={busy||frozen||!!saved} onClick={()=>changeLanguage(lang.id)}>{lang.label}</button>)}</div></div>
  {!saved&&!frozen&&(mode!=='flow'||step!=='service')&&<button type="button" className="text-link fast-back" disabled={busy} onClick={backToAnswers}>← {c.back}</button>}
  {saved?<section className="fast-panel" aria-live="polite"><h3>{c.saved}</h3><p>{enquiryCopy[locale].reply[saved.status]||c.savedReply}</p>{channel==='whatsapp'?<><p>{c.handoff}</p><a className="button" href={`https://wa.me/${school.phone}?text=${encodeURIComponent(saved.message)}`} onClick={()=>trackEnquiry('whatsapp_open',{service:draft.service,locale,channel:'whatsapp'})}>{c.openWhatsApp} ↗</a></>:<><p role="status">{saved.emailState==='accepted'?x.emailAccepted:x.emailFailed}</p>{saved.emailState!=='accepted'&&<button className="button" type="button" disabled={busy} onClick={()=>void submit()}>{busy?c.working:c.emailRetry}</button>}</>}<details><summary>{c.review}</summary><pre className="concierge-preview">{saved.message}</pre></details>{error&&<p role="alert" className="fast-error">{error}</p>}{direct()}<button type="button" className="button light" onClick={dismiss}>{enquiryCopy[locale].close}</button></section>
  :mode==='help'?<section className="fast-panel" aria-labelledby={stepId}><h3 id={stepId} ref={titleRef} tabIndex={-1}>{c.helpTitle}</h3><div className="fast-faqs">{topics.map(([key,answer])=><details key={key}><summary>{c.topics[key as keyof typeof c.topics]}</summary><p>{answer}</p></details>)}</div>{messages.length>0&&<div className="concierge-messages" role="log" aria-live="polite">{messages.map((m,i)=><p className={`concierge-bubble ${m.role}`} key={i}>{m.text}</p>)}</div>}{group&&<div className="fast-field"><strong>{c.group} · {group.date} {group.time}</strong><div className="fast-choices"><button type="button" className="button" disabled={busy} onClick={()=>chooseGroup('join')}>{c.join}</button><button type="button" className="button light" disabled={busy} onClick={()=>chooseGroup('private')}>{c.private}</button><button type="button" className="button light" disabled={busy} onClick={()=>chooseGroup('no')}>{c.no}</button></div></div>}{quick==='date'&&<>{dateFields()}<button type="button" className="button light" disabled={busy||frozen||!draft.date||!!dateError} onClick={()=>go(initialStep(draft.service))}>{c.continuePlan} →</button></>}{dateSelected.current&&draft.date&&<p className="fast-hint">{c.dateHelp}</p>}{helpChoices&&<div className="fast-choices">{helpChoices.map(value=><button key={value} type="button" className="button light" disabled={busy} onClick={()=>void send(value)}>{value}</button>)}</div>}<p className="fast-disclosure">{c.aiDisclosure} <a href={privacyHref} target="_blank" rel="noopener noreferrer">{c.privacy}</a></p><form onSubmit={e=>{e.preventDefault();void send();}} className="fast-question"><label><span className="sr-only">{c.help}</span><textarea rows={2} value={input} maxLength={1000} placeholder={c.askPlaceholder} disabled={busy} onChange={e=>setInput(e.target.value)}/></label><button type="submit" className="button" disabled={busy||!input.trim()}>{busy?c.working:c.sendQuestion}</button></form>{error&&<p role="alert" className="fast-error">{error}</p>}{suggestedService&&suggestedService!==draft.service&&<button className="button light" type="button" disabled={busy} onClick={()=>selectService(suggestedService)}>{c.services[suggestedService-1]} →</button>}<button type="button" className="button light" disabled={busy} onClick={backToAnswers}>← {c.closeHelp}</button><button type="button" className="text-link" disabled={busy} onClick={simpleForm}>{c.simple}</button>{direct()}</section>
  :step==='review'&&mode==='flow'?<section className="fast-panel" aria-labelledby={stepId}><div className="fast-step-title"><h3 id={stepId} ref={titleRef} tabIndex={-1}>{c.review}</h3>{!frozen&&<button type="button" className="text-link" onClick={simpleForm}>{c.edit}</button>}</div>{!frozen&&<p className="fast-status">{c.draftStatus}</p>}{!frozen&&<><details className="fast-options"><summary>{c.note}</summary>{formatFields()}{noteField()}</details>{contactFields()}</>}<p className="fast-hint">{c.exact}</p><pre className="concierge-preview">{displayedMessage}</pre>{frozen&&error&&<p>{c.frozen}</p>}<p className="fast-disclosure">{c.consent} <a href={privacyHref} target="_blank" rel="noopener noreferrer">{c.privacy}</a></p>{error&&<p role="alert" className="fast-error">{error}</p>}<button className="button fast-primary" type="button" disabled={busy||(!approval&&(!contactOK||!!validationError))} onClick={()=>void submit()}>{busy?c.working:approval?c.retry:channel==='email'?c.confirmEmail:c.confirm}</button>{!frozen&&<button type="button" className="text-link" onClick={openHelp}>{c.help}</button>}{direct()}</section>
  :mode==='form'?<section className="fast-panel" aria-labelledby={stepId}><h3 id={stepId} ref={titleRef} tabIndex={-1}>{c.edit}</h3><p className="fast-status">{c.draftStatus}</p><label><span>{enquiryCopy[locale].service}</span><select aria-label={enquiryCopy[locale].service} value={draft.service} onChange={e=>{const service=Number(e.target.value);if(service!==draft.service)setAcceptedGroup(null);setDraft(old=>{const next=draftForService(locale,service,old);if(!next.date)dateSelected.current=false;return next;});setStep(initialStep(service));setSkipped([]);}}>{enquiryCopy[locale].services.map((label,i)=><option key={i} value={i}>{label}</option>)}</select></label>{[1,2,3,5].includes(draft.service)&&<>{dateFields()}{draft.service===5?durationFields():isLessonService(draft.service)&&<p className="fast-policy">{facts.lesson} {facts.lessonInclusions}</p>}{quantityFields(draft.service===5)}{draft.service!==5&&<>{levelFields()}{childrenFields()}</>}</>}{draft.service===5?boardFields():[0,4,6].includes(draft.service)?needsField():null}{[1,2,3,5].includes(draft.service)&&existingPreferences(draft.service===5)}{acceptedGroup&&<div className="fast-field"><p>{groupNote}</p><button type="button" className="text-link" onClick={()=>setAcceptedGroup(null)}>{c.removeGroup}</button></div>}{formatFields()}{noteField()}{error&&<p role="alert" className="fast-error">{error}</p>}<button type="button" className="button fast-primary" onClick={showReview} disabled={busy}>{c.review} →</button><button type="button" className="text-link" onClick={()=>{setMode('flow');setError('');}}>{c.guided}</button>{direct()}</section>
  :<section className="fast-panel" aria-labelledby={stepId}><div className="fast-step-title"><h3 id={stepId} ref={titleRef} tabIndex={-1}>{stepTitle}</h3>{step!=='service'&&<span className="fast-progress">{stepNumber} / {sequence.length-1}</span>}</div>{isLessonService(draft.service)&&step==='date'&&<p className="fast-policy"><span>{facts.lesson}</span><span>{facts.lessonInclusions}</span></p>}
   {step==='service'&&<div className="fast-service-grid">{c.services.map((label,i)=><button type="button" data-first-field={i===0?'true':undefined} className="button light" key={i} onClick={()=>selectService(i+1)}>{label}</button>)}</div>}
   {step==='date'&&dateFields(true)}
   {step==='party'&&<>{quantityFields()}{levelFields()}{childrenFields()}</>}
   {step==='rental-date'&&<>{dateFields()}{durationFields()}</>}
   {step==='rental-boards'&&<>{quantityFields(true)}{boardFields()}</>}
   {step==='purchase-kind'&&<div className="fast-service-grid">{(['stock','custom','repair'] as PurchaseKind[]).map((kind,i)=><button type="button" data-first-field={i===0?'true':undefined} className="button light" key={kind} onClick={()=>{update('details',purchaseDetails(locale,kind,purchaseNeeds(draft.details)));go('purchase-details');}}>{purchaseKinds[locale][kind]}</button>)}</div>}
   {(step==='purchase-details'||step==='details')&&needsField()}
   {error&&<p role="alert" className="fast-error">{error}</p>}
   {!['service','purchase-kind'].includes(step)&&<div className="fast-step-actions"><button type="button" className="button fast-primary" disabled={busy||pending.length>0||!!validationError} onClick={advance}>{nextStep(draft.service,step)==='review'?c.review:c.next} →</button>{pending.length>0&&<button type="button" className="text-link" onClick={skip}>{c.skipFields[pending[0]]}</button>}</div>}
   <div className="fast-secondary"><button type="button" className="text-link" onClick={openHelp}>{c.help}</button></div><button type="button" className="text-link fast-simple" onClick={simpleForm}>{c.simple}</button>{direct()}
  </section>}
 </dialog>;
}
