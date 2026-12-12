-- Alternative installation for a shared project with the property-pe-api Edge Function.
-- Apply once instead of the standalone supabase/migrations files.
begin;

create table public.pp_agencies (
 id uuid primary key default gen_random_uuid(), name text not null, slug text unique,
 logo_path text not null default '/brand/logo.png', phone text not null default '', email text not null default '',
 whatsapp_number text not null default '', primary_color text not null default '#111111', secondary_color text not null default '#ffffff',
 default_card_theme text not null default 'signature' check (default_card_theme in ('signature','classic','editorial')),
 agent_rera_number text not null default '', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.pp_profiles (
 id uuid primary key default gen_random_uuid(), agency_id uuid not null references public.pp_agencies(id),
 full_name text not null, email text not null, phone text not null default '', role text not null check (role in ('admin','broker')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,agency_id)
);
create unique index pp_profile_email on public.pp_profiles(lower(email));
create table public.pp_admin_passwords (
 user_id uuid primary key references public.pp_profiles(id) on delete cascade,
 password_hash text not null check(password_hash ~ '^[a-f0-9]{32}:[a-f0-9]{128}$')
);
alter table public.pp_admin_passwords enable row level security;
revoke all on public.pp_admin_passwords from public,anon,authenticated,service_role;
grant select on public.pp_admin_passwords to service_role;
create table public.pp_developers (
 id uuid primary key default gen_random_uuid(), agency_id uuid not null references public.pp_agencies(id), name text not null,
 description text not null default '', website text not null default '', logo_path text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,agency_id)
);
create table public.pp_projects (
 id uuid primary key default gen_random_uuid(), agency_id uuid not null references public.pp_agencies(id), developer_id uuid,
 name text not null, description text not null default '', address text not null default '', locality text not null default '',
 city text not null default '', state text not null default '', latitude double precision check (latitude between -90 and 90),
 longitude double precision check (longitude between -180 and 180), construction_status text not null default '',
 possession_date text not null default '', rera_status text not null default '', rera_number text not null default '', rera_verification_url text not null default '',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,agency_id),
 foreign key(developer_id,agency_id) references public.pp_developers(id,agency_id)
);
create table public.pp_properties (
 id uuid primary key default gen_random_uuid(), agency_id uuid not null references public.pp_agencies(id),
 created_by uuid not null, developer_id uuid, project_id uuid,
 slug text not null unique, reference_number text not null unique, title text not null check(length(trim(title)) between 1 and 160),
 listing_type text not null default 'sale' check(listing_type in ('sale','rent')),
 property_type text not null default 'apartment' check(property_type in ('apartment','villa','independent-house','land','shop','office','other')),
 configuration text not null default '', short_description text not null default '', description text not null default '',
 price numeric(17,2) check(price>=0), price_display_type text not null default 'amount', negotiable boolean not null default false,
 maintenance_charges numeric(17,2) check(maintenance_charges>=0), parking_charges numeric(17,2) check(parking_charges>=0), additional_charges numeric(17,2) check(additional_charges>=0),
 carpet_area numeric check(carpet_area>=0), built_up_area numeric check(built_up_area>=0), super_built_up_area numeric check(super_built_up_area>=0),
 floor_number integer, total_floors integer check(total_floors>=0), bedrooms integer check(bedrooms>=0), bathrooms integer check(bathrooms>=0), balconies integer check(balconies>=0),
 parking text not null default '', facing text not null default '', furnishing_status text not null default '', property_age numeric,
 construction_status text not null default '', availability_status text not null default 'available' check(availability_status in ('available','reserved','sold','rented')),
 possession_date text not null default '', address text not null default '', locality text not null default '', city text not null default '', state text not null default '',
 postal_code text not null default '', latitude double precision check(latitude between -90 and 90), longitude double precision check(longitude between -180 and 180),
 maps_url text not null default '', landmarks text not null default '', rera_status text not null default '' check(rera_status in ('','unverified','registered','not-registered','exempt','not-applicable')),
 rera_number text not null default '', rera_verification_url text not null default '', developer_name text not null default '', project_name text not null default '', developer_description text not null default '',
 amenities text[] not null default '{}', video_url text not null default '', media_order uuid[] not null default '{}', cover_media_id uuid,
 publication_status text not null default 'draft' check(publication_status in ('published','archived','draft')),
 card_theme text not null default 'signature' check(card_theme in ('classic','editorial','signature')), card_version text not null,
 published_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 foreign key(created_by,agency_id) references public.pp_profiles(id,agency_id),
 foreign key(developer_id,agency_id) references public.pp_developers(id,agency_id),
 foreign key(project_id,agency_id) references public.pp_projects(id,agency_id),
 unique(id,agency_id)
);
create table public.pp_property_media (
 id uuid primary key default gen_random_uuid(), property_id uuid not null, agency_id uuid not null,
 storage_path text not null unique, kind text not null check(kind in ('image','floor-plan','brochure','rera-qr')), alt text not null default '',
 name text not null, content_type text not null check(content_type in ('image/jpeg','image/png','application/pdf')), created_at timestamptz not null default now(),
 foreign key(property_id,agency_id) references public.pp_properties(id,agency_id) on delete cascade
);
create table public.pp_amenities (id uuid primary key default gen_random_uuid(), name text not null unique, icon text);
create table public.pp_property_amenities (property_id uuid not null references public.pp_properties(id) on delete cascade, amenity_id uuid not null references public.pp_amenities(id),primary key(property_id,amenity_id));
create table public.pp_enquiries (
 id uuid primary key default gen_random_uuid(), property_id uuid not null, agency_id uuid not null,
 customer_name text not null,customer_phone text not null,customer_email text not null default '',message text not null default '',
 enquiry_type text not null default 'enquiry', status text not null default 'new' check(status in ('new','contacted','interested','site-visit-scheduled','closed')),
 created_at timestamptz not null default now(),foreign key(property_id,agency_id) references public.pp_properties(id,agency_id)
);
create table public.pp_site_visits (
 id uuid primary key default gen_random_uuid(), property_id uuid not null, agency_id uuid not null,
 customer_name text not null,customer_phone text not null,customer_email text not null default '',message text not null default '',
 preferred_date date not null,preferred_time text not null,status text not null default 'requested' check(status in ('requested','scheduled','completed','cancelled')),
 created_at timestamptz not null default now(),foreign key(property_id,agency_id) references public.pp_properties(id,agency_id)
);
create table public.pp_property_events (
 id uuid primary key default gen_random_uuid(), property_id uuid not null,agency_id uuid not null,
 event_type text not null check(event_type in ('view','share','whatsapp','call')), source text not null default '',
 created_at timestamptz not null default now(),foreign key(property_id,agency_id) references public.pp_properties(id,agency_id)
);
create table public.pp_broker_sessions(token_hash varchar(64) primary key,user_id uuid not null references public.pp_profiles(id) on delete cascade,expires_at timestamptz not null);
create table public.pp_rate_limits(bucket_key text primary key,hits integer not null,expires_at timestamptz not null);
create index pp_profile_agency on public.pp_profiles(agency_id);
create index pp_developer_agency on public.pp_developers(agency_id);
create index pp_project_agency on public.pp_projects(agency_id);
create index pp_property_agency on public.pp_properties(agency_id,updated_at desc);
create index pp_published on public.pp_properties(publication_status,published_at desc);
create index pp_filters on public.pp_properties(agency_id,property_type,availability_status,construction_status);
create unique index pp_one_registration_image on public.pp_property_media(property_id) where kind='rera-qr';
create index pp_media_listing on public.pp_property_media(property_id,created_at);
create index pp_enquiries_agency on public.pp_enquiries(agency_id,status,created_at desc);
create index pp_visits_agency on public.pp_site_visits(agency_id,preferred_date desc);
create index pp_events_agency on public.pp_property_events(agency_id,event_type,property_id);
create index pp_sessions_expiry on public.pp_broker_sessions(expires_at);
create index pp_rate_expiry on public.pp_rate_limits(expires_at);

