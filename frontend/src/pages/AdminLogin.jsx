import { useState } from 'react'
import { Eye, EyeOff, Globe, LockKeyhole } from 'lucide-react'
import ThemeToggle from '../components/ui/ThemeToggle'
import { demoLogin, isDemo, useRequestMutation } from '../features/api'
import { describeError } from './admin/collections'
import '../styles/admin.css'

export default function AdminLogin({ onLogin }) {
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [request, { isLoading }] = useRequestMutation()

  async function signIn(event) {
    event.preventDefault()
    if (isLoading) return
    const form = new FormData(event.currentTarget)
    setError('')
    try {
      await request({
        url: 'auth/login',
        method: 'POST',
        body: { email: form.get('email').trim(), password: form.get('password') },
      }).unwrap()
      onLogin()
    } catch (err) {
      setError(describeError(err))
    }
  }

  return (
    <main className="cms-login">
      <section className="cms-panel cms-auth" aria-labelledby="cms-auth-title">
        <div className="cms-caption">
          <LockKeyhole size={16} /> Portfolio CMS
          <ThemeToggle />
        </div>
        <h1 id="cms-auth-title">Admin sign in</h1>
        {isDemo && (
          <div className="cms-demo">
            <strong>Local demo</strong>
            <p>Changes and messages stay in this browser. Use the prefilled account to explore.</p>
            <code>
              {demoLogin.email} / {demoLogin.password}
            </code>
          </div>
        )}
        <form className="cms-auth-form" onSubmit={signIn}>
          <label className="cms-field">
            Email address
            <input
              name="email"
              type="email"
              autoComplete="username"
              required
              defaultValue={isDemo ? demoLogin.email : ''}
            />
          </label>
          <div className="cms-field">
            <label htmlFor="cms-password">Password</label>
            <div className="cms-password">
              <input
                id="cms-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                defaultValue={isDemo ? demoLogin.password : ''}
              />
              <button
                className="cms-icon"
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          {error && (
            <p className="cms-error" role="alert">
              {error}
            </p>
          )}
          <button className="cms-btn cms-primary" disabled={isLoading}>
            {isLoading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <a href="/" className="cms-back">
          <Globe size={16} /> Back to portfolio
        </a>
      </section>
    </main>
  )
}
