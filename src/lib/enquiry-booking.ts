import {addMinutes} from './admin-assistant';
import {localParts,type Enquiry} from './booking';
import {rentalDurationMinutes} from './concierge';
import {enquiryCopy} from './enquiry-copy';

export type SuggestedBooking={
 ready:boolean;
 kind:'lesson'|'rental';
 date:string;
 start:string;
 end:string;
 title:string;
 people:number;
 summaryLabel:string;
};

function validDate(s:string|null|undefined):string|null{
 if(!s||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;
 const d=new Date(s+'T00:00:00Z');
 return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s?s:null;
}

function parseStartTime(raw:string):string|null{
 const text=raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 if(!text)return null;
 // Match 12h clock like "2pm", "2:30 pm", "10 am"
 const ampm=text.match(/\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)\b/);
 if(ampm){
  let h=Number(ampm[1]);
  const m=ampm[2]||'00';
  if(ampm[3]==='pm'&&h<12)h+=12;
  if(ampm[3]==='am'&&h===12)h=0;
  return `${String(h).padStart(2,'0')}:${m}`;
 }
 // Match 24h clock like "09:00", "14:30", "9:00"
 const hm=text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
 if(hm)return `${hm[1].padStart(2,'0')}:${hm[2]}`;
 // Match period words (morning / afternoon / evening)
 if(/\b(morning|manana|matin)\b/.test(text))return '09:00';
 if(/\b(afternoon|tarde|apres[- ]midi)\b/.test(text))return '14:00';
 if(/\b(evening|noche|soir)\b/.test(text))return '17:00';
 return null;
}

function parseDurationMinutes(raw:string,kind:'lesson'|'rental'):number{
 const text=raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 if(text){
  if(/\b(half[- ]?day|medio dia|demi[- ]?journee)\b/.test(text))return 240;
  if(/\b(full[- ]?day|dia completo|journee)\b/.test(text))return 480;
  const parsed=rentalDurationMinutes(text);
  if(parsed&&parsed>=30&&parsed<=720)return Math.round(parsed);
 }
 return kind==='rental'?120:120;
}

function parsePeople(raw:string):number{
 const m=raw.match(/\b(\d+)\b/);
 if(!m)return 1;
 const n=Number(m[1]);
 return Number.isInteger(n)&&n>=1&&n<=100?n:1;
}

function shortDate(date:string,locale:'es'|'en'):string{
 try{
  return new Intl.DateTimeFormat(locale==='en'?'en-GB':'es-DO',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
 }catch{
  return date;
 }
}

export function suggestBookingFromEnquiry(q:Enquiry,locale:'es'|'en'='es',fallbackDate=localParts(new Date()).date):SuggestedBooking{
 const kind:'lesson'|'rental'=q.service===5?'rental':'lesson';
 const explicitDate=validDate(q.preferred_date)||validDate(q.notes?.match(/\b(\d{4}-\d{2}-\d{2})\b/)?.[1])||validDate(q.message?.match(/\b(\d{4}-\d{2}-\d{2})\b/)?.[1]);
 const parsedTime=parseStartTime(q.preferred_time||'')||parseStartTime(q.notes||'');
 const date=explicitDate||fallbackDate;
 const startTime=parsedTime||'09:00';
 const durationMinutes=parseDurationMinutes(q.duration||'',kind);
 const start=`${date}T${startTime}`;
 const end=addMinutes(start,durationMinutes);
 const people=parsePeople(q.group_size||'');
 const serviceLabel=kind==='rental'
  ?(locale==='en'?'Board rental':'Alquiler de tabla')
  :(enquiryCopy[locale].services[q.service]||(locale==='en'?'Surf lesson':'Clase de surf'));
 const baseTitle=q.name?.trim()
  ?`${q.name.trim()} · ${kind==='rental'?(locale==='en'?'Rental':'Alquiler'):(locale==='en'?'Lesson':'Clase')}`
  :serviceLabel;
 const title=(people>1?`${baseTitle} (${people})`:baseTitle).slice(0,120);
 const summaryLabel=`${shortDate(date,locale)} · ${startTime}–${end.slice(11)}`;
 // Ready for 1-tap booking when we have a real date and either a recognized time or a lesson/rental service with a date
 const ready=Boolean(explicitDate&&parsedTime);
 return {ready,kind,date,start,end,title,people,summaryLabel};
}
