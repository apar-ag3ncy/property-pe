begin;

create index pp_views_by_listing on public.property_events(property_id, agency_id)
  where event_type = 'view';

create view public.pp_property_view_counts with (security_invoker = true) as
select p.id,
  (select count(*) from public.property_events e
   where e.property_id = p.id and e.agency_id = p.agency_id and e.event_type = 'view') as view_count
from public.properties p;

revoke all on public.pp_property_view_counts from public, anon, authenticated;
grant select on public.pp_property_view_counts to service_role;

commit;
