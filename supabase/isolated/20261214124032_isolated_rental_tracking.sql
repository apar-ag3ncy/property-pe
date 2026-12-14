-- Shared project only. Existing rented listings can stay undated.
begin;

alter table public.pp_properties
  add column lease_end_date date,
  add constraint pp_listing_availability check (
    (availability_status <> 'sold' or listing_type = 'sale')
    and (availability_status <> 'rented' or listing_type = 'rent')
    and (lease_end_date is null or availability_status = 'rented')
  );

notify pgrst, 'reload schema';
commit;
