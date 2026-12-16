import {localParts,statusAt,type Block,type Hours} from './booking';
import type {PushPayload} from './push-subscription';

export type NotificationRules={
 reminders_enabled:boolean;
 default_reminder_minutes:number;
 whatsapp_alerts:boolean;
 daily_summary:boolean;
 push_whatsapp_enquiries:boolean;
 push_email_enquiries:boolean;
 notification_locale:'es'|'en';
};

export const defaultNotificationRules:NotificationRules={
 reminders_enabled:false,
 default_reminder_minutes:60,
 whatsapp_alerts:false,
 daily_summary:false,
 push_whatsapp_enquiries:true,
 push_email_enquiries:true,
 notification_locale:'es',
};

export const REMINDER_MINUTES_OPTIONS=[30,60,120,1440] as const;

export function isRemindableKind(kind:Block['kind']){
 return kind==='lesson'||kind==='rental';
}

export function reminderDue(b:Block,rules:NotificationRules,now:Date){
 const minutes=b.reminder_minutes??rules.default_reminder_minutes;
 const start=Date.parse(b.starts_at);
 return rules.reminders_enabled&&isRemindableKind(b.kind)&&minutes>0&&start>+now&&start-minutes*60000<=+now;
}

export function reminderKey(b:Block){
 return `${b.kind}/${b.id}/${new Date(b.starts_at).toISOString()}`;
}

export function quietHours(now:Date,hours:Hours|null){
 return !hours?.configured||statusAt(now,[],hours)==='rest';
}

export function summaryDue(now:Date,hours:Hours|null,rules:NotificationRules){
 if(!rules.daily_summary||quietHours(now,hours))return false;
 const hour=Number(localParts(now).time.slice(0,2));
 return hour>=6&&hour<12;
}

export function formatLeadTime(minutes:number,locale:'es'|'en'='es'):string{
 if(minutes>=1440){
  const days=Math.round(minutes/1440);
  return locale==='en'?(days===1?'1 day':`${days} days`):(days===1?'1 día':`${days} días`);
 }
 if(minutes>=60&&minutes%60===0){
  const hours=minutes/60;
  return locale==='en'?(hours===1?'1 hour':`${hours} hours`):(hours===1?'1 hora':`${hours} horas`);
 }
 return locale==='en'?`${minutes} minutes`:`${minutes} minutos`;
}

export function enquiryPushEnabled(channel:string,rules:NotificationRules):boolean{
 if(channel==='whatsapp')return rules.push_whatsapp_enquiries!==false;
 if(channel==='email')return rules.push_email_enquiries!==false;
 return rules.push_whatsapp_enquiries!==false||rules.push_email_enquiries!==false;
}

export function enquiryPushPayload(channel:string,locale:'es'|'en'='es',id?:string):PushPayload{
 const en=locale==='en';
 const body=channel==='whatsapp'
  ?(en?'You just received a new website enquiry via WhatsApp':'Nueva consulta de la web por WhatsApp')
  :channel==='email'
   ?(en?'You just received a new website enquiry via email':'Nueva consulta de la web por correo')
   :(en?'You just received a new website enquiry':'Nueva consulta de la web');
 return {title:'Península',body,tag:id?`enquiry-${id}`:'new-enquiry',url:'/admin?tab=inbox'};
}

export function reminderPushPayload(block:Block,minutes:number,locale:'es'|'en'='es'):PushPayload{
 const en=locale==='en';
 const fallbackName=block.kind==='rental'?(en?'Board rental':'Alquiler de tabla'):(en?'Surf lesson':'Clase de surf');
 const label=block.title?.trim()||fallbackName;
 const lead=formatLeadTime(minutes,locale);
 const body=en
  ?`Reminder: your "${label}" is in ${lead}`
  :`Recordatorio: tu «${label}» es en ${lead}`;
 const date=localParts(new Date(block.starts_at)).date;
 return {title:'Península',body,tag:`reminder-${block.id}-${block.starts_at}`,url:`/admin?tab=calendar&date=${date}`};
}

export function summaryPushPayload(count:number,day:string,locale:'es'|'en'='es'):PushPayload{
 const en=locale==='en';
 const body=en
  ?(count===1?'Today’s schedule: 1 event planned':`Today’s schedule: ${count} events planned`)
  :(count===1?'Tu agenda de hoy: 1 evento programado':`Tu agenda de hoy: ${count} eventos programados`);
 return {title:'Península',body,tag:`summary-${day}`,url:`/admin?tab=calendar&date=${day}`};
}
