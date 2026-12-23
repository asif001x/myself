import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import { createApp } from '../src/app.js'
import { connect, disconnect } from '../src/config/db.js'
import { runtimeEnv, seedEnv } from '../src/config/env.js'
import { Portfolio, portfolioId } from '../src/models/Portfolio.js'
import { seedDatabase } from '../src/utils/seed.js'
import { initialData } from '../src/utils/portfolio.js'

let mongo, server, url, token
const origin = 'http://localhost:5173'
const credentials = { email: 'owner@example.org', password: randomBytes(24).toString('hex') }
const contact = {
  email: 'sender@example.org',
  name: 'Sender',
  subject: 'Question',
  message: 'Could we talk about the project?',
}

async function request(path, { method = 'GET', auth = false, body, headers = {}, status = 200 } = {}) {
  const response = await fetch(url + path, {
    method,
    headers: {
      ...(auth && { Authorization: 'Bearer ' + token }),
      ...(body && { 'Content-Type': 'application/json' }),
      ...headers,
    },
    ...(body && { body: JSON.stringify(body) }),
  })
  const data = await response.json()
  assert.equal(
    response.status,
    status,
    method + ' ' + path + ': ' + (data.message || 'unexpected status'),
  )
  if (status >= 400) assert.equal(typeof data.message, 'string')
  assert.equal(response.headers.get('cache-control'), 'no-store')
  return data
}

before(async () => {
  // This suite never reads MONGO_URI or the owner account from a real installation.
  mongo = await MongoMemoryServer.create({
    binary: { version: '7.0.24' },
    instance: { args: process.platform === 'win32' ? [] : ['--nounixsocket'] },
  })
  const config = runtimeEnv({
    MONGO_URI: mongo.getUri('portfolio_test'),
    CORS_ORIGIN: origin,
    JWT_SECRET: randomBytes(48).toString('base64url'),
  })
  await connect(config.MONGO_URI)
  await seedDatabase(credentials.email, credentials.password)
  server = createApp(config).listen(0, '127.0.0.1')
  await once(server, 'listening')
  url = 'http://127.0.0.1:' + server.address().port + '/api'
  ;({ token } = await request('/auth/login', { method: 'POST', body: credentials }))
})

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve))
  await disconnect()
  await mongo?.stop()
})

test('configuration is validated without printing secret values', () => {
  assert.throws(() => runtimeEnv({ CORS_ORIGIN: '*', JWT_SECRET: 'short' }), /CORS_ORIGIN/)
  assert.throws(() => seedEnv({ ADMIN_PASSWORD: 'short' }), /ADMIN_PASSWORD/)
})

test('readiness, allowed origin and blocked origin', async () => {
  assert.deepEqual(await request('/health'), { ok: true })
  const response = await fetch(url + '/projects', { headers: { Origin: origin } })
  assert.equal(response.headers.get('access-control-allow-origin'), origin)
  await response.json()
  await request('/projects', { headers: { Origin: 'https://unknown.example.org' }, status: 403 })
})

test('admin sign-in and protected operations', async () => {
  assert.deepEqual(await request('/auth/me', { auth: true }), { email: credentials.email })
  await request('/auth/login', {
    method: 'POST',
    body: { ...credentials, password: 'bad input' },
    status: 401,
  })
  for (const endpoint of ['/auth/me', '/messages', '/blogs?all=1', '/backup', '/history']) {
    await request(endpoint, { status: 401 })
  }
  await request('/history', { method: 'DELETE', status: 401 })
  await request('/auth/password', { method: 'PUT', body: {}, status: 401 })
  await request('/cv', { method: 'PUT', body: {}, status: 401 })
  await request('/cv/visibility', { method: 'PUT', body: {}, status: 401 })
  await request('/cv', { method: 'DELETE', status: 401 })
  await request('/cv?all=1', { status: 401 })
  await request('/cv/download?all=1', { status: 401 })
  await request('/reset', { method: 'POST', status: 401 })
  await request('/profile', { method: 'PUT', body: {}, status: 401 })
  await request('/backup', { method: 'PUT', body: {}, status: 401 })
})

test('seed is serialized exactly and public profile updates persist', async () => {
  const seed = initialData()
  assert.deepEqual(await request('/backup', { auth: true }), seed)
  const updated = { ...seed.profile, name: 'New name' }
  await request('/profile', { method: 'PUT', auth: true, body: updated })
  assert.deepEqual(await request('/profile'), updated)
  await request('/profile', { method: 'PUT', auth: true, body: seed.profile })
})

