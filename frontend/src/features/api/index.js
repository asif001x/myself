import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { apiUrl, contentTypes, isDemo, sessionKey, signalKey } from './settings.js'

export { apiUrl, isDemo, demoLogin } from './settings.js'

function getToken() {
  try {
    return window.sessionStorage.getItem(sessionKey)
  } catch {
    return null
  }
}
export const hasToken = () => Boolean(getToken())

export async function fetchAdminCvBlob({ inline = false } = {}) {
  const token = getToken()
  if (!token) throw new Error('Please sign in again.')
  const params = new URLSearchParams({ all: '1' })
  if (inline) params.set('inline', '1')
  const response = await fetch(`${apiUrl}/cv/download?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (response.status === 401 && token === getToken()) {
    logout()
    throw new Error('Please sign in again.')
  }
  if (!response.ok) {
    let message = 'Could not load the CV PDF.'
    try {
      const payload = await response.json()
      if (payload?.message) message = payload.message
    } catch {
      // Keep generic message for non-JSON errors.
    }
    throw new Error(message)
  }
  return response.blob()
}

export function logout() {
  try {
    window.sessionStorage.removeItem(sessionKey)
  } finally {
    window.dispatchEvent(new Event('portfolio:logout'))
  }
}

// The Vercel function has a 60-second budget. Give it time to report a
// cold-start or database error instead of aborting the request at 15 seconds.
const remote = fetchBaseQuery({
  baseUrl: apiUrl,
  timeout: import.meta.env?.MODE === 'vercel' ? 65000 : 15000,
  cache: 'no-store',
})

function failed(message) {
  return { error: { status: 'CUSTOM_ERROR', data: { message }, error: message } }
}

function changedTypes({ url, method = 'GET' }) {
  if (method === 'GET' || url === 'auth/login') return []
  if (url === 'auth/password') return ['history']
  if (url === 'backup' || url === 'reset') return [...contentTypes, 'history']
  if (url === 'history') return ['history']
  if (url === 'cv' || url === 'cv/visibility') return ['cv', 'history']
  const resource = url.split('/')[0]
  if (method === 'POST' && resource === 'messages') return [resource]
  return [resource, 'history']
}

async function baseQuery(request, context, extraOptions) {
  const token = getToken()
  const login = request.url === 'auth/login'
  const passwordChange = request.url === 'auth/password' && request.method === 'PUT'
  let result
  // Keep the environment check inline so Vite can exclude demo code and
  // embedded seed data entirely from builds targeting the Express API.
  if (!import.meta.env?.VITE_API_URL) {
    const { demoRequest } = await import('./demo.js')
    result = await demoRequest(request, token)
  } else {
    const publicRead =
      request.method === 'GET' &&
      ((contentTypes.includes(request.url) && request.url !== 'messages') ||
        request.url === 'cv' ||
        request.url === 'cv/download')
    const contact = request.method === 'POST' && request.url === 'messages'
    const headers =
      token && !login && !publicRead && !contact ? { Authorization: `Bearer ${token}` } : {}
    result = await remote({ ...request, headers }, context, extraOptions)
  }

  if (result.error) {
    // A stale response from a previous session must not log out a new one.
    if (result.error.status === 401 && !login && token && token === getToken()) logout()
    if (result.error.data?.message) return result
    if (result.error.status === 'TIMEOUT_ERROR') {
      return failed('The server took too long to respond. Check your connection and try again.')
    }
    if (result.error.status === 'FETCH_ERROR') {
      return failed('Could not reach the portfolio server. Check your connection and try again.')
    }
    return failed('The server could not process this request. Please try again.')
  }

  if (login || passwordChange) {
    if (!result.data?.token) return failed('The server did not return a session.')
    try {
      window.sessionStorage.setItem(sessionKey, result.data.token)
    } catch {
      return failed('Allow session storage in your browser to sign in.')
    }
    // Avoid putting the token in the Redux cache.
    result = { data: { email: result.data.email } }
  }

  // Demo writes already emit a storage event. In API mode notify other tabs
  // using only resource names, never the user data or session token.
  const types = changedTypes(request)
  if (!isDemo && types.length) {
    try {
      window.localStorage.setItem(signalKey, JSON.stringify({ types, time: Date.now() }))
    } catch {
      // Data was saved remotely. Focus/reconnect refetches still work.
    }
  }
  return result
}

export const api = createApi({
  reducerPath: 'portfolioApi',
  baseQuery,
  tagTypes: [...contentTypes, 'cv', 'history'],
  refetchOnFocus: true,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    data: builder.query({
      query: (url) => ({ url, method: 'GET' }),
      providesTags: (_, __, url) => (url === 'auth/me' ? [] : [url.split('?')[0]]),
    }),
    request: builder.mutation({
      query: (request) => request,
      invalidatesTags: (_, error, request) => (error ? [] : changedTypes(request)),
    }),
  }),
})

export const { useDataQuery, useRequestMutation } = api
