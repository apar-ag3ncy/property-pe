import 'server-only'
import { createClient } from '@supabase/supabase-js'
import type { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { AppError, isDemo, isPublicPreview } from './validation'
import { gatewayFetch, supabaseConfig } from './config'
import { previewRows } from './sample-catalog'
import { invalidateCatalog } from './catalog-cache'

export type Table =
  | 'agencies'
  | 'profiles'
  | 'developers'
  | 'projects'
  | 'properties'
  | 'property_media'
  | 'enquiries'
  | 'site_visits'
  | 'property_events'
export type Row = Record<string, unknown> & { id: string }
type Filter = Record<string, string>
const tables: Table[] = [
  'agencies',
  'profiles',
  'developers',
  'projects',
  'properties',
  'property_media',
  'enquiries',
  'site_visits',
  'property_events',
]
export const localDir = () =>
  path.resolve(process.env.PROPERTY_PE_DATA_DIR || '.property-pe')
export function cloud(auth = false) {
  const { url, authKey, serviceKey, edgeToken } = supabaseConfig()
  if (auth && edgeToken)
    throw new AppError(403, 'This workspace uses private sign-in.')
  const key = auth || edgeToken ? authKey : serviceKey
  if (!url || !key)
    throw new AppError(503, 'Connect the agency database to continue.')
  return createClient(url, key, {
    global: edgeToken ? { fetch: gatewayFetch(url, edgeToken) } : undefined,
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}
const state = globalThis as typeof globalThis & {
  propertyPeDb?: Promise<DatabaseSync>
}
function guardKey(key: string) {
  if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(key)) throw new Error('Invalid field name')
  return key
}
function snake(key: string) {
  return guardKey(key).replace(/[A-Z]/g, (m) => '_' + m.toLowerCase())
}
function dbFields(data: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(data).map(([k, v]) => [snake(k), v]))
}
function appRow(data: Record<string, unknown>): Row {
  return Object.fromEntries(
    Object.entries(data).map(([k, v]) => [
      k.replace(/_([a-z])/g, (_, s: string) => s.toUpperCase()),
      v,
    ]),
  ) as Row
}
export async function localDb(): Promise<DatabaseSync> {
  if (!isDemo()) throw new AppError(503, 'The local workspace is disabled.')
  if (!state.propertyPeDb)
    state.propertyPeDb = (async () => {
      const { DatabaseSync } = await import('node:sqlite')
      const dir = localDir()
      mkdirSync(dir, { recursive: true, mode: 0o700 })
      const db = new DatabaseSync(path.join(dir, 'workspace.sqlite'))
      db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;')
      tables.forEach((t) =>
        db.exec(
          'CREATE TABLE IF NOT EXISTS ' +
            t +
            ' (id TEXT PRIMARY KEY, record TEXT NOT NULL CHECK(json_valid(record)))',
        ),
      )
      db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS listing_slug ON properties(json_extract(record,'$.slug'));
      CREATE INDEX IF NOT EXISTS listings_by_agency ON properties(json_extract(record,'$.agencyId'));
      CREATE INDEX IF NOT EXISTS media_by_listing ON property_media(json_extract(record,'$.propertyId'));
      CREATE INDEX IF NOT EXISTS listing_views ON property_events(
        json_extract(record,'$.propertyId'),json_extract(record,'$.agencyId')
      ) WHERE json_extract(record,'$.eventType')='view';
      CREATE VIEW IF NOT EXISTS pp_property_view_counts AS
        SELECT p.id, json_object('id',p.id,'viewCount',(
          SELECT count(*) FROM property_events e
          WHERE json_extract(e.record,'$.eventType')='view'
            AND json_extract(e.record,'$.propertyId')=json_extract(p.record,'$.id')
            AND json_extract(e.record,'$.agencyId')=json_extract(p.record,'$.agencyId')
        )) AS record
        FROM properties p;
      CREATE TABLE IF NOT EXISTS local_sessions(token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS workspace_meta(key TEXT PRIMARY KEY, value TEXT NOT NULL);`)
      const { seedLocal } = await import('./seed')
      seedLocal(db)
      db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS one_qr ON property_media(json_extract(record,'$.propertyId')) WHERE json_extract(record,'$.kind')='rera-qr';
        CREATE TRIGGER IF NOT EXISTS protect_published_image BEFORE DELETE ON property_media
        WHEN json_extract(old.record,'$.kind')='image'
          AND EXISTS(SELECT 1 FROM properties p WHERE p.id=json_extract(old.record,'$.propertyId') AND json_extract(p.record,'$.publicationStatus')='published')
          AND NOT EXISTS(SELECT 1 FROM property_media m WHERE json_extract(m.record,'$.propertyId')=json_extract(old.record,'$.propertyId') AND json_extract(m.record,'$.kind')='image' AND m.id<>old.id)
        BEGIN SELECT RAISE(ABORT,'pp_last_photo'); END;
        CREATE TRIGGER IF NOT EXISTS protect_publication BEFORE UPDATE ON properties
        WHEN json_extract(new.record,'$.publicationStatus')='published' AND
          (NOT EXISTS(SELECT 1 FROM property_media m WHERE json_extract(m.record,'$.propertyId')=new.id AND json_extract(m.record,'$.kind')='image')
          OR (coalesce(json_extract(new.record,'$.city'),'')='' AND coalesce(json_extract(new.record,'$.locality'),'')=''
          AND NOT EXISTS(SELECT 1 FROM projects j WHERE j.id=json_extract(new.record,'$.projectId') AND (coalesce(json_extract(j.record,'$.city'),'')<>'' OR coalesce(json_extract(j.record,'$.locality'),'')<>''))))
        BEGIN SELECT RAISE(ABORT,'pp_publication_fields'); END;
        CREATE TRIGGER IF NOT EXISTS protect_project_location BEFORE UPDATE ON projects
        WHEN coalesce(json_extract(new.record,'$.city'),'')='' AND coalesce(json_extract(new.record,'$.locality'),'')='' AND
          EXISTS(SELECT 1 FROM properties p WHERE json_extract(p.record,'$.projectId')=new.id AND json_extract(p.record,'$.publicationStatus')='published' AND coalesce(json_extract(p.record,'$.city'),'')='' AND coalesce(json_extract(p.record,'$.locality'),'')='')
        BEGIN SELECT RAISE(ABORT,'pp_publication_fields'); END;`)
      return db
    })().catch((e) => {
      delete state.propertyPeDb
      throw e
    })
  return state.propertyPeDb
}
function localWhere(filter: Filter) {
  return (
    Object.keys(filter)
      .map((k) =>
        k === 'id'
          ? 'id = ?'
          : "json_extract(record,'$." + guardKey(k) + "') = ?",
      )
      .join(' AND ') || '1 = 1'
  )
}
export function constraintError(message: string): AppError | null {
  if (message.includes('"pp_listing_availability"'))
    return new AppError(409, 'This listing changed. Refresh and try again.')
  if (message === 'pp_last_photo')
    return new AppError(
      409,
      'Add a replacement photo or unpublish the property first.',
    )
  if (message === 'pp_publication_fields')
    return new AppError(
      422,
      'Published properties need a name, a location and a cover photograph.',
    )
  return null
}
function failed(error: { code?: string; message?: string } | null) {
  const constraint = constraintError(error?.message || '')
  if (constraint) throw constraint
  if (error)
    throw new AppError(
      error.code === '23505' ? 409 : 500,
      error.code === '23505'
        ? 'This record already exists.'
        : 'The database could not complete the request.',
    )
}
export async function list(table: Table, filter: Filter = {}): Promise<Row[]> {
  if (isPublicPreview()) {
    const fields = Object.entries(filter)
    return previewRows(table).filter((row) =>
      fields.every(([key, value]) => row[key] === value),
    )
  }
  if (isDemo()) {
    const db = await localDb()
    return db
      .prepare('SELECT record FROM ' + table + ' WHERE ' + localWhere(filter))
      .all(...Object.values(filter))
      .map((r) => JSON.parse(String(r.record)) as Row)
  }
  const result: Row[] = []
  const client = cloud()
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await client
      .from(table)
      .select('*')
      .match(dbFields(filter))
      .order('id')
      .range(offset, offset + 499)
    failed(error)
    result.push(...(data || []).map(appRow))
    if ((data || []).length < 500) break
  }
  return result
}

