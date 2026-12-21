// Run before the first paint, including direct visits to /admin.
;(() => {
  const key = 'portfolio:theme'
  const system = window.matchMedia('(prefers-color-scheme: dark)')
  const bar = document.querySelector('meta[name="theme-color"]')
  const listeners = new Set()
  let choice

  function readChoice() {
    try {
      const value = localStorage.getItem(key)
      return value === 'light' || value === 'dark' ? value : null
    } catch {
      return null
    }
  }

  function apply() {
    const theme = choice || (system.matches ? 'dark' : 'light')
    document.documentElement.dataset.theme = theme
    bar.content = theme === 'dark' ? '#09090b' : '#f7f8fb'
    listeners.forEach((notify) => notify())
  }

  function restore() {
    choice = readChoice()
    apply()
  }

  restore()
  system.addEventListener('change', () => {
    if (!choice) apply()
  })
  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) restore()
  })
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) restore()
  })

  window.portfolioTheme = {
    getSnapshot: () => document.documentElement.dataset.theme,
    subscribe(notify) {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    toggle() {
      choice = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
      apply()
      try {
        localStorage.setItem(key, choice)
      } catch {
        // Storage can be blocked. Keep the choice for this page anyway.
      }
    },
  }
})()
