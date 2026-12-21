import { useEffect, useState, useRef } from 'react'
import ThemeToggle from './ui/ThemeToggle'
import { motion } from 'framer-motion'
import { LockKeyhole, Menu, X } from 'lucide-react'

export const sections = ['About', 'Projects', 'Experience', 'Education', 'Blog', 'Journal', 'Contact']
export function Brand({ name }) {
  return (
    <a className="brand" href="#home">
      <img src="/mark.svg" width="40" height="36" alt="" />
      <span>
        {name}
        <b>.</b>
      </span>
    </a>
  )
}
export function Rail({ current }) {
  return (
    <nav aria-label="Section progress" className="rail">
      {['Home', ...sections].map((s, i) => (
        <a
          key={s}
          href={'#' + s.toLowerCase()}
          aria-current={current === i ? 'location' : undefined}
          aria-label={s}
          title={s}
        >
          {current === i ? String(i + 1).padStart(2, '0') : <i />}
        </a>
      ))}
    </nav>
  )
}

export default function Navbar({ name, current }) {
  const [open, setOpen] = useState(false)
  const toggle = useRef(null)
  useEffect(() => {
    const mq = matchMedia('(min-width: 961px)')
    const close = () => setOpen(false)
    mq.addEventListener('change', close)
    function esc(event) {
      if (event.key === 'Escape' && open) {
        close()
        toggle.current.focus()
      }
    }
    window.addEventListener('keydown', esc)
    return () => {
      mq.removeEventListener('change', close)
      window.removeEventListener('keydown', esc)
    }
  }, [open])
  return (
    <header className={'navbar ' + (open ? 'drawer-open' : '')}>
      <div
        className="shell nav-inner"
        onClick={(e) => {
          if (e.target.closest('a')) setOpen(false)
        }}
      >
        <Brand name={name} />
        <button
          type="button"
          className="nav-toggle square-btn"
          ref={toggle}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-controls="navigation"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav aria-label="Main navigation" id="navigation">
          {sections.map((label, i) => (
            <a
              key={label}
              href={'#' + label.toLowerCase()}
              aria-current={current === i + 1 ? 'location' : undefined}
            >
              {current === i + 1 && <motion.span layoutId="nav-active" className="nav-pill" />}
              <span>{label}</span>
            </a>
          ))}
        </nav>
        <div className="nav-tools">
          <ThemeToggle />
          <a className="admin-link" href="/admin" title="Admin panel" aria-label="Admin panel">
            <LockKeyhole size={17} strokeWidth={1.7} />
          </a>
        </div>
      </div>
      {open && <div className="nav-shade" onClick={() => setOpen(false)} />}
    </header>
  )
}
