import { Cv, cvId } from '../models/Cv.js'
import { HttpError } from '../middleware/errorHandler.js'
import { recordActivity } from '../utils/activity.js'
import { touchPublicVersion } from '../utils/portfolio.js'

export const MAX_CV_BYTES = 3 * 1024 * 1024

function sanitizeFilename(raw) {
  const base = String(raw || 'CV.pdf')
    .split(/[/\\]/)
    .pop()
    .replace(/[^\w.\- ()]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
  const stem = base.replace(/\.pdf$/i, '').slice(0, 100).trim() || 'CV'
  return `${stem}.pdf`
}

function decodePdf(base64) {
  const cleaned = String(base64 || '').replace(/\s+/g, '')
  if (!cleaned || !/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned) || cleaned.length % 4 !== 0) {
    throw new HttpError(400, 'Invalid PDF file encoding.')
  }
  const buffer = Buffer.from(cleaned, 'base64')
  if (!buffer.length) throw new HttpError(400, 'The PDF file is empty.')
  if (buffer.length > MAX_CV_BYTES) {
    throw new HttpError(413, 'CV PDF must be 3 MB or smaller.')
  }
  if (buffer.length < 5 || buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw new HttpError(400, 'Please upload a valid PDF file.')
  }
  return buffer
}

export const getCvMeta =
  (includeHidden = false) =>
  async (_req, res) => {
    const cv = await Cv.findById(cvId, 'filename size visible updatedAt').lean()
    if (!cv) return res.json({ available: false })
    const visible = cv.visible !== false
    if (!includeHidden && !visible) return res.json({ available: false })
    res.json({
      available: true,
      ...(includeHidden && { visible }),
      filename: cv.filename,
      size: cv.size,
      updatedAt: cv.updatedAt.toISOString(),
    })
  }

export const downloadCv =
  (includeHidden = false) =>
  async (req, res) => {
    const cv = await Cv.findById(cvId, 'filename mimeType visible data')
    if (!cv?.data) throw new HttpError(404, 'No CV has been uploaded yet.')
    if (!includeHidden && cv.visible === false) {
      throw new HttpError(404, 'CV is currently unavailable.')
    }
    const bytes = Buffer.from(cv.data)
    const disposition = req.query.inline === '1' ? 'inline' : 'attachment'
    const safeName = sanitizeFilename(cv.filename)
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Length': String(bytes.length),
      'Content-Disposition': `${disposition}; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(safeName)}`,
      'Content-Security-Policy': "frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
    })
    res.send(bytes)
  }

export async function uploadCv(req, res) {
  const filename = sanitizeFilename(req.validated.filename)
  const buffer = decodePdf(req.validated.data)
  const existing = await Cv.findById(cvId, 'filename size visible').lean()
  const visible = existing ? existing.visible !== false : true
  const updatedAt = new Date()
  await Cv.updateOne(
    { _id: cvId },
    {
      $set: {
        filename,
        mimeType: 'application/pdf',
        size: buffer.length,
        data: buffer,
        visible,
        updatedAt,
      },
    },
    { upsert: true, runValidators: true },
  )
  await touchPublicVersion()
  await recordActivity('cv', existing ? 'updated' : 'created', {
    before: existing,
    after: { filename, size: buffer.length, visible },
  })
  req.app.locals.events.publish('cv')
  res.json({
    available: true,
    visible,
    filename,
    size: buffer.length,
    updatedAt: updatedAt.toISOString(),
  })
}

export async function setCvVisibility(req, res) {
  const existing = await Cv.findById(cvId, 'filename size visible updatedAt').lean()
  if (!existing) throw new HttpError(404, 'No CV has been uploaded yet.')
  const beforeVisible = existing.visible !== false
  const nextVisible = req.validated.visible
  await Cv.updateOne({ _id: cvId }, { $set: { visible: nextVisible } }, { runValidators: true })
  await touchPublicVersion()
  await recordActivity('cv', 'updated', {
    before: { filename: existing.filename, size: existing.size, visible: beforeVisible },
    after: { filename: existing.filename, size: existing.size, visible: nextVisible },
  })
  req.app.locals.events.publish('cv')
  res.json({
    available: true,
    visible: nextVisible,
    filename: existing.filename,
    size: existing.size,
    updatedAt: existing.updatedAt.toISOString(),
  })
}

export async function deleteCv(req, res) {
  const removed = await Cv.findByIdAndDelete(cvId, { projection: 'filename size' }).lean()
  if (removed) {
    await touchPublicVersion()
    await recordActivity('cv', 'deleted', { before: removed })
    req.app.locals.events.publish('cv')
  }
  res.json({ ok: true })
}
