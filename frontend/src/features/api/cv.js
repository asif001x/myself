import { apiUrl } from './settings.js'

export const MAX_CV_BYTES = 3 * 1024 * 1024

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function cvDownloadHref(cv, { inline = false } = {}) {
  const params = new URLSearchParams()
  if (inline) params.set('inline', '1')
  if (cv?.updatedAt) params.set('v', cv.updatedAt)
  const query = params.toString()
  return `${apiUrl}/cv/download${query ? '?' + query : ''}`
}

export async function readPdfAsBase64(file) {
  const header = new Uint8Array(await file.slice(0, 5).arrayBuffer())
  const signature = String.fromCharCode(...header)
  if (signature !== '%PDF-') {
    throw new Error('Please select a valid PDF file.')
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result || '')
      const comma = result.indexOf(',')
      if (comma < 0) return reject(new Error('Could not read the selected PDF file.'))
      resolve(result.slice(comma + 1))
    }
    reader.onerror = () => reject(new Error('Could not read the selected PDF file.'))
    reader.readAsDataURL(file)
  })
}

export async function openDemoCv(request, { inline = false } = {}) {
  const { filename, data } = await request({ url: 'cv/download', method: 'GET' }).unwrap()
  const binary = atob(data)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  const blob = new Blob([bytes], { type: 'application/pdf' })
  const objectUrl = URL.createObjectURL(blob)
  if (inline) {
    window.open(objectUrl, '_blank', 'noopener,noreferrer')
  } else {
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = filename || 'CV.pdf'
    document.body.append(link)
    link.click()
    link.remove()
  }
  setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
}
