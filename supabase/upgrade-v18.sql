-- Web Push notifications for the admin panel. Additive; apply before deploy.
-- VAPID keys: env vars (VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY/VAPID_SUBJECT) take precedence; the push_config row below is the fallback so no dashboard env change is required.
-- Key format: web-push/browser RAW forms (public = base64url of the 65-byte uncompressed P-256 point, private = base64url of the 32-byte scalar). DER/SPKI forms are REJECTED by PushManager.subscribe.
begin;
create table if not exists public.push_config (
 id integer primary key check(id=1),
 public_key text not null check(char_length(public_key)<=200),
 private_key text not null check(char_length(private_key)<=300),
 updated_at timestamptz not null default now());
create table if not exists public.push_subscriptions (
 endpoint text primary key check(char_length(endpoint)<=500),
 p256dh text not null check(char_length(p256dh)<=200),
 auth text not null check(char_length(auth)<=120),
 created_at timestamptz not null default now(),
 last_seen timestamptz not null default now());
alter table public.push_config enable row level security;
alter table public.push_subscriptions enable row level security;
revoke all on public.push_config,public.push_subscriptions from anon,authenticated;
grant all on public.push_config,public.push_subscriptions to service_role;
insert into public.push_config(id,public_key,private_key) values (1,'BLjX5qGJGC-GsVIfj9U9qpFeHHyUPuLKb0P-GOFT0nS_eTNgB_1NaSrjBvDI7G7vWokWG0Cx63_jHiERftPpvQY','0tWiPQFO9tcU7-ZAB48TqaNGTBOKYJUDNxpcBJj5VQg')
 on conflict (id) do update set public_key=excluded.public_key,private_key=excluded.private_key,updated_at=now();
commit;