test('full CRUD for every public list including draft visibility and retained order', async () => {
  const seed = initialData()
  const rows = {
    projects: seed.projects[0],
    education: seed.education[0],
    experience: {
      role: 'Developer',
      organization: 'Team',
      dates: '',
      location: '',
      highlights: ['One'],
    },
    articles: seed.articles[0],
    blogs: {
      title: 'Test post',
      tag: 'MERN',
      readTime: '2 min',
      date: '2026-03-12',
      body: 'Test',
      published: false,
      coverUrl: '',
    },
  }
  for (const [key, originRow] of Object.entries(rows)) {
    const { id: _id, ...body } = originRow
    const path = '/' + key
    await request(path, { method: 'POST', body, status: 401 })
    const saved = await request(path, { method: 'POST', body, auth: true, status: 201 })
    assert.match(saved.id, /^[0-9a-f]{24}$/)
    const list = await request(key === 'blogs' ? path + '?all=1' : path, { auth: true })
    assert.deepEqual(list[0], saved)
    if (key === 'blogs') {
      assert.equal(
        (await request(path)).some((row) => row.id === saved.id),
        false,
      )
      body.published = true
    }
    const field = { education: 'degree', experience: 'role' }[key] || 'title'
    body[field] = 'Updated'
    const rowPath = path + '/' + saved.id
    await request(rowPath, { method: 'PUT', body, auth: true })
    assert.deepEqual((await request(path))[0], { ...body, id: saved.id })
    await request(rowPath, { method: 'DELETE', auth: true })
    await request(rowPath, { method: 'DELETE', auth: true, status: 404 })
  }
  assert.deepEqual(await request('/backup', { auth: true }), seed)
})

test('contact submission, concurrent writes, inbox visibility and read state', async () => {
  const before = (await request('/messages', { auth: true })).length
  const submissions = Array.from({ length: 5 }, (_, index) => ({
    ...contact,
    subject: 'Inquiry ' + index,
  }))
  const result = await Promise.all(
    submissions.map((body) => request('/messages', { method: 'POST', body, status: 201 })),
  )
  for (const response of result) assert.deepEqual(response, { ok: true })
  const rows = await request('/messages', { auth: true })
  assert.equal(rows.length, before + 5)
  const item = rows[0]
  assert.equal(item.read, false)
  assert.ok(Date.parse(item.createdAt))
  const path = '/messages/' + item.id
  await request(path, {
    method: 'PUT',
    auth: true,
    body: { read: true, email: 'changed@example.org' },
    status: 400,
  })
  await request(path, { method: 'PUT', auth: true, body: { read: true } })
  assert.deepEqual((await request('/messages', { auth: true }))[0], { ...item, read: true })
  await request(path, { method: 'DELETE', auth: true })
  assert.equal((await request('/messages', { auth: true })).length, before + 4)
  const db = await Portfolio.findById(portfolioId).lean()
  assert.equal(db.bytes, Buffer.byteLength(JSON.stringify(await request('/backup', { auth: true }))))
})

test('export, reset, validated import, and failure without partial changes', async () => {
  const original = await request('/backup', { auth: true })
  assert.ok(original.messages.length > 0)
  await request('/reset', { method: 'POST', auth: true })
  assert.deepEqual(await request('/backup', { auth: true }), initialData())
  await request('/backup', { method: 'PUT', auth: true, body: original })
  const invalid = { ...original, projects: [...original.projects, original.projects[0]] }
  await request('/backup', { method: 'PUT', auth: true, body: invalid, status: 400 })
  assert.deepEqual(await request('/backup', { auth: true }), original)
})

test('malformed data and unsupported routes return JSON errors', async () => {
  await request('/messages', { method: 'POST', body: { ...contact, read: true }, status: 400 })
  await request('/articles/bad-id', { method: 'DELETE', auth: true, status: 400 })
  await request('/profile', { method: 'PUT', auth: true, body: { name: 'Missing fields' }, status: 400 })
  await request('/unknown', { status: 404 })
  await request('/projects', {
    method: 'POST',
    body: {},
    auth: true,
    headers: { 'Content-Type': 'text/plain' },
    status: 415,
  })
})

