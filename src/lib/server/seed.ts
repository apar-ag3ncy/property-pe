import type { DatabaseSync } from 'node:sqlite'
import { randomBytes, scryptSync } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { localDir, type Row, type Table } from './store'
import { adminUsername } from './config'
import { sampleCatalog, demoAgency } from './sample-catalog'
export { demoAgency }
export const demoUser = 'ce247631-9b45-4bc2-af49-ff22ef894111'
export const demoEmail = 'broker@propertype.example'
export function seedLocal(db: DatabaseSync) {
  db.exec('BEGIN IMMEDIATE')
  try {
    if (
      db
        .prepare("SELECT value FROM workspace_meta WHERE key='initialized'")
        .get()
    ) {
      db.exec('COMMIT')
      return
    }
    const add = (table: Table, row: Row) =>
      db
        .prepare('INSERT INTO ' + table + '(id,record) VALUES (?,?)')
        .run(row.id, JSON.stringify(row))
    const catalog = sampleCatalog(new Date().toISOString())
    add('agencies', catalog.agencies[0])
    for (const row of catalog.properties)
      add('properties', { ...row, createdBy: demoUser })
    for (const row of catalog.property_media) add('property_media', row)
    add('profiles', {
      id: demoUser,
      agencyId: demoAgency,
      email: demoEmail,
      fullName: 'Demo broker',
      role: 'broker',
    })
    const password =
      process.env.PROPERTY_PE_DEMO_PASSWORD ||
      randomBytes(20).toString('base64url')
    const salt = randomBytes(16).toString('hex')
    db.prepare(
      "INSERT INTO workspace_meta(key,value) VALUES ('password',?)",
    ).run(salt + ':' + scryptSync(password, salt, 64).toString('hex'))
    writeFileSync(
      path.join(localDir(), 'demo-login'),
      JSON.stringify({ email: demoEmail, username: adminUsername, password }),
      { mode: 0o600 },
    )
    db.prepare(
      "INSERT INTO workspace_meta(key,value) VALUES ('initialized','1')",
    ).run()
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}
