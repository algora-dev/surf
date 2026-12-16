'use client';
import React,{useEffect,useState} from 'react';
import {urlB64ToUint8Array} from '../lib/push-subscription';
export default function AdminPush({locale='es',busy=false,publicKey,action,demo=false}:{locale?:'es'|'en';busy?:boolean;publicKey:string|null;action:(payload:object)=>Promise<boolean>;demo?:boolean}){
 const [permission,setPermission]=useState<string>('default');
 const [subscribed,setSubscribed]=useState(false);
 const [working,setWorking]=useState(false);
 const [note,setNote]=useState('');
 const [testResult,setTestResult]=useState('');
 const supported=!demo&&!!publicKey&&typeof window!=='undefined'&&'serviceWorker' in navigator&&'PushManager' in window&&typeof Notification!=='undefined';
 useEffect(()=>{
  if(!publicKey||demo||!('serviceWorker' in navigator)||!('PushManager' in window)||typeof Notification==='undefined')return;
  setPermission(Notification.permission);
  navigator.serviceWorker.ready.then(r=>r.pushManager.getSubscription()).then(s=>setSubscribed(!!s)).catch(()=>{});
 },[publicKey,demo]);
 if(!supported)return null;
 async function activate(){
  setWorking(true);setNote('');
  try{
   if(Notification.permission!=='granted'){const p=await Notification.requestPermission();setPermission(p);if(p!=='granted'){setNote(locale==='en'?'Permission denied. Allow notifications for this app in your phone settings.':'Permiso denegado. Activa las notificaciones de esta app en los ajustes del móvil.');return}}
   const reg=await navigator.serviceWorker.ready;
   const existing=await reg.pushManager.getSubscription();
   const sub=existing||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlB64ToUint8Array(publicKey as string)});
   if(await action({action:'pushSubscribe',subscription:sub.toJSON()})){setSubscribed(true);setNote(locale==='en'?'Push alerts active on this device.':'Avisos push activos en este dispositivo.')}
  }catch{setNote(locale==='en'?'Could not activate alerts. Open the installed app and try again.':'No se pudieron activar los avisos. Abre la app instalada e inténtalo de nuevo.')}
  finally{setWorking(false)}}
 async function deactivate(){
  setWorking(true);setNote('');
  try{
   const reg=await navigator.serviceWorker.ready;
   const sub=await reg.pushManager.getSubscription();
   if(sub){await sub.unsubscribe().catch(()=>{});await action({action:'pushUnsubscribe',endpoint:sub.endpoint})}
   setSubscribed(false);setNote(locale==='en'?'Push alerts turned off on this device.':'Avisos push desactivados en este dispositivo.');
  }catch{setNote(locale==='en'?'Could not update alerts.':'No se pudieron actualizar los avisos.')}
  finally{setWorking(false)}}
 async function test(){
  setWorking(true);setTestResult('');
  try{
   const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'pushTest',locale})});
   if(!r.ok)throw Error();
   const j=await r.json() as {sent:number};
   setTestResult(j.sent>0?(locale==='en'?`Sent to ${j.sent} device${j.sent===1?'':'s'}.`:`Enviado a ${j.sent} dispositivo${j.sent===1?'':'s'}.`):(locale==='en'?'No devices registered yet.':'Aún no hay dispositivos registrados.'));
  }catch{setTestResult(locale==='en'?'Test failed. Sign in again and retry.':'La prueba falló. Inicia sesión de nuevo e inténtalo.')}
  finally{setWorking(false)}}
 return <div>
  <h3>{locale==='en'?'Push alerts on this phone':'Avisos push en este móvil'}</h3>
  {subscribed?<>
   <p>{locale==='en'?'Active: you get a notification every time a customer sends an enquiry.':'Activos: recibes una notificación cada vez que un cliente envía una consulta.'}</p>
   <div className="admin-row">
    <button type="button" className="button light" disabled={busy||working} onClick={()=>void test()}>{locale==='en'?'Send test alert':'Probar aviso'}</button>
    <button type="button" className="button light" disabled={busy||working} onClick={()=>void deactivate()}>{locale==='en'?'Turn off':'Desactivar'}</button>
   </div>
   {testResult&&<p>{testResult}</p>}
  </>
  :permission==='denied'?<p>{locale==='en'?'Notifications are blocked for this app. Allow them in your phone settings (browser notification settings for this site), then reopen the app.':'Las notificaciones están bloqueadas para esta app. Permítelas en los ajustes de notificaciones del navegador para este sitio y vuelve a abrir la app.'}</p>
  :<>
   <p>{locale==='en'?'Get a notification on your phone each time a customer sends an enquiry. Works in the installed app.':'Recibe una notificación en tu móvil cada vez que un cliente envía una consulta. Funciona en la app instalada.'}</p>
   <button type="button" className="button" disabled={busy||working} onClick={()=>void activate()}>{locale==='en'?'Turn on push alerts':'Activar avisos'}</button>
  </>}
  {note&&<p role="alert">{note}</p>}
 </div>
}