test('message headroom and total backup limit', async () => {
  const data = await request('/backup', { auth: true })
  const large = {
    ...data,
    blogs: Array.from({ length: 48 }, (_, index) => ({
      id: index.toString(16).padStart(24, '0'),
      title: 'Large item',
      tag: 'MERN',
      readTime: '2 min',
      date: '2026-01-01',
      published: true,
      body: 'a'.repeat(80000),
      coverUrl: '',
    })),
  }
  await request('/backup', { method: 'PUT', auth: true, body: large })
  await request('/messages', { method: 'POST', body: contact, status: 503 })
  const tooLarge = { ...large, blogs: large.blogs.map((row) => ({ ...row, body: 'é'.repeat(48000) })) }
  await request('/backup', { method: 'PUT', auth: true, body: tooLarge, status: 400 })
  await request('/backup', { method: 'PUT', auth: true, body: data })
})

test('re-seeding changes credentials, revokes existing tokens and retains all content', async () => {
  const original = await request('/backup', { auth: true })
  const next = { ...credentials, password: randomBytes(24).toString('hex') }
  await seedDatabase(next.email, next.password)
  await request('/auth/me', { auth: true, status: 401 })
  ;({ token } = await request('/auth/login', { method: 'POST', body: next }))
  credentials.password = next.password
  assert.deepEqual(await request('/backup', { auth: true }), original)
})

test('live events send only the changed public resource name', async () => {
  const abort = new AbortController()
  const timeout = setTimeout(() => abort.abort(), 5000)
  try {
    const stream = await fetch(url + '/events', { signal: abort.signal })
    assert.match(stream.headers.get('content-type'), /^text\/event-stream/)
    const reader = stream.body.pipeThrough(new TextDecoderStream()).getReader()
    const profile = await request('/profile')
    await request('/profile', { method: 'PUT', auth: true, body: profile })
    let text = ''
    while (!text.includes('data: ')) text += (await reader.read()).value
    assert.match(text, /data: {"resource":"profile"}\n\n/)
    assert.ok(!text.includes(profile.email))
    await reader.cancel()
  } finally {
    abort.abort()
    clearTimeout(timeout)
  }
})

test('admin change history logs edits with timestamps, ignores public messages, and can be cleared', async () => {
  await request('/history', { method: 'DELETE', auth: true })
  assert.deepEqual(await request('/history', { auth: true }), [])

  // Public contact submission must not appear in admin change history.
  await request('/messages', { method: 'POST', body: contact, status: 201 })
  assert.deepEqual(await request('/history', { auth: true }), [])

  const profile = await request('/profile')
  await request('/profile', { method: 'PUT', auth: true, body: { ...profile, name: 'History Check' } })
  const created = await request('/projects', {
    method: 'POST',
    auth: true,
    status: 201,
    body: {
      title: 'Audit Tracker',
      category: 'Full-Stack',
      summary: 'Tracks admin changes',
      tech: ['React', 'Node.js'],
      demoUrl: '',
      githubUrl: '',
      featured: false,
      art: 'code',
    },
  })
  const { id, ...projectBody } = created
  await request('/projects/' + id, {
    method: 'PUT',
    auth: true,
    body: { ...projectBody, featured: true },
  })
  await request('/projects/' + id, { method: 'DELETE', auth: true })
  await request('/profile', { method: 'PUT', auth: true, body: profile })

  const history = await request('/history', { auth: true })
  assert.equal(history.length, 5)
  assert.equal(history[0].resource, 'profile')
  assert.equal(history[0].action, 'updated')
  assert.match(history[0].summary, /Display name/)
  assert.equal(history[1].resource, 'projects')
  assert.equal(history[1].action, 'deleted')
  assert.equal(history[1].target, 'Audit Tracker')
  assert.equal(history[2].summary, 'Marked project as featured')
  assert.equal(history[3].action, 'created')
  assert.equal(history[3].target, 'Audit Tracker')
  for (const entry of history) {
    assert.ok(Number.isFinite(Date.parse(entry.createdAt)))
  }

  await request('/history', { method: 'DELETE', auth: true })
  assert.deepEqual(await request('/history', { auth: true }), [])
})

