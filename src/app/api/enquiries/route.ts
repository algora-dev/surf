import {rentalDurationError} from '../../../lib/concierge';
import {defaultNotificationRules,enquiryPushEnabled,enquiryPushPayload} from '../../../lib/notification-rules';
import {requireSmartEnquiries} from '../../../lib/server/enquiry-mode';
import {readNotificationRules} from '../../../lib/server/notification-rules';
import {notifyOwner} from '../../../lib/server/notify';
import {sendPushToAll} from '../../../lib/server/push';
import {createHmac} from 'node:crypto';
import {availability,clean,db,env,HttpError,jsonError,requireOrigin} from '../../../lib/server/db';

export const dynamic='force-dynamic';

export async function POST(req:Request){
 try{
  requireOrigin(req);
  await requireSmartEnquiries();
  const b=await req.json();
  if(b.website||b.consent!==true)throw new HttpError(400,'Invalid enquiry');
  const locale=b.locale;
  if(!['en','es','fr'].includes(locale)||!Number.isInteger(b.service)||b.service<0||b.service>6)throw new HttpError(400,'Invalid service');
  const phone=clean(b.phone,30,true).replace(/[\s()-]/g,'');
  if(!/^\+[1-9]\d{7,14}$/.test(phone))throw new HttpError(400,'Invalid international phone number');
  const date=clean(b.preferred_date,10);
  if(date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))throw new HttpError(400,'Invalid date');
  const payload={locale,service:b.service,name:clean(b.name,100,true),phone,preferred_date:date||null,preferred_time:clean(b.preferred_time,60),duration:clean(b.duration,60),group_size:clean(b.group_size,30),experience:clean(b.experience,80),notes:clean(b.notes,1000)};
  const durationError=rentalDurationError(locale,payload.service,payload.duration);
  if(durationError)return Response.json({error:durationError,code:'rental_minimum',field:'duration'},{status:400,headers:{'Cache-Control':'no-store'}});
  const ip=req.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim()||req.headers.get('x-forwarded-for')?.split(',')[0].trim()||'local';
  const fingerprint=createHmac('sha256',env().secret).update(ip).digest('hex');
  const result=await db<{id:string}|null>('rpc/submit_enquiry',{method:'POST',body:JSON.stringify({p_payload:payload,p_fingerprint:fingerprint})});
  if(!result)throw new HttpError(429,'Too many requests');
  let status='unknown';
  try{status=await availability()}catch{}
  await notifyOwner();
  let rules=defaultNotificationRules;
  try{rules=await readNotificationRules()}catch{}
  if(enquiryPushEnabled('legacy',rules)){
   await sendPushToAll(enquiryPushPayload('legacy',rules.notification_locale,result.id));
  }
  return Response.json({id:result.id,status:['available','lesson','rental','rest','weekend'].includes(status)?status:'unknown'},{status:201,headers:{'Cache-Control':'no-store'}});
 }catch(e){
  return jsonError(e);
 }
}
