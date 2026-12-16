import assert from 'node:assert/strict'
import test from 'node:test'
import { signIn, startDemo } from './demo.mjs'

test('public navigation omits agent links while the dashboard bookmark still works', async (t) => {
  const { origin, directory } = await startDemo(t)
  for (const pathname of ['/', '/saved', '/visits', '/p/palm-court-1001']) {
    const response = await fetch(origin + pathname, { redirect: 'error' })
    assert.equal(response.status, 200, pathname)
    const html = await response.text()
    assert.doesNotMatch(html, /href="\/(?:login|dashboard)\b|Agent login/i, pathname)
    for (const href of ['/', '/saved', '/visits']) {
      assert.ok(html.includes(`href="${href}"`), `Missing ${href} on ${pathname}`)
    }
  }

  const login = await fetch(origin + '/dashboard')
  assert.equal(login.url, origin + '/login')
  assert.match(await login.text(), /type="password"/)
  const cookie = await signIn(origin, directory)
  const workspace = await fetch(origin + '/dashboard', {
    headers: { cookie },
    redirect: 'error',
  })
  assert.equal(workspace.status, 200)
  assert.match(await workspace.text(), /href="\/dashboard\/properties"/)
})
