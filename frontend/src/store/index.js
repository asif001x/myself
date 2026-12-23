import { configureStore } from '@reduxjs/toolkit'
import { setupListeners } from '@reduxjs/toolkit/query'
import { api } from '../features/api/index.js'
import {
  apiUrl,
  contentTypes,
  demoCvKey,
  demoDataKey,
  demoHistoryKey,
  isDemo,
  signalKey,
} from '../features/api/settings.js'
import { subscribeToChanges } from '../features/api/live.js'

const cacheTags = [...contentTypes, 'cv', 'history']

const store = configureStore({
  // Mutation arguments may include a password or contact details.
  devTools: false,
  reducer: { [api.reducerPath]: api.reducer },
  middleware: (getDefault) => getDefault().concat(api.middleware),
})

function handleStorage({ key, newValue }) {
  if (
    isDemo &&
    (key === demoDataKey || key === demoHistoryKey || key === demoCvKey || key === null)
  ) {
    store.dispatch(api.util.invalidateTags(cacheTags))
  } else if (!isDemo && key === signalKey && newValue) {
    try {
      const { types } = JSON.parse(newValue)
      if (Array.isArray(types)) {
        store.dispatch(api.util.invalidateTags(types.filter((tag) => cacheTags.includes(tag))))
      }
    } catch {
      // Ignore an obsolete or malformed storage notification.
    }
  }
}

if (typeof window !== 'undefined') {
  const clearCache = () => store.dispatch(api.util.resetApiState())
  const cleanup = setupListeners(store.dispatch)
  const closeStream =
    !isDemo &&
    subscribeToChanges(window, apiUrl, (types) => {
      store.dispatch(api.util.invalidateTags(types))
    })
  window.addEventListener('storage', handleStorage)
  window.addEventListener('portfolio:logout', clearCache)
  import.meta.hot?.dispose(() => {
    cleanup()
    if (closeStream) closeStream()
    window.removeEventListener('storage', handleStorage)
    window.removeEventListener('portfolio:logout', clearCache)
  })
}

export default store
