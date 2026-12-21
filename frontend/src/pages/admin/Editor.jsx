import { useEffect, useState } from 'react'
import { ChevronDown, Save } from 'lucide-react'
import { schemas } from '../../data/validators'
import { useRequestMutation } from '../../features/api'
import GlassModal from '../../components/ui/GlassModal'
import { useToast } from '../../components/ui/Toast'
import { describeError, fields, localDate, profileGroups, sections } from './collections'

function initialValue(definition, item) {
  const { key, type, options, list } = definition
  const value = key.split('.').reduce((current, part) => current?.[part], item)
  if (list) return value?.join(list) ?? ''
  return value ?? options?.[0] ?? (type === 'date' ? localDate() : '')
}

// Whitelist writable fields. IDs and any server metadata stay out of the payload.
function readFields(resource, form) {
  const raw = new FormData(form)
  const data = {}
  if (resource === 'profile') data.capabilities = Array.from({ length: 4 }, () => ({}))
  for (const { key, type, list } of fields[resource]) {
    let value = type === 'checkbox' ? raw.has(key) : (raw.get(key) ?? '').trim()
    if (list)
      value = value
        .split(list === '\n' ? '\n' : ',')
        .map((part) => part.trim())
        .filter(Boolean)
    const [group, index, subkey] = key.split('.')
    if (group === 'capabilities') data.capabilities[index][subkey] = value
    else data[key] = value
  }
  return data
}

function Field({ definition, item }) {
  const { key, type, options, rows, placeholder, optional, label, hint, wide } = definition
  const common = {
    name: key,
    required: !optional,
    placeholder,
    defaultValue: initialValue(definition, item),
  }
  if (type === 'checkbox') {
    return (
      <label className="cms-switch cms-wide">
        <input type="checkbox" name={key} defaultChecked={!!item?.[key]} />
        <span>
          {label}
          {hint && <small>{hint}</small>}
        </span>
      </label>
    )
  }
  return (
    <label className={`cms-field ${wide ? 'cms-wide' : ''}`}>
      <span>
        {label}
        {optional && <small> (optional)</small>}
      </span>
      {options ? (
        <span className="cms-select">
          <select {...common}>
            {options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
          <ChevronDown />
        </span>
      ) : rows ? (
        <textarea rows={rows} {...common} />
      ) : (
        <input type={type || 'text'} {...common} />
      )}
      {hint && <small>{hint}</small>}
    </label>
  )
}

export default function Editor({ resource, item, onClose, onSaved, onDirtyChange }) {
  const [error, setError] = useState('')
  const [dirty, setDirty] = useState(false)
  const [discard, setDiscard] = useState(false)
  const [request, { isLoading }] = useRequestMutation()
  const toast = useToast()
  const profile = resource === 'profile'
  const editing = !!item
  const groups = profile ? profileGroups : [['', fields[resource]]]

  useEffect(() => {
    if (!dirty) return
    const warn = (event) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function changeDirty(value) {
    setDirty(value)
    setDiscard(false)
    setError('')
    onDirtyChange?.(value)
  }

  async function save(event) {
    event.preventDefault()
    if (isLoading) return
    const form = event.currentTarget
    const result = schemas[resource].safeParse(readFields(resource, form))
    if (!result.success) {
      const issue = result.error.issues[0]
      const key = issue.path.join('.')
      const invalid = fields[resource].find(
        (field) => key === field.key || key.startsWith(field.key + '.'),
      )
      setError(invalid ? `${invalid.label} — ${issue.message}` : issue.message)
      if (invalid) form.elements.namedItem(invalid.key)?.focus()
      return
    }
    try {
      await request({
        url: item?.id ? `${resource}/${item.id}` : resource,
        method: editing ? 'PUT' : 'POST',
        body: result.data,
      }).unwrap()
      changeDirty(false)
      toast(editing ? 'Updated' : 'Saved')
      onSaved?.(result.data)
    } catch (err) {
      setError(describeError(err))
    }
  }

  function close() {
    if (isLoading) return
    if (dirty) setDiscard(true)
    else onClose()
  }

  const form = (
    <form
      className={`cms-editor ${profile ? 'cms-profile' : ''}`}
      onChange={() => changeDirty(true)}
      onSubmit={save}
    >
      {groups.map(([heading, definitions]) => (
        <section key={heading} className={profile ? 'cms-panel cms-profile-group' : ''}>
          {heading && <h2>{heading}</h2>}
          <fieldset className="cms-fields" disabled={isLoading}>
            {definitions.map((definition) => (
              <Field key={definition.key} definition={definition} item={item} />
            ))}
          </fieldset>
        </section>
      ))}
      <div className="cms-actions-bar">
        {error && (
          <p className="cms-error" role="alert">
            {error}
          </p>
        )}
        {discard ? (
          <div className="cms-actions">
            <span role="alert">Discard unsaved changes?</span>
            <button type="button" className="cms-btn" onClick={() => setDiscard(false)}>
              Keep editing
            </button>
            <button type="button" className="cms-btn cms-danger" onClick={onClose}>
              Discard
            </button>
          </div>
        ) : (
          <div className="cms-actions">
            {profile ? (
              <button
                type="reset"
                className="cms-btn"
                disabled={!dirty || isLoading}
                onClick={() => changeDirty(false)}
              >
                Undo edits
              </button>
            ) : (
              <button className="cms-btn" type="button" disabled={isLoading} onClick={close}>
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="cms-btn cms-primary"
              disabled={isLoading || (profile && !dirty)}
            >
              <Save size={16} />
              {isLoading ? 'Saving…' : editing ? 'Save changes' : `Save ${sections[resource].item}`}
            </button>
          </div>
        )}
      </div>
    </form>
  )
  if (profile) return form
  return (
    <GlassModal
      title={`${editing ? 'Edit' : 'Add'} ${sections[resource].item}`}
      onClose={close}
      className="cms-editor-modal"
    >
      {form}
    </GlassModal>
  )
}
