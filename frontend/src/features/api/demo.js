// These are intentionally browser-local sample data. This adapter is not a
// security boundary. In API mode the server handles identity and persistence.
import seed from '../../data/seed.json' with { type: 'json' }
import { describeChange } from '../../data/activity.js'
import { backupSchema, contactSchema, loginSchema, schemas } from '../../data/validators.js'
import { contentTypes, demoDataKey, demoHistoryKey, demoLogin } from './settings.js'

const MAX_HISTORY = 200
const fail = (status, message) => ({ error: { status, data: { message } } })
const missing = () => fail(404, 'The requested item could not be found.')
const success = () => ({ data: { ok: true } })

function invalid(error) {
  const { path, message } = error.issues[0]
  return fail(400, path.length ? `${path.join('.')}: ${message}` : message)
}

function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
}

function readHistory(storage) {
  const text = storage.getItem(demoHistoryKey)
  if (!text) return []
  try {
    const parsed = JSON.parse(text)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function appendHistory(storage, resource, action, detail) {
  try {
    const { target, summary } = describeChange(resource, action, detail)
    const entry = {
      id: newId(),
      resource,
      action,
      target,
      summary,
      createdAt: new Date().toISOString(),
    }
    const entries = [entry, ...readHistory(storage)].slice(0, MAX_HISTORY)
    storage.setItem(demoHistoryKey, JSON.stringify(entries))
  } catch {
    // Keep the saved portfolio write intact even if history storage is unavailable.
  }
}

function write(storage, dataset) {
  const checked = backupSchema.safeParse(dataset)
  if (!checked.success) return invalid(checked.error)
  storage.setItem(demoDataKey, JSON.stringify(checked.data))
  return success()
}

function read(storage) {
  const text = storage.getItem(demoDataKey)
  if (text === null) return backupSchema.parse(seed)
  try {
    return backupSchema.parse(JSON.parse(text))
  } catch {
    // Do not silently overwrite damaged user data. Reset and restore are
    // intentionally handled before trying to parse the current dataset.
    return null
  }
}

function run({ url, method = 'GET', body }, token, storage) {
  if (url === 'auth/login' && method === 'POST') {
    const login = loginSchema.safeParse(body)
    if (!login.success) return invalid(login.error)
    if (
      login.data.email.toLowerCase() !== demoLogin.email ||
      login.data.password !== demoLogin.password
    ) {
      return fail(401, 'Email or password is incorrect.')
    }
    return { data: { token: `demo-${Date.now() + 8 * 3600000}`, email: demoLogin.email } }
  }

  const [key, id, extra] = url.split('/')
  const isPublicRead = method === 'GET' && contentTypes.includes(url) && url !== 'messages'
  const isContact = method === 'POST' && url === 'messages'
  const signedIn = /^demo-\d+$/.test(token) && Number(token.slice(5)) > Date.now()
  if (!isPublicRead && !isContact && !signedIn) {
    return fail(401, 'Please sign in to continue.')
  }

  if (url === 'auth/me' && method === 'GET') return { data: { email: demoLogin.email } }
  if (url === 'history' && method === 'GET') return { data: readHistory(storage) }
  if (url === 'history' && method === 'DELETE') {
    storage.removeItem?.(demoHistoryKey)
    return success()
  }
  if (url === 'reset' && method === 'POST') return write(storage, seed)
  if (url === 'backup' && method === 'PUT') return write(storage, body)

  const dataset = read(storage)
  if (!dataset)
    return fail(409, 'Saved demo data is invalid. Import a backup or reset the demo in the admin panel.')

  if (method === 'GET') {
    if (url === 'backup') return { data: dataset }
    if (url === 'blogs?all=1') return { data: dataset.blogs }
    if (url === 'blogs') return { data: dataset.blogs.filter((blog) => blog.published) }
    return contentTypes.includes(url) ? { data: dataset[url] } : missing()
  }

  if (extra !== undefined || !contentTypes.includes(key)) return missing()

  if (key === 'profile') {
    if (url !== key || method !== 'PUT') return missing()
    const profile = schemas.profile.safeParse(body)
    if (!profile.success) return invalid(profile.error)
    const previous = dataset.profile
    dataset.profile = profile.data
    const res = write(storage, dataset)
    if (!res.error) appendHistory(storage, 'profile', 'updated', { before: previous, after: profile.data })
    return res
  }

  const items = dataset[key]
  if (method === 'POST' && url === key) {
    const parsed = (isContact ? contactSchema : schemas[key]).safeParse(body)
    if (!parsed.success) return invalid(parsed.error)
    const metadata = isContact ? { read: false, createdAt: new Date().toISOString() } : {}
    const created = { id: newId(), ...parsed.data, ...metadata }
    items.unshift(created)
    const res = write(storage, dataset)
    if (!res.error && !isContact) appendHistory(storage, key, 'created', { after: created })
    return res
  }

  const position = items.findIndex((row) => row.id === id)
  if (position < 0) return missing()
  const previous = items[position]
  let action
  let updated
  if (method === 'DELETE') {
    action = 'deleted'
    items.splice(position, 1)
  } else if (method === 'PUT') {
    action = 'updated'
    const parsed = schemas[key].safeParse(body)
    if (!parsed.success) return invalid(parsed.error)
    updated =
      key === 'messages' ? { ...items[position], read: parsed.data.read } : { id, ...parsed.data }
    items[position] = updated
  } else {
    return missing()
  }
  const res = write(storage, dataset)
  if (!res.error) appendHistory(storage, key, action, { before: previous, after: updated })
  return res
}

// Web Locks serialize read-modify-write operations from multiple open tabs.
// A single synchronous pass also works in browsers without this API.
export async function demoRequest(request, token, storage) {
  const execute = () => run(request, token, storage ?? window.localStorage)
  try {
    return globalThis.window?.navigator?.locks?.request
      ? await window.navigator.locks.request(demoDataKey, execute)
      : execute()
  } catch (error) {
    if (error.name === 'QuotaExceededError') {
      return fail(507, 'Browser storage is full. Export a backup and free up space before saving.')
    }
    if (error.name === 'SecurityError') {
      if (
        (request.method ?? 'GET') === 'GET' &&
        contentTypes.includes(request.url) &&
        request.url !== 'messages'
      ) {
        return run(request, token, { getItem: () => null })
      }
      return fail(503, 'Allow site storage in your browser to use the local demo.')
    }
    return fail(500, 'The demo could not access its data. Reload the page and try again.')
  }
}
