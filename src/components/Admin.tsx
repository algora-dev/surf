'use client';
import {adminText,type AdminLocale} from '../lib/admin-language';
import React,{useEffect,useRef,useState} from 'react';
import {localParts,localInput,toUtc,type Block,type Hours,type Enquiry,type Status,type Kind} from '../lib/booking';
import {enquiryCopy} from '../lib/enquiry-copy';
import {addMinutes,defaultMinutes} from '../lib/admin-assistant';
import {defaultNotificationRules,isRemindableKind} from '../lib/notification-rules';
import {suggestBookingFromEnquiry} from '../lib/enquiry-booking';
import AdminInstall from './AdminInstall';
import AdminPush from './AdminPush';
import CalendarAssistant from './CalendarAssistant';
import EnquiryModeSetting from './EnquiryModeSetting';
import {loadDemo,saveDemo,sampleData,emptyDemo,demoAction,type AdminData} from '../lib/admin-demo';

const labels:Record<Status,string>={
 available:'Disponible',
 lesson:'Clase de surf',
 rental:'Alquiler de tabla',
 rest:'Descanso',
 travel:'Viaje',
 off:'No disponible',
 busy:'Ocupado',
 weekend:'Fin de semana · respuesta lenta',
 unknown:'Horario sin configurar'
};
const stateLabels={new:'Nueva',replied:'Respondida',confirmed:'Confirmada',closed:'Cerrada'};
const dayNames=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const kinds:Kind[]=['lesson','rental','busy','off','travel','rest','available'];

type Data=AdminData;
type Tab='calendar'|'inbox'|'hours';
type Draft={
 id?:string;
 kind:Kind;
 start:string;
 end:string;
 title:string;
 enquiry_id:string|null;
 shareable:boolean;
 group_level:string;
 open_spots:number;
 private_notes:string;
 payment_status:string;
 reminder_minutes:number|null;
};
type MultiDayDraft={
 from:string;
 to:string;
 kind:'off'|'travel';
 title:string;
};
type RecoveryTokens={access_token?:string;refresh_token?:string;reset_token?:string};

function dayShift(date:string,days:number){
 const d=new Date(date+'T12:00:00Z');
 d.setUTCDate(d.getUTCDate()+days);
 return d.toISOString().slice(0,10);
}
function daysBetweenInclusive(from:string,to:string){
 const diff=Math.round((Date.parse(to+'T12:00:00Z')-Date.parse(from+'T12:00:00Z'))/86400000)+1;
 return Number.isFinite(diff)?diff:0;
}
function newDraft(date=localParts(new Date()).date,kind:Kind='lesson'):Draft{
 return {
  kind,
  start:date+'T09:00',
  end:date+'T11:00',
  title:'',
  enquiry_id:null,
  shareable:false,
  group_level:'beginner',
  open_spots:0,
  private_notes:'',
  payment_status:'unspecified',
  reminder_minutes:null
 };
}

