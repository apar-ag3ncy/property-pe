-- Dedicated project only. Keep the existing 8% estimate for each listing.
begin;

alter table public.properties
  add column annual_interest_percent numeric not null default 8
  constraint pp_listing_annual_interest check (
    annual_interest_percent between 0.01 and 100
    and annual_interest_percent = round(annual_interest_percent, 2)
  );

notify pgrst, 'reload schema';
commit;
