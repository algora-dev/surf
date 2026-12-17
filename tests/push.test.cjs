const assert=require('node:assert/strict');const fs=require('node:fs');const ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {validPushSubscription,urlB64ToUint8Array}=require('../src/lib/push-subscription.ts');
const good={endpoint:'https://fcm.googleapis.com/fcm/send/dQw4w9WgXcQ:APA91bG-abcdefghijklmnop',keys:{p256dh:'BEX7v7sC0dGJfb1XbdzOoNrbZNE8frG3fDQu9pbVbDZ4PZHVjNmJf5wYg5gV1vOwPq7VcXmY0bSgR8i3Zk1fO4',auth:'aBcDeFgHiJkLmNoPqRsTuV'}};
// real FCM endpoints contain ':' in the path token; the validator must accept them.
assert.ok(validPushSubscription(good));
assert.deepEqual(validPushSubscription(good),{endpoint:good.endpoint,keys:{p256dh:good.keys.p256dh,auth:good.keys.auth}});
assert.equal(validPushSubscription(null),null);
assert.equal(validPushSubscription({}),null);
assert.equal(validPushSubscription({endpoint:'http://insecure.example/push',keys:good.keys}),null);
assert.equal(validPushSubscription({endpoint:'javascript:alert(1)',keys:good.keys}),null);
assert.equal(validPushSubscription({endpoint:good.endpoint,keys:{p256dh:good.keys.p256dh+'!invalid',auth:good.keys.auth}}),null);
assert.equal(validPushSubscription({endpoint:good.endpoint,keys:{p256dh:good.keys.p256dh,auth:'short'}}),null);
assert.equal(validPushSubscription({endpoint:good.endpoint+'x'.repeat(600),keys:good.keys}),null);
assert.equal(validPushSubscription({endpoint:good.endpoint,keys:{auth:good.keys.auth}}),null);
assert.deepEqual(urlB64ToUint8Array('QWJj'),new Uint8Array([65,98,99]));
assert.deepEqual(urlB64ToUint8Array('QQ'),new Uint8Array([65]));
assert.deepEqual(urlB64ToUint8Array('-_8'),new Uint8Array([251,255]));
// Admin route: pushSubscribe must reject junk and persist a valid subscription (db mocked via global.fetch).
Object.assign(process.env,{SUPABASE_URL:'https://example.invalid',SUPABASE_SERVICE_ROLE_KEY:'fake-test-only',SUPABASE_ANON_KEY:'fake-test-only',ADMIN_USER_ID:'owner'});
const adminRoute=require('../src/app/api/admin/route.ts');
const {NextRequest}=require('next/server');
let dbCalls=[];
global.fetch=async(url,init)=>{const u=String(url);
 if(u.includes('/auth/v1/user'))return Response.json({id:'owner'});
 dbCalls.push({url:u,method:init&&init.method,body:init&&init.body});
 return new Response(null,{status:201});};
