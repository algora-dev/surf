'use client';
import React,{useEffect,useState} from 'react';
import {urlB64ToUint8Array} from '../lib/push-subscription';
import {REMINDER_MINUTES_OPTIONS,type NotificationRules} from '../lib/notification-rules';

type Props={
 locale?:'es'|'en';
 busy?:boolean;
 publicKey:string|null;
 rules:NotificationRules;
 action:(payload:object)=>Promise<boolean>;
 demo?:boolean;
};

function ToggleRow({label,hint,checked,disabled,onChange}:{label:string;hint?:string;checked:boolean;disabled?:boolean;onChange:(next:boolean)=>void}){
 return <div className="admin-toggle-row">
  <div className="admin-toggle-copy">
   <strong>{label}</strong>
   {hint&&<small>{hint}</small>}
  </div>
  <button
   type="button"
   role="switch"
   aria-checked={checked}
   aria-label={label}
   disabled={disabled}
   className={`admin-switch ${checked?'on':''}`}
   onClick={()=>onChange(!checked)}
  >
   <span className="admin-switch-thumb"/>
  </button>
 </div>;
}

export default function AdminPush({locale='es',busy=false,publicKey,rules,action,demo=false}:Props){
 const en=locale==='en';
 const [permission,setPermission]=useState<string>('default');
 const [subscribed,setSubscribed]=useState(false);
 const [standalone,setStandalone]=useState(true);
 const [isIos,setIsIos]=useState(false);
 const [working,setWorking]=useState(false);
 const [note,setNote]=useState('');
 const [saved,setSaved]=useState('');
 const [testResult,setTestResult]=useState('');

 const browserSupportsPush=typeof window!=='undefined'&&'serviceWorker' in navigator&&'PushManager' in window&&typeof Notification!=='undefined';
 const pushAvailable=!demo&&!!publicKey&&browserSupportsPush;

 useEffect(()=>{
  if(typeof window==='undefined')return;
  const nav=navigator as Navigator&{standalone?:boolean};
  setStandalone(window.matchMedia('(display-mode: standalone)').matches||!!nav.standalone);
  setIsIos(/iPad|iPhone|iPod/.test(navigator.userAgent));
  if(!pushAvailable)return;
  setPermission(Notification.permission);
  navigator.serviceWorker.ready
   .then(r=>r.pushManager.getSubscription())
   .then(s=>setSubscribed(!!s))
   .catch(()=>{});
 },[pushAvailable]);

 async function toggleDevicePush(next:boolean){
  if(!pushAvailable)return;
  setWorking(true);setNote('');setTestResult('');
  try{
   if(next){
    if(Notification.permission!=='granted'){
     const p=await Notification.requestPermission();
     setPermission(p);
     if(p!=='granted'){
      setNote(en?'Permission blocked. Allow notifications for Península in your phone settings.':'Permiso bloqueado. Activa las notificaciones de Península en los ajustes de tu móvil.');
      return;
     }
    }
    const reg=await navigator.serviceWorker.ready;
    const existing=await reg.pushManager.getSubscription();
    const sub=existing||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlB64ToUint8Array(publicKey as string)});
    if(await action({action:'pushSubscribe',subscription:sub.toJSON()})){
     setSubscribed(true);
     setNote(en?'Península alerts are active on this phone.':'Avisos de Península activos en este móvil.');
    }
   }else{
    const reg=await navigator.serviceWorker.ready;
    const sub=await reg.pushManager.getSubscription();
    if(sub){
     await sub.unsubscribe().catch(()=>{});
     await action({action:'pushUnsubscribe',endpoint:sub.endpoint});
    }
    setSubscribed(false);
    setNote(en?'Push alerts turned off on this phone.':'Avisos desactivados en este móvil.');
   }
  }catch{
   setNote(en?'Could not update alerts. Open the installed Península app and try again.':'No se pudieron actualizar los avisos. Abre la app instalada de Península e inténtalo de nuevo.');
  }finally{
   setWorking(false);
  }
 }

 async function updateRules(patch:Partial<NotificationRules>){
  setWorking(true);setSaved('');
  const next:NotificationRules={
   ...rules,
   ...patch,
   notification_locale:locale
  };
  try{
   if(await action({
    action:'notifications',
    reminders_enabled:next.reminders_enabled,
    default_reminder_minutes:next.default_reminder_minutes,
    daily_summary:next.daily_summary,
    push_whatsapp_enquiries:next.push_whatsapp_enquiries,
    push_email_enquiries:next.push_email_enquiries,
    whatsapp_alerts:next.whatsapp_alerts,
    notification_locale:locale
   })){
    setSaved(en?'Saved':'Guardado');
   }
  }finally{
   setWorking(false);
  }
 }

 async function test(){
  setWorking(true);setTestResult('');
  try{
   const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'pushTest',locale})});
   if(!r.ok)throw Error();
   const j=await r.json() as {sent:number};
   setTestResult(j.sent>0
    ?(en?`Sent to ${j.sent} device${j.sent===1?'':'s'}.`:`Enviado a ${j.sent} dispositivo${j.sent===1?'':'s'}.`)
    :(en?'No devices registered yet. Turn on alerts above first.':'Aún no hay dispositivos registrados. Activa los avisos arriba primero.'));
  }catch{
   setTestResult(en?'Test failed. Sign in again and retry.':'La prueba falló. Inicia sesión de nuevo e inténtalo.');
  }finally{
   setWorking(false);
  }
 }

 const leadLabel=(m:number)=>m===30?'30 min':m===60?(en?'1 hour':'1 hora'):m===120?(en?'2 hours':'2 horas'):(en?'1 day':'1 día');

 return <section className="admin-card" aria-label={en?'Notifications':'Notificaciones'}>
  <div className="admin-row">
   <div>
    <h2>{en?'Península Notifications':'Notificaciones de Península'}</h2>
    <p className="admin-sub">{en?'Choose which app notifications you receive on your phone.':'Elige qué avisos de la app recibes en tu móvil.'}</p>
   </div>
   {saved&&<span className="admin-saved" role="status">{saved} ✓</span>}
  </div>

  {!demo&&isIos&&!standalone&&(
   <p className="demo-note">
    {en
     ?'On iPhone, install the app first (Safari → Share → Add to Home Screen) and open it from your home screen to receive notifications.'
     :'En iPhone, primero instala la app (Safari → Compartir → Añadir a pantalla de inicio) y ábrela desde tu pantalla para recibir avisos.'}
   </p>
  )}

  {pushAvailable?(
   permission==='denied'?(
    <p className="admin-error">
     {en
      ?'Notifications are blocked on this phone. Allow them in your phone settings for Península, then reopen the app.'
      :'Las notificaciones están bloqueadas en este móvil. Permítelas en los ajustes del móvil para Península y vuelve a abrir la app.'}
    </p>
   ):(
    <div className="admin-toggle-group">
     <ToggleRow
      label={en?'App notifications on this phone':'Avisos de la app en este móvil'}
      hint={subscribed
       ?(en?'Active on this phone':'Activos en este móvil')
       :(en?'Tap to enable Península notifications':'Toca para activar los avisos de Península')}
      checked={subscribed}
      disabled={busy||working}
      onChange={v=>void toggleDevicePush(v)}
     />
     {subscribed&&(
      <div className="admin-row">
       <button type="button" className="button light" disabled={busy||working} onClick={()=>void test()}>
        {en?'Send test notification':'Probar notificación'}
       </button>
       {testResult&&<small>{testResult}</small>}
      </div>
     )}
    </div>
   )
  ):demo?(
   <p className="admin-sub">{en?'Demo mode: sliders work locally; phone push activates on the live app.':'Modo demo: los interruptores funcionan aquí; los avisos push se activan en la app real.'}</p>
  ):null}

  {note&&<p className="admin-notice" role="alert">{note}</p>}

  <div className="admin-toggle-group">
   <ToggleRow
    label={en?'New WhatsApp enquiries':'Nuevas consultas por WhatsApp'}
    hint={en?'Notify when a website visitor sends a WhatsApp enquiry':'Avisar cuando llegue una consulta web por WhatsApp'}
    checked={rules.push_whatsapp_enquiries}
    disabled={busy||working}
    onChange={v=>void updateRules({push_whatsapp_enquiries:v})}
   />
   <ToggleRow
    label={en?'New email enquiries':'Nuevas consultas por correo'}
    hint={en?'Notify when a website visitor sends an email enquiry':'Avisar cuando llegue una consulta web por correo'}
    checked={rules.push_email_enquiries}
    disabled={busy||working}
    onChange={v=>void updateRules({push_email_enquiries:v})}
   />
   <ToggleRow
    label={en?'Email alerts':'Avisos por correo'}
    hint={en?'Also email you when a WhatsApp enquiry is prepared':'Enviarte también un correo cuando se prepare una consulta por WhatsApp'}
    checked={rules.whatsapp_alerts}
    disabled={busy||working}
    onChange={v=>void updateRules({whatsapp_alerts:v})}
   />
   <ToggleRow
    label={en?'Class & rental reminders':'Recordatorios de clases y alquileres'}
    hint={en?'Remind you before each scheduled class or board rental':'Avisarte antes de cada clase o alquiler en tu agenda'}
    checked={rules.reminders_enabled}
    disabled={busy||working}
    onChange={v=>void updateRules({reminders_enabled:v})}
   />

   {rules.reminders_enabled&&(
    <div className="admin-reminder-lead">
     <span className="admin-lead-label">{en?'Remind me before the event:':'Avisarme antes del evento:'}</span>
     <div className="admin-pill-group" role="group" aria-label={en?'Reminder timing':'Tiempo de recordatorio'}>
      {REMINDER_MINUTES_OPTIONS.map(m=>(
       <button
        key={m}
        type="button"
        disabled={busy||working}
        aria-pressed={rules.default_reminder_minutes===m}
        className={`admin-pill ${rules.default_reminder_minutes===m?'selected':''}`}
        onClick={()=>void updateRules({default_reminder_minutes:m})}
       >
        {leadLabel(m)}
       </button>
      ))}
     </div>
    </div>
   )}

   <ToggleRow
    label={en?'Morning schedule summary':'Resumen de agenda por la mañana'}
    hint={en?'A daily morning notification with how many events you have today':'Un aviso cada mañana con los eventos que tienes hoy'}
    checked={rules.daily_summary}
    disabled={busy||working}
    onChange={v=>void updateRules({daily_summary:v})}
   />
  </div>
 </section>;
}
