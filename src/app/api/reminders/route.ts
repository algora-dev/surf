import {timingSafeEqual} from 'node:crypto';
import {db} from '../../../lib/server/db';
import {readNotificationRules} from '../../../lib/server/notification-rules';
import {pushPublicKey,sendPushToAll} from '../../../lib/server/push';
import {reminderDue,reminderKey,reminderPushPayload,quietHours,summaryDue,summaryPushPayload} from '../../../lib/notification-rules';
import {localParts,type Block,type Hours} from '../../../lib/booking';
import type {PushPayload} from '../../../lib/push-subscription';

export const dynamic='force-dynamic';
export const maxDuration=60;

// No public access. Called by a scheduled cron job with Authorization: Bearer <CRON_SECRET>.
function authorized(req:Request){
 const secret=process.env.CRON_SECRET;
 if(!secret)return false;
 const a=Buffer.from(req.headers.get('authorization')||''),b=Buffer.from(`Bearer ${secret}`);
 return a.length===b.length&&timingSafeEqual(a,b);
}

async function sendPushOnce(key:string,payload:PushPayload):Promise<boolean>{
 const rows=await db<{key:string}[]>(`notification_receipts?key=eq.${encodeURIComponent(key)}&select=key`);
 if(rows.length)return false;
 const delivered=await sendPushToAll(payload);
 if(delivered<=0)return false;
 await db('notification_receipts?on_conflict=key',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify({key})});
 return true;
}

export async function GET(req:Request){
 if(!authorized(req))return Response.json({error:'Unauthorized'},{status:401});
 const headers={'Cache-Control':'no-store'};
 if(!await pushPublicKey())return Response.json({skipped:'Push not configured'},{headers});
 try{
  const now=new Date(),rules=await readNotificationRules();
  if(!rules.reminders_enabled&&!rules.daily_summary)return Response.json({sent:0},{headers});
  const hours=(await db<Hours[]>('operating_hours?id=eq.1'))[0]??null;
  if(quietHours(now,hours))return Response.json({sent:0},{headers});
  const iso=encodeURIComponent(now.toISOString()),until=encodeURIComponent(new Date(+now+86400000).toISOString());
  const fields='id,kind,title,starts_at,ends_at,reminder_minutes';
  const rows=await db<Block[]>(`calendar_blocks?kind=in.(lesson,rental)&starts_at=gt.${iso}&starts_at=lte.${until}&select=${fields}&order=starts_at.asc&limit=100`);
  let sent=0,attempted=0;
  for(const b of rows.filter(b=>reminderDue(b,rules,now))){
   // Re-read to avoid reminders for a changed or deleted event.
   const current=(await db<Block[]>(`calendar_blocks?id=eq.${b.id}&select=${fields}`))[0];
   if(!current||current.starts_at!==b.starts_at||!reminderDue(current,rules,new Date()))continue;
   const key=reminderKey(current);
   if((await db<{key:string}[]>(`notification_receipts?key=eq.${encodeURIComponent(key)}&select=key`)).length)continue;
   if(attempted++>=8)break;
   const minutes=current.reminder_minutes??rules.default_reminder_minutes;
   if(await sendPushOnce(key,reminderPushPayload(current,minutes,rules.notification_locale)))sent++;
  }
  if(summaryDue(now,hours,rules)){
   const day=localParts(now).date;
   const count=rows.filter(b=>localParts(new Date(b.starts_at)).date===day).length;
   if(await sendPushOnce(`summary/${day}`,summaryPushPayload(count,day,rules.notification_locale)))sent++;
  }
  return Response.json({sent},{headers});
 }catch{
  return Response.json({error:'Reminder service unavailable'},{status:503,headers});
 }
}
