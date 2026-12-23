import { FileDown } from 'lucide-react'
import { isDemo, useRequestMutation } from '../features/api'
import { cvDownloadHref, openDemoCv } from '../features/api/cv'
import SpotlightButton from './ui/SpotlightButton'
import { useToast } from './ui/Toast'

export default function CvDownload({ cv, variant = 'hero' }) {
  const [request, { isLoading }] = useRequestMutation()
  const toast = useToast()

  if (!cv?.available) return null

  const label = variant === 'nav' ? 'CV' : 'Download CV'
  const iconSize = variant === 'nav' ? 16 : variant === 'link' ? 19 : 18

  async function downloadDemo() {
    if (isLoading) return
    try {
      await openDemoCv(request, { inline: false })
    } catch (err) {
      toast(err?.data?.message || err?.message || 'Unable to download CV right now.', 'error')
    }
  }

  if (variant === 'hero') {
    return isDemo ? (
      <SpotlightButton
        as="button"
        type="button"
        className="secondary"
        disabled={isLoading}
        onClick={downloadDemo}
      >
        <FileDown size={iconSize} /> {isLoading ? 'Preparing CV…' : label}
      </SpotlightButton>
    ) : (
      <SpotlightButton href={cvDownloadHref(cv)} download={cv.filename} className="secondary">
        <FileDown size={iconSize} /> {label}
      </SpotlightButton>
    )
  }

  if (variant === 'nav') {
    return isDemo ? (
      <button
        type="button"
        className="cv-nav-btn"
        disabled={isLoading}
        onClick={downloadDemo}
        aria-label="Download CV"
        title={`Download ${cv.filename}`}
      >
        <FileDown size={iconSize} strokeWidth={1.8} />
        <span>{label}</span>
      </button>
    ) : (
      <a
        className="cv-nav-btn"
        href={cvDownloadHref(cv)}
        download={cv.filename}
        aria-label="Download CV"
        title={`Download ${cv.filename}`}
      >
        <FileDown size={iconSize} strokeWidth={1.8} />
        <span>{label}</span>
      </a>
    )
  }

  return isDemo ? (
    <button
      type="button"
      className="cv-contact-link"
      disabled={isLoading}
      onClick={downloadDemo}
    >
      <FileDown size={iconSize} />
      {isLoading ? 'Preparing CV…' : label}
    </button>
  ) : (
    <a className="cv-contact-link" href={cvDownloadHref(cv)} download={cv.filename}>
      <FileDown size={iconSize} />
      {label}
    </a>
  )
}
