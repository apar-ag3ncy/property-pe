import { z } from 'zod'
import { NextResponse } from 'next/server'
import { previewWidths } from '@/lib/photo-preview'
import * as rules from '@/lib/server/validation'
import * as auth from '@/lib/server/auth'
import * as data from '@/lib/server/data'
import { list, one, update, constraintError } from '@/lib/server/store'
import { adminUsername } from '@/lib/server/config'
import {
  analyticsConfig,
  periodSchema,
  propertyTraffic,
} from '@/lib/server/cloudflare'
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ resource: string[] }> }
const signInCredentials = rules.login.extend({
  email: z.preprocess(
    (input) =>
      typeof input === 'string' && input.trim().toLowerCase() === adminUsername
        ? auth.usernameEmail() ?? input
        : input,
    rules.login.shape.email,
  ),
})
const reply = (value: unknown, status = 200) =>
  NextResponse.json(
    { data: value },
    { status, headers: { 'Cache-Control': 'private, no-store' } },
  )
async function json(req: Request) {
  if (!req.headers.get('content-type')?.includes('application/json'))
    throw new rules.AppError(415, 'Send JSON for this request.')
  if (Number(req.headers.get('content-length') || 0) > 64000)
    throw new rules.AppError(413, 'The submitted details are too long.')
  const reader = req.body?.getReader()
  if (!reader) throw new rules.AppError(400, 'Enter the required details.')
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    size += value.length
    if (size > 64000) {
      await reader.cancel()
      throw new rules.AppError(413, 'The submitted details are too long.')
    }
    chunks.push(value)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString())
  } catch {
    throw new rules.AppError(400, 'Check the submitted details.')
  }
}
async function handle(req: Request, ctx: Context) {
  try {
    const parts = (await ctx.params).resource
    const [route, id, action] = parts,
      method = req.method
    const get = method === 'GET',
      post = method === 'POST',
      patch = method === 'PATCH',
      del = method === 'DELETE'
    if (!get) {
      if (rules.isPublicPreview())
        throw new rules.AppError(403, 'This sample preview is read-only.')
      auth.sameOrigin(req)
    }
    if (parts.length > 3) throw new rules.AppError(404, 'Page not found.')
    if (route === 'auth' && parts.length === 2) {
      if (get && id === 'session')
        return reply({
          session: await auth.getSession(),
          demoLogin: await auth.getDemoLogin(),
        })
      if (post && id === 'login') {
        const p = signInCredentials.parse(await json(req))
        return reply(await auth.signIn(p.email, p.password, req))
      }
      if (post && id === 'logout') {
        await auth.signOut()
        return reply(true)
      }
      if (id === 'reset' && auth.privateSignIn())
        throw new rules.AppError(403, 'Contact your agency to reset your password.')
      if (post && id === 'reset') {
        const p = rules.recovery.parse(await json(req))
        await auth.startReset(p.email, req)
        return reply(true)
      }
      if (method === 'PUT' && id === 'reset') {
        const p = rules.newPassword.parse(await json(req))
        await auth.finishReset(p.accessToken, p.refreshToken, p.password)
        return reply(true)
      }
    }
    if (get && route === 'public' && id === 'properties') {
      const result = action
        ? await data.getPublishedProperty(action)
        : await data.getPublishedProperties()
      if (!result) throw new rules.AppError(404, 'Property not found.')
      return reply(result)
    }
    if (get && route === 'media' && parts.length === 2) {
      z.string().uuid().parse(id)
      const params = new URL(req.url).searchParams
      const listing = z.string().uuid().nullable().parse(params.get('listing'))
      const width = z.enum(previewWidths).nullable().parse(params.get('w'))
      if (width && !listing)
        throw new rules.AppError(400, 'A photo preview requires a listing.')
      const media = await data.resolveMedia(id, listing, width)
      if (!media) throw new rules.AppError(404, 'File not found.')
      const cacheHeaders: Record<string, string> = media.etag
        ? { ETag: media.etag, 'Cache-Control': 'private, no-cache, must-revalidate' }
        : { 'Cache-Control': 'private, no-store' }
      if (media.etag && req.headers.get('if-none-match') === media.etag)
        return new Response(null, { status: 304, headers: cacheHeaders })
      const file = await media.read()
      if (!file) throw new rules.AppError(404, 'File not found.')
      return new Response(new Uint8Array(file.bytes).buffer, {
        headers: {
          'Content-Type': file.contentType,
          ...cacheHeaders,
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy': "default-src 'none'; sandbox",
          'Content-Disposition':
            (file.contentType === 'application/pdf' ? 'attachment' : 'inline') +
            "; filename*=UTF-8''" +
            encodeURIComponent(file.name),
        },
      })
    }
    const leadTable =
      route === 'enquiries'
        ? 'enquiries'
        : route === 'site-visits'
          ? 'site_visits'
          : null
    if (post && leadTable && !id) {
      const p = (leadTable === 'enquiries' ? rules.enquiry : rules.visit).parse(
        await json(req),
      )
      await auth.requestLimit(req, 'leads', 12, 15 * 60)
      return reply(await data.newLead(leadTable, p), 201)
    }
    if (post && route === 'events' && !id) {
      const p = rules.event.parse(await json(req))
      await auth.requestLimit(req, 'events', 240, 600)
      await data.recordEvent(p.propertyId, p.eventType, p.source || 'public')
      return reply(true, 201)
    }
    const s = await auth.requireSession()
    if (route === 'overview' && get && !id) return reply(await data.overview(s))
    if (route === 'analytics' && get && parts.length === 1) {
      const period = periodSchema.parse(
        new URL(req.url).searchParams.get('period') ?? '24h',
      )
      const config = analyticsConfig.safeParse({
        account: process.env.CLOUDFLARE_ACCOUNT_ID,
        site: process.env.CLOUDFLARE_SITE_TAG,
        token: process.env.CLOUDFLARE_ANALYTICS_TOKEN,
      })
      if (!config.success)
        throw new rules.AppError(
          503,
          'Cloudflare reporting is not configured for this workspace.',
        )

      const listings = await data.publishedListingsForAnalytics(s)
      const adminEmail = auth.usernameEmail()
      const includePublicPages =
        !!adminEmail && s.email.toLowerCase() === adminEmail.toLowerCase()
      try {
        return reply(
          await propertyTraffic(
            config.data,
            period,
            s.agencyId,
            listings,
            includePublicPages,
          ),
        )
      } catch {
        // Upstream errors may include account identifiers or query details.
        throw new rules.AppError(
          502,
          'Cloudflare could not load these views. Try again shortly.',
        )
      }
    }
    if (route === 'properties') {
      if (get && !action)
        return reply(
          id ? await data.readOwned(id, s) : await data.ownProperties(s),
        )
      if (post && !id)
        return reply(
          await data.createProperty(rules.property.parse(await json(req)), s),
          201,
        )
      if (patch && id && !action)
        return reply(
          await data.editProperty(id, rules.property.parse(await json(req)), s),
        )
      if (post && id && (action === 'publish' || action === 'unpublish'))
        return reply(
          await data.setPublication(
            id,
            action === 'publish' ? 'published' : 'draft',
            s,
          ),
        )
      if (del && id && !action)
        return reply(await data.setPublication(id, 'archived', s))
    }
    if (post && route === 'uploads' && !id) {
      const bytes = Number(req.headers.get('content-length') || 0)
      if (bytes > 4.2 * 1024 * 1024)
        throw new rules.AppError(413, 'Choose a file under 4 MB.')
      if (!req.headers.get('content-type')?.includes('multipart/form-data'))
        throw new rules.AppError(415, 'Choose a file to upload.')
      const reader = req.body?.getReader()
      if (!reader) throw new rules.AppError(400, 'Choose a file to upload.')
      const chunks: Uint8Array[] = []
      let received = 0
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        received += value.length
        if (received > 4.2 * 1024 * 1024) {
          await reader.cancel()
          throw new rules.AppError(413, 'Choose a file under 4 MB.')
        }
        chunks.push(value)
      }
      const form = await new Response(Buffer.concat(chunks), {
        headers: { 'Content-Type': req.headers.get('content-type')! },
      }).formData()
      const pid = z.string().uuid().parse(form.get('propertyId')),
        kind = rules.mediaKind.parse(form.get('kind') || 'image'),
        file = form.get('file')
      if (!(file instanceof File))
        throw new rules.AppError(400, 'Choose a file to upload.')
      return reply(await data.uploadMedia(pid, file, kind, s), 201)
    }
    if (del && route === 'media' && id && !action) {
      await data.deleteMedia(id, s)
      return reply(true)
    }
    if ((route === 'projects' || route === 'developers') && !action) {
      if (get) {
        if (!id) return reply(await list(route, { agencyId: s.agencyId }))
        const r = await one(route, { id, agencyId: s.agencyId })
        if (!r) throw new rules.AppError(404, 'Record not found.')
        return reply(r)
      }
      if ((post && !id) || (patch && id)) {
        const p = (route === 'projects' ? rules.project : rules.company).parse(
          await json(req),
        )
        return reply(await data.saveCatalog(route, id, p, s), post ? 201 : 200)
      }
      if (del && id) {
        await data.deleteCatalog(route, id, s)
        return reply(true)
      }
    }
    if (leadTable && !action) {
      if (get && !id) return reply(await data.leadList(leadTable, s))
      if (patch && id) {
        const p = z
          .object({
            status:
              leadTable === 'enquiries'
                ? rules.enquiryStatus
                : rules.visitStatus,
          })
          .parse(await json(req))
        const [row] = await update(leadTable, { id, agencyId: s.agencyId }, p)
        if (!row) throw new rules.AppError(404, 'Request not found.')
        return reply(row)
      }
    }
    if (route === 'settings' && !id) {
      if (get) return reply(await data.getAgency(s.agencyId))
      if (patch) {
        const p = rules.agency.parse(await json(req))
        await update(
          'agencies',
          { id: s.agencyId },
          { ...p, updatedAt: rules.now() },
        )
        return reply(await data.getAgency(s.agencyId))
      }
    }
    throw new rules.AppError(404, 'Page not found.')
  } catch (e) {
    const constraint = e instanceof Error ? constraintError(e.message) : null
    if (constraint)
      return NextResponse.json(
        { error: constraint.message },
        { status: constraint.status },
      )
    if (e instanceof z.ZodError)
      return NextResponse.json(
        {
          error: e.issues
            .map((i) =>
              [i.path.join('.'), i.message].filter(Boolean).join(' — '),
            )
            .slice(0, 3)
            .join('. '),
        },
        { status: 400 },
      )
    if (e instanceof rules.AppError)
      return NextResponse.json(
        { error: e.message },
        { status: e.status, headers: { 'Cache-Control': 'private, no-store' } },
      )
    console.error(
      'Property Pe request failed',
      e instanceof Error ? e.name : 'Unknown error',
    )
    return NextResponse.json(
      { error: 'The request could not be completed. Please try again.' },
      { status: 500 },
    )
  }
}
export {
  handle as GET,
  handle as POST,
  handle as PATCH,
  handle as PUT,
  handle as DELETE,
}
