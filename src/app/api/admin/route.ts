import {assistantTrace,traceError} from '../../../lib/server/assistant-trace';
import {readNotificationRules} from '../../../lib/server/notification-rules';
import {readEnquiryMode,writeEnquiryMode} from '../../../lib/server/enquiry-mode';
import {NextRequest,NextResponse} from 'next/server';
import {availability,clean,db,env,HttpError,jsonError,ownerAuth,requireOrigin} from '../../../lib/server/db';
import {kinds,states,toUtc,type Block,type Enquiry,type Hours} from '../../../lib/booking';
import {propose,applyProposal,transcribe,reviseProposal} from '../../../lib/server/admin-assistant';
import {pushPublicKey,sendPushToAll} from '../../../lib/server/push';
import {validPushSubscription} from '../../../lib/push-subscription';

export const dynamic='force-dynamic';
export const maxDuration=60;

const cookie='peninsula_admin',refreshCookie='peninsula_refresh';
const opts={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/api/admin'};
type Session={access_token:string;refresh_token:string;expires_in:number;user:{id:string}};

// Deduplicate concurrent refresh-token exchanges so mobile tab focus + actions don't race on token rotation.
const inflightRefresh=new Map<string,{promise:Promise<Session>;at:number}>();

function applySession(res:NextResponse,s?:Session){
 if(s){
  res.cookies.set(cookie,s.access_token,{...opts,maxAge:Math.min(3600,s.expires_in||3600)});
  res.cookies.set(refreshCookie,s.refresh_token,{...opts,maxAge:30*86400});
 }
 return res;
}

async function tokenRequest(grant:string,body:object):Promise<Session>{
 const e=env();
 const r=await fetch(`${e.url}/auth/v1/token?grant_type=${grant}`,{
  method:'POST',
  headers:{apikey:e.anon,'Content-Type':'application/json'},
  body:JSON.stringify(body),
  cache:'no-store'
 });
 if(!r.ok)throw new HttpError(401,grant==='password'?'Correo o contraseña incorrectos.':'Vuelve a iniciar sesión.');
 const s=await r.json() as Session;
 if(s.user?.id!==e.owner)throw new HttpError(403,'Access denied');
 return s;
}

async function refreshSession(refresh_token:string):Promise<Session>{
 const now=Date.now();
 for(const [k,v] of inflightRefresh){if(now-v.at>10000)inflightRefresh.delete(k);}
 const existing=inflightRefresh.get(refresh_token);
 if(existing)return existing.promise;
 const promise=tokenRequest('refresh_token',{refresh_token});
 inflightRefresh.set(refresh_token,{promise,at:now});
 promise.catch(()=>inflightRefresh.delete(refresh_token));
 return promise;
}

async function auth(req:NextRequest):Promise<Session|undefined>{
 const token=req.cookies.get(cookie)?.value;
 if(token){
  try{await ownerAuth(token);return}
  catch(e){if(!(e instanceof HttpError)||e.status!==401)throw e}
 }
 const refresh_token=req.cookies.get(refreshCookie)?.value;
 if(!refresh_token)throw new HttpError(401,'Sign in required');
 return refreshSession(refresh_token);
}

async function requestPasswordReset(req:NextRequest,rawEmail:unknown){
 const email=clean(rawEmail,200,true).toLowerCase();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new HttpError(400,'Escribe un correo electrónico válido.');
 const e=env();
 // Verify the requested address matches the configured owner account without leaking existence.
 try{
  const ownerRes=await fetch(`${e.url}/auth/v1/admin/users/${encodeURIComponent(e.owner)}`,{
   headers:{apikey:e.secret,Authorization:`Bearer ${e.secret}`},
   cache:'no-store'
  });
  if(ownerRes.ok){
   const ownerUser=await ownerRes.json() as {email?:string};
   if(ownerUser.email&&ownerUser.email.toLowerCase()!==email)return {ok:true};
  }
 }catch{}
 // Generate the recovery token server-side and deliver the link in our own email:
 // the Supabase project's Site URL is not set to this domain, so its default recovery
 // email would redirect to localhost. Our link points at /admin?reset=<token>.
 const link=await fetch(`${e.url}/auth/v1/admin/generate_link`,{
  method:'POST',
  headers:{apikey:e.secret,Authorization:`Bearer ${e.secret}`,'Content-Type':'application/json'},
  body:JSON.stringify({type:'recovery',email}),
  cache:'no-store'
 });
 if(!link.ok)throw new HttpError(503,'No se pudo crear el enlace de recuperación. Inténtalo más tarde.');
 const g=await link.json() as {hashed_token?:string};
 if(!g.hashed_token)throw new HttpError(503,'No se pudo crear el enlace de recuperación. Inténtalo más tarde.');
 const site=(process.env.NEXT_PUBLIC_SITE_URL||new URL('/',req.url).origin).replace(/\/+$/,'');
 const resetUrl=`${site}/admin?reset=${encodeURIComponent(g.hashed_token)}`;
 if(!process.env.RESEND_API_KEY||!process.env.ENQUIRY_EMAIL_FROM)throw new HttpError(503,'El envío de correos no está configurado.');
 const mail=await fetch('https://api.resend.com/emails',{
  method:'POST',
  headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json','Idempotency-Key':`peninsula-reset/${g.hashed_token}`},
  body:JSON.stringify({from:process.env.ENQUIRY_EMAIL_FROM,to:[email],subject:'Península · Restablecer tu contraseña',text:`Hola,\n\nRestablece tu contraseña con este enlace (válido por tiempo limitado):\n${resetUrl}\n\nSi no pediste este cambio, ignora este mensaje.\n\nPenínsula Surf School\nhttps://www.peninsulasurfschool.com`}),
  signal:AbortSignal.timeout(5000)
 });
 if(mail.status===429)throw new HttpError(429,'Espera un minuto antes de pedir otro enlace.');
 if(!mail.ok)throw new HttpError(503,'No se pudo enviar el enlace de recuperación. Inténtalo más tarde.');
 return {ok:true};
}

async function completePasswordReset(rawToken:unknown,rawRefresh:unknown,rawPassword:unknown,rawResetToken:unknown):Promise<Session|undefined>{
 const password=typeof rawPassword==='string'?rawPassword:'';
 if(password.length<8||password.length>300)throw new HttpError(400,'La nueva contraseña debe tener al menos 8 caracteres.');
 const e=env();
 let access_token:string;
 let refresh_token:string;
 const resetToken=typeof rawResetToken==='string'?rawResetToken.trim():'';
 if(resetToken){
  // Email reset link path: exchange the recovery token for a session server-side
  // (GoTrue answers with a JSON session body or a 303 redirect fragment).
  if(!/^[a-f0-9]{16,200}$/i.test(resetToken))throw new HttpError(401,'El enlace de recuperación venció. Pide uno nuevo.');
  const v=await fetch(`${e.url}/auth/v1/verify?token=${encodeURIComponent(resetToken)}&type=recovery`,{headers:{apikey:e.secret,Authorization:`Bearer ${e.secret}`,Accept:'application/json'},cache:'no-store',redirect:'manual'});
  if(v.status!==200&&v.status!==303)throw new HttpError(401,'El enlace de recuperación venció. Pide uno nuevo.');
  // GoTrue may answer with a JSON session body, or with a 303 whose Location/body
  // fragment carries the session tokens (#access_token=...&refresh_token=...).
  const txt=await v.text();
  let s:Session|null=null;
  try{s=JSON.parse(txt) as Session}catch{}
  if(!s||!s.access_token){
   const carrier=(v.headers.get('location')||'')+'\n'+txt;
   const i=carrier.indexOf('#');
   const frag=i>=0?carrier.slice(i+1):'';
   const at=frag.match(/access_token=([^&\"']+)/);
   if(!at)throw new HttpError(401,'El enlace de recuperación venció. Pide uno nuevo.');
   const rt=frag.match(/refresh_token=([^&\"']+)/);
   s={access_token:decodeURIComponent(at[1]),refresh_token:rt?decodeURIComponent(rt[1]):'',expires_in:3600,user:{id:e.owner}};
  }
  access_token=s.access_token;
  refresh_token=s.refresh_token||'';
  await ownerAuth(access_token);
 }else{
  access_token=typeof rawToken==='string'?rawToken.trim():'';
  refresh_token=typeof rawRefresh==='string'?rawRefresh.trim():'';
  if(!access_token||access_token.length>4000)throw new HttpError(401,'El enlace de recuperación venció. Pide uno nuevo.');
  await ownerAuth(access_token);
 }
 const r=await fetch(`${e.url}/auth/v1/user`,{
  method:'PUT',
  headers:{apikey:e.anon,Authorization:`Bearer ${access_token}`,'Content-Type':'application/json'},
  body:JSON.stringify({password}),
  cache:'no-store'
 });
 if(!r.ok)throw new HttpError(400,'No se pudo actualizar la contraseña. Pide un nuevo enlace.');
 if(refresh_token){
  try{return await tokenRequest('refresh_token',{refresh_token})}catch{}
 }
 return {access_token,refresh_token,expires_in:3600,user:{id:e.owner}};
}

export async function GET(req:NextRequest){
 try{
  const session=await auth(req);
  const [blocks,enquiries,hours,status,enquiry_mode,notifications,push_key]=await Promise.all([
   db<Block[]>('calendar_blocks?order=starts_at.asc&limit=2000'),
   db<Enquiry[]>('enquiries?order=created_at.desc&limit=500'),
   db<Hours[]>('operating_hours?id=eq.1'),
   availability(),
   readEnquiryMode(),
   readNotificationRules(),
   pushPublicKey()
  ]);
  return applySession(NextResponse.json({
   blocks,
   enquiries,
   hours:hours[0]??null,
   status,
   enquiry_mode,
   notifications,
   push_public_key:push_key,
   public_ai_configured:!!process.env.OPENAI_API_KEY
  },{headers:{'Cache-Control':'no-store'}}),session);
 }catch(e){
  return jsonError(e);
 }
}

export async function POST(req:NextRequest){
 const trace=assistantTrace('admin_api');
 try{
  requireOrigin(req);
  if(req.headers.get('content-type')?.startsWith('multipart/form-data')){
   const session=await auth(req);
   return applySession(NextResponse.json(await transcribe(req),{headers:{'Cache-Control':'no-store'}}),session);
  }
  const b=await req.json();
  if(b.action==='login'){
   const s=await tokenRequest('password',{email:clean(b.email,200,true),password:typeof b.password==='string'&&b.password.length<=300?b.password:''});
   return applySession(NextResponse.json({ok:true}),s);
  }
  if(b.action==='requestPasswordReset'){
   return NextResponse.json(await requestPasswordReset(req,b.email),{headers:{'Cache-Control':'no-store'}});
  }
  if(b.action==='completePasswordReset'){
   const s=await completePasswordReset(b.access_token,b.refresh_token,b.password,b.reset_token);
   return applySession(NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}}),s);
  }
  if(b.action==='quickLogin'){
   const email=process.env.PENINSULA_QUICK_EMAIL,password=process.env.PENINSULA_QUICK_PASSWORD;
   if((process.env.NODE_ENV==='production'&&process.env.VERCEL_ENV!=='preview')||process.env.SITE_INDEXABLE==='true'||process.env.PENINSULA_QUICK_LOGIN!=='true'||!email||!password)throw new HttpError(403,'Quick login unavailable');
   const s=await tokenRequest('password',{email,password});
   return applySession(NextResponse.json({ok:true}),s);
  }
  if(b.action==='logout'){
   const session=await auth(req).catch(()=>undefined);
   const token=session?.access_token||req.cookies.get(cookie)?.value;
   if(token){
    const e=env();
    await fetch(`${e.url}/auth/v1/logout?scope=local`,{method:'POST',headers:{apikey:e.anon,Authorization:`Bearer ${token}`}}).catch(()=>{});
   }
   const res=NextResponse.json({ok:true});
   for(const name of [cookie,refreshCookie])res.cookies.set(name,'',{...opts,maxAge:0});
   return res;
  }

  const session=await auth(req);

  if(b.action==='pushSubscribe'){
   const sub=validPushSubscription(b.subscription);
   if(!sub)throw new HttpError(400,'Invalid subscription');
   await db('push_subscriptions?on_conflict=endpoint',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({endpoint:sub.endpoint,p256dh:sub.keys.p256dh,auth:sub.keys.auth,last_seen:new Date().toISOString()})});
   return applySession(NextResponse.json({ok:true}),session);
  }
  if(b.action==='pushUnsubscribe'){
   if(typeof b.endpoint!=='string'||b.endpoint.length>500)throw new HttpError(400,'Invalid subscription');
   await db(`push_subscriptions?endpoint=eq.${encodeURIComponent(b.endpoint)}`,{method:'DELETE',headers:{Prefer:'return=minimal'}});
   return applySession(NextResponse.json({ok:true}),session);
  }
  if(b.action==='pushTest'){
   const sent=await sendPushToAll({
    title:'Península',
    body:b.locale==='en'?'Test alert · your Península notifications are working':'Aviso de prueba · tus notificaciones de Península funcionan',
    tag:'test',
    url:'/admin?tab=hours'
   });
   return applySession(NextResponse.json({ok:true,sent}),session);
  }

  if(['assistantPropose','assistantRevise','assistantConfirm'].includes(b.action))trace('authenticated_action',{action:b.action,locale:b.locale==='en'?'en':'es'});
  if(b.action==='assistantPropose')return applySession(NextResponse.json(await propose(b),{headers:{'Cache-Control':'no-store'}}),session);
  if(b.action==='assistantRevise')return applySession(NextResponse.json(await reviseProposal(b),{headers:{'Cache-Control':'no-store'}}),session);
  if(b.action==='assistantConfirm')return applySession(NextResponse.json(await applyProposal(b.proposal_id),{headers:{'Cache-Control':'no-store'}}),session);

  const uuid=(v:unknown)=>{if(typeof v!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v))throw new HttpError(400,'Invalid ID');return v};
  const write=(path:string,method:string,body?:unknown)=>db(path,{method,headers:{Prefer:'return=minimal'},...(body===undefined?{}:{body:JSON.stringify(body)})});
  const times=()=>{try{const start=toUtc(b.start),end=toUtc(b.end);if(end<=start)throw Error();return {start,end}}catch{throw new HttpError(400,'Revisa las fechas y horas')}};

  if(b.action==='enquiryMode'){
   await writeEnquiryMode(b.mode);
  }else if(b.action==='notifications'){
   const mins=Number(b.default_reminder_minutes);
   if(![30,60,120,1440].includes(mins))throw new HttpError(400,'Invalid reminder');
   const loc=b.notification_locale==='en'?'en':'es';
   const fullBody={
    reminders_enabled:b.reminders_enabled===true,
    default_reminder_minutes:mins,
    whatsapp_alerts:b.whatsapp_alerts===true,
    daily_summary:b.daily_summary===true,
    push_whatsapp_enquiries:b.push_whatsapp_enquiries!==false,
    push_email_enquiries:b.push_email_enquiries!==false,
    notification_locale:loc
   };
   try{
    await db('business_settings?id=eq.1',{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify(fullBody)});
   }catch{
    await db('business_settings?id=eq.1',{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({reminders_enabled:fullBody.reminders_enabled,default_reminder_minutes:mins,whatsapp_alerts:b.whatsapp_alerts===true,daily_summary:fullBody.daily_summary})});
   }
  }else if(b.action==='block'){
   if(!kinds.includes(b.kind))throw new HttpError(400,'Invalid event type');
   const {start,end}=times();
   const shareable=b.kind==='lesson'&&b.shareable===true,open_spots=shareable?Number(b.open_spots):0;
   const group_level=shareable?b.group_level:'beginner';
   if(!Number.isInteger(open_spots)||open_spots<0||open_spots>100||!['first','beginner','intermediate','advanced','any'].includes(group_level))throw new HttpError(400,'Revisa el grupo');
   const payment=String(b.payment_status??'unspecified'),reminder=b.reminder_minutes??null;
   if(!['unspecified','agreed','deposit','paid','outstanding'].includes(payment)||!(reminder===null||[0,30,60,120,1440].includes(reminder)))throw new HttpError(400,'Invalid event preferences');
   const row={private_notes:clean(b.private_notes??'',2000),payment_status:payment,reminder_minutes:reminder,kind:b.kind,title:clean(b.title,120),starts_at:start,ends_at:end,enquiry_id:b.enquiry_id?uuid(b.enquiry_id):null,shareable,open_spots,group_level};
   await write(b.id?`calendar_blocks?id=eq.${uuid(b.id)}`:'calendar_blocks',b.id?'PATCH':'POST',row);
  }else if(b.action==='confirm'){
   const event=b.event?uuid(b.event):null;
   const {start,end}=event?{start:null,end:null}:times();
   const people=Number(b.people||1);
   const kind=b.kind==='rental'?'rental':'lesson';
   if(!Number.isInteger(people)||people<1||people>100)throw new HttpError(400,'Revisa el grupo');
   const baseParams={p_enquiry:uuid(b.id),p_event:event,p_start:start,p_end:end,p_title:clean(b.title,120),p_people:people};
   try{
    await db('rpc/confirm_surf_booking',{method:'POST',body:JSON.stringify({...baseParams,p_kind:kind})});
   }catch{
    await db('rpc/confirm_surf_booking',{method:'POST',body:JSON.stringify(baseParams)});
   }
  }else if(b.action==='deleteBlock'){
   await write(`calendar_blocks?id=eq.${uuid(b.id)}`,'DELETE');
  }else if(b.action==='hours'){
   if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.end)||b.start===b.end||!Array.isArray(b.days)||!b.days.every((d:unknown)=>Number.isInteger(d)&&Number(d)>=0&&Number(d)<=6))throw new HttpError(400,'Invalid operating hours');
   await db('operating_hours?on_conflict=id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({id:1,start_time:b.start,end_time:b.end,days:[...new Set(b.days)],configured:true,slow_weekend:b.slow_weekend===true})});
  }else if(b.action==='state'){
   if(!states.includes(b.state)||b.state==='confirmed')throw new HttpError(400,'Use Confirmar reserva');
   await write(`enquiries?id=eq.${uuid(b.id)}`,'PATCH',{state:b.state});
  }else if(b.action==='deleteEnquiry'){
   await write(`enquiries?id=eq.${uuid(b.id)}`,'DELETE');
  }else{
   throw new HttpError(400,'Unknown action');
  }
  return applySession(NextResponse.json({ok:true}),session);
 }catch(e){
  trace('error',traceError(e));
  return jsonError(e);
 }
}