const req=(body,cookie='token')=>new NextRequest('https://test.invalid/api/admin',{method:'POST',headers:{Origin:'https://test.invalid','Content-Type':'application/json',Cookie:'peninsula_admin='+cookie},body:JSON.stringify(body)});
(async()=>{
 const ok=await adminRoute.POST(req({action:'pushSubscribe',subscription:good}));
 assert.equal(ok.status,200);
 assert.equal(dbCalls.length,1);
 assert.match(dbCalls[0].url,/push_subscriptions\?on_conflict=endpoint/);
 const stored=JSON.parse(dbCalls[0].body);
 assert.equal(stored.endpoint,good.endpoint);
 assert.equal(stored.p256dh,good.keys.p256dh);
 assert.equal(stored.auth,good.keys.auth);
 assert.ok(!stored.keys,'row shape must be flat columns, not the browser keys object');
 dbCalls=[];
 const bad=await adminRoute.POST(req({action:'pushSubscribe',subscription:{endpoint:'not-a-url',keys:good.keys}}));
 assert.equal(bad.status,400);
 assert.equal(dbCalls.length,0);
 const bad2=await adminRoute.POST(req({action:'pushUnsubscribe',endpoint:'https://push.example/sub/abc'}));
 assert.equal(bad2.status,200);
 assert.equal(dbCalls.length,1);
 assert.match(dbCalls[0].url,/push_subscriptions\?endpoint=eq\./);
 assert.equal(dbCalls[0].method,'DELETE');

 // Branded PWA push payloads, slider toggles, rental reminders & 1-tap enquiry booking tests.
 const {defaultNotificationRules,enquiryPushEnabled,enquiryPushPayload,reminderDue,reminderPushPayload,summaryPushPayload}=require('../src/lib/notification-rules.ts');
 const {toUtc}=require('../src/lib/booking.ts');
 const {suggestBookingFromEnquiry}=require('../src/lib/enquiry-booking.ts');

 const waPushEn=enquiryPushPayload('whatsapp','en','abc-1');
 assert.equal(waPushEn.title,'Península');
 assert.match(waPushEn.body,/via WhatsApp/);
 assert.equal(waPushEn.url,'/admin?tab=inbox');
 assert.equal(waPushEn.tag,'enquiry-abc-1');

 const emailPushEn=enquiryPushPayload('email','en','abc-2');
 assert.match(emailPushEn.body,/via email/);
 assert.equal(emailPushEn.tag,'enquiry-abc-2');

 const waPushEs=enquiryPushPayload('whatsapp','es','abc-3');
 assert.match(waPushEs.body,/WhatsApp/);

 assert.equal(enquiryPushEnabled('whatsapp',{...defaultNotificationRules,push_whatsapp_enquiries:false}),false);
 assert.equal(enquiryPushEnabled('email',{...defaultNotificationRules,push_email_enquiries:false}),false);
 assert.equal(enquiryPushEnabled('email',{...defaultNotificationRules,push_whatsapp_enquiries:false,push_email_enquiries:true}),true);

 const rentalBlock={id:'00000000-0000-4000-8000-000000000099',kind:'rental',title:'Longboard · Alex',starts_at:toUtc('2026-12-20T14:00'),ends_at:toUtc('2026-12-20T16:00'),enquiry_id:null,reminder_minutes:120};
 const rRules={...defaultNotificationRules,reminders_enabled:true,default_reminder_minutes:120};
 assert.equal(reminderDue(rentalBlock,rRules,new Date(toUtc('2026-12-20T12:00'))),true);
 assert.equal(reminderDue({...rentalBlock,kind:'off'},rRules,new Date(toUtc('2026-12-20T12:00'))),false);
 const rPush=reminderPushPayload(rentalBlock,120,'en');
 assert.equal(rPush.title,'Península');
 assert.equal(rPush.body,'Reminder: your "Longboard · Alex" is in 2 hours');
 assert.equal(rPush.url,'/admin?tab=calendar&date=2026-12-20');

 const sumPush=summaryPushPayload(3,'2026-12-20','en');
 assert.match(sumPush.body,/3 events/);

 const sLesson=suggestBookingFromEnquiry({id:'1',created_at:'2026-12-16T10:00:00Z',locale:'en',service:1,name:'Maria',phone:'+18095550101',preferred_date:'2026-12-20',preferred_time:'Morning',duration:'2 hours',group_size:'2',experience:'Beginner',notes:'',state:'new',channel:'whatsapp'},'en','2026-12-16');
 assert.equal(sLesson.ready,true);
 assert.equal(sLesson.kind,'lesson');
 assert.equal(sLesson.start,'2026-12-20T09:00');
 assert.equal(sLesson.end,'2026-12-20T11:00');
 assert.equal(sLesson.people,2);

 const sRental=suggestBookingFromEnquiry({id:'2',created_at:'2026-12-16T10:00:00Z',locale:'en',service:5,name:'Alex',phone:'',email:'alex@example.com',preferred_date:'2026-12-21',preferred_time:'2pm',duration:'3 hours',group_size:'1',experience:'',notes:'',state:'new',channel:'email'},'en','2026-12-16');
 assert.equal(sRental.ready,true);
 assert.equal(sRental.kind,'rental');
 assert.equal(sRental.start,'2026-12-21T14:00');
 assert.equal(sRental.end,'2026-12-21T17:00');

 const sIncomplete=suggestBookingFromEnquiry({id:'3',created_at:'2026-12-16T10:00:00Z',locale:'es',service:1,name:'Luis',phone:'',preferred_date:null,preferred_time:'',duration:'',group_size:'',experience:'',notes:'',state:'new',channel:'whatsapp'},'es','2026-12-16');
 assert.equal(sIncomplete.ready,false);

 // Password reset validation guards
 const badResetEmail=await adminRoute.POST(req({action:'requestPasswordReset',email:'not-an-email'},''));
 assert.equal(badResetEmail.status,400);
 const shortPass=await adminRoute.POST(req({action:'completePasswordReset',access_token:'tok',refresh_token:'',password:'1234'},''));
 assert.equal(shortPass.status,400);
 const badResetToken=await adminRoute.POST(req({action:'completePasswordReset',reset_token:'short',password:'longenough1'},''));
 assert.equal(badResetToken.status,401);

 console.log('Push: subscription validation, storage, removal, route guards, reminders, 1-tap booking and password reset tests passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
