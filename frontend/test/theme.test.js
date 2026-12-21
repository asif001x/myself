import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

const script = readFileSync(new URL('../public/theme.js', import.meta.url), 'utf8')

function openPage({ saved, dark = false, blocked = false } = {}) {
  const media = Object.assign(new EventTarget(), { matches: dark })
  const window = Object.assign(new EventTarget(), { matchMedia: () => media })
  const bar = {}
  const document = { documentElement: { dataset: {} }, querySelector: () => bar }
  const localStorage = {
    getItem() {
      if (blocked) throw new Error('Storage unavailable')
      return saved
    },
    setItem(key, value) {
      if (blocked) throw new Error('Storage unavailable')
      saved = value
    },
  }
  runInNewContext(script, { document, window, localStorage })
  return { ...window.portfolioTheme, localStorage, window, media, bar }
}

test('follows the system until a choice is stored, then restores it before rendering', () => {
  const page = openPage({ saved: 'invalid' })
  assert.equal(page.getSnapshot(), 'light')
  page.media.matches = true
  page.media.dispatchEvent(new Event('change'))
  assert.equal(page.getSnapshot(), 'dark')
  page.toggle()
  assert.equal(page.getSnapshot(), 'light')
  assert.equal(page.bar.content, '#f7f8fb')
  assert.equal(openPage({ saved: page.localStorage.getItem(), dark: true }).getSnapshot(), 'light')
})

test('storage events sync the theme and clearing a choice restores system settings', () => {
  const page = openPage({ saved: 'light' })
  const events = []
  const unsubscribe = page.subscribe(() => events.push(page.getSnapshot()))
  page.localStorage.setItem('portfolio:theme', 'dark')
  page.window.dispatchEvent(Object.assign(new Event('storage'), { key: 'portfolio:theme' }))
  assert.equal(page.getSnapshot(), 'dark')
  page.localStorage.setItem('portfolio:theme', null)
  page.window.dispatchEvent(Object.assign(new Event('storage'), { key: null }))
  assert.equal(page.getSnapshot(), 'light')
  unsubscribe()
  page.toggle()
  assert.deepEqual(events, ['dark', 'light'])
})

test('the switch works in memory when browser storage is blocked', () => {
  const page = openPage({ dark: true, blocked: true })
  assert.equal(page.getSnapshot(), 'dark')
  page.toggle()
  assert.equal(page.getSnapshot(), 'light')
  page.media.dispatchEvent(new Event('change'))
  assert.equal(page.getSnapshot(), 'light')
})
