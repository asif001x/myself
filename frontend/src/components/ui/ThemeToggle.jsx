import { useSyncExternalStore } from 'react'
import { Moon, Sun } from 'lucide-react'

export default function ThemeToggle({ className = '' }) {
  const { getSnapshot, subscribe, toggle } = window.portfolioTheme
  const dark = useSyncExternalStore(subscribe, getSnapshot) === 'dark'
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'
  const Icon = dark ? Sun : Moon

  return (
    <button
      type="button"
      className={`square-btn theme-toggle ${className}`.trim()}
      title={label}
      aria-label={label}
      onClick={toggle}
    >
      <Icon size={19} strokeWidth={1.85} aria-hidden="true" />
    </button>
  )
}
