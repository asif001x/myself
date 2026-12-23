import { useState } from 'react'
import { Calendar, ChevronDown, Clock3, History, RefreshCw, Trash2 } from 'lucide-react'
import { useDataQuery, useRequestMutation } from '../../features/api'
import GlassModal from '../../components/ui/GlassModal'
import { useToast } from '../../components/ui/Toast'
import { describeError, sections } from './collections'

const PAGE_SIZE = 15
const resourceKeys = Object.keys(sections).filter((key) => key !== 'overview')
const actionLabels = { created: 'Added', updated: 'Updated', deleted: 'Deleted' }

const dateFormat = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
})
const timeFormat = new Intl.DateTimeFormat(undefined, {
  hour: 'numeric',
  minute: '2-digit',
})
const fullFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'medium',
})

export default function ChangeHistory({ navigate }) {
  const [sectionFilter, setSectionFilter] = useState('')
  const [visible, setVisible] = useState(PAGE_SIZE)
  const [confirmClear, setConfirmClear] = useState(false)
  const [clearError, setClearError] = useState('')
  const query = useDataQuery('history')
  const [request, { isLoading: clearing }] = useRequestMutation()
  const toast = useToast()

  const entries = query.data ?? []
  const filtered = sectionFilter
    ? entries.filter((entry) => entry.resource === sectionFilter)
    : entries
  const shown = filtered.slice(0, visible)

  function onFilterChange(event) {
    setSectionFilter(event.target.value)
    setVisible(PAGE_SIZE)
  }

  function closeModal() {
    if (clearing) return
    setClearError('')
    setConfirmClear(false)
  }

  async function clearHistory() {
    if (clearing) return
    setClearError('')
    try {
      await request({ url: 'history', method: 'DELETE' }).unwrap()
      setConfirmClear(false)
      setSectionFilter('')
      setVisible(PAGE_SIZE)
      toast('Change history cleared')
    } catch (error) {
      setClearError(describeError(error))
    }
  }

  return (
    <section className="cms-panel cms-history" aria-labelledby="cms-history-title">
      <div className="cms-history-head">
        <div className="cms-history-intro">
          <h2 id="cms-history-title">Change history</h2>
          <p>Changes you make across the admin panel are recorded here with date and time.</p>
        </div>
        <div className="cms-history-controls">
          <span className="cms-select">
            <select
              value={sectionFilter}
              aria-label="Filter change history by section"
              onChange={onFilterChange}
            >
              <option value="">All sections</option>
              {resourceKeys.map((key) => (
                <option key={key} value={key}>
                  {sections[key].title}
                </option>
              ))}
            </select>
            <ChevronDown />
          </span>
          {entries.length > 0 && (
            <button
              type="button"
              className="cms-btn cms-history-clear"
              disabled={clearing}
              onClick={() => {
                setClearError('')
                setConfirmClear(true)
              }}
            >
              <Trash2 size={16} /> Clear history
            </button>
          )}
        </div>
      </div>

      {query.isLoading ? (
        <div className="cms-empty" role="status">
          <p>Loading change history…</p>
        </div>
      ) : !query.data ? (
        <div className="cms-empty">
          <p role="alert">{describeError(query.error)}</p>
          <button type="button" className="cms-btn" onClick={query.refetch}>
            <RefreshCw size={16} /> Retry
          </button>
        </div>
      ) : !shown.length ? (
        <div className="cms-empty" role="status">
          <History size={28} />
          {entries.length ? (
            <>
              <p>No changes recorded for this section yet.</p>
              <button
                type="button"
                className="cms-btn"
                onClick={() => {
                  setSectionFilter('')
                  setVisible(PAGE_SIZE)
                }}
              >
                Show all sections
              </button>
            </>
          ) : (
            <p>No changes recorded yet. Any edits you save in the admin panel will appear here.</p>
          )}
        </div>
      ) : (
        <>
          <ul className="cms-list cms-history-list">
            {shown.map((entry) => {
              const section = sections[entry.resource] || sections.overview
              const Icon = section.icon
              const stamp = new Date(entry.createdAt)
              const validStamp = Number.isFinite(stamp.getTime())
              return (
                <li key={entry.id} className="cms-history-item">
                  <span className="cms-history-icon" aria-hidden="true">
                    <Icon size={17} />
                  </span>
                  <div className="cms-history-body">
                    <div className="cms-history-tags">
                      <span className="cms-badge" data-action={entry.action}>
                        {actionLabels[entry.action] || entry.action}
                      </span>
                      <button
                        type="button"
                        className="cms-history-section"
                        onClick={() => navigate(entry.resource)}
                      >
                        {section.title}
                      </button>
                    </div>
                    <strong>{entry.target}</strong>
                    <p>{entry.summary}</p>
                  </div>
                  <time
                    className="cms-history-time"
                    dateTime={entry.createdAt}
                    title={validStamp ? fullFormat.format(stamp) : undefined}
                  >
                    <span>
                      <Calendar size={13} aria-hidden="true" />
                      {validStamp ? dateFormat.format(stamp) : '—'}
                    </span>
                    <span>
                      <Clock3 size={13} aria-hidden="true" />
                      {validStamp ? timeFormat.format(stamp) : '—'}
                    </span>
                  </time>
                </li>
              )
            })}
          </ul>
          <div className="cms-history-foot">
            <span className="cms-meta" aria-live="polite">
              Showing {shown.length} of {filtered.length}{' '}
              {filtered.length === 1 ? 'change' : 'changes'}
            </span>
            {filtered.length > shown.length && (
              <button
                type="button"
                className="cms-btn"
                onClick={() => setVisible((count) => count + PAGE_SIZE)}
              >
                Show more
              </button>
            )}
          </div>
        </>
      )}

      {confirmClear && (
        <GlassModal title="Clear change history?" className="cms-dialog" onClose={closeModal}>
          <p className="cms-confirm">
            This will remove all recorded admin panel activity entries. Your portfolio content and
            inbox messages will not be affected.
          </p>
          {clearError && (
            <p className="cms-error" role="alert">
              {clearError}
            </p>
          )}
          <div className="cms-actions">
            <button type="button" className="cms-btn" disabled={clearing} onClick={closeModal}>
              Cancel
            </button>
            <button
              type="button"
              className="cms-btn cms-danger"
              disabled={clearing}
              onClick={clearHistory}
            >
              {clearing ? 'Clearing…' : 'Clear history'}
            </button>
          </div>
        </GlassModal>
      )}
    </section>
  )
}
