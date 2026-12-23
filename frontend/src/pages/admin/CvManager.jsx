import { useRef, useState } from 'react'
import { Download, ExternalLink, Eye, EyeOff, FileText, RefreshCw, Trash2, Upload } from 'lucide-react'
import { isDemo, useDataQuery, useRequestMutation } from '../../features/api'
import {
  formatFileSize,
  MAX_CV_BYTES,
  openAdminCv,
  openDemoCv,
  readPdfAsBase64,
} from '../../features/api/cv'
import GlassModal from '../../components/ui/GlassModal'
import { useToast } from '../../components/ui/Toast'
import { describeError } from './collections'

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export default function CvManager() {
  const input = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [opening, setOpening] = useState(false)
  const [error, setError] = useState('')
  const [confirmRemove, setConfirmRemove] = useState(false)
  const query = useDataQuery('cv?all=1')
  const [request, { isLoading: busy }] = useRequestMutation()
  const toast = useToast()

  const cv = query.data
  const isVisible = cv?.visible !== false

  async function handleFile(file) {
    if (!file || busy) return
    setError('')
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
    if (!isPdf) {
      setError('Please select a PDF (.pdf) file.')
      return
    }
    if (file.size === 0) {
      setError('The selected PDF file is empty.')
      return
    }
    if (file.size > MAX_CV_BYTES) {
      setError('CV PDF must be 3 MB or smaller.')
      return
    }
    try {
      const data = await readPdfAsBase64(file)
      const replacing = Boolean(cv?.available)
      await request({
        url: 'cv',
        method: 'PUT',
        body: { filename: file.name || 'CV.pdf', data },
      }).unwrap()
      toast(replacing ? 'CV updated' : 'CV uploaded')
    } catch (err) {
      setError(describeError(err))
    }
  }

  function onFileInput(event) {
    const [file] = event.target.files || []
    event.target.value = ''
    handleFile(file)
  }

  function onDrop(event) {
    event.preventDefault()
    setDragging(false)
    const [file] = event.dataTransfer?.files || []
    handleFile(file)
  }

  async function toggleVisibility() {
    if (busy || !cv?.available) return
    setError('')
    const nextVisible = !isVisible
    try {
      await request({
        url: 'cv/visibility',
        method: 'PUT',
        body: { visible: nextVisible },
      }).unwrap()
      toast(nextVisible ? 'CV is now shown to viewers' : 'CV is now hidden from viewers')
    } catch (err) {
      toast(describeError(err), 'error')
    }
  }

  async function handleOpen(inline) {
    if (busy || opening) return
    setOpening(true)
    try {
      if (isDemo) await openDemoCv(request, { inline, admin: true })
      else await openAdminCv(cv, { inline })
    } catch (err) {
      toast(describeError(err), 'error')
    } finally {
      setOpening(false)
    }
  }

  async function removeCv() {
    if (busy) return
    setError('')
    try {
      await request({ url: 'cv', method: 'DELETE' }).unwrap()
      setConfirmRemove(false)
      toast('CV removed')
    } catch (err) {
      setError(describeError(err))
    }
  }

  if (query.isLoading) {
    return (
      <p className="cms-empty" role="status">
        Loading…
      </p>
    )
  }

  if (!cv) {
    return (
      <div className="cms-panel cms-empty">
        <p role="alert">{describeError(query.error)}</p>
        <button type="button" className="cms-btn" onClick={query.refetch}>
          <RefreshCw size={16} /> Retry
        </button>
      </div>
    )
  }

  return (
    <div className="cms-cv">
      {cv.available && (
        <section className="cms-panel cms-cv-card" aria-labelledby="cms-cv-current">
          <div className="cms-cv-top">
            <div className="cms-cv-file">
              <span className="cms-cv-badge" aria-hidden="true">
                <FileText size={22} />
              </span>
              <div className="cms-cv-details">
                <div className="cms-cv-title-row">
                  <h2 id="cms-cv-current">{cv.filename}</h2>
                  <span
                    className={`cms-badge ${isVisible ? '' : 'cms-badge-muted'}`}
                    data-action={isVisible ? 'created' : undefined}
                  >
                    {isVisible ? 'Shown to viewers' : 'Hidden from viewers'}
                  </span>
                </div>
                <p className="cms-meta">
                  {formatFileSize(cv.size)}
                  {cv.updatedAt && ` · Updated ${dateFormat.format(new Date(cv.updatedAt))}`}
                </p>
              </div>
            </div>
            <div className="cms-cv-actions">
              <button
                type="button"
                className="cms-btn"
                disabled={busy || opening}
                onClick={() => handleOpen(true)}
              >
                <ExternalLink size={16} /> Preview
              </button>
              <button
                type="button"
                className="cms-btn"
                disabled={busy || opening}
                onClick={() => handleOpen(false)}
              >
                <Download size={16} /> Download
              </button>
              <button
                type="button"
                className="cms-btn cms-primary"
                disabled={busy}
                onClick={() => input.current?.click()}
              >
                <Upload size={16} /> {busy ? 'Uploading…' : 'Replace PDF'}
              </button>
              <button
                type="button"
                className="cms-btn cms-history-clear"
                disabled={busy}
                onClick={() => {
                  setError('')
                  setConfirmRemove(true)
                }}
              >
                <Trash2 size={16} /> Remove
              </button>
            </div>
          </div>

          <div className="cms-cv-visibility">
            <div className="cms-cv-visibility-copy">
              <strong>Show CV on public portfolio</strong>
              <p>
                {isVisible
                  ? 'Visitors can see Download CV buttons and download your PDF.'
                  : 'Hidden from visitors. Your PDF stays saved here so you can turn it back on anytime.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isVisible}
              className="cms-toggle-btn"
              data-on={isVisible}
              disabled={busy}
              onClick={toggleVisibility}
            >
              {isVisible ? <Eye size={16} /> : <EyeOff size={16} />}
              <span>{isVisible ? 'On · Shown' : 'Off · Hidden'}</span>
              <span className="cms-toggle-track" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      <section className="cms-panel cms-cv-upload" aria-labelledby="cms-cv-upload-title">
        <h2 id="cms-cv-upload-title">{cv.available ? 'Upload a new version' : 'Upload your CV'}</h2>
        <p className="cms-cv-copy">
          Upload a PDF file (up to 3 MB). You can turn public visibility on or off anytime without
          removing the file.
        </p>
        <div
          className={`cms-dropzone ${dragging ? 'is-dragging' : ''}`}
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <Upload size={26} />
          <strong>{busy ? 'Uploading PDF…' : 'Drop your CV PDF here'}</strong>
          <span>PDF format only · Maximum 3 MB</span>
          <button
            type="button"
            className="cms-btn cms-primary"
            disabled={busy}
            onClick={() => input.current?.click()}
          >
            <Upload size={16} /> {cv.available ? 'Choose replacement PDF' : 'Choose PDF file'}
          </button>
        </div>
        <input
          ref={input}
          type="file"
          hidden
          accept="application/pdf,.pdf"
          aria-label="Upload CV PDF"
          onChange={onFileInput}
        />
        {error && (
          <p className="cms-error cms-cv-error" role="alert">
            {error}
          </p>
        )}
      </section>

      {confirmRemove && (
        <GlassModal
          title="Remove CV?"
          className="cms-dialog"
          onClose={() => !busy && setConfirmRemove(false)}
        >
          <p className="cms-confirm">
            “{cv.filename}” will be permanently deleted and the Download CV button will be hidden on
            your public portfolio until you upload a new file.
          </p>
          {error && (
            <p className="cms-error" role="alert">
              {error}
            </p>
          )}
          <div className="cms-actions">
            <button
              type="button"
              className="cms-btn"
              disabled={busy}
              onClick={() => setConfirmRemove(false)}
            >
              Cancel
            </button>
            <button type="button" className="cms-btn cms-danger" disabled={busy} onClick={removeCv}>
              {busy ? 'Removing…' : 'Remove CV'}
            </button>
          </div>
        </GlassModal>
      )}
    </div>
  )
}
