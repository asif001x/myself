import { useRef, useState } from 'react'
import { Download, RotateCcw, Upload } from 'lucide-react'
import { backupSchema } from '../../data/validators'
import { useRequestMutation } from '../../features/api'
import GlassModal from '../../components/ui/GlassModal'
import { useToast } from '../../components/ui/Toast'
import { describeError, localDate } from './collections'

export default function Backups() {
  const [confirm, setConfirm] = useState(null)
  const [error, setError] = useState('')
  const [request, { isLoading }] = useRequestMutation()
  const toast = useToast()
  const input = useRef(null)
  const importing = confirm?.action === 'import'

  async function download() {
    try {
      const data = await request({ url: 'backup', method: 'GET' }).unwrap()
      const result = backupSchema.safeParse(data)
      if (!result.success) throw new Error('The server returned an invalid backup. Export cancelled.')
      const file = new Blob([JSON.stringify(result.data)], { type: 'application/json' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(file)
      a.download = `portfolio-${localDate()}.json`
      document.body.append(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(a.href), 30_000)
      toast('Backup exported')
    } catch (error) {
      toast(describeError(error), 'error')
    }
  }

  async function readBackup(event) {
    const [file] = event.target.files
    event.target.value = ''
    if (!file) return
    if (file.size > 4 * 1024 * 1024) return toast('The backup must be 4 MiB or smaller.', 'error')
    try {
      const result = backupSchema.safeParse(JSON.parse(await file.text()))
      if (!result.success) {
        const issue = result.error.issues[0]
        toast(
          `Invalid backup at ${issue.path.join('.') || 'root'}. ${issue.message}`.slice(0, 220),
          'error',
        )
        return
      }
      setConfirm({ action: 'import', data: result.data, filename: file.name })
    } catch {
      toast('Choose a readable JSON backup from this CMS.', 'error')
    }
  }

  async function replaceData() {
    setError('')
    try {
      await request(
        importing
          ? { url: 'backup', method: 'PUT', body: confirm.data }
          : { url: 'reset', method: 'POST' },
      ).unwrap()
      setConfirm(null)
      toast(importing ? 'Backup imported' : 'Default content restored')
    } catch (error) {
      setError(describeError(error))
    }
  }

  function cancel() {
    if (isLoading) return
    setError('')
    setConfirm(null)
  }

  return (
    <section className="cms-panel cms-backups" aria-labelledby="cms-backups-title">
      <h2 id="cms-backups-title">Backups & recovery</h2>
      <p>Backups include drafts and private messages. Keep the JSON file in a safe place.</p>
      <div className="cms-actions">
        <button className="cms-btn" disabled={isLoading} onClick={download}>
          <Download size={16} /> Export JSON
        </button>
        <button className="cms-btn" disabled={isLoading} onClick={() => input.current.click()}>
          <Upload size={16} /> Import JSON
        </button>
        <input
          type="file"
          hidden
          ref={input}
          accept="application/json,.json"
          onChange={readBackup}
          aria-label="JSON backup"
        />
        <button
          className="cms-btn cms-reset"
          disabled={isLoading}
          onClick={() => setConfirm({ action: 'reset' })}
        >
          <RotateCcw size={16} /> Reset to default seed data
        </button>
      </div>
      {confirm && (
        <GlassModal
          title={importing ? 'Import backup?' : 'Reset portfolio?'}
          className="cms-dialog"
          onClose={cancel}
        >
          <p className="cms-confirm">
            {importing
              ? `Importing “${confirm.filename}” will replace all content, drafts and messages with the backup.`
              : 'Resetting will replace the profile and all entries with the default content and empty the inbox.'}{' '}
            This cannot be undone.
          </p>
          {error && (
            <p className="cms-error" role="alert">
              {error}
            </p>
          )}
          <div className="cms-actions">
            <button className="cms-btn" disabled={isLoading} onClick={cancel}>
              Cancel
            </button>
            <button className="cms-btn cms-danger" disabled={isLoading} onClick={replaceData}>
              {isLoading ? 'Replacing…' : importing ? 'Import and replace' : 'Reset portfolio'}
            </button>
          </div>
        </GlassModal>
      )}
    </section>
  )
}
