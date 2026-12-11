# Property Pe

A responsive web app for an Indian real estate broker to publish a property once, share a property card, and receive an enquiry or visit request. Each published listing has a permanent `/p/[slug]` address. Phones use a single column with bottom navigation. From 768 CSS pixels, the collection and broker workspace use wider layouts. On larger desktops the featured listing sits beside the area directory.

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

Choose **Admin** in the navigation or open `/login`. Admin and broker accounts share this sign-in. In local development, choose **Open local demo workspace** to try the dashboard. The public sample site shows the workspace connection status here until Supabase is configured. Local development generates a random password on first run. The private `.property-pe/demo-login` file contains the local account details. A production-mode local preview requires those credentials to be entered manually. Set `PROPERTY_PE_DEMO_PASSWORD` before initializing a fresh demo database to choose a different initial password. `PROPERTY_PE_DATA_DIR` selects its location.

**Explore** displays published listings. **Saved** keeps bookmarks in the buyer's browser. **Visits** shows copies of visit requests submitted from that browser, with no stored customer name or telephone number. The broker's inbox holds the actual requests and their current statuses. The example real estate, prices and photography are illustrative. New uploads supply the actual listing photography for a connected agency.

## Broker workflow

1. Open **Listings**, add a property and enter its name, locality and specifications. Projects and developers can be reused across listings. Empty project-level fields inherit the associated project details.
2. Upload a cover photo. Add other photographs, plans, a brochure, or a broker-supplied registration QR image if applicable. Marketing files attached to a published property are accessible to buyers. Use a private document system for confidential records.
3. Choose a card layout, preview the colour photograph and publish. Changing the title or price preserves the listing's URL. Unpublishing removes anonymous access to the listing, its dynamic card and uploaded marketing media.
4. Open the share sheet and choose **Share image**, then select WhatsApp to send the listing as one JPEG photo. Its QR code opens the listing's rates. On browsers without file sharing, save the image to attach it manually. The WhatsApp link option shares the listing URL with a tappable image preview.
5. Review enquiries and visit requests in **Inbox**. Set the broker phone, WhatsApp number and other agency contact information under **More → Settings** to enable direct contact actions.

## Rates and views

Sale cards show an illustrative monthly EMI. The example assumes 60% down, a 20-year loan and 8% annual interest on the balance. For a ₹2 crore sale, the ₹80 lakh loan gives an estimated ₹66,915 monthly payment, displayed as **Est. EMI from ₹67k/mo**. The linked property page gives the asking price, down payment, loan and assumptions. Rental cards link to the monthly rent. A broker's price-on-request setting also hides the EMI. The calculation uses the standard reducing-balance formula. [EMI formula](https://www.icicihfc.com/en/calculators/home-loan-emi-calculator)

The card's view count comes from recorded property-page views. Repeat visits count as views. Opening a card image or sharing a link does not add a view.

## Architecture

Next.js App Router, React, TypeScript and Tailwind CSS serve the public pages and broker workspace. The shared sheet uses Radix's accessible dialog primitive in the shadcn component structure. Lucide supplies interface icons. GSAP supplies the enquiry confirmation transition, with reduced-motion support.

- `src/app/p/[slug]/page.tsx` renders published property details and social metadata on the server.
- `src/app/api/[...resource]/route.ts` handles authenticated broker operations, public forms, file delivery and event recording. Zod validates incoming fields. Browser clients receive an HTTP-only broker session cookie.
- `src/lib/server` owns authorization, validation, record projection, file storage and the demo adapter. In cloud mode, Next's server uses Supabase Auth, PostgreSQL and a private Storage bucket. Row-level security and grants restrict client access to database tables. The local demo uses SQLite and files outside the public directory.
- `src/app/api/cards` and `src/lib/cards` generate PNGs from the same property, agency, media and registration data as the website. Next ImageResponse renders the layout and Sharp processes the images. Published responses use version-aware validators. Draft previews require a session for the owning agency.
- `public/brand` contains the original PDF logo artwork, its inverse, the licensed D-DIN companion typefaces and font licence. Photo credits for local samples are in `public/homes/credits.txt`.

## Connect Supabase and Vercel

### Phone preview

With all three Supabase variables unset, a fresh Vercel import opens the sample catalog. The project’s `vercel.json` sets `PROPERTY_PE_PUBLIC_PREVIEW=1` at build time and runtime. Vercel's production domain supplies the origin for shared links and QR codes. To use a custom domain, set `NEXT_PUBLIC_SITE_URL` to its HTTPS origin before building. Visitors can browse four illustrative listings, save them in their browser, explore rates and share property cards. The preview uses bundled photos and read-only sample data. It rejects broker sign-in, uploads, view tracking, enquiries and visit submissions. The SQLite workspace and its credentials are used only by the local demo.

### Agency deployment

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

3. Import this Next.js project in Vercel. Set the variables listed in `.env.example`. Supply the Supabase project URL, the browser-safe anon key, the **server-only** service role key, and `NEXT_PUBLIC_SITE_URL` as the final HTTPS origin. Keep `PROPERTY_PE_DEMO=0` on hosted deployments. Use the normal Next.js build command `npm run build`.
4. In Supabase Auth, configure the site URL and allow the exact `https://your-domain/forgot-password` recovery redirect. Set up email delivery for broker password resets. Add the broker's real contact details in the workspace.
5. Publish an actual listing and open its URL and Open Graph image in a signed-out browser. Use a public HTTPS origin so buyers can follow shared links and scan the QR from another device. WhatsApp determines preview presentation and caching.

## Checks

```sh
npm run typecheck
npm run lint
npm run build
node --experimental-strip-types --test tests/*.test.mjs
```

The card smoke test starts an isolated production server and disposable local database on loopback. Browser checks can use a separate `PROPERTY_PE_DATA_DIR` to keep test leads out of the working collection. To serve a production build locally, use `npm run start -- --port 4173` after stopping the development server.

## Operating limits

A file upload is limited to 4 MB. Uploaded photographs are validated and resized server-side. Price-on-request listings hide the numeric price from public responses. Enquiry and visit forms store requests for the broker to process. The app measures contact-button clicks separately from requests received. The website displays registration details and the official QR supplied by the broker. Verification against regulator records remains the broker's responsibility.