-- The API accesses tables with the backend key and validates each tenant/record pair.
-- Anonymous clients receive only the public projection exposed by the application.
do $$ declare t text;begin
 foreach t in array array['pp_agencies','pp_profiles','pp_developers','pp_projects','pp_properties','pp_property_media','pp_amenities','pp_property_amenities','pp_enquiries','pp_site_visits','pp_property_events','pp_broker_sessions','pp_rate_limits'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on table public.%I from public,anon,authenticated',t);
  execute format('grant select,insert,update,delete on table public.%I to service_role',t);
 end loop;
end $$;

create function public.pp_consume_limit(bucket_key text,max_hits integer,window_seconds integer) returns boolean
language plpgsql security invoker set search_path=public,pg_temp as $$
declare n integer;
begin
 if length(bucket_key)>200 or max_hits<1 or window_seconds<1 then return false;end if;
 delete from public.pp_broker_sessions where expires_at<now();
 delete from public.pp_rate_limits q where q.expires_at<now();
 insert into public.pp_rate_limits as q values($1,1,now()+make_interval(secs=>window_seconds))
 on conflict on constraint pp_rate_limits_pkey do update set hits=q.hits+1 returning hits into n;
 return n<=max_hits;
end $$;
revoke all on function public.pp_consume_limit(text,integer,integer) from public,anon,authenticated;
grant execute on function public.pp_consume_limit(text,integer,integer) to service_role;

create function public.pp_sync_amenities() returns trigger language plpgsql security invoker set search_path=public,pg_temp as $$
begin
 delete from public.pp_property_amenities where property_id=new.id;
 insert into public.pp_amenities(name) select distinct a from unnest(new.amenities) a where trim(a)<>'' on conflict(name) do nothing;
 insert into public.pp_property_amenities select new.id,a.id from public.pp_amenities a where a.name=any(new.amenities) on conflict do nothing;
 return new;
end $$;
create trigger pp_sync_property_amenities after insert or update of amenities on public.pp_properties for each row execute function public.pp_sync_amenities();

-- Lock the parent before enforcing final-photo rules across concurrent requests.
create function public.pp_guard_photo() returns trigger language plpgsql set search_path=public,pg_temp as $$
declare state text;
begin
 if old.kind='image' then
   select publication_status into state from public.pp_properties where id=old.property_id for update;
   if state='published' and not exists(select 1 from public.pp_property_media where property_id=old.property_id and kind='image' and id<>old.id) then
     raise exception 'pp_last_photo';
   end if;
 end if;
 return old;
end $$;
create trigger pp_media_guard before delete on public.pp_property_media for each row execute function public.pp_guard_photo();

create function public.pp_guard_publication() returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
 if new.publication_status='published' then
   if (new.city='' and new.locality='' and not exists(select 1 from public.pp_projects where id=new.project_id and agency_id=new.agency_id and (locality<>'' or city<>'')))
      or not exists(select 1 from public.pp_property_media where property_id=new.id and kind='image') then
      raise exception 'pp_publication_fields';
   end if;
 end if;
 return new;
end $$;
create trigger pp_publication_guard before insert or update on public.pp_properties for each row execute function public.pp_guard_publication();

create function public.pp_guard_project_location() returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
 if new.city='' and new.locality='' and exists(select 1 from public.pp_properties where project_id=new.id and publication_status='published' and city='' and locality='') then
   raise exception 'pp_publication_fields';
 end if;
 return new;
end $$;
create trigger pp_project_location_guard before update of city,locality on public.pp_projects for each row execute function public.pp_guard_project_location();

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('property-pe-media','property-pe-media',false,4194304,array['image/jpeg','image/png','application/pdf']);
-- Scope this bucket even when the project already grants broad access to another bucket.
create policy pp_private_bucket on storage.objects as restrictive for all to anon,authenticated
 using(bucket_id<>'property-pe-media') with check(bucket_id<>'property-pe-media');


create index pp_views_by_listing on public.pp_property_events(property_id, agency_id)
  where event_type = 'view';

create view public.pp_property_view_counts with (security_invoker = true) as
select p.id,
  (select count(*) from public.pp_property_events e
   where e.property_id = p.id and e.agency_id = p.agency_id and e.event_type = 'view') as view_count
from public.pp_properties p;

revoke all on public.pp_property_view_counts from public, anon, authenticated;
grant select on public.pp_property_view_counts to service_role;

notify pgrst, 'reload schema';
commit;
