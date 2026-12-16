import * as webpush from 'web-push';
import {db} from './db';
import {type PushPayload} from '../push-subscription';
type ConfigRow={public_key:string;private_key:string};
type SubRow={endpoint:string;p256dh:string;auth:string};
let cache:ConfigRow|false|null=null;let cacheAt=0;const cacheTtlMs=5*60*1000;
async function config():Promise<ConfigRow|null>{
 const envPub=process.env.VAPID_PUBLIC_KEY,envPriv=process.env.VAPID_PRIVATE_KEY;
 if(envPub&&envPriv)return {public_key:envPub,private_key:envPriv};
 if(cache===null||Date.now()-cacheAt>cacheTtlMs){try{const rows=await db<ConfigRow[]>('push_config?id=eq.1&select=public_key,private_key');cache=rows[0]??false}catch{cache=false}cacheAt=Date.now()}
 return cache||null;}
export async function pushPublicKey():Promise<string|null>{return (await config())?.public_key??null}
export async function sendPushToAll(payload:PushPayload):Promise<number>{
 const c=await config();
 if(!c)return 0;
 let rows:SubRow[];
 try{rows=await db<SubRow[]>('push_subscriptions?select=endpoint,p256dh,auth&order=created_at.asc&limit=200')}
 catch{return 0}
 let sent=0;
 for(const row of rows){
  try{
   await webpush.sendNotification({endpoint:row.endpoint,keys:{p256dh:row.p256dh,auth:row.auth}},JSON.stringify(payload),{vapidDetails:{subject:process.env.VAPID_SUBJECT||'mailto:surf@peninsulasurfschool.com',publicKey:c.public_key,privateKey:c.private_key},TTL:86400,urgency:'high',timeout:5000});
   sent++;
  }catch(e){
   const status=(e as {statusCode?:number}).statusCode;
   if(status===404||status===410)await db(`push_subscriptions?endpoint=eq.${encodeURIComponent(row.endpoint)}`,{method:'DELETE',headers:{Prefer:'return=minimal'}}).catch(()=>{});
  }}
 return sent;}
