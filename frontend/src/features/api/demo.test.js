import test from 'node:test'
import assert from 'node:assert/strict'
import { demoRequest } from './demo.js'
import { demoDataKey, demoLogin, sessionKey } from './settings.js'
import seed from '../../data/seed.json' with { type: 'json' }

function memoryStorage() {
  const data = new Map()
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  }
}

const message = { name: 'Ada', email: 'ada@example.com', subject: 'Hello', message: 'Project inquiry' }

async function setup() {
  const storage = memoryStorage()
  const visitor = (url, method = 'GET', body) => demoRequest({ url, method, body }, null, storage)
  const { data } = await visitor('auth/login', 'POST', demoLogin)
  const admin = (url, method = 'GET', body) => demoRequest({ url, method, body }, data.token, storage)
  return { visitor, admin, storage }
}

test('anonymous users can read public content only and sessions expire', async () => {
  const { visitor, admin, storage } = await setup()
  assert.equal((await admin('auth/me')).data.email, demoLogin.email)
  assert.equal(
    (await visitor('auth/login', 'POST', { ...demoLogin, password: 'wrong' })).error.status,
    401,
  )
  for (const path of ['messages', 'auth/me', 'backup', 'blogs?all=1', 'history']) {
    assert.equal((await visitor(path)).error.status, 401)
  }
  assert.equal((await visitor('history', 'DELETE')).error.status, 401)
  assert.equal((await visitor('auth/password', 'PUT', {})).error.status, 401)
  assert.equal((await visitor('cv', 'PUT', {})).error.status, 401)
  assert.equal((await visitor('cv/visibility', 'PUT', { visible: false })).error.status, 401)
  assert.equal((await visitor('cv?all=1')).error.status, 401)
  assert.equal((await visitor('cv/download?all=1')).error.status, 401)
  assert.equal((await visitor('cv', 'DELETE')).error.status, 401)
  assert.equal((await visitor('projects', 'POST', {})).error.status, 401)
  assert.equal((await visitor('reset', 'POST')).error.status, 401)
  assert.equal((await demoRequest({ url: 'messages' }, 'demo-1', storage)).error.status, 401)
  assert.equal((await visitor('profile')).data.name, seed.profile.name)
})

test('new entries precede old ones and retain IDs on edit', async () => {
  const { admin, visitor } = await setup()
  const profile = { ...seed.profile, name: 'New Name' }
  assert.ok((await admin('profile', 'PUT', profile)).data.ok)
  assert.deepEqual((await visitor('profile')).data, profile)
  const bodies = {
    projects: {
      title: 'Store',
      category: 'Mobile',
      summary: 'App',
      tech: ['Dart'],
      demoUrl: '',
      githubUrl: '',
      featured: false,
      art: 'mobile',
    },
    experience: {
      role: 'Developer',
      organization: 'Example',
      dates: '',
      location: '',
      highlights: ['One'],
    },
    education: { degree: 'BSc', institution: 'University', dates: '', location: '' },
    articles: {
      title: 'Study',
      venue: '',
      status: 'Manuscript',
      abstract: 'Research',
      date: '2026-10-01',
      doiUrl: '',
      externalUrl: '',
      pdfUrl: '',
    },
    blogs: {
      title: 'Example',
      tag: 'Engineering',
      readTime: '1 min',
      date: '2026-10-01',
      body: 'Example text.',
      published: false,
      coverUrl: '',
    },
  }
  for (const [name, body] of Object.entries(bodies)) {
    assert.ok((await admin(name, 'POST', body)).data.ok)
    const path = name === 'blogs' ? 'blogs?all=1' : name
    const [row] = (await admin(path)).data
    assert.match(row.id, /^[0-9a-f]{24}$/)
    assert.deepEqual(row, { id: row.id, ...body })
    const edit = { ...body }
    if (name === 'blogs') {
      assert.ok(!(await visitor(name)).data.some((item) => item.id === row.id))
      edit.published = true
    } else {
      edit[Object.keys(body)[0]] = 'Edited'
    }
    const target = name + '/' + row.id
    assert.ok((await admin(target, 'PUT', edit)).data.ok)
    assert.deepEqual((await visitor(name)).data[0], { id: row.id, ...edit })
    assert.ok((await admin(target, 'DELETE')).data.ok)
    assert.equal((await admin(target, 'DELETE')).error.status, 404)
    assert.deepEqual((await admin(path)).data, seed[name])
  }
})

