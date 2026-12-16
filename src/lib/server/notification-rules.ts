import {db} from './db';
import {defaultNotificationRules,type NotificationRules} from '../notification-rules';

const fullFields='reminders_enabled,default_reminder_minutes,whatsapp_alerts,daily_summary,push_whatsapp_enquiries,push_email_enquiries,notification_locale';
const legacyFields='reminders_enabled,default_reminder_minutes,whatsapp_alerts,daily_summary';

export async function readNotificationRules():Promise<NotificationRules>{
 try{
  const rows=await db<Partial<NotificationRules>[]>(`business_settings?id=eq.1&select=${fullFields}`);
  return {...defaultNotificationRules,...rows[0]};
 }catch{
  const rows=await db<Partial<NotificationRules>[]>(`business_settings?id=eq.1&select=${legacyFields}`);
  return {...defaultNotificationRules,...rows[0]};
 }
}
