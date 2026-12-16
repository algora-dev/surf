-- Web Push notifications for the admin panel. Additive; apply before deploy.
-- VAPID keys: env vars (VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY/VAPID_SUBJECT) take precedence; the push_config row below is the fallback so no dashboard env change is required.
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
insert into public.push_config(id,public_key,private_key) values (1,'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEuNfmoYkYL4axUh-P1T2qkV4cfJQ-4spvQ_4Y4VPSdL95M2AH_U1pKuMG8Mjsbu9aiRYbQLHrf-MeIRF-0-m9Bg','MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQg0tWiPQFO9tcU7-ZAB48TqaNGTBOKYJUDNxpcBJj5VQihRANCAAS41-ahiRgvhrFSH4_VPaqRXhx8lD7iym9D_hjhU9J0v3kzYAf9TWkq4wbwyOxu71qJFhtAset_4x4hEX7T6b0G')
 on conflict (id) do nothing;
commit;
