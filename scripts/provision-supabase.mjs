// Prepare SQL for the isolated installation. No network calls or plaintext passwords in SQL.
import { mkdir, writeFile } from 'node:fs/promises'
import { createHash, randomBytes, scryptSync } from 'node:crypto'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { z } from 'zod'

async function input(name, hidden = false) {
  if (process.env[name]) return process.env[name]
  if (!process.stdin.isTTY) throw new Error('Missing ' + name)
  const output = hidden
    ? new Writable({
        write(_chunk, _encoding, done) {
          done()
        },
      })
    : process.stdout
  const reader = createInterface({ input: process.stdin, output, terminal: true })
  try {
    process.stdout.write(name + (hidden ? ' (hidden) ' : ' '))
    return await reader.question('')
  } finally {
    reader.close()
    if (hidden) process.stdout.write('\n')
  }
}

async function prepare() {
  const args = process.argv.slice(2)
  if (args.length === 1 && args[0] === '--gateway-hash') {
    const token = await input('PROPERTY_PE_EDGE_TOKEN', true)
    if (!/^[\x21-\x7e]{32,256}$/.test(token))
      throw new Error('Use a random 32–256 character token without spaces.')
    console.log(createHash('sha256').update(token).digest('hex'))
    return
  }
  if (args.length > 1 || (args.length && args[0] !== '--rotate-password'))
    throw new Error('Use --rotate-password or --gateway-hash. Enter credentials at the prompts.')
  const rotate = args[0] === '--rotate-password'
  const email = (await input('PROPERTY_PE_ADMIN_EMAIL')).trim().toLowerCase()
  if (!z.email().max(254).safeParse(email).success || email.includes('$'))
    throw new Error('Enter a valid admin email.')
  const password = await input('PROPERTY_PE_ADMIN_PASSWORD', true)
  if (
    password.trim().length < 12 || password.length > 200 ||
    [email, email.split('@')[0]].includes(password.trim().toLowerCase())
  )
    throw new Error('Choose a unique 12–200 character password for the hosted account.')
  if (!process.env.PROPERTY_PE_ADMIN_PASSWORD &&
      password !== await input('Confirm password', true))
    throw new Error('Passwords differ. Try again.')

  const salt = randomBytes(16).toString('hex')
  const verifier = salt + ':' + scryptSync(password, salt, 64).toString('hex')
  const sql = `-- Private Property Pe administrator setup. Run in the Supabase SQL editor.
begin;
do $setup$
declare
  admin_email constant text := '${email.replaceAll("'", "''")}';
  account_id uuid;
  target_agency uuid;
begin
  ${rotate ? `select p.id into account_id from public.pp_profiles p
    join public.pp_agencies a on p.agency_id=a.id
    where lower(p.email)=admin_email and p.role='admin' and a.slug='property-pe'
    for update of p;
  if account_id is null then raise exception 'Property Pe admin not found'; end if;
  update public.pp_admin_passwords set password_hash='${verifier}' where user_id=account_id;
  if not found then raise exception 'Missing Property Pe login'; end if;
  delete from public.pp_broker_sessions where user_id=account_id;` : `insert into public.pp_agencies(name,slug) values ('Property Pe','property-pe')
    on conflict (slug) do nothing;
  select id into strict target_agency from public.pp_agencies where slug='property-pe';
  insert into public.pp_profiles(agency_id,full_name,email,role)
    values (target_agency,'Property Pe Admin',admin_email,'admin')
    on conflict do nothing returning id into account_id;
  if account_id is null then
    if not exists (
      select 1 from public.pp_profiles p join public.pp_admin_passwords s on s.user_id=p.id
      where lower(p.email)=admin_email and p.agency_id=target_agency and p.role='admin'
    ) then raise exception 'Existing profile conflicts with this setup'; end if;
    raise notice 'Admin exists. Current password and profile preserved.';
  else
    insert into public.pp_admin_passwords(user_id,password_hash)
      values (account_id,'${verifier}');
  end if;`}
end $setup$;
commit;
`
  await mkdir('.property-pe', { recursive: true, mode: 0o700 })
  const file = '.property-pe/admin-' + randomBytes(6).toString('hex') + '.sql'
  await writeFile(file, sql, { mode: 0o600, flag: 'wx' })
  console.log('Private SQL ready in ' + file + '. Apply it to the isolated project only.')
}

prepare().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
