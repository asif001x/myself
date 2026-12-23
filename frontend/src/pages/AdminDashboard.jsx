import { useRef, useState } from 'react'
import { Globe, LogOut, Menu, PanelsTopLeft, RefreshCw } from 'lucide-react'
import { isDemo, logout, useDataQuery } from '../features/api'
import GlassModal from '../components/ui/GlassModal'
import ThemeToggle from '../components/ui/ThemeToggle'
import { describeError, queryFor, sections } from './admin/collections'
import ChangeHistory from './admin/ChangeHistory'
import CvManager from './admin/CvManager'
import Editor from './admin/Editor'
import Records from './admin/Records'
import Security from './admin/Security'
import '../styles/admin.css'

function MenuLinks({ active, navigate, unread }) {
  return (
    <nav className="cms-nav" aria-label="Admin sections">
      {Object.entries(sections).map(([key, { title, icon: Icon }]) => (
        <button
          key={key}
          aria-current={active === key ? 'page' : undefined}
          onClick={() => navigate(key)}
        >
          <Icon size={18} /> {title}
          {key === 'messages' && unread > 0 && <span aria-label={`${unread} unread`}>{unread}</span>}
        </button>
      ))}
      <div className="cms-nav-utility">
        <a href="/" target="_blank" rel="noopener noreferrer">
          <Globe size={18} /> View portfolio
        </a>
        <button onClick={() => navigate('logout')}>
          <LogOut size={18} /> Sign out
        </button>
      </div>
    </nav>
  )
}

function Metric({ resource, navigate }) {
  const { data, isError } = useDataQuery(queryFor(resource))
  const { title, icon: Icon } = sections[resource]
  const count = resource === 'messages' ? data?.filter((item) => !item.read).length : data?.length
  const label =
    resource === 'messages' ? 'Unread messages' : resource === 'articles' ? 'Journal articles' : title
  return (
    <button className="cms-panel cms-metric" onClick={() => navigate(resource)}>
      <Icon size={21} />
      <strong>{isError ? '–' : (count ?? '…')}</strong>
      <span>{isError ? `${label} unavailable` : label}</span>
    </button>
  )
}

function Overview({ navigate }) {
  return (
    <>
      <div className="cms-grid">
        {Object.keys(sections)
          .filter((key) => sections[key].item)
          .map((key) => (
            <Metric key={key} resource={key} navigate={navigate} />
          ))}
      </div>
      <ChangeHistory navigate={navigate} />
    </>
  )
}

function Manager({ resource, onDirtyChange }) {
  const query = useDataQuery(queryFor(resource))
  if (query.isLoading)
    return (
      <p className="cms-empty" role="status">
        Loading…
      </p>
    )
  if (!query.data)
    return (
      <div className="cms-panel cms-empty">
        <p role="alert">{describeError(query.error)}</p>
        <button className="cms-btn" onClick={query.refetch}>
          <RefreshCw size={16} /> Retry
        </button>
      </div>
    )
  return (
    <>
      {query.isError && (
        <p className="cms-error" role="alert">
          Could not refresh this section. <button onClick={query.refetch}>Try again</button>
        </p>
      )}
      {resource === 'profile' ? (
        <Editor resource={resource} item={query.data} onDirtyChange={onDirtyChange} />
      ) : (
        <Records resource={resource} rows={query.data} refreshing={query.isFetching} />
      )}
    </>
  )
}

export default function AdminDashboard({ onLogout }) {
  const [active, setActive] = useState('overview')
  const [open, setOpen] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [destination, setDestination] = useState(null)
  const heading = useRef(null)
  const { data: profile } = useDataQuery('profile')
  const { data: messages } = useDataQuery('messages', {
    pollingInterval: isDemo ? 0 : 30000,
    skipPollingIfUnfocused: true,
  })

  function navigate(key, discard = false) {
    setOpen(false)
    if (key === active) return
    if (dirty && !discard) {
      setDestination(key)
      return
    }
    setDestination(null)
    setDirty(false)
    if (key === 'logout') {
      logout()
      onLogout()
      return
    }
    setActive(key)
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'instant' })
      heading.current?.focus({ preventScroll: true })
    })
  }

  const menu = (
    <MenuLinks
      active={active}
      navigate={navigate}
      unread={messages?.filter((row) => !row.read).length}
    />
  )
  return (
    <div className="cms-shell">
      <aside className="cms-sidebar">
        <div className="cms-brand">
          <PanelsTopLeft />
          Portfolio CMS
        </div>
        {menu}
      </aside>
      <div className="cms-mobile">
        <button
          className="cms-icon"
          aria-label="Open admin navigation"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          <Menu size={22} />
        </button>
        <span className="cms-brand">Portfolio CMS</span>
        <a
          className="cms-icon"
          aria-label="View portfolio"
          href="/"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Globe size={19} />
        </a>
      </div>
      <main className="cms-main">
        <div className="cms-heading">
          <span className="cms-caption">{profile?.name || 'Portfolio'}</span>
          <h1 ref={heading} tabIndex={-1}>
            {sections[active].title}
          </h1>
          <div className="cms-heading-tools">
            {isDemo && <span className="cms-mode">Local demo</span>}
            <ThemeToggle />
          </div>
        </div>
        {active === 'overview' ? (
          <Overview navigate={navigate} />
        ) : active === 'cv' ? (
          <CvManager />
        ) : active === 'security' ? (
          <Security />
        ) : (
          <Manager key={active} resource={active} onDirtyChange={setDirty} />
        )}
      </main>
      {open && (
        <GlassModal title="Portfolio CMS" className="cms-drawer" onClose={() => setOpen(false)}>
          {menu}
        </GlassModal>
      )}
      {destination && (
        <GlassModal
          title="Discard profile changes?"
          className="cms-dialog"
          onClose={() => setDestination(null)}
        >
          <p className="cms-confirm">
            You have unsaved edits to your profile. Leaving will discard them.
          </p>
          <div className="cms-actions">
            <button className="cms-btn" onClick={() => setDestination(null)}>
              Keep editing
            </button>
            <button className="cms-btn cms-danger" onClick={() => navigate(destination, true)}>
              Discard
            </button>
          </div>
        </GlassModal>
      )}
    </div>
  )
}