test('contact writes validate input and allow only read status edits', async () => {
  const { visitor, admin } = await setup()
  assert.equal((await visitor('messages', 'POST', { ...message, email: 'invalid' })).error.status, 400)
  assert.equal((await visitor('messages', 'POST', { ...message, read: true })).error.status, 400)
  assert.deepEqual((await visitor('messages', 'POST', message)).data, { ok: true })
  const [row] = (await admin('messages')).data
  assert.equal(row.read, false)
  assert.ok(Number.isFinite(Date.parse(row.createdAt)))
  const target = 'messages/' + row.id
  assert.equal((await admin(target, 'PUT', { read: true, subject: 'Changed' })).error.status, 400)
  assert.ok((await admin(target, 'PUT', { read: true })).data.ok)
  assert.deepEqual((await admin('messages')).data[0], { ...row, read: true })
  assert.ok((await admin(target, 'DELETE')).data.ok)
  assert.deepEqual((await admin('messages')).data, seed.messages)
})

test('backup restore is atomic, rejects invalid records and can recover corrupted storage', async () => {
  const { visitor, admin, storage } = await setup()
  await visitor('messages', 'POST', message)
  const snapshot = (await admin('backup')).data
  const saved = storage.getItem(demoDataKey)
  const badLink = { ...snapshot, profile: { ...snapshot.profile, github: 'javascript:void(0)' } }
  assert.equal((await admin('backup', 'PUT', badLink)).error.status, 400)
  const duplicate = { ...snapshot, messages: [...snapshot.messages, snapshot.messages[0]] }
  assert.equal((await admin('backup', 'PUT', duplicate)).error.status, 400)
  assert.equal(storage.getItem(demoDataKey), saved)
  await admin('reset', 'POST')
  assert.deepEqual((await admin('backup')).data, seed)
  storage.setItem(demoDataKey, 'broken')
  assert.equal((await visitor('messages', 'POST', message)).error.status, 409)
  assert.equal(storage.getItem(demoDataKey), 'broken')
  await admin('backup', 'PUT', snapshot)
  assert.deepEqual((await admin('backup')).data, snapshot)
  assert.equal((await visitor('messages', 'POST', message)).data.ok, true)
  assert.equal((await admin('messages')).data.length, snapshot.messages.length + 1)
})

test('quota errors do not show a false success', async () => {
  const storage = memoryStorage()
  storage.setItem = () => {
    throw new DOMException('Full', 'QuotaExceededError')
  }
  const result = await demoRequest({ url: 'messages', method: 'POST', body: message }, null, storage)
  assert.equal(result.error.status, 507)
})

test('RTK sessions, cache invalidation, storage events and logout', async (t) => {
  const win = Object.assign(new EventTarget(), {
    localStorage: memoryStorage(),
    sessionStorage: memoryStorage(),
  })
  globalThis.window = win
  const { default: store } = await import('../../store/index.js')
  const { api, hasToken, logout } = await import('./index.js')
  const query = (name, opts) => store.dispatch(api.endpoints.data.initiate(name, opts))
  const request = (url, method, body) =>
    store.dispatch(api.endpoints.request.initiate({ url, method, body })).unwrap()
  const flushQueries = async () => Promise.all(store.dispatch(api.util.getRunningQueriesThunk()))
  const name = () => api.endpoints.data.select('profile')(store.getState()).data.name
  t.after(() => {
    store.dispatch(api.util.resetApiState())
    delete globalThis.window
  })
  await request('auth/login', 'POST', demoLogin)
  assert.ok(hasToken())
  assert.equal((await query('auth/me')).data.email, demoLogin.email)
  await query('profile')
  assert.equal(name(), seed.profile.name)
  await request('profile', 'PUT', { ...seed.profile, name: 'Updated' })
  await flushQueries()
  assert.equal(name(), 'Updated')
  win.localStorage.removeItem(demoDataKey)
  win.dispatchEvent(Object.assign(new Event('storage'), { key: demoDataKey }))
  await flushQueries()
  assert.equal(name(), seed.profile.name)
  let events = 0
  win.addEventListener('portfolio:logout', () => events++)
  win.sessionStorage.setItem(sessionKey, 'demo-1')
  await query('auth/me', { forceRefetch: true })
  assert.equal(events, 1)
  assert.equal(hasToken(), false)
  await request('auth/login', 'POST', demoLogin)
  logout()
  assert.equal(hasToken(), false)
  assert.equal(events, 2)
  assert.deepEqual(store.getState()[api.reducerPath].queries, {})
})

