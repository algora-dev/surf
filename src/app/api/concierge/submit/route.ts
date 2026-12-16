import {assistantTrace,traceError} from '../../../../lib/server/assistant-trace';
import {readNotificationRules} from '../../../../lib/server/notification-rules';
import {defaultNotificationRules,enquiryPushEnabled,enquiryPushPayload} from '../../../../lib/notification-rules';
import {sendPushToAll} from '../../../../lib/server/push';
import {deliverEnquiryEmail,type EmailState} from '../../../../lib/server/enquiry-email';
import {notifyOwner} from '../../../../lib/server/notify';
import {requireSmartEnquiries} from '../../../../lib/server/enquiry-mode';
import {createHmac} from 'node:crypto';
import {availability,clean,db,env,HttpError,jsonError,requireOrigin} from '../../../../lib/server/db';
import {messageFor,normalizeDraft,applyLessonDefault,rentalDurationError} from '../../../../lib/concierge';
import {enquiryCopy} from '../../../../lib/enquiry-copy';
import type {Locale} from '../../../../lib/content';

export const dynamic='force-dynamic';

export async function POST(req:Request){
 const trace=assistantTrace('public_submit');
 try{
  requireOrigin(req);
  await requireSmartEnquiries();
  const raw=await req.text();
  if(raw.length>12000)throw new HttpError(413,'Request too large');
  const b=JSON.parse(raw);
  const locale=b.locale as Locale;
  if(!['en','es','fr'].includes(locale)||b.consent!==true||!['whatsapp','inbox','email'].includes(b.channel)||typeof b.request_id!=='string'||!(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(b.request_id)))throw new HttpError(400,'Invalid enquiry');
  trace('approved',{locale,channel:b.channel,reference:b.request_id.slice(0,12)});
  const draft=applyLessonDefault(locale,normalizeDraft(b.draft));
  const durationError=rentalDurationError(locale,draft.service,draft.duration);
  if(durationError)return Response.json({error:durationError,code:'rental_minimum',field:'duration'},{status:400,headers:{'Cache-Control':'no-store'}});
  const extra=clean(b.extra??'',1000);
  const name=clean(b.name,100),phone=clean(b.phone,30).replace(/[\s()-]/g,''),email=clean(b.email,254);
  if(phone&&!/^\+[1-9]\d{7,14}$/.test(phone))throw new HttpError(400,'Invalid phone');
  if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new HttpError(400,'Invalid email');
  if(b.channel==='email'&&!email)throw new HttpError(400,'Email required');
  if(b.channel==='inbox'&&!phone&&!email)throw new HttpError(400,'Contact required');
  if(!draft.service&&!draft.details)throw new HttpError(400,'Enquiry details required');
  const message=messageFor(locale,draft,enquiryCopy[locale].services,{name,phone,email,extra})+`\nRef: ${b.request_id.slice(0,12)}`;
  if(b.message!==message)throw new HttpError(400,'Review the final message again');
  const ip=req.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim()||'local';
  const fingerprint=createHmac('sha256',env().secret).update(ip).digest('hex');
  const payload={
   locale,
   service:draft.service,
   name,
   phone,
   email,
   channel:b.channel,
   message,
   request_id:b.request_id,
   preferred_date:/^\d{4}-\d{2}-\d{2}$/.test(draft.date)&&Number.isFinite(Date.parse(draft.date))&&new Date(draft.date).toISOString().slice(0,10)===draft.date?draft.date:null,
   preferred_time:draft.time,
   duration:draft.duration,
   group_size:draft.quantity,
   experience:draft.level,
   notes:[draft.date,draft.format,draft.details,extra].filter(Boolean).join(' · ')
  };
  const saved=await db<{id:string;created:boolean}|null>('rpc/submit_concierge',{method:'POST',body:JSON.stringify({p_payload:payload,p_fingerprint:fingerprint})});
  if(!saved)throw new HttpError(429,'Too many enquiries');
  let status='unknown';
  try{status=await availability()}catch{}
  let emailState:EmailState|null=null;
  // Keep customer email delivery when the customer chose email; no separate system alert emails.
  if(b.channel==='email'){
   try{emailState=await deliverEnquiryEmail(saved.id)}catch{emailState='failed'}
  }
  if(saved.created){
   let rules=defaultNotificationRules;
   try{rules=await readNotificationRules()}catch{}
   if(enquiryPushEnabled(b.channel,rules)){
    await sendPushToAll(enquiryPushPayload(b.channel,rules.notification_locale,saved.id));
   }
   // Email alert trail: inbox always; prepared WhatsApp enquiries when email alerts are on.
   if(b.channel==='inbox')await notifyOwner();
   else if(b.channel==='whatsapp'&&rules.whatsapp_alerts)await notifyOwner();
  }
  trace('saved',{created:saved.created,channel:b.channel,emailState,status,reference:b.request_id.slice(0,12)},{draft,extra});
  return Response.json({id:saved.id,status:['available','lesson','rental','rest','weekend','busy','travel','off'].includes(status)?status:'unknown',message,emailState},{status:201,headers:{'Cache-Control':'no-store'}});
 }catch(e){
  trace('error',traceError(e));
  return jsonError(e);
 }
}
