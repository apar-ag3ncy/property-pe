# Property Pe

A responsive web app for an Indian real estate agent to publish a property once, share a property card, and receive an enquiry or visit request. Each published listing has a permanent `/p/[slug]` address. Phones use a single column with bottom navigation. From 768 CSS pixels, the collection and Agent workspace use wider layouts. On larger desktops the featured listing sits beside the area directory.

## Run locally

Use Node.js 22.13 or newer and npm. From the project directory, run:

```sh
npm ci
npm run dev -- --port 4173
```

Open [the local application](http://127.0.0.1:4173). The workspace has a local-only `.env.local` with the following values. To use the demo in a fresh checkout, create that file first.

```dotenv
PROPERTY_PE_DEMO=1
NEXT_PUBLIC_SITE_URL=http://127.0.0.1:4173
```

Bookmark `/dashboard` for direct access to the agent workspace. If you’re signed out, it opens `/login`. Admin and agent accounts share this sign-in. For manual local demo sign-in, use the username `propertype` and the password in the private `.property-pe/demo-login` file. In local development you can also choose **Open local demo workspace**. The public sample site shows the workspace connection status until Supabase is configured. New local workspaces generate a random password on first run. Set `PROPERTY_PE_DEMO_PASSWORD` before initializing a fresh demo database to choose a different initial password. `PROPERTY_PE_DATA_DIR` selects its location.

**Explore** searches across the property name, layout and location. Try “3 BHK flat in Bandra”. Swipe the main card or use the arrows to change the selected property. The list below shows the other matches. Use **Buy** or **Rent** to set a purchase budget or monthly rent limit in **Filters**. The result count updates before applying the filters, and the URL keeps your search when you go back. **Saved** keeps bookmarks in the buyer’s browser. Save two or more homes to compare layouts, areas, availability and rate summaries side by side. **Visits** shows copies of visit requests submitted from that browser, with no stored customer name or telephone number. The broker's inbox holds the actual requests and their current statuses. The example real estate, prices and photography are illustrative. New uploads supply the actual listing photography for a connected agency.

### Sharing a home

Open **Share** in Explore, Saved or a property page. Choose **Signature black**, **Editorial grey** or **Classic white**, then pick **WhatsApp & DMs** (1080 × 1350) or **Stories & status** (1080 × 1920). The preview, saved JPEG and shared image use the same selection. Closing the panel clears your choice. Only the Agent workspace changes the listing’s default style, which also controls the preview for a shared link.

## Agent workflow

1. Open **Listings**, add a property and enter its name, locality and specifications. Projects and developers can be reused across listings. Empty project-level fields inherit the associated project details.
2. Upload a cover photo. Add other photographs, plans or a brochure if applicable. Marketing files attached to a published property are accessible to buyers. Use a private document system for confidential records.
3. Choose Signature, Editorial or Classic, preview the colour photograph and publish. Changes to the card style in the Agent workspace save automatically. Changing the title or price preserves the listing's URL. Unpublishing removes anonymous access to the listing, its dynamic card and uploaded marketing media.
4. Tap **Share card** on a listing or the share icon beside a published home in the Agent workspace. Choose **WhatsApp & DMs** (1080 × 1350) or **Stories & status** (1080 × 1920). **Share card & link** opens the phone’s app picker with the selected JPEG and the listing’s `#rates` link. **Save image** downloads that same JPEG. Use **Copy link** if the receiving app drops captions or to add an Instagram link sticker. Sharing a URL alone uses the separate 1200 × 630 link preview. The picker reuses prepared images until the sheet closes. It skips loading the other size in advance when the browser reports Data Saver or a 2G connection.
5. Review enquiries and visit requests in **Inbox**. Set the agent phone, WhatsApp number and other agency contact information under **More → Settings** to enable direct contact actions.

### Rental follow-ups and completed sales

In **Agent workspace → Overview → All**, tap **Rented** or **Sold** to view the matching homes. The totals include drafts and published listings. Archiving removes a listing from these counts and from follow-ups. Publication controls which listings buyers can see. Changing availability leaves publication alone and updates the badge on a published listing.

Use **Update status** on a listing. Choose **Reserved** for a temporary hold. Choose **Sold** to close a sale without reminders. For a rental, choose **Rented** and optionally enter a lease end date. Only the property's agency sees that date. **Rental follow-ups** lists past dates, leases ending within 30 calendar days in India, missing dates and then later leases. These reminders appear in the workspace only.

Tap a rental to save a new end date after renewal. When you've confirmed the property is vacant, choose **Available** to clear the current lease date. A date passing never changes availability automatically. The tracker stores the current lease date only.

## Map and locations

On phones, use **Map view** to see matching properties and **Card view** to return to the selected home. On desktop the map and photos appear side by side. Choose a photo pin to select a property. Location permission is optional. Use **Expand** to browse the larger map. The location button centres the map on your device and shows approximate straight-line distance to the selected pin. Your position is kept in page memory. In the property editor, check the pin before saving, since coordinates will be public on a published listing. Without coordinates, the original Mumbai localities use labelled area centres. For other areas, enter coordinates to add a pin. Leaflet loads the map from OpenStreetMap with attribution.

On a property page, tap the photo, locality or address to open Google Maps. Explore and Saved use the same destination. The saved HTTPS Google Maps link takes priority, followed by the coordinates and then the address. Swipe to change photos or use the expand button for the full-screen gallery. Reduced motion skips the map transition.

For a named pin, copy the building's Google Maps link into the listing editor. Set latitude and longitude to the building marker, since the map centre in a shared URL may be different. Check the name and street in Google Maps after saving. If a complex has another entrance, include it in the full description as `[G Wing on Google Maps](https://www.google.com/maps/...)` with the actual Maps link. Only Google Maps links in that format become clickable.

## Rates and views

Sale cards estimate EMI using a 60% down payment, a 20-year term and the listing’s annual rate (8% by default). In **Agent workspace → Listings → Edit → Pricing**, set the annual rate for that listing. Saving updates both the property and share-card estimates. Rates must be between 0.01% and 100% with at most two decimal places.

Buyers can choose **Explore all finance options** to compare five terms (10–30 years) at different down payments (20–60%). The selected preview only lasts for that visit. Rent and price-on-request listings skip the comparison. Calculations use the [reducing-balance EMI formula](https://www.icicihfc.com/en/calculators/home-loan-emi-calculator). Total interest uses the unrounded monthly amount over the full term. These estimates exclude lender fees.

The card's view count comes from recorded property-page views. Repeat visits count as views. Opening a card image or sharing a link does not add a view.

### Cloudflare property views

Agent workspace → Overview ranks the signed-in agency’s published listings by Cloudflare page views over the last 24 hours or 7 days. Sale and rent filters apply before ranking. The configured administrator also sees web visits and page views for these listings plus Explore, Saved and Visits. Web visits count entries to the site. The separate all-time Buyer activity section uses the app’s own event records.

The existing production beacon collects traffic. To read it, configure `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_SITE_TAG` from the Web Analytics report URL, then store `CLOUDFLARE_ANALYTICS_TOKEN` as a production-only Vercel secret. Grant only [Account Analytics Read](https://developers.cloudflare.com/analytics/graphql-api/getting-started/authentication/api-token-auth/) on the relevant Cloudflare account. Never reuse the public beacon ID as the site tag. If the domain changes, update the beacon guard and report hostname together.

The signed-in endpoint excludes bots and caches successful counts for up to two minutes per server instance. Cloudflare may take a few minutes to process new views. Missing configuration or a failed query shows a separate error without changing the all-time totals.

## Architecture

Next.js App Router, React, TypeScript and Tailwind CSS serve the public pages and Agent workspace. The shared sheet uses Radix's accessible dialog primitive in the shadcn component structure. Lucide supplies interface icons. GSAP animates button feedback, scroll-linked property photos, listing reveals and enquiry confirmations. Lenis smooths vertical wheel and trackpad scrolling. Touch momentum, sideways swipes and sheet scrolling stay native. Carousels also support mouse dragging. GSAP eases the release and arrow selections while the position indicator follows the actual slide. Card previews reserve their space and fade in when decoded. Reduced motion keeps navigation instant and disables photo effects and smoothing.

- `src/app/p/[slug]/page.tsx` renders published property details and social metadata on the server.
- `src/app/api/[...resource]/route.ts` handles authenticated broker operations, public forms, file delivery and event recording. Zod validates incoming fields. Browser clients receive an HTTP-only broker session cookie.
- `src/lib/server` owns authorization, validation, record projection, file storage and the demo adapter. Hosted deployments use Supabase PostgreSQL and private Storage. Dedicated projects use Supabase Auth. Shared projects use isolated Property Pe credentials and sessions. The local demo uses SQLite and files outside the public directory.
- `src/app/api/cards` and `src/lib/cards` generate PNGs and JPEGs from the same property, agency, media and registration data as the website. Next ImageResponse renders the layout and Sharp processes the images. Published responses use version-aware validators. Draft previews require a session for the owning agency.
- `public/brand` contains the original PDF logo artwork, its inverse, the licensed D-DIN companion typefaces and font licence. Photo credits for local samples are in `public/homes/credits.txt`.

## Connect Supabase and Vercel

### Phone preview

With no Supabase configuration or gateway token, a fresh Vercel import opens the sample catalog. The project’s `vercel.json` sets `PROPERTY_PE_PUBLIC_PREVIEW=1` at build time and runtime. Vercel's production domain supplies the origin for shared links. To use a custom domain, set `NEXT_PUBLIC_SITE_URL` to its HTTPS origin before building. Visitors can browse illustrative listings, save them in their browser, explore rates and share property cards. The preview uses bundled photos and read-only sample data. It rejects agent sign-in, uploads, view tracking, enquiries and visit submissions. The SQLite workspace and its credentials are used only by the local demo.

### Hosted configuration

The production functions use Singapore (`sin1`) to keep the API close to the connected Supabase project. If you migrate to another region, update the region in `vercel.json` to match.

Choose **one** deployment mode per Supabase project. Both use `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL` (the final HTTPS origin) and `PROPERTY_PE_DEMO=0` in Vercel. The equivalent integration names `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_ANON_KEY` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are supported. Set the server-only `PROPERTY_PE_ADMIN_EMAIL` to the admin's email to allow `propertype` as a sign-in name. The same account password works with its actual email address. Keep passwords out of Vercel and Git.

### Shared project with isolated tables

For rental tracking, apply `supabase/isolated/20261214124032_isolated_rental_tracking.sql` once after the base schema and before deploying the updated app. It adds a nullable lease end date to `pp_properties`. Existing rentals start without a date. Correct any sale listings marked rented or rental listings marked sold before applying the constraint.

For agent-set EMI rates, apply `supabase/isolated/20261216084001_isolated_listing_interest.sql` once after the base schema and before deploying. It adds `annual_interest_percent` to `pp_properties` with a default of 8. On an existing shared installation, run only outstanding isolated migrations.

1. Run `supabase/isolated/001_property_pe.sql` once in the Supabase SQL editor. This installation uses only `pp_` tables, a private `property-pe-media` bucket and a restricted Edge Function. Leave the standalone migrations unapplied. Existing Auth accounts and sign-up triggers remain untouched. The SQL fails on a conflicting bucket or table name.
2. Run `node scripts/provision-supabase.mjs` locally and enter the admin email and a unique password at the hidden password prompts. The script creates a private SQL file under the ignored `.property-pe/` directory with a salted scrypt verifier. Run that file in the Supabase SQL editor. Repeating setup preserves existing credentials. For a password change, run `node scripts/provision-supabase.mjs --rotate-password` and apply the generated SQL, which also revokes existing sessions for that admin. Email recovery is disabled in this mode.
3. Generate a random 32-byte gateway token in a password manager. Put the raw token only in Vercel's sensitive `PROPERTY_PE_EDGE_TOKEN` variable. Run `node scripts/provision-supabase.mjs --gateway-hash` locally and paste the token at its hidden prompt. Set `PROPERTY_PE_EDGE_TOKEN_HASH` in [Supabase Edge Function secrets](https://supabase.com/docs/guides/functions/secrets) to the resulting SHA-256 hex digest. The function uses the project's built-in service role key. Leave the service key unset in Vercel.
4. From the linked project, [deploy the gateway](https://supabase.com/docs/reference/cli/supabase-functions-deploy) with `supabase functions deploy property-pe-api --no-verify-jwt`. This function checks the private token itself, allows only Property Pe resources and rejects requests without a matching hash. An unauthenticated request to `/functions/v1/property-pe-api/rest/v1/properties` should return 403.
5. Redeploy Vercel after setting the variables. Sign in at `/login`, update the agency contact details, create a draft and upload a photo. Verify a signed-out browser can see the photo and property page only after publication.

### Dedicated project with Supabase Auth

The rental tracking migration for a dedicated database is `supabase/migrations/20261214124031_rental_tracking.sql`. The interest rate migration is `supabase/migrations/20261216084000_listing_interest.sql`. Both target the unprefixed `properties` table.

1. Create a Supabase project. Apply the SQL files in `supabase/migrations` in numbered order using the SQL editor or Supabase CLI. The first sets up the agency, property, media and enquiry tables, access policies and private storage bucket. The second adds aggregate property view counts. For an existing installation, apply the outstanding migrations.
2. Create a broker account in **Authentication → Users**. In the SQL editor insert an agency and connect the user's Auth UUID to a broker profile. Replace the variables in the following example with actual values before running it.

```sql
with new_agency as (
  insert into public.agencies(name, slug)
  values ('Your agency', 'your-agency')
  returning id
)
insert into public.profiles(id, agency_id, full_name, email, role)
select '<authentication-user-uuid>'::uuid, id, '<broker name>', '<broker email>', 'broker'
from new_agency;
```

3. Import this Next.js project in Vercel and set the common variables above. Add the sensitive server-only `SUPABASE_SECRET_KEY` or legacy `SUPABASE_SERVICE_ROLE_KEY`. Leave `PROPERTY_PE_EDGE_TOKEN` unset. Use the normal Next.js build command `npm run build`.
4. In Supabase Auth, configure the site URL and allow the exact `https://your-domain/forgot-password` recovery redirect. Set up email delivery for broker password resets. Add the broker's real contact details in the workspace.
5. Publish an actual listing and open its URL and Open Graph image in a signed-out browser. Use a public HTTPS origin so buyers can open shared links on another device. WhatsApp determines preview presentation and caching.

## Checks

```sh
npm run typecheck
npm run lint
npm run build
node --experimental-strip-types --test tests/*.test.mjs
```

The card smoke test starts an isolated production server and disposable local database on loopback. Browser checks can use a separate `PROPERTY_PE_DATA_DIR` to keep test leads out of the working collection. To serve a production build locally, use `npm run start -- --port 4173` after stopping the development server.

## Operating limits

Each uploaded file is limited to 4 MB. The photo picker resizes larger photographs before sending them and can convert HEIC when supported by the device. The server independently validates and resizes photographs. Price-on-request listings hide the numeric price from public responses. Enquiry and visit forms store requests for the broker to process. The app measures contact-button clicks separately from requests received. The website displays registration details supplied by the broker. Verification against regulator records remains the broker's responsibility.