test('demo change history records admin edits with timestamps and ignores public contact messages', async () => {
  const { visitor, admin } = await setup()
  assert.deepEqual((await admin('history')).data, [])
  await visitor('messages', 'POST', message)
  assert.deepEqual((await admin('history')).data, [])
  await admin('profile', 'PUT', { ...seed.profile, name: 'Demo Updated' })
  const [msg] = (await admin('messages')).data
  await admin('messages/' + msg.id, 'PUT', { read: true })
  await admin('messages/' + msg.id, 'DELETE')
  const history = (await admin('history')).data
  assert.equal(history.length, 3)
  assert.equal(history[0].action, 'deleted')
  assert.equal(history[0].resource, 'messages')
  assert.equal(history[1].action, 'updated')
  assert.match(history[1].summary, /as read/)
  assert.equal(history[2].resource, 'profile')
  assert.match(history[2].summary, /Display name/)
  for (const entry of history) assert.ok(Number.isFinite(Date.parse(entry.createdAt)))
  assert.ok((await admin('history', 'DELETE')).data.ok)
  assert.deepEqual((await admin('history')).data, [])
})

test('demo password change and CV upload, public download and removal', async () => {
  const { visitor, admin } = await setup()
  assert.equal(
    (await admin('auth/password', 'PUT', { currentPassword: 'wrong', newPassword: 'NewDemoPassword!9' }))
      .error.status,
    400,
  )
  const changed = await admin('auth/password', 'PUT', {
    currentPassword: demoLogin.password,
    newPassword: 'NewDemoPassword!9',
  })
  assert.ok(changed.data.token)
  assert.equal((await visitor('auth/login', 'POST', demoLogin)).error.status, 401)
  assert.ok(
    (await visitor('auth/login', 'POST', { ...demoLogin, password: 'NewDemoPassword!9' })).data.token,
  )

  assert.deepEqual((await visitor('cv')).data, { available: false })
  assert.equal(
    (await admin('cv', 'PUT', { filename: 'bad.pdf', data: btoa('not-a-pdf') })).error.status,
    400,
  )
  const pdf = btoa('%PDF-1.4\n%%EOF\n')
  const saved = await admin('cv', 'PUT', { filename: 'Portfolio_CV.pdf', data: pdf })
  assert.equal(saved.data.available, true)
  assert.equal(saved.data.visible, true)
  assert.equal(saved.data.filename, 'Portfolio_CV.pdf')
  assert.equal((await visitor('cv')).data.filename, 'Portfolio_CV.pdf')
  assert.equal((await visitor('cv/download')).data.data, pdf)

  // Hide CV from visitors while keeping admin preview/download working.
  const hidden = await admin('cv/visibility', 'PUT', { visible: false })
  assert.equal(hidden.data.visible, false)
  assert.deepEqual((await visitor('cv')).data, { available: false })
  assert.equal((await visitor('cv/download')).error.status, 404)
  assert.equal((await admin('cv?all=1')).data.visible, false)
  assert.equal((await admin('cv/download?all=1')).data.data, pdf)

  // Show CV to visitors again.
  const shown = await admin('cv/visibility', 'PUT', { visible: true })
  assert.equal(shown.data.visible, true)
  assert.equal((await visitor('cv')).data.filename, 'Portfolio_CV.pdf')

  assert.ok((await admin('cv', 'DELETE')).data.ok)
  assert.deepEqual((await visitor('cv')).data, { available: false })
})
