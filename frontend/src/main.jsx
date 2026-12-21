import React, { Component, lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { MotionConfig } from 'framer-motion'
import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/jetbrains-mono'
import './styles/base.css'
import store from './store'
import { hasToken } from './features/api'
import { ToastProvider } from './components/ui/Toast'
import Home from './pages/Home'

const Login = lazy(() => import('./pages/AdminLogin'))
const Dashboard = lazy(() => import('./pages/AdminDashboard'))

function Admin() {
  const [signedIn, setSignedIn] = useState(hasToken)
  useEffect(() => {
    document.title = 'Portfolio CMS'
    const signOut = () => setSignedIn(false)
    window.addEventListener('portfolio:logout', signOut)
    return () => window.removeEventListener('portfolio:logout', signOut)
  }, [])
  return signedIn ? (
    <Dashboard onLogout={() => setSignedIn(false)} />
  ) : (
    <Login onLogin={() => setSignedIn(true)} />
  )
}

class Boundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <div className="loading-view" role="alert">
        <p>The page couldn’t load. Check your connection and reload.</p>
        <button className="action" onClick={() => location.reload()}>
          Reload
        </button>
      </div>
    ) : (
      this.props.children
    )
  }
}

const admin = /^\/admin\/?$/.test(location.pathname)
createRoot(document.getElementById('root')).render(
  <Boundary>
    <Provider store={store}>
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <Suspense
            fallback={
              <div role="status" className="loading-view">
                Loading…
              </div>
            }
          >
            {admin ? <Admin /> : <Home />}
          </Suspense>
        </ToastProvider>
      </MotionConfig>
    </Provider>
  </Boundary>,
)
