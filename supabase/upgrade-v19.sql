-- Dedicated Península project only. Additive; apply after upgrade-v18.sql.
-- Adds board rental calendar blocks, per-channel PWA push preferences, and rental support in booking RPCs.
begin;

alter table public.calendar_blocks drop constraint if exists calendar_blocks_kind_check;
alter table public.calendar_blocks add constraint calendar_blocks_kind_check
 check(kind in ('lesson','rental','rest','travel','off','busy','available'));

alter table public.business_settings add column if not exists push_whatsapp_enquiries boolean not null default true;
alter table public.business_settings add column if not exists push_email_enquiries boolean not null default true;
alter table public.business_settings add column if not exists notification_locale text not null default 'es'
 check(notification_locale in ('es','en'));

-- Preserve backwards compatibility with 6-argument calls while allowing lesson or rental bookings.
create or replace function public.confirm_surf_booking(
 p_enquiry uuid,
 p_event uuid,
 p_start timestamptz,
 p_end timestamptz,
 p_title text,
 p_people integer,
 p_kind text default 'lesson'
) returns uuid language plpgsql security invoker set search_path='' as $$
declare q public.enquiries%rowtype; b public.calendar_blocks%rowtype; bid uuid; v_kind text;
begin
 v_kind := case when p_kind in ('lesson','rental') then p_kind else 'lesson' end;
 select * into q from public.enquiries where id=p_enquiry for update;
 if not found then raise exception 'Enquiry missing'; end if;
 if q.calendar_id is not null then return q.calendar_id; end if;
 if p_event is not null then
  select * into b from public.calendar_blocks where id=p_event for update;
  if not found or b.kind<>'lesson' or not b.shareable or p_people<1 or p_people>b.open_spots then raise exception 'Group no longer has space'; end if;
  update public.calendar_blocks set open_spots=open_spots-p_people where id=p_event;
  bid := p_event;
 else
  if p_end<=p_start then raise exception 'Invalid time'; end if;
  insert into public.calendar_blocks(kind,starts_at,ends_at,title,enquiry_id)
   values(v_kind,p_start,p_end,p_title,p_enquiry) returning id into bid;
 end if;
 update public.enquiries set calendar_id=bid,state='confirmed' where id=p_enquiry;
 return bid;
end $$;

revoke all on function public.confirm_surf_booking(uuid,uuid,timestamptz,timestamptz,text,integer,text) from public,anon,authenticated;
grant execute on function public.confirm_surf_booking(uuid,uuid,timestamptz,timestamptz,text,integer,text) to service_role;

create or replace function public.apply_admin_proposal(p_id uuid,p_owner uuid) returns jsonb language plpgsql security invoker set search_path='' as $$
declare p public.admin_proposals%rowtype; c jsonb; a jsonb; prior jsonb; current_row jsonb; overlap_rows jsonb; bid uuid;
begin
 select * into p from public.admin_proposals where id=p_id and owner_id=p_owner for update;
 if not found then return jsonb_build_object('ok',false); end if;
 if p.applied_at is not null then return jsonb_build_object('ok',true,'event_id',p.result_id); end if;
 if p.expires_at<=now() then return jsonb_build_object('ok',false); end if;
 c=p.change;a=c->'after';prior=c->'before';
 lock table public.calendar_blocks in share row exclusive mode;
 if c->>'operation' in ('update','delete') then
  bid=(c->>'id')::uuid;
  select to_jsonb(b) into current_row from public.calendar_blocks b where b.id=bid;
  if current_row is distinct from to_jsonb(jsonb_populate_record(null::public.calendar_blocks,prior)) then return jsonb_build_object('ok',false); end if;
 end if;
 if c->>'operation' in ('create','update') then
  select coalesce(jsonb_agg(to_jsonb(b) order by b.id),'[]'::jsonb) into overlap_rows from public.calendar_blocks b where (bid is null or b.id<>bid) and b.starts_at<(a->>'ends_at')::timestamptz and b.ends_at>(a->>'starts_at')::timestamptz;
  if overlap_rows is distinct from (select coalesce(jsonb_agg(to_jsonb(jsonb_populate_record(null::public.calendar_blocks,x)) order by x->>'id'),'[]'::jsonb) from jsonb_array_elements(c->'overlaps') as j(x)) then return jsonb_build_object('ok',false); end if;
 end if;
 if c->>'operation'='create' then
  insert into public.calendar_blocks(kind,starts_at,ends_at,title,shareable,open_spots,group_level,private_notes,payment_status,reminder_minutes) values(a->>'kind',(a->>'starts_at')::timestamptz,(a->>'ends_at')::timestamptz,a->>'title',(a->>'shareable')::boolean,(a->>'open_spots')::int,a->>'group_level',coalesce(a->>'private_notes',''),coalesce(a->>'payment_status','unspecified'),(a->>'reminder_minutes')::int) returning id into bid;
 elsif c->>'operation'='update' then
  if a->>'kind' not in ('lesson','rental') and (exists(select 1 from public.enquiries where calendar_id=bid) or current_row->>'enquiry_id' is not null) then return jsonb_build_object('ok',false); end if;
  update public.calendar_blocks set kind=a->>'kind',starts_at=(a->>'starts_at')::timestamptz,ends_at=(a->>'ends_at')::timestamptz,title=a->>'title',shareable=(a->>'shareable')::boolean,open_spots=(a->>'open_spots')::int,group_level=a->>'group_level',private_notes=coalesce(a->>'private_notes',private_notes),payment_status=coalesce(a->>'payment_status',payment_status),reminder_minutes=(a->>'reminder_minutes')::int where id=bid;
 elsif c->>'operation'='delete' then
  if exists(select 1 from public.enquiries where calendar_id=bid) or current_row->>'enquiry_id' is not null then return jsonb_build_object('ok',false); end if;
  delete from public.calendar_blocks where id=bid;
 else return jsonb_build_object('ok',false);
 end if;
 update public.admin_proposals set applied_at=now(),result_id=bid where id=p.id;
 return jsonb_build_object('ok',true,'event_id',bid);
end $$;

commit;
