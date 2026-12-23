import test from 'node:test'
import assert from 'node:assert/strict'
import { subscribeToChanges, watchPublicVersion } from './live.js'
import { contentTypes } from './settings.js'

test('only public collections refresh after SSE events and reconnects', () => {
  const win = new EventTarget()
  const streams = []
  const refreshed = []
  const publicTypes = [...contentTypes.filter((name) => name !== 'messages'), 'cv']
  win.EventSource = class {
    constructor(url) {
      this.url = url
      streams.push(this)
    }
    close() {
      this.closed = true
    }
  }
  const stop = subscribeToChanges(win, '/api', (types) => refreshed.push(types))
  const [first] = streams
  assert.equal(first.url, '/api/events')
  first.onopen()
  first.onmessage({ data: 'bad input' })
  first.onmessage({ data: '{"resource":"messages"}' })
  first.onmessage({ data: '{"resource":"blogs"}' })
  assert.deepEqual(refreshed, [['blogs']])
  first.onmessage({ data: '{"resource":"all"}' })
  first.onopen()
  assert.deepEqual(refreshed.slice(1), [publicTypes, publicTypes])
  win.dispatchEvent(new Event('pagehide'))
  assert.ok(first.closed)
  win.dispatchEvent(new Event('pageshow'))
  streams[1].onopen()
  assert.deepEqual(refreshed[3], publicTypes)
  stop()
  assert.ok(streams[1].closed)
  win.dispatchEvent(new Event('pageshow'))
  assert.equal(streams.length, 2)
})

test('serverless updates skip hidden tabs, ignore unchanged tokens and never refresh the inbox', async () => {
  const changes = []
  let count = 0
  let version = 'start'
  let tick
  const win = {
    document: { hidden: false },
    navigator: { onLine: true },
    setTimeout, clearTimeout,
    setInterval(callback) { tick = callback; return 1 },
    clearInterval() { tick = null },
    async fetch(url) {
      assert.equal(url, '/api/changes')
      count++
      return { ok: true, json: async () => ({ version }) }
    },
  }
  const stop = watchPublicVersion(win, '/api', (types) => changes.push(types))
  await new Promise((resolve) => setImmediate(resolve))
  await tick()
  win.document.hidden = true
  version = 'updated'
  await tick()
  assert.equal(count, 2)
  assert.deepEqual(changes, [])
  win.document.hidden = false
  await tick()
  await tick()
  assert.deepEqual(changes, [[...contentTypes.filter((type) => type !== 'messages'), 'cv']])
  stop()
  assert.equal(tick, null)
})
