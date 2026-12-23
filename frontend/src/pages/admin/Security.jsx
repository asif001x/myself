import { useState } from 'react'
import { CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react'
import { changePasswordSchema } from '../../data/validators'
import { isDemo, useDataQuery, useRequestMutation } from '../../features/api'
import { useToast } from '../../components/ui/Toast'
import { describeError } from './collections'

function PasswordField({ id, name, label, autoComplete, hint, minLength, maxLength }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="cms-field cms-wide">
      <label htmlFor={id}>{label}</label>
      <div className="cms-password">
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          required
          minLength={minLength}
          maxLength={maxLength}
        />
        <button
          className="cms-icon"
          type="button"
          onClick={() => setVisible((show) => !show)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {hint && <small>{hint}</small>}
    </div>
  )
}

export default function Security() {
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const { data: account } = useDataQuery('auth/me')
  const [request, { isLoading }] = useRequestMutation()
  const toast = useToast()

  async function submit(event) {
    event.preventDefault()
    if (isLoading) return
    const form = event.currentTarget
    const raw = new FormData(form)
    const currentPassword = String(raw.get('currentPassword') || '')
    const newPassword = String(raw.get('newPassword') || '')
    const confirmPassword = String(raw.get('confirmPassword') || '')

    setError('')
    setSaved(false)

    const parsed = changePasswordSchema.safeParse({ currentPassword, newPassword })
    if (!parsed.success) {
      setError(parsed.error.issues[0].message)
      return
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.')
      form.elements.namedItem('confirmPassword')?.focus()
      return
    }
    if (currentPassword === newPassword) {
      setError('New password must be different from your current password.')
      form.elements.namedItem('newPassword')?.focus()
      return
    }

    try {
      await request({
        url: 'auth/password',
        method: 'PUT',
        body: parsed.data,
      }).unwrap()
      form.reset()
      setSaved(true)
      toast('Password updated')
    } catch (err) {
      setError(describeError(err))
    }
  }

  return (
    <section className="cms-panel cms-security" aria-labelledby="cms-security-title">
      <div className="cms-security-head">
        <h2 id="cms-security-title">Change admin password</h2>
        <p>
          {account?.email ? `Signed in as ${account.email}. ` : ''}
          Updating your password keeps this browser signed in and immediately signs out any other
          active sessions.
        </p>
        {isDemo && (
          <p className="cms-meta">
            Local demo mode stores the updated password in this browser only.
          </p>
        )}
      </div>

      <form
        className="cms-security-form"
        onSubmit={submit}
        onChange={() => {
          setError('')
          setSaved(false)
        }}
      >
        <fieldset className="cms-fields" disabled={isLoading}>
          <PasswordField
            id="cms-current-password"
            name="currentPassword"
            label="Current password"
            autoComplete="current-password"
            maxLength={256}
          />
          <PasswordField
            id="cms-new-password"
            name="newPassword"
            label="New password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            hint="Use 8–128 characters."
          />
          <PasswordField
            id="cms-confirm-password"
            name="confirmPassword"
            label="Confirm new password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
          />
        </fieldset>

        {error && (
          <p className="cms-error" role="alert">
            {error}
          </p>
        )}
        {saved && (
          <p className="cms-success" role="status">
            <CheckCircle2 size={17} /> Password updated successfully.
          </p>
        )}

        <div className="cms-actions cms-security-actions">
          <button type="submit" className="cms-btn cms-primary" disabled={isLoading}>
            <KeyRound size={16} /> {isLoading ? 'Updating…' : 'Update password'}
          </button>
        </div>
      </form>
    </section>
  )
}