export async function linked(
  table: Table | 'pp_property_view_counts',
  key: string,
  ids: string[],
): Promise<Row[]> {
  const unique = [...new Set(ids)]
  if (!unique.length) return []
  if (isPublicPreview()) {
    const wanted = new Set(unique)
    return previewRows(table).filter((row) => wanted.has(String(row[key])))
  }
  const field = snake(key),
    result: Row[] = []
  for (let pos = 0; pos < unique.length; pos += 75) {
    const group = unique.slice(pos, pos + 75)
    if (isDemo()) {
      const col =
        key === 'id' ? 'id' : "json_extract(record,'$." + guardKey(key) + "')"
      const rows = (await localDb())
        .prepare(
          'SELECT record FROM ' +
            table +
            ' WHERE ' +
            col +
            ' IN (' +
            group.map(() => '?').join(',') +
            ')',
        )
        .all(...group)
      result.push(...rows.map((row) => JSON.parse(String(row.record)) as Row))
    } else {
      const client = cloud()
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await client
          .from(table)
          .select('*')
          .in(field, group)
          .order('id')
          .range(offset, offset + 499)
        failed(error)
        result.push(...(data || []).map(appRow))
        if ((data || []).length < 500) break
      }
    }
  }
  return result
}
export async function one(table: Table, filter: Filter) {
  return (await list(table, filter))[0] || null
}
export async function insert(table: Table, row: Row) {
  if (isDemo()) {
    const db = await localDb()
    db.prepare('INSERT INTO ' + table + ' (id,record) VALUES (?,?)').run(
      row.id,
      JSON.stringify(row),
    )
    return row
  }
  const { data, error } = await cloud()
    .from(table)
    .insert(dbFields(row))
    .select()
    .single()
  failed(error)
  invalidateCatalog(table)
  return appRow(data)
}
export async function update(
  table: Table,
  filter: Filter,
  patch: Record<string, unknown>,
) {
  if (!Object.keys(filter).length)
    throw new Error('A record filter is required')
  if (isDemo()) {
    const db = await localDb()
    const fields = Object.keys(patch)
    const updates = fields
      .map((k) => "'$." + guardKey(k) + "',json(?)")
      .join(',')
    // json_set retains explicit nulls and applies the patch in a single statement.
    const rows = db
      .prepare(
        'UPDATE ' +
          table +
          ' SET record=json_set(record,' +
          updates +
          ') WHERE ' +
          localWhere(filter) +
          ' RETURNING record',
      )
      .all(
        ...fields.map((k) => JSON.stringify(patch[k])),
        ...Object.values(filter),
      )
    return rows.map((r) => JSON.parse(String(r.record)) as Row)
  }
  const { data, error } = await cloud()
    .from(table)
    .update(dbFields(patch))
    .match(dbFields(filter))
    .select()
  failed(error)
  if (data?.length) invalidateCatalog(table)
  return (data || []).map(appRow)
}
export async function remove(table: Table, filter: Filter) {
  if (!Object.keys(filter).length)
    throw new Error('A record filter is required')
  if (isDemo()) {
    ;(await localDb())
      .prepare('DELETE FROM ' + table + ' WHERE ' + localWhere(filter))
      .run(...Object.values(filter))
    return
  }
  const { error } = await cloud().from(table).delete().match(dbFields(filter))
  failed(error)
  invalidateCatalog(table)
}
export async function limit(key: string, maximum: number, seconds: number) {
  if (isDemo()) {
    const db = await localDb(),
      now = Date.now()
    db.prepare('DELETE FROM rate_limits WHERE expires <= ?').run(now)
    const hit = db
      .prepare(
        'INSERT INTO rate_limits(key,hits,expires) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET hits=hits+1 RETURNING hits',
      )
      .get(key, now + seconds * 1000)
    if (Number(hit?.hits) > maximum)
      throw new AppError(429, 'Please wait before trying again.')
  } else {
    const { data, error } = await cloud().rpc('pp_consume_limit', {
      bucket_key: key,
      max_hits: maximum,
      window_seconds: seconds,
    })
    failed(error)
    if (!data) throw new AppError(429, 'Please wait before trying again.')
  }
}
