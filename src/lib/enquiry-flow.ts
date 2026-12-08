import type {Locale} from './content';
import {blank,applyLessonDefault,isLessonService,normalizeDraft,messageFor,type Draft} from './concierge';
import {localizeDraft} from './assistant-language';
import {enquiryCopy} from './enquiry-copy';
import {fastCopy} from './enquiry-flow-copy';

export type FlowStep='service'|'date'|'party'|'rental-date'|'rental-boards'|'purchase-kind'|'purchase-details'|'details'|'review';
export type SkippableField='date'|'quantity'|'level'|'duration'|'details';
export type PurchaseKind='stock'|'custom'|'repair';
export const purchaseKinds:Record<Locale,Record<PurchaseKind,string>>={
  en:{stock:'Current stock',custom:'Custom surfboard',repair:'Board repair'},
  es:{stock:'Tablas disponibles',custom:'Tabla a medida',repair:'Reparación de tabla'},
  fr:{stock:'Planches disponibles',custom:'Planche sur mesure',repair:'Réparation de planche'}
};
const steps:Record<number,FlowStep[]>={
  0:['service'],1:['date','party','review'],2:['date','party','review'],3:['date','party','review'],
  4:['purchase-kind','purchase-details','review'],5:['rental-date','rental-boards','review'],6:['details','review']
};
export function flowSteps(service:number):FlowStep[]{return steps[service]||steps[0];}
export function initialStep(service:number):FlowStep{return flowSteps(service)[0];}
export function draftForService(locale:Locale,service:number,previous?:Draft):Draft {
  const next=blank(service);
  if(previous){
    next.details=previous.details;
    if([1,2,3,5].includes(service)&&[1,2,3,5].includes(previous.service)){
      next.date=previous.date;next.time=previous.time;
      // A person count is not a board count. Keep only fields with the same meaning.
      if((service===5)===(previous.service===5))next.quantity=previous.quantity;
      if(service!==5&&previous.service!==5)next.level=previous.level;
      if(service===previous.service||(isLessonService(service)&&isLessonService(previous.service)))next.duration=previous.duration;
      if(isLessonService(service)&&isLessonService(previous.service))next.format=previous.format;
    }
  }
  return applyLessonDefault(locale,next);
}
export function stepFields(step:FlowStep):SkippableField[]{
  if(step==='date')return ['date'];
  if(step==='party')return ['quantity','level'];
  if(step==='rental-date')return ['date','duration'];
  if(step==='rental-boards')return ['quantity'];
  if(step==='details')return ['details'];
  return [];
}
export function unansweredFields(step:FlowStep,draft:Draft,skipped:readonly SkippableField[]):SkippableField[]{
  return stepFields(step).filter(field=>!draft[field].trim()&&!skipped.includes(field));
}
export function nextStep(service:number,step:FlowStep):FlowStep {
  const sequence=flowSteps(service),i=sequence.indexOf(step);
  return sequence[Math.min(sequence.length-1,Math.max(0,i)+1)];
}
export function previousStep(service:number,step:FlowStep):FlowStep {
  const sequence=flowSteps(service),i=sequence.indexOf(step);
  return sequence[Math.max(0,i-1)];
}
// Skipping acknowledges only the next unanswered field, never the whole enquiry.
export function skipCurrentField(step:FlowStep,draft:Draft,skipped:readonly SkippableField[]){
  const field=unansweredFields(step,draft,skipped)[0];
  const nextSkipped=field?[...skipped,field]:[...skipped];
  return {skipped:nextSkipped,step:unansweredFields(step,draft,nextSkipped).length?step:nextStep(draft.service,step)};
}
export function localDate(offset=0,now=new Date()):string {
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santo_Domingo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
  const d=new Date(`${parts.year}-${parts.month}-${parts.day}T12:00:00Z`);d.setUTCDate(d.getUTCDate()+offset);
  return d.toISOString().slice(0,10);
}
// Only complete, real ISO days can be passed to a native date control.
// Rough dates from existing drafts remain intact and are displayed alongside it.
export function calendarDateValue(value:string):string {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return '';
  const date=new Date(value+'T12:00:00Z');
  return Number.isNaN(date.valueOf())||date.toISOString().slice(0,10)!==value?'':value;
}
// A date explicitly chosen by a visitor is authoritative across optional AI help.
export function mergeHelpDraft(locale:Locale,current:Draft,incoming:unknown,dateSelected:boolean):Draft {
  const next=applyLessonDefault(locale,normalizeDraft(incoming));
  return dateSelected&&current.date?{...next,date:current.date}:next;
}
export function getPurchaseKind(details:string):PurchaseKind|'' {
  for(const values of Object.values(purchaseKinds))for(const key of ['stock','custom','repair'] as PurchaseKind[]){
    if(details===values[key]||details.startsWith(values[key]+' – '))return key;
  }
  return '';
}
export function purchaseNeeds(details:string):string {
  for(const values of Object.values(purchaseKinds))for(const text of Object.values(values)){
    if(details===text)return '';
    if(details.startsWith(text+' – '))return details.slice(text.length+3);
  }
  return details;
}
export function purchaseDetails(locale:Locale,kind:PurchaseKind,needs:string):string {
  return [purchaseKinds[locale][kind],needs.trim()].filter(Boolean).join(' – ').slice(0,600);
}
export function localizeFlowDraft(draft:Draft,from:Locale,to:Locale):Draft {
  const next=localizeDraft(draft,from,to),kind=getPurchaseKind(draft.details);
  const board=fastCopy[from].boardTypes.indexOf(draft.details);
  if(draft.service===5&&board>=0)next.details=fastCopy[to].boardTypes[board];
  return kind?{...next,details:purchaseDetails(to,kind,purchaseNeeds(draft.details))}:next;
}
export function preserveUnsentNote(extra:string,input:string):string {
  const value=input.trim();if(!value)return extra;
  if(extra.split('\n').some(line=>line.trim()===value))return extra;
  return [extra.trim(),value].filter(Boolean).join('\n');
}

export type EnquiryApproval={locale:Locale;draft:Draft;name:string;phone:string;email:string;extra:string;channel:'whatsapp'|'email';consent:true;message:string;request_id:string};
// Match the server's normalization before the visitor approves the displayed bytes.
export function buildEnquiryApproval(locale:Locale,draft:Draft,channel:'whatsapp'|'email',email:string,extra:string,requestId:string):EnquiryApproval {
 const normalized=applyLessonDefault(locale,normalizeDraft(draft));
 const contact={name:'',phone:'',email:channel==='email'?email.trim():'',extra:extra.trim()};
 return {locale,draft:normalized,...contact,channel,consent:true,request_id:requestId,message:messageFor(locale,normalized,enquiryCopy[locale].services,contact)+`\nRef: ${requestId.slice(0,12)}`};
}

export function childAgeNote(label:string,enabled:boolean,ages:string):string {
 return enabled?[label,ages.trim()].filter(Boolean).join(': '):'';
}
