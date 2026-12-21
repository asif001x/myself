// Optional end-to-end contract check. Run after npm ci in both packages.
// No .env file, deployed API, or application database is read by this script.
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import { createApp } from '../src/app.js'
import { connect, disconnect } from '../src/config/db.js'
import { seedDatabase } from '../src/utils/seed.js'
import { backupSchema } from '../src/validators/validators.js'

const frontend = new URL('../../frontend/', import.meta.url)
const requireClient = createRequire(new URL('package.json', frontend))
const { build } = await import(requireClient.resolve('vite'))
const database = await MongoMemoryServer.create({
  binary: { version: '7.0.24' },
  instance: { args: process.platform === 'win32' ? [] : ['--nounixsocket'] },
})
const credentials = { email: 'owner@example.org', password: randomBytes(32).toString('hex') }
let server, store, api
try {
  await connect(database.getUri())
  await seedDatabase(credentials.email, credentials.password)
  const app = createApp({
    JWT_SECRET: randomBytes(48).toString('hex'),
    CORS_ORIGIN: ['http://localhost:5173'],
    TRUST_PROXY_HOPS: 0,
  })
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const baseUrl = 'http://127.0.0.1:' + server.address().port + '/api'
  const entry = fileURLToPath(new URL('src/features/api/index.js', frontend))
  const result = await build({
    root: fileURLToPath(frontend),
    configFile: false,
    envFile: false,
    logLevel: 'error',
    define: { 'import.meta.env.VITE_API_URL': JSON.stringify(baseUrl) },
    build: { write: false, minify: false, target: 'es2022', lib: { entry, formats: ['es'] } },
  })
  const chunk = [result]
    .flat()
    .flatMap((r) => r.output)
    .find((r) => r.isEntry)
  if (!chunk || chunk.code.includes('PortfolioDemo!2026')) throw new Error('Expected server-only build')
  const bundled = await import(
    'data:text/javascript;base64,' + Buffer.from(chunk.code).toString('base64')
  )
  api = bundled.api
  assert.equal(bundled.isDemo, false)
  const { configureStore } = requireClient('@reduxjs/toolkit')
  store = configureStore({
    reducer: { [api.reducerPath]: api.reducer },
    middleware: (g) => g().concat(api.middleware),
  })
  const values = new Map()
  const storage = {
    setItem: (k, v) => values.set(k, v),
    getItem: (k) => values.get(k) || null,
    removeItem: (k) => values.delete(k),
  }
  globalThis.window = Object.assign(new EventTarget(), {
    sessionStorage: storage,
    localStorage: storage,
  })
  const query = (url) =>
    store.dispatch(api.endpoints.data.initiate(url, { subscribe: false, forceRefetch: true })).unwrap()
  const send = (url, method, body) =>
    store.dispatch(api.endpoints.request.initiate({ url, method, body })).unwrap()
  const profile = await query('profile')
  const projects = await query('projects')
  assert.equal(projects.length, 5)
  await send('messages', 'POST', {
    name: 'Test',
    email: 'test@example.org',
    subject: 'System check',
    message: 'Test delivery',
  })
  await assert.rejects(query('messages'), (error) => error.status === 401)
  await send('auth/login', 'POST', credentials)
  assert.equal((await query('auth/me')).email, credentials.email)
  const [message] = await query('messages')
  assert.equal(message.subject, 'System check')
  await send('messages/' + message.id, 'PUT', { read: true })
  await send('profile', 'PUT', { ...profile, name: 'Integration test' })
  assert.equal((await query('profile')).name, 'Integration test')
  const snapshot = backupSchema.parse(await send('backup', 'GET'))
  assert.equal(snapshot.messages[0].read, true)
  await send('reset', 'POST')
  assert.equal((await query('messages')).length, 0)
  await send('backup', 'PUT', snapshot)
  assert.equal((await query('messages'))[0].subject, message.subject)
  bundled.logout()
  assert.equal(bundled.hasToken(), false)
  console.log(
    'PASS  React client data layer, Express, JWT, MongoDB, profile edits, contact, inbox, and backup restore',
  )
} catch (error) {
  // A data URL stack trace would include the whole generated ESM bundle.
  console.error('Stack test failed.', String(error.message || error.status || error).slice(0, 320))
  process.exitCode = 1
} finally {
  if (store) store.dispatch(api.util.resetApiState())
  if (server) await new Promise((resolve) => server.close(resolve))
  await disconnect()
  await database.stop()
}
