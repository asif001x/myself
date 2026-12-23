import { contentTypes } from './settings.js'

const publicTypes = [...contentTypes.filter((name) => name !== 'messages'), 'cv']

// Function instances are short-lived and do not share an EventSource client
// list. Check one small, public change token while the page is visible.
export function watchPublicVersion(win, apiUrl, invalidate) {
  let previous
  let request
  let stopped = false

  async function check() {
    if (stopped || request || win.document.hidden || win.navigator.onLine === false) return
    request = new AbortController()
    const timeout = win.setTimeout(() => request.abort(), 12000)
    try {
      const response = await win.fetch(apiUrl + '/changes', {
        cache: 'no-store',
        signal: request.signal,
      })
      if (!response.ok) return
      const { version } = await response.json()
      if (stopped || typeof version !== 'string') return
      if (previous !== undefined && version !== previous) invalidate(publicTypes)
      previous = version
    } catch {
      // Keep the last view when offline. RTK also retries on focus/reconnect.
    } finally {
      win.clearTimeout(timeout)
      request = undefined
    }
  }

  check()
  const timer = win.setInterval(check, 60000)
  return () => {
    stopped = true
    win.clearInterval(timer)
    request?.abort()
  }
}

// Only collection names travel over the stream. All reads still use the
// normal API, so draft visibility and admin authorization stay server-side.
export function subscribeToChanges(win, apiUrl, invalidate) {
  if (import.meta.env?.MODE === 'vercel') return watchPublicVersion(win, apiUrl, invalidate)
  if (!win.EventSource) return () => {}
  let stream
  let refreshOnOpen = false

  function disconnect() {
    stream?.close()
    stream = null
    refreshOnOpen = true
  }

  function connect() {
    if (stream) return
    stream = new win.EventSource(`${apiUrl}/events`)
    stream.onopen = () => {
      // Events may have been missed during a network outage or page restore.
      if (refreshOnOpen) invalidate(publicTypes)
      refreshOnOpen = true
    }
    stream.onmessage = (event) => {
      let notification
      try {
        notification = JSON.parse(event.data)
      } catch {
        return
      }
      const resource = notification?.resource
      if (resource === 'all') invalidate(publicTypes)
      else if (publicTypes.includes(resource)) invalidate([resource])
    }
  }

  connect()
  win.addEventListener('pagehide', disconnect)
  win.addEventListener('pageshow', connect)
  return () => {
    win.removeEventListener('pagehide', disconnect)
    win.removeEventListener('pageshow', connect)
    disconnect()
  }
}
