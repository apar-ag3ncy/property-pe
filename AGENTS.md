<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Property Pe implementation

Preserve the single-column phone layout below 768 CSS pixels. Use responsive tablet and desktop layouts for the public pages and broker workspace above that breakpoint. Use the monochrome logo from `public/brand` and the self-hosted Property DIN family. Use the shared public presentation helpers for prices, locations and card URLs.

Public pages read published projections from `src/lib/server/data.ts`. Keep raw brokerage data, credentials, uploads and session operations on the server. New tenant-owned operations must scope both the record and its agency. Use Zod validation at the request boundary. Add schema updates under `supabase/migrations` when changing persisted fields.

Use `npm run dev -- --port 4173` for the local demo, `npm run typecheck` and `npm run lint` for static checks, and `npm run build` before production smoke tests. Test mutations in a separate `PROPERTY_PE_DATA_DIR`. See README.md for the Supabase schema, environment configuration and release procedure.
