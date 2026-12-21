import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import { disconnect } from '../src/config/db.js'
import { createVercelApp } from '../src/vercel.js'

const secret = () => randomBytes(32).toString('hex')
const account = { email: 'editor@example.org', password: secret() }

async function localServer(t, handler) {
  const server = createServer(handler).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise((resolve) => server.close(resolve)))
  const origin = 'http://127.0.0.1:' + server.address().port
  return async (url, { method = 'GET', body, expected = 200, token, headers } = {}) => {
    const res = await fetch(origin + '/api/' + url, {
      method,
      headers: {
        Origin: origin,
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: 'Bearer ' + token }),
        ...headers,
      },
      ...(body && { body: JSON.stringify(body) }),
    })
    const value = await res.json()
    assert.equal(res.status, expected, method + ' ' + url + ' ' + (value.code || value.message || ''))
    assert.match(res.headers.get('cache-control'), /no-store/)
    return value
  }
}

test('incomplete server settings return safe JSON rather than HTML or a demo login', async (t) => {
  const hidden = secret()
  const request = await localServer(t, createVercelApp({ MONGO_URI: hidden }))
  const error = await request('health', { expected: 503 })
  assert.equal(error.code, 'CONFIG_REQUIRED')
  assert.ok(!JSON.stringify(error).includes(hidden))
})

test('Vercel startup, concurrent reads, existing data, same-origin requests and shared limits', async (t) => {
  const db = await MongoMemoryServer.create({
    binary: { version: '7.0.24' },
    instance: { args: process.platform === 'win32' ? [] : ['--nounixsocket'] },
  })
  t.after(async () => { await disconnect(); await db.stop() })
  const settings = { MONGO_URI: db.getUri('vercel_test'), JWT_SECRET: secret() }
  const noOwner = await localServer(t, createVercelApp(settings))
  assert.equal((await noOwner('health', { expected: 503 })).code, 'OWNER_SETUP_REQUIRED')
  const env = { ...settings, ADMIN_EMAIL: account.email, ADMIN_PASSWORD: account.password }
  const first = await localServer(t, createVercelApp(env))
  const second = await localServer(t, createVercelApp(env))
  const [profile, projects, health] = await Promise.all([
    first('profile'), first('projects'), second('health'),
    second('experience'), second('blogs'), first('articles'), first('education'),
  ])
  assert.ok(projects.length)
  assert.deepEqual(health, { ok: true })
  await first('profile', { expected: 403, headers: { Origin: 'https://foreign.example.org' } })
  await first('blogs?all=1', { expected: 401 })
  await first('messages', { expected: 401 })
  const { token } = await first('auth/login', { method: 'POST', body: account })
  assert.ok(token)
  assert.equal((await second('auth/me', { token })).email, account.email)
  const original = await second('changes')
  const contact = { name: 'Visitor', email: 'user@example.org', subject: 'Hello', message: 'New inquiry' }
  await first('messages', { method: 'POST', body: contact, expected: 201 })
  assert.deepEqual(await second('changes'), original)
  await first('profile', { method: 'PUT', body: { ...profile, name: 'Persisted' }, token })
  assert.notDeepEqual(await second('changes'), original)
  const backup = await first('backup', { token })
  assert.ok(!('publicVersion' in backup))
  await second('backup', { token, method: 'PUT', body: backup })
  // A new instance must not overwrite the owner or invalidate an existing session.
  await disconnect()
  const restarted = await localServer(t, createVercelApp({
    ...env, ADMIN_EMAIL: 'other@example.org', ADMIN_PASSWORD: secret(),
  }))
  assert.equal((await restarted('profile')).name, 'Persisted')
  assert.equal((await restarted('auth/me', { token })).email, account.email)
  assert.equal((await restarted('messages', { token }))[0].message, contact.message)
  assert.ok(Array.isArray(await restarted('blogs?all=1', { token })))
  assert.deepEqual(await noOwner('health'), { ok: true })
  for (let i = 0; i < 7; i++) {
    await (i % 2 ? first : restarted)('messages', { method: 'POST', body: contact, expected: 201 })
  }
  await second('messages', { method: 'POST', body: contact, expected: 429 })
  await second('nonsense', { expected: 404 })
})