test('admin password change rotates session, rejects old credentials and logs history', async () => {
  await request('/history', { method: 'DELETE', auth: true })
  const oldToken = token
  await request('/auth/password', {
    method: 'PUT',
    auth: true,
    body: { currentPassword: 'wrong-password', newPassword: 'NewSecurePassword!99' },
    status: 400,
  })
  await request('/auth/password', {
    method: 'PUT',
    auth: true,
    body: { currentPassword: credentials.password, newPassword: 'short' },
    status: 400,
  })
  await request('/auth/password', {
    method: 'PUT',
    auth: true,
    body: { currentPassword: credentials.password, newPassword: credentials.password },
    status: 400,
  })
  const nextPassword = randomBytes(20).toString('hex')
  const rotated = await request('/auth/password', {
    method: 'PUT',
    auth: true,
    body: { currentPassword: credentials.password, newPassword: nextPassword },
  })
  assert.ok(rotated.token && rotated.token !== oldToken)
  // Old session must be revoked immediately.
  await request('/auth/me', { auth: true, status: 401 })
  // Update active test token & credentials.
  token = rotated.token
  credentials.password = nextPassword
  assert.deepEqual(await request('/auth/me', { auth: true }), { email: credentials.email })
  const loginRes = await request('/auth/login', { method: 'POST', body: credentials })
  token = loginRes.token
  const history = await request('/history', { auth: true })
  assert.equal(history[0].resource, 'security')
  assert.equal(history[0].target, 'Admin password')
})

test('CV upload, public metadata & PDF download, replace, delete, and history logging', async () => {
  await request('/history', { method: 'DELETE', auth: true })
  assert.deepEqual(await request('/cv'), { available: false })
  await request('/cv/download', { status: 404 })

  const badPdf = Buffer.from('not a pdf file').toString('base64')
  await request('/cv', {
    method: 'PUT',
    auth: true,
    body: { filename: 'resume.pdf', data: badPdf },
    status: 400,
  })

  const pdfBytes = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n')
  const uploaded = await request('/cv', {
    method: 'PUT',
    auth: true,
    body: { filename: '../My Resume (2026).pdf', data: pdfBytes.toString('base64') },
  })
  assert.equal(uploaded.available, true)
  assert.equal(uploaded.visible, true)
  assert.equal(uploaded.filename, 'My Resume (2026).pdf')
  assert.equal(uploaded.size, pdfBytes.length)
  assert.ok(Number.isFinite(Date.parse(uploaded.updatedAt)))

  const { visible: _visible, ...publicExpected } = uploaded
  const publicMeta = await request('/cv')
  assert.deepEqual(publicMeta, publicExpected)

  const downloadRes = await fetch(url + '/cv/download')
  assert.equal(downloadRes.status, 200)
  assert.equal(downloadRes.headers.get('content-type'), 'application/pdf')
  assert.match(downloadRes.headers.get('content-disposition'), /^attachment; filename="My Resume \(2026\)\.pdf"/)
  const downloaded = Buffer.from(await downloadRes.arrayBuffer())
  assert.deepEqual(downloaded, pdfBytes)

  const inlineRes = await fetch(url + '/cv/download?inline=1')
  assert.equal(inlineRes.status, 200)
  assert.match(inlineRes.headers.get('content-disposition'), /^inline;/)

  // Hide CV from public viewers while keeping admin access intact.
  const hidden = await request('/cv/visibility', {
    method: 'PUT',
    auth: true,
    body: { visible: false },
  })
  assert.equal(hidden.visible, false)
  assert.deepEqual(await request('/cv'), { available: false })
  await request('/cv/download', { status: 404 })
  assert.equal((await request('/cv?all=1', { auth: true })).visible, false)
  const adminHiddenDownload = await fetch(url + '/cv/download?all=1', {
    headers: { Authorization: 'Bearer ' + token },
  })
  assert.equal(adminHiddenDownload.status, 200)

  // Replacing while hidden keeps it hidden until turned back on.
  const pdfBytesV2 = Buffer.from('%PDF-1.7\n% Updated version\n%%EOF\n')
  const replaced = await request('/cv', {
    method: 'PUT',
    auth: true,
    body: { filename: 'Updated_CV', data: pdfBytesV2.toString('base64') },
  })
  assert.equal(replaced.visible, false)
  assert.deepEqual(await request('/cv'), { available: false })

  // Turn visibility back on for public viewers.
  const shown = await request('/cv/visibility', {
    method: 'PUT',
    auth: true,
    body: { visible: true },
  })
  assert.equal(shown.visible, true)
  assert.equal((await request('/cv')).filename, 'Updated_CV.pdf')

  await request('/cv', { method: 'DELETE', auth: true })
  assert.deepEqual(await request('/cv'), { available: false })
  await request('/cv/download', { status: 404 })

  const history = await request('/history', { auth: true })
  assert.equal(history.length, 5)
  assert.equal(history[0].resource, 'cv')
  assert.equal(history[0].action, 'deleted')
  assert.equal(history[1].summary, 'Shown CV to public viewers')
  assert.equal(history[2].action, 'updated')
  assert.equal(history[3].summary, 'Hidden CV from public viewers')
  assert.equal(history[4].action, 'created')
})
