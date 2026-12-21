import { useState } from 'react'
import { ChevronDown, Mail, MailOpen, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react'
import { useRequestMutation } from '../../features/api'
import GlassModal from '../../components/ui/GlassModal'
import { useToast } from '../../components/ui/Toast'
import { describeError, filterLabel, filters, sections } from './collections'
import Editor from './Editor'

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function FlagButton({ resource, row, onToggle, busy }) {
  const common = { type: 'button', disabled: busy, onClick: () => onToggle(row) }
  if (resource === 'projects')
    return (
      <button
        {...common}
        aria-pressed={row.featured}
        className="cms-flag"
        aria-label={`Feature ${row.title}`}
        title={row.featured ? 'Remove feature' : 'Feature project'}
      >
        <Star size={15} fill={row.featured ? 'currentColor' : 'none'} />
        {row.featured ? 'Featured' : 'Feature'}
      </button>
    )
  if (resource === 'blogs')
    return (
      <button
        {...common}
        aria-pressed={row.published}
        className="cms-flag"
        aria-label={`Publish ${row.title}`}
        title={row.published ? 'Move to draft' : 'Publish post'}
      >
        {filterLabel(resource, row)}
      </button>
    )
  if (resource === 'messages')
    return (
      <button
        {...common}
        className="cms-flag"
        aria-label={`Mark as ${row.read ? 'unread' : 'read'}`}
        title={`Mark as ${row.read ? 'unread' : 'read'}`}
        data-new={!row.read}
      >
        {row.read ? <MailOpen size={15} /> : <Mail size={15} />}
        {filterLabel(resource, row)}
      </button>
    )
  return (
    <span className="cms-meta">{resource === 'articles' ? row.status : row.dates || row.location}</span>
  )
}

function Message({ row, busy, onToggle, onDelete, close, feedback }) {
  return (
    <GlassModal title="Message" className="cms-dialog" onClose={close}>
      <div className="cms-letter">
        <h3>{row.subject}</h3>
        <p>
          {row.name} · <a href={`mailto:${row.email}`}>{row.email}</a>
        </p>
        <time dateTime={row.createdAt} className="cms-meta">
          {dateFormat.format(new Date(row.createdAt))}
        </time>
        <div className="cms-letter-body">{row.message}</div>
        {feedback}
        <div className="cms-actions">
          <button className="cms-btn cms-danger" disabled={busy} onClick={onDelete}>
            Delete
          </button>
          <button className="cms-btn" disabled={busy} onClick={() => onToggle(row)}>
            {row.read ? 'Mark as unread' : 'Mark as read'}
          </button>
          <a
            className="cms-btn cms-primary"
            href={`mailto:${row.email}?subject=${encodeURIComponent('Re: ' + row.subject)}`}
          >
            Reply by email
          </a>
        </div>
      </div>
    </GlassModal>
  )
}

export default function Records({ resource, rows, refreshing }) {
  const section = sections[resource]
  const filter = filters[resource]
  const inbox = resource === 'messages'
  const [term, setTerm] = useState('')
  const [category, setCategory] = useState('')
  const [dialog, setDialog] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [request, { isLoading }] = useRequestMutation()
  const toast = useToast()
  const busy = refreshing || isLoading
  const close = () => {
    if (!isLoading) setDialog(null)
  }
  const open = (type, row) => {
    setFeedback(null)
    setDialog({ type, row })
  }
  const select = (row) => open(inbox ? 'read' : 'edit', row)
  const remove = (row) => open('delete', row)
  const searchTerm = term.trim().toLowerCase()
  const matches = (row) => {
    if (category && filterLabel(resource, row) !== category) return false
    return (
      !searchTerm || Object.values(row).some((value) => String(value).toLowerCase().includes(searchTerm))
    )
  }
  const shown = rows.filter(matches)
  const currentMessage = dialog?.type === 'read' && rows.find((row) => row.id === dialog.row.id)

  function clearFilters() {
    setTerm('')
    setCategory('')
  }

  async function update(row, deleting = false) {
    if (busy) return
    setFeedback(null)
    const { id, ...data } = row
    let body
    if (!deleting) {
      if (inbox) body = { read: !row.read }
      if (resource === 'projects') body = { ...data, featured: !row.featured }
      if (resource === 'blogs') body = { ...data, published: !row.published }
    }
    try {
      await request({ url: `${resource}/${id}`, method: deleting ? 'DELETE' : 'PUT', body }).unwrap()
      if (deleting) setDialog(null)
      if (dialog?.type === 'read') {
        setFeedback(
          <p role="status" className="cms-meta">
            Marked as {body.read ? 'read' : 'unread'}
          </p>,
        )
      } else {
        toast(deleting ? 'Deleted' : 'Updated')
      }
    } catch (err) {
      if (dialog)
        setFeedback(
          <p className="cms-error" role="alert">
            {describeError(err)}
          </p>,
        )
      else toast(describeError(err), 'error')
    }
  }

  return (
    <section className="cms-panel cms-records" aria-label={section.title}>
      <div className="cms-tools">
        <label className="cms-search">
          <Search size={17} />
          <input
            type="search"
            placeholder={`Search ${section.title.toLowerCase()}`}
            aria-label={`Search ${section.title}`}
            value={term}
            onChange={(event) => setTerm(event.target.value)}
          />
        </label>
        {filter && (
          <span className="cms-select">
            <select
              value={category}
              aria-label={`Filter ${section.title}`}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="">{filter.title}</option>
              {filter.options.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
            <ChevronDown />
          </span>
        )}
        {!inbox && (
          <button className="cms-btn cms-primary" disabled={busy} onClick={() => open('edit')}>
            <Plus size={17} /> Add {section.item}
          </button>
        )}
      </div>
      <ul className="cms-list">
        {shown.map((row) => (
          <li key={row.id} className="cms-record" data-unread={inbox && !row.read}>
            <button className="cms-entry" onClick={() => select(row)}>
              <span>{row[section.main]}</span>
              <small>
                {[
                  inbox && row.name,
                  row[section.detail],
                  row.date,
                  inbox && dateFormat.format(new Date(row.createdAt)),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
            </button>
            <FlagButton resource={resource} row={row} onToggle={update} busy={busy} />
            <div className="cms-row-actions">
              {!inbox && (
                <button
                  className="cms-icon"
                  disabled={busy}
                  aria-label={`Edit ${row[section.main]}`}
                  title="Edit"
                  onClick={() => select(row)}
                >
                  <Pencil size={17} />
                </button>
              )}
              <button
                className="cms-icon cms-trash"
                disabled={busy}
                aria-label={`Delete ${row[section.main]}`}
                title="Delete"
                onClick={() => remove(row)}
              >
                <Trash2 size={17} />
              </button>
            </div>
          </li>
        ))}
      </ul>
      {!shown.length && (
        <div className="cms-empty" role="status">
          <section.icon size={28} />
          {rows.length ? (
            <>
              <p>No matching entries</p>
              <button className="cms-btn" onClick={clearFilters}>
                Clear filters
              </button>
            </>
          ) : (
            <p>
              {inbox
                ? 'Messages from the contact form will appear here.'
                : `Add your first ${section.item} to get started.`}
            </p>
          )}
        </div>
      )}
      <p className="cms-count cms-meta" aria-live="polite">
        {shown.length} of {rows.length} shown
      </p>
      {dialog?.type === 'edit' && (
        <Editor
          resource={resource}
          item={dialog.row}
          onClose={close}
          onSaved={(data) => {
            if (!matches(data)) clearFilters()
            close()
          }}
        />
      )}
      {currentMessage && (
        <Message
          row={currentMessage}
          onDelete={() => remove(currentMessage)}
          onToggle={update}
          busy={busy}
          close={close}
          feedback={feedback}
        />
      )}
      {dialog?.type === 'delete' && (
        <GlassModal title={`Delete ${section.item}?`} className="cms-dialog" onClose={close}>
          <p className="cms-confirm">“{dialog.row[section.main]}” will be permanently deleted.</p>
          {feedback}
          <div className="cms-actions">
            <button className="cms-btn" disabled={isLoading} onClick={close}>
              Cancel
            </button>
            <button
              className="cms-btn cms-danger"
              disabled={busy}
              onClick={() => update(dialog.row, true)}
            >
              {isLoading ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </GlassModal>
      )}
    </section>
  )
}
