export type PushKeys={p256dh:string;auth:string};
export type PushSubscriptionJSON={endpoint:string;keys:PushKeys};
export type PushPayload={title:string;body:string;tag?:string;url?:string};
const b64url=/^[A-Za-z0-9_-]+$/;
export function validPushSubscription(value:unknown):PushSubscriptionJSON|null{
 if(!value||typeof value!=='object')return null;
 const v=value as Record<string,unknown>,keys=v.keys as Record<string,unknown>|undefined;
 const endpoint=typeof v.endpoint==='string'?v.endpoint:'';
 const p256dh=typeof keys?.p256dh==='string'?keys.p256dh:'';
 const auth=typeof keys?.auth==='string'?keys.auth:'';
 if(!/^https:\/\/[a-z0-9.-]{3,}(:\d+)?(\/[a-z0-9_\-./%:~]*)?$/i.test(endpoint)||endpoint.length>500)return null;
 if(!b64url.test(p256dh)||p256dh.length<40||p256dh.length>200)return null;
 if(!b64url.test(auth)||auth.length<10||auth.length>120)return null;
 return {endpoint,keys:{p256dh,auth}};}
export function urlB64ToUint8Array(base64:string):Uint8Array<ArrayBuffer>{
 const padding='='.repeat((4-base64.length%4)%4);
 const b64=(base64+padding).replace(/-/g,'+').replace(/_/g,'/');
 const raw=atob(b64);
 const out=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);
 return out;}
