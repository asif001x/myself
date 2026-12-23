// An explicit API URL always selects the server. A failed request must never
// silently save to a different database.
export const apiUrl = (import.meta.env?.VITE_API_URL || '').trim().replace(/\/+$/, '')
export const isDemo = !import.meta.env?.VITE_API_URL
export const demoLogin = isDemo ? { email: 'admin@example.com', password: 'PortfolioDemo!2026' } : null

export const demoDataKey = 'portfolio:demo:v1'
export const demoHistoryKey = 'portfolio:demo:history:v1'
export const demoCvKey = 'portfolio:demo:cv:v1'
export const demoPasswordKey = 'portfolio:demo:password:v1'
export const sessionKey = `portfolio:session:${apiUrl || 'demo'}`
export const signalKey = `portfolio:changed:${apiUrl}`
export const contentTypes = [
  'profile',
  'projects',
  'experience',
  'education',
  'blogs',
  'articles',
  'messages',
]