export default function Admin({demo=false,quick=false}:{demo?:boolean;quick?:boolean}){
 const [data,setData]=useState<Data|null>(null);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [day,setDay]=useState(()=>localParts(new Date()).date);
 const [draft,setDraft]=useState<Draft|null>(null);
 const [multiDay,setMultiDay]=useState<MultiDayDraft|null>(null);
 const [tab,setTab]=useState<Tab>('calendar');
 const [showClosed,setShowClosed]=useState(false);
 const [booking,setBooking]=useState<Enquiry|null>(null);
 const [bookingDraft,setBookingDraft]=useState<Draft>(()=>newDraft());
 const [join,setJoin]=useState('');
 const [people,setPeople]=useState(1);
 const [weekView,setWeekView]=useState(false);
 const [locale,setLocale]=useState<AdminLocale>('es');
 const [resetVersion,setResetVersion]=useState(0);

 // Login & self-service password reset state
 const [showPassword,setShowPassword]=useState(false);
 const [forgotOpen,setForgotOpen]=useState(false);
 const [forgotEmail,setForgotEmail]=useState('');
 const [forgotSent,setForgotSent]=useState(false);
 const [recovery,setRecovery]=useState<RecoveryTokens|null>(null);
 const [newPass,setNewPass]=useState('');
 const [confirmPass,setConfirmPass]=useState('');

 const en=locale==='en';
 const t=(text:string)=>adminText(locale,text);
 const label=(status:Status)=>t(labels[status]);
 const daysLocalized=dayNames.map(t);
 const dateFormat=(s:string)=>new Intl.DateTimeFormat(en?'en-GB':'es-DO',{timeZone:'America/Santo_Domingo',dateStyle:'medium',timeStyle:'short'}).format(new Date(s));
 const dayFormat=(s:string)=>new Intl.DateTimeFormat(en?'en-GB':'es-DO',{dateStyle:'full',timeZone:'UTC'}).format(new Date(s+'T12:00Z'));
 const shortDayFormat=(s:string)=>new Intl.DateTimeFormat(en?'en-GB':'es-DO',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(s+'T12:00Z'));

 const demoLogged=useRef(false);

 function applyUrlTarget(rawUrl:string){
  try{
   const u=new URL(rawUrl,window.location.origin);
   const qTab=u.searchParams.get('tab');
   if(qTab==='inbox'||qTab==='calendar'||qTab==='hours')setTab(qTab);
   const qDate=u.searchParams.get('date');
   if(qDate&&/^\d{4}-\d{2}-\d{2}$/.test(qDate))setDay(qDate);
  }catch{}
 }

 useEffect(()=>{
  try{if(localStorage.getItem('peninsula.admin.locale')==='en')setLocale('en')}catch{}
  applyUrlTarget(window.location.href);
  // Detect Supabase password recovery redirect hash: #access_token=...&refresh_token=...&type=recovery
  try{
   const hash=window.location.hash.replace(/^#/,'');
   if(hash){
    const params=new URLSearchParams(hash);
    if(params.get('type')==='recovery'&&params.get('access_token')){
     setRecovery({access_token:params.get('access_token')!,refresh_token:params.get('refresh_token')||''});
     window.history.replaceState(null,'',window.location.pathname+window.location.search);
    }
   }
  }catch{}
  // Email reset link: /admin?reset=<recovery token> (delivered by our own reset email)
  try{
   const q=new URLSearchParams(window.location.search);
   const reset=q.get('reset');
   if(reset&&/^[a-f0-9]{16,200}$/i.test(reset)){
    setRecovery({reset_token:reset});
    window.history.replaceState(null,'',window.location.pathname);
   }
  }catch{}
 },[]);

 function changeLanguage(l:AdminLocale){
  setLocale(l);
  setError('');
  try{localStorage.setItem('peninsula.admin.locale',l)}catch{}
 }

 const switcher=<div className="admin-language" aria-label="Language / Idioma">
  <button type="button" className={'button '+(locale==='en'?'':'light')} onClick={()=>changeLanguage('en')} aria-pressed={locale==='en'}>English</button>
  <button type="button" className={'button '+(locale==='es'?'':'light')} onClick={()=>changeLanguage('es')} aria-pressed={locale==='es'}>Español</button>
 </div>;

 async function refresh(){
  if(demo){
   try{demoLogged.current=sessionStorage.getItem('peninsula.demo.login')==='yes'||demoLogged.current}catch{}
   if(demoLogged.current)setData(loadDemo());else setData(null);
   return;
  }
  const r=await fetch('/api/admin',{cache:'no-store'});
  if(r.status===401||r.status===403){setData(null);return}
  if(!r.ok)throw Error(t("No se pudo conectar. Inténtalo de nuevo."));
  setData(await r.json());
 }

 useEffect(()=>{
  refresh().catch(e=>setError(e.message)).finally(()=>setLoading(false));
  const onFocus=()=>{void refresh().catch(()=>{})};
  const onSwMessage=(event:MessageEvent)=>{
   if(event.data&&event.data.type==='PENINSULA_NAVIGATE'&&typeof event.data.url==='string'){
    applyUrlTarget(event.data.url);
    void refresh().catch(()=>{});
   }
  };
  window.addEventListener('focus',onFocus);
  if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',onSwMessage);
  return ()=>{
   window.removeEventListener('focus',onFocus);
   if('serviceWorker' in navigator)navigator.serviceWorker.removeEventListener('message',onSwMessage);
  };
 },[]);

 async function action(payload:object){
  setBusy(true);setError('');setNotice('');
  try{
   if(demo){
    const p=payload as Record<string,any>;
    if(p.action==='login'){demoLogged.current=true;try{sessionStorage.setItem('peninsula.demo.login','yes')}catch{}setData(loadDemo());}
    else if(p.action==='logout'){demoLogged.current=false;try{sessionStorage.removeItem('peninsula.demo.login')}catch{}setData(null);}
    else if(p.action==='resetDemo'||p.action==='emptyDemo'){
     setData(saveDemo(p.action==='emptyDemo'?emptyDemo():sampleData()));
     setDraft(null);setMultiDay(null);setBooking(null);setJoin('');setPeople(1);
     setDay(localParts(new Date()).date);setWeekView(false);setShowClosed(false);
     setResetVersion(x=>x+1);setTab('calendar');
    }
    else if(data){setData(demoAction(data,p));}
    return true;
   }
   const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
   if(!r.ok){
    const j=await r.json().catch(()=>({})) as {error?:string};
    if(r.status===401&&(payload as {action?:string}).action!=='login'&&(payload as {action?:string}).action!=='completePasswordReset'){
     setData(null);
    }
    throw Error(j.error||t("No se pudo guardar. Revisa los datos e inténtalo de nuevo."));
   }
   await refresh();
   return true;
  }catch(e){
   setError(e instanceof Error?e.message:'Error');
   return false;
  }finally{
   setBusy(false);
  }
 }

 async function handleRequestReset(e:React.FormEvent){
  e.preventDefault();
  setBusy(true);setError('');setForgotSent(false);
  try{
   const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'requestPasswordReset',email:forgotEmail})});
   const j=await r.json().catch(()=>({})) as {error?:string};
   if(!r.ok)throw Error(j.error||(en?'Could not send reset email. Try again.':'No se pudo enviar el correo. Inténtalo de nuevo.'));
   setForgotSent(true);
  }catch(err){
   setError(err instanceof Error?err.message:'Error');
  }finally{
   setBusy(false);
  }
 }

 async function handleCompleteReset(e:React.FormEvent){
  e.preventDefault();
  if(!recovery)return;
  if(newPass.length<8){
   setError(en?'Use at least 8 characters for your new password.':'Usa al menos 8 caracteres para tu nueva contraseña.');
   return;
  }
  if(newPass!==confirmPass){
   setError(en?'Passwords do not match.':'Las contraseñas no coinciden.');
   return;
  }
  if(await action({action:'completePasswordReset',access_token:recovery.access_token,refresh_token:recovery.refresh_token,reset_token:recovery.reset_token,password:newPass})){
   setRecovery(null);
   setNewPass('');
   setConfirmPass('');
   setNotice(en?'Password updated. You are now signed in.':'Contraseña actualizada. Ya estás dentro.');
  }
 }

 const title=<div className="admin-heading">
  <img src="/brand/logos/simplified-slate.png" alt="Península"/>
  <div>
   <h1>{tab==='calendar'?t("Mi agenda"):tab==='inbox'?t("Mensajes"):t("Ajustes")}</h1>
   <p>{t("Playa Bonita · Hora dominicana")}</p>
  </div>
 </div>;

 if(loading)return <main lang={locale} className="admin-shell">{switcher}{title}<p>{t("Cargando…")}</p></main>;

 // Password recovery completion screen (after clicking email reset link)
 if(recovery){
  return <main lang={locale} className="admin-shell admin-login">
   {switcher}{title}
   <section className="admin-panel">
    <h2>{en?'Create a new password':'Crea una nueva contraseña'}</h2>
    <p className="admin-sub">{en?'Choose a new password (at least 8 characters) to sign back in.':'Elige una contraseña nueva (mínimo 8 caracteres) para entrar.'}</p>
    <form className="admin-form" onSubmit={e=>void handleCompleteReset(e)}>
     <label>
      {en?'New password':'Nueva contraseña'}
      <div className="admin-password-wrap">
       <input type={showPassword?'text':'password'} autoComplete="new-password" minLength={8} maxLength={300} required value={newPass} onChange={e=>setNewPass(e.target.value)}/>
       <button type="button" className="button light admin-password-toggle" onClick={()=>setShowPassword(v=>!v)}>
        {showPassword?(en?'Hide':'Ocultar'):(en?'Show':'Ver')}
       </button>
      </div>
     </label>
     <label>
      {en?'Repeat new password':'Repite la contraseña'}
      <input type={showPassword?'text':'password'} autoComplete="new-password" minLength={8} maxLength={300} required value={confirmPass} onChange={e=>setConfirmPass(e.target.value)}/>
     </label>
     <button className="button" disabled={busy}>{en?'Save new password':'Guardar nueva contraseña'}</button>
     <button type="button" className="button light" disabled={busy} onClick={()=>{setRecovery(null);setError('')}}>{t("Cancelar")}</button>
     {error&&<p className="admin-error" role="alert">{t(error)}</p>}
    </form>
   </section>
  </main>;
 }

 // Login screen
 if(!data){
  return <main lang={locale} className="admin-shell admin-login">
   {switcher}{title}
   <section className="admin-panel">
    <h2>{t("Acceso de Cristian")}</h2>
    {demo?(
     <>
      <p className="demo-note">{t("Modo demo · datos ficticios guardados solo en este navegador. Sin conexión a Supabase.")}</p>
      <button className="button" disabled={busy} onClick={()=>void action({action:'login'})}>{t("Entrar (demo)")}</button>
     </>
    ):forgotOpen?(
     <form className="admin-form" onSubmit={e=>void handleRequestReset(e)}>
      <p className="admin-sub">{en?'Enter your login email and we will send you a link to reset your password.':'Escribe tu correo de acceso y te enviaremos un enlace para cambiar tu contraseña.'}</p>
      <label>
       {t("Correo electrónico")}
       <input type="email" name="resetEmail" autoComplete="username" required value={forgotEmail} onChange={e=>setForgotEmail(e.target.value)}/>
      </label>
      <button className="button" disabled={busy}>{en?'Send reset link':'Enviar enlace al correo'}</button>
      <button type="button" className="button light" disabled={busy} onClick={()=>{setForgotOpen(false);setForgotSent(false);setError('')}}>{en?'Back to login':'Volver a iniciar sesión'}</button>
      {forgotSent&&<p className="admin-notice" role="status">{en?'If that email matches your account, a reset link has been sent. Check your inbox (and spam folder).':'Si ese correo coincide con tu cuenta, te enviamos un enlace. Revisa tu bandeja de entrada (y correo no deseado).'}</p>}
      {error&&<p className="admin-error" role="alert">{t(error)}</p>}
     </form>
    ):(
     <>
      {quick&&<button className="button" disabled={busy} onClick={()=>void action({action:'quickLogin'})}>{t("Entrar")}</button>}
      <form className="admin-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void action({action:'login',email:f.get('email'),password:f.get('password')})}}>
       <label>
        {t("Correo electrónico")}
        <input type="email" name="email" autoComplete="username" required onChange={e=>setForgotEmail(e.target.value)}/>
       </label>
       <label>
        {t("Contraseña")}
        <div className="admin-password-wrap">
         <input type={showPassword?'text':'password'} name="password" autoComplete="current-password" required/>
         <button type="button" className="button light admin-password-toggle" onClick={()=>setShowPassword(v=>!v)}>
          {showPassword?(en?'Hide':'Ocultar'):(en?'Show':'Ver')}
         </button>
        </div>
       </label>
       <button className="button" disabled={busy}>{t("Entrar")}</button>
       <button type="button" className="text-link admin-forgot-link" onClick={()=>{setForgotOpen(true);setForgotSent(false);setError('')}}>
        {en?'Forgot your password?':'¿Olvidaste tu contraseña?'}
       </button>
       {error&&<p className="admin-error" role="alert">{t(error)}</p>}
      </form>
     </>
    )}
   </section>
  </main>;
 }

 const week=dayShift(day,-((new Date(day+'T12:00Z').getUTCDay()+6)%7));
 const days=Array.from({length:7},(_,i)=>dayShift(week,i));
 const notificationRules={...defaultNotificationRules,...(data.notifications||{})};
 const newCount=data.enquiries.filter(e=>e.state==='new').length;

 function eventsFor(d:string){
  return data!.blocks.filter(b=>Date.parse(b.starts_at)<Date.parse(toUtc(dayShift(d,1)+'T00:00'))&&Date.parse(b.ends_at)>Date.parse(toUtc(d+'T00:00')));
 }
 function editBlock(b:Block){
  setMultiDay(null);
  setDraft({
   id:b.id,
   kind:b.kind,
   start:localInput(b.starts_at),
   end:localInput(b.ends_at),
   title:b.title,
   enquiry_id:b.enquiry_id,
   shareable:b.shareable??false,
   group_level:b.group_level||'beginner',
   open_spots:b.open_spots||0,
   private_notes:b.private_notes||'',
   payment_status:b.payment_status||'unspecified',
   reminder_minutes:b.reminder_minutes??null
  });
 }
 function timeCheck(startStr:string,endStr:string,ignoreId?:string){
  try{
   const start=toUtc(startStr),end=toUtc(endStr);
   if(end<=start)throw Error();
   return !data!.blocks.some(b=>b.id!==ignoreId&&Date.parse(b.starts_at)<Date.parse(end)&&Date.parse(b.ends_at)>Date.parse(start))||window.confirm(t("Se superpone con otro evento. ¿Guardar de todos modos?"));
  }catch{
   setError(t("Revisa las fechas y horas."));
   return false;
  }
 }
 function formatEventTime(b:Block){
  const s=localInput(b.starts_at),e=localInput(b.ends_at);
  const sDate=s.slice(0,10),eDate=e.slice(0,10),sTime=s.slice(11),eTime=e.slice(11);
  if(sTime==='00:00'&&eTime==='00:00'&&eDate>sDate){
   const lastDay=dayShift(eDate,-1);
   if(lastDay===sDate)return en?'All day':'Todo el día';
   return `${shortDayFormat(sDate)} – ${shortDayFormat(lastDay)}`;
  }
  if(sDate!==eDate)return `${shortDayFormat(sDate)} ${sTime} – ${shortDayFormat(eDate)} ${eTime}`;
  return `${sTime} – ${eTime}`;
 }

 async function quickBookEnquiry(q:Enquiry){
  const s=suggestBookingFromEnquiry(q,locale,day);
  if(!timeCheck(s.start,s.end))return;
  if(await action({
   action:'confirm',
   id:q.id,
   event:'',
   people:s.people,
   kind:s.kind,
   start:s.start,
   end:s.end,
   title:s.title
  })){
   setBooking(null);
   setDay(s.date);
   setTab('calendar');
   setNotice(en?`Booked in calendar: ${s.title} (${s.summaryLabel})`:`Agendado en tu calendario: ${s.title} (${s.summaryLabel})`);
  }
 }

 async function saveMultiDay(e:React.FormEvent){
  e.preventDefault();
  if(!multiDay)return;
  const count=daysBetweenInclusive(multiDay.from,multiDay.to);
  if(count<1||count>180){
   setError(en?'Check the start and end dates.':'Revisa las fechas de inicio y fin.');
   return;
  }
  const start=`${multiDay.from}T00:00`;
  const end=`${dayShift(multiDay.to,1)}T00:00`;
  if(!timeCheck(start,end))return;
  if(await action({
   action:'block',
   kind:multiDay.kind,
   start,
   end,
   title:multiDay.title.trim()||(multiDay.kind==='travel'?t('Viaje'):(en?'Days off':'Días libres')),
   enquiry_id:null,
   shareable:false,
   group_level:'beginner',
   open_spots:0,
   private_notes:'',
   payment_status:'unspecified',
   reminder_minutes:null
  })){
   setDay(multiDay.from);
   setMultiDay(null);
   setNotice(en?`Blocked ${count} day${count===1?'':'s'} on your calendar.`:`Bloqueaste ${count} día${count===1?'':'s'} en tu agenda.`);
  }
 }

 const channelBadge=(q:Enquiry)=>{
  if(q.channel==='whatsapp')return <span className="channel-badge whatsapp">WhatsApp</span>;
  if(q.channel==='email')return <span className="channel-badge email">{en?'Email':'Correo'}</span>;
  return <span className="channel-badge web">{en?'Website':'Web'}</span>;
 };

 return <main lang={locale} className="admin-shell admin-simple">
  {switcher}{title}
  <AdminInstall locale={locale}/>
  {demo&&<p className="demo-note">{t("Modo demo · no uses datos de clientes reales.")}</p>}
  <div className="admin-top">
   <span className={`event-tag ${data.status}`}>{label(data.status)}</span>
   <button className="button light" disabled={busy} onClick={()=>void refresh().catch(()=>setError(t("No se pudo actualizar.")))}>{t("Actualizar")}</button>
  </div>
  <nav className="admin-tabs" aria-label={t("Panel")}>
   {([['calendar',t("Agenda")],['inbox',`${t("Mensajes")} (${newCount})`],['hours',t("Ajustes")]] as const).map(([v,l])=>(
    <button key={v} className={`button ${tab===v?'':'light'}`} aria-current={tab===v?'page':undefined} onClick={()=>{setTab(v);setDraft(null);setMultiDay(null);setBooking(null);setNotice('')}}>{l}</button>
   ))}
  </nav>
  {notice&&<p className="admin-notice" role="status">{notice}</p>}
  {error&&<p className="admin-error" role="alert">{t(error)}</p>}

  <CalendarAssistant
   key={locale+resetVersion}
   locale={locale}
   demo={demo}
   data={data}
   onDemo={setData}
   onUnauthorized={()=>setData(null)}
   onSaved={async date=>{if(!demo)await refresh();if(date){setDay(date);setTab('calendar')}}}
  />

  {tab==='calendar'&&(
   <section className="admin-panel">
    <div className="admin-row">
     <h2>{t("Agenda")}</h2>
     <button className="button light" onClick={()=>setWeekView(!weekView)}>{weekView?t("Día"):t("Semana")}</button>
    </div>
    <div className="admin-row">
     <button className="button light" aria-label={t("Semana anterior")} onClick={()=>setDay(dayShift(day,-7))}>←</button>
     <button className="button light" onClick={()=>setDay(localParts(new Date()).date)}>{t("Hoy")}</button>
     <button className="button light" aria-label={t("Semana siguiente")} onClick={()=>setDay(dayShift(day,7))}>→</button>
    </div>
    <div className="admin-day-picker">
     {days.map(d=>(
      <button key={d} className={d===day?'selected':''} onClick={()=>{setDay(d);setDraft(null);setMultiDay(null)}}>
       <small>{daysLocalized[new Date(d+'T12:00Z').getUTCDay()]}</small>
       <strong>{d.slice(8)}</strong>
       {eventsFor(d).length>0&&<span>•</span>}
      </button>
     ))}
    </div>
    <label>
     {t("Ir a fecha")+" "}
     <input type="date" value={day} onChange={e=>{if(e.target.value)setDay(e.target.value)}}/>
    </label>
    <h3>{dayFormat(day)}</h3>
    {(weekView?days:[day]).map(d=>(
     <div className="admin-event-list" key={d}>
      {weekView&&<strong>{dayFormat(d)}</strong>}
      {eventsFor(d).map(b=>(
       <button key={b.id} className={`event-tag ${b.kind}`} onClick={()=>editBlock(b)}>
        <strong>{formatEventTime(b)} · {label(b.kind)}</strong>
        <span>{demo?t(b.title):b.title}</span>
        {b.private_notes&&<small>{en?'Private notes · tap to view':'Notas privadas · toca para ver'}</small>}
        {b.shareable&&<small>{t("Grupo abierto ·")+" "}{b.open_spots}{" "+t("plazas")}</small>}
       </button>
      ))}
      {!eventsFor(d).length&&<p>{t("Sin eventos")}</p>}
     </div>
    ))}

    <div className="admin-row admin-calendar-actions">
     <button className="button" onClick={()=>{setMultiDay(null);setDraft(newDraft(day))}}>{t("+ Añadir evento")}</button>
     <button className="button light" onClick={()=>{setDraft(null);setMultiDay({from:day,to:dayShift(day,2),kind:'off',title:''})}}>
      {en?'Block multiple days':'Bloquear varios días'}
     </button>
    </div>

    {multiDay&&(
     <form className="admin-form admin-editor" onSubmit={e=>void saveMultiDay(e)}>
      <h3>{en?'Block multiple days':'Bloquear varios días'}</h3>
      <p className="admin-sub">{en?'Pick the first and last day you are away. Both days are fully blocked.':'Elige el primer y último día libre. Ambos días quedan bloqueados completos.'}</p>
      <div className="admin-kind-grid">
       {(['off','travel'] as const).map(k=>(
        <button type="button" key={k} className={`event-tag ${k} ${multiDay.kind===k?'selected':''}`} onClick={()=>setMultiDay({...multiDay,kind:k})}>
         {k==='off'?(en?'Unavailable / Holiday':'No disponible / Vacaciones'):t('Viaje')}
        </button>
       ))}
      </div>
      <div className="form-pair">
       <label>
        {en?'From date':'Desde el día'}
        <input type="date" required value={multiDay.from} onChange={e=>{const nextFrom=e.target.value;setMultiDay({...multiDay,from:nextFrom,to:multiDay.to<nextFrom?nextFrom:multiDay.to})}}/>
       </label>
       <label>
        {en?'To date (inclusive)':'Hasta el día (incluido)'}
        <input type="date" required min={multiDay.from} value={multiDay.to} onChange={e=>setMultiDay({...multiDay,to:e.target.value})}/>
       </label>
      </div>
      {daysBetweenInclusive(multiDay.from,multiDay.to)>0&&(
       <p className="admin-sub">
        <strong>{daysBetweenInclusive(multiDay.from,multiDay.to)} {daysBetweenInclusive(multiDay.from,multiDay.to)===1?(en?'full day':'día completo'):(en?'full days':'días completos')}</strong> ({shortDayFormat(multiDay.from)} – {shortDayFormat(multiDay.to)})
       </p>
      )}
      <label>
       {en?'Short note (optional)':'Nota breve (opcional)'}
       <input maxLength={120} placeholder={en?'e.g. Family trip':'Ej. Vacaciones'} value={multiDay.title} onChange={e=>setMultiDay({...multiDay,title:e.target.value})}/>
      </label>
      <button className="button" disabled={busy}>{en?'Block these days':'Bloquear estos días'}</button>
      <button type="button" className="button light" onClick={()=>setMultiDay(null)}>{t("Cancelar")}</button>
     </form>
    )}

    {draft&&(
     <form className="admin-form admin-editor" onSubmit={async e=>{e.preventDefault();if(timeCheck(draft.start,draft.end,draft.id)&&await action({action:'block',...draft})){setDay(draft.start.slice(0,10));setDraft(null)}}}>
      <h3>{draft.id?t("Editar evento"):t("Nuevo evento")}</h3>
      <div className="admin-kind-grid">
       {kinds.map(k=>(
        <button type="button" key={k} className={`event-tag ${k} ${draft.kind===k?'selected':''}`} onClick={()=>{try{setDraft({...draft,kind:k,...(!draft.id?{end:addMinutes(draft.start,defaultMinutes[k])}:{})})}catch{setDraft({...draft,kind:k})}}}>
         {label(k)}
        </button>
       ))}
      </div>
      <div className="form-pair">
       <label>{t("Inicio")}<input type="datetime-local" required value={draft.start} onChange={e=>setDraft({...draft,start:e.target.value})}/></label>
       <label>{t("Fin")}<input type="datetime-local" required value={draft.end} onChange={e=>setDraft({...draft,end:e.target.value})}/></label>
      </div>
      <div className="quick-replies">
       {[30,60,120,180,240].map(m=>(
        <button type="button" key={m} className="button light" onClick={()=>{try{setDraft({...draft,end:addMinutes(draft.start,m)})}catch{setError(t('Revisa las fechas y horas.'))}}}>
         {m===30?'30 min':m/60+'h'}
        </button>
       ))}
      </div>
      <label>{en?'Short label (optional)':'Etiqueta breve (opcional)'}<input value={draft.title} maxLength={120} onChange={e=>setDraft({...draft,title:e.target.value})}/></label>
      {draft.kind==='lesson'&&(
       <>
        <label className="admin-check">
         <input type="checkbox" checked={draft.shareable} onChange={e=>setDraft({...draft,shareable:e.target.checked})}/>
         {" "+t("Ofrecer este grupo a más surfistas")}
        </label>
        {draft.shareable&&(
         <div className="form-pair">
          <label>{t("Plazas adicionales")}<input type="number" min="0" max="100" value={draft.open_spots} onChange={e=>setDraft({...draft,open_spots:Number(e.target.value)})}/></label>
          <label>{t("Nivel")}<select value={draft.group_level} onChange={e=>setDraft({...draft,group_level:e.target.value})}>
           {[['first',t("Primera vez")],['beginner',t("Principiante")],['intermediate',t("Intermedio")],['advanced',t("Avanzado")],['any',t("Cualquier nivel")]].map(([v,l])=><option key={v} value={v}>{t(l)}</option>)}
          </select></label>
         </div>
        )}
       </>
      )}
      {draft.id&&data.enquiries.some(q=>q.calendar_id===draft.id||q.id===draft.enquiry_id)&&(
       <details className="admin-extra">
        <summary>{en?'Linked enquiries':'Consultas vinculadas'}</summary>
        {data.enquiries.filter(q=>q.calendar_id===draft.id||q.id===draft.enquiry_id).map(q=>(
         <div key={q.id}><strong>{q.name||enquiryCopy[locale].services[q.service]}</strong><pre className="concierge-preview">{q.message||q.notes}</pre></div>
        ))}
       </details>
      )}
      <details className="admin-extra" open={draft.private_notes?true:undefined}>
       <summary>{en?'Notes, payment & reminder':'Notas, pago y recordatorio'}</summary>
       <label>{en?'Private notes':'Notas privadas'}<textarea rows={4} maxLength={2000} value={draft.private_notes} onChange={e=>setDraft({...draft,private_notes:e.target.value})}/></label>
       {isRemindableKind(draft.kind)&&(
        <>
         <label>{en?'Payment status (optional)':'Estado de pago (opcional)'}
          <select value={draft.payment_status} onChange={e=>setDraft({...draft,payment_status:e.target.value})}>
           {[['unspecified','Not specified','Sin especificar'],['agreed','Price agreed','Precio acordado'],['deposit','Deposit received','Depósito recibido'],['paid','Paid','Pagado'],['outstanding','Payment outstanding','Pendiente de pago']].map(([v,enL,esL])=><option key={v} value={v}>{en?enL:esL}</option>)}
          </select>
         </label>
         <label>{en?'Push reminder before event':'Recordatorio en la app antes del evento'}
          <select value={draft.reminder_minutes??'default'} onChange={e=>setDraft({...draft,reminder_minutes:e.target.value==='default'?null:Number(e.target.value)})}>
           {[['default','Use default','Usar predeterminado'],['0','None','Ninguno'],['30','30 min','30 min'],['60','1 hour','1 hora'],['120','2 hours','2 horas'],['1440','1 day','1 día']].map(([v,enL,esL])=><option key={v} value={v}>{en?enL:esL}</option>)}
          </select>
         </label>
        </>
       )}
      </details>
      <button className="button" disabled={busy}>{t("Guardar evento")}</button>
      <button type="button" className="button light" onClick={()=>setDraft(null)}>{t("Cancelar")}</button>
      {draft.id&&<button type="button" className="button light" disabled={busy} onClick={async()=>{if(window.confirm(t("¿Eliminar evento?"))&&await action({action:'deleteBlock',id:draft.id}))setDraft(null)}}>{t("Eliminar evento")}</button>}
     </form>
    )}
   </section>
  )}

  {tab==='inbox'&&(
   <section className="admin-panel">
    <div className="admin-row">
     <h2>{t("Mensajes")}</h2>
     <label><input type="checkbox" checked={showClosed} onChange={e=>setShowClosed(e.target.checked)}/>{" "+t("Ver cerrados")}</label>
    </div>
    {data.enquiries.filter(e=>showClosed||e.state!=='closed').map(q=>{
     const suggestion=suggestBookingFromEnquiry(q,locale,day);
     const openBookingEditor=()=>{
      setBooking(q);
      setJoin('');
      setPeople(suggestion.people);
      setBookingDraft({
       ...newDraft(suggestion.date,suggestion.kind),
       start:suggestion.start,
       end:suggestion.end,
       title:suggestion.title
      });
     };
     return <article key={q.id} className="admin-enquiry">
      <div className="admin-row">
       <div className="admin-enquiry-title">
        <h3>{q.name?(demo?t(q.name):q.name):t("Consulta sin nombre")}</h3>
        {channelBadge(q)}
       </div>
       <span className="event-tag available">{t(stateLabels[q.state])}</span>
      </div>
      <p>{enquiryCopy[locale].services[q.service]} · {q.locale.toUpperCase()} · {dateFormat(q.created_at)}</p>
      {q.message?<pre className="concierge-preview">{demo?t(q.message):q.message}</pre>:<dl>{[[t("Teléfono"),q.phone],[t("Fecha"),q.preferred_date],[t("Horario"),q.preferred_time],[t("Duración"),q.duration],[t("Grupo"),q.group_size],[t("Nivel"),q.experience],[t("Notas"),q.notes]].filter(([,v])=>v).map(([k,v])=><React.Fragment key={k}><dt>{t(k as string)}</dt><dd>{v}</dd></React.Fragment>)}</dl>}
      <small>
       {q.channel==='whatsapp'
        ?t("WhatsApp preparado; no se verifica el envío.")
        :q.channel==='email'
         ?(en?'Email enquiry · '+(q.email_state==='accepted'?'delivered to your email':'saved here in app'):'Consulta por correo · '+(q.email_state==='accepted'?'enviada a tu correo':'guardada aquí en la app'))
         :q.channel==='inbox'?t("Consulta directa (sin WhatsApp)"):t("Consulta del formulario")}
      </small>
      <div className="admin-row">
       {q.phone&&<><a className="button" href={`https://wa.me/${q.phone.replace(/\D/g,'')}`} target="_blank" rel="noopener noreferrer">WhatsApp ↗</a><a className="button light" href={`tel:${q.phone}`}>{t("Llamar")}</a></>}
       {q.email&&<a className="button light" href={`mailto:${q.email}?subject=${encodeURIComponent("Re: Península surf enquiry")}`}>{t("Correo ↗")}</a>}
       {!q.phone&&!q.email&&<p>{t("Sin contacto: espera el mensaje de WhatsApp del cliente.")}</p>}
      </div>

      {q.state!=='confirmed'&&(
       suggestion.ready?(
        <div className="admin-row admin-quick-book">
         <button className="button" disabled={busy} onClick={()=>void quickBookEnquiry(q)}>
          {en?`+ Book in calendar (${suggestion.summaryLabel})`:`+ Agendar en calendario (${suggestion.summaryLabel})`}
         </button>
         <button className="button light" disabled={busy} onClick={openBookingEditor}>
          {en?'Edit details':'Cambiar hora'}
         </button>
        </div>
       ):(
        <button className="button" onClick={openBookingEditor}>
         {en?'+ Book in calendar':'+ Agendar en calendario'}
        </button>
       )
      )}

      {booking?.id===q.id&&(
       <form className="admin-form admin-editor" onSubmit={async e=>{
        e.preventDefault();
        if((join||timeCheck(bookingDraft.start,bookingDraft.end))&&await action({action:'confirm',id:q.id,event:join,people,...bookingDraft})){
         setBooking(null);
         setTab('calendar');
         setDay(join?localParts(new Date(data.blocks.find(b=>b.id===join)!.starts_at)).date:bookingDraft.start.slice(0,10));
        }
       }}>
        <h3>{t("Reserva acordada")}</h3>
        <label>
         {t("Clase nueva o grupo existente")}
         <select value={join} onChange={e=>setJoin(e.target.value)}>
          <option value="">{t("Nueva reserva")}</option>
          {data.blocks.filter(b=>b.kind==='lesson'&&b.shareable&&(b.open_spots||0)>0&&Date.parse(b.ends_at)>Date.now()).map(b=>(
           <option key={b.id} value={b.id}>{dateFormat(b.starts_at)} · {b.open_spots}{" "+t("plazas")}</option>
          ))}
         </select>
        </label>
        {join?(
         <label>{t("Nuevos participantes")}<input type="number" min="1" max="100" value={people} onChange={e=>setPeople(Number(e.target.value))}/></label>
        ):(
         <>
          <div className="admin-kind-grid">
           {(['lesson','rental'] as const).map(k=>(
            <button type="button" key={k} className={`event-tag ${k} ${bookingDraft.kind===k?'selected':''}`} onClick={()=>setBookingDraft({...bookingDraft,kind:k})}>
             {label(k)}
            </button>
           ))}
          </div>
          <label>{t("Inicio")}<input type="datetime-local" required value={bookingDraft.start} onChange={e=>setBookingDraft({...bookingDraft,start:e.target.value})}/></label>
          <label>{t("Fin")}<input type="datetime-local" required value={bookingDraft.end} onChange={e=>setBookingDraft({...bookingDraft,end:e.target.value})}/></label>
          <div className="quick-replies">
           {[60,120,180,240].map(m=>(
            <button type="button" key={m} className="button light" onClick={()=>{try{setBookingDraft({...bookingDraft,end:addMinutes(bookingDraft.start,m)})}catch{setError(t('Revisa las fechas y horas.'))}}}>{m/60}h</button>
           ))}
          </div>
          <label>{t("Nombre / lugar")}<input maxLength={120} value={bookingDraft.title} onChange={e=>setBookingDraft({...bookingDraft,title:e.target.value})}/></label>
         </>
        )}
        <button className="button" disabled={busy}>{t("Guardar reserva")}</button>
        <button className="button light" type="button" onClick={()=>setBooking(null)}>{t("Cancelar")}</button>
       </form>
      )}
      <div className="admin-row">
       <button className="button light" disabled={busy} onClick={()=>void action({action:'state',id:q.id,state:'replied'})}>{t("Respondida")}</button>
       <button className="button light" disabled={busy} onClick={()=>void action({action:'state',id:q.id,state:'closed'})}>{t("Cerrar")}</button>
       <button className="button light" disabled={busy} onClick={()=>{if(window.confirm(t("¿Eliminar consulta y sus datos?")))void action({action:'deleteEnquiry',id:q.id})}}>{t("Eliminar")}</button>
      </div>
     </article>;
    })}
    {data.enquiries.filter(e=>showClosed||e.state!=='closed').length===0&&<p>{t("No hay mensajes.")}</p>}
   </section>
  )}

  {tab==='hours'&&(
   <section className="admin-panel">
    <AdminPush
     locale={locale}
     busy={busy}
     publicKey={data.push_public_key??null}
     rules={notificationRules}
     action={action}
     demo={demo}
    />

    <h2>{t("Horario habitual")}</h2>
    <p>{t("Fuera de estas horas el asistente avisa que podrías tardar en responder. Los eventos de tu agenda tienen prioridad.")}</p>
    <form key={JSON.stringify(data.hours)} className="admin-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void action({action:'hours',start:f.get('start'),end:f.get('end'),days:f.getAll('days').map(Number),slow_weekend:f.get('slow_weekend')==='on'})}}>
     <div className="form-pair">
      <label>{t("Disponible desde")}<input type="time" name="start" defaultValue={data.hours?.start_time.slice(0,5)||'07:00'} required/></label>
      <label>{t("Hasta")}<input type="time" name="end" defaultValue={data.hours?.end_time.slice(0,5)||'21:00'} required/></label>
     </div>
     <div className="admin-days">
      {daysLocalized.map((name,i)=><label key={i}><input type="checkbox" name="days" value={i} defaultChecked={data.hours?.days.includes(i)??true}/>{name}</label>)}
     </div>
     <label className="admin-check">
      <input type="checkbox" name="slow_weekend" defaultChecked={data.hours?.slow_weekend??false}/>
      {" "+t("Respondo más despacio los fines de semana")}
     </label>
     <button className="button" disabled={busy}>{t("Guardar horario")}</button>
    </form>
    <p>{t("Para vacaciones o días libres, añade un evento «No disponible» con las fechas en Agenda. Para trabajar un día normalmente libre, añade «Disponible».")}</p>
    <button className="button light" onClick={()=>{setTab('calendar');setDraft(null);setMultiDay({from:day,to:dayShift(day,2),kind:'off',title:''})}}>
     {t("Bloquear vacaciones / día libre")}
    </button>

    <EnquiryModeSetting locale={locale} mode={data.enquiry_mode??null} busy={busy} demo={demo} configured={demo||data.public_ai_configured===true} onSave={mode=>action({action:'enquiryMode',mode})}/>

    {demo&&(
     <div className="admin-reset">
      <h3>{en?'Reset test data':'Restablecer datos de prueba'}</h3>
      <p>{en?'Only this browser’s fictional events, enquiries and settings will be reset. No live data is affected.':'Solo se restablecen los eventos, consultas y ajustes ficticios de este navegador. No afecta datos reales.'}</p>
      <button className="button light" disabled={busy} onClick={()=>{if(window.confirm(en?'Delete all test events and messages and restore default settings?':'¿Borrar todos los eventos y mensajes de prueba y restaurar los ajustes iniciales?'))void action({action:'emptyDemo'})}}>{en?'Factory reset (empty)':'Restablecer de fábrica (vacío)'}</button>
      <button className="button light" disabled={busy} onClick={()=>{if(window.confirm(t('¿Restablecer los datos ficticios?')))void action({action:'resetDemo'})}}>{en?'Restore sample data':'Restaurar ejemplos'}</button>
     </div>
    )}
    <button className="button light" disabled={busy} onClick={()=>void action({action:'logout'})}>{t("Cerrar sesión")}</button>
   </section>
  )}
 </main>;
}
