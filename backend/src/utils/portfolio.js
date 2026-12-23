import { setTimeout as delay } from 'node:timers/promises'
import { randomUUID } from 'node:crypto'
import seed from '../seed.json' with { type: 'json' }
import { backupSchema } from '../validators/validators.js'
import { Portfolio, portfolioId } from '../models/Portfolio.js'
import { HttpError } from '../middleware/errorHandler.js'

const maxBytes = 4 * 1024 * 1024
const contactBytes = maxBytes - 512 * 1024
const size = (value) => Buffer.byteLength(JSON.stringify(value))
const missing = () => new HttpError(503, 'Portfolio data is unavailable.')
export const initialData = () => backupSchema.parse(seed)

function checkSize(bytes, contact = false) {
  if (contact && bytes > contactBytes) throw new HttpError(503, 'Inbox is full. Please use email.')
  if (bytes > maxBytes)
    throw new HttpError(413, 'Portfolio data exceeds 4 MiB. Remove content before saving.')
}

export async function initializePortfolio() {
  const data = initialData()
  const bytes = size(data)
  checkSize(bytes)
  await Portfolio.updateOne(
    { _id: portfolioId },
    {
      $setOnInsert: { ...data, bytes, revision: 0, publicVersion: randomUUID() },
    },
    { upsert: true, runValidators: true },
  )
}

export async function exportPortfolio() {
  const data = await Portfolio.findById(portfolioId, '-_id -bytes -revision -publicVersion').lean()
  if (!data) throw missing()
  return data
}

export async function replacePortfolio(data) {
  const bytes = size(data)
  checkSize(bytes)
  const result = await Portfolio.updateOne(
    { _id: portfolioId },
    {
      $set: { ...data, bytes, publicVersion: randomUUID() },
      $inc: { revision: 1 },
    },
    { runValidators: true },
  )
  if (!result.matchedCount) throw missing()
}

export async function readCollection(key) {
  const data = await Portfolio.findById(portfolioId, { [key]: 1 }).lean()
  if (!data) throw missing()
  return data[key]
}

export async function touchPublicVersion() {
  await Portfolio.updateOne({ _id: portfolioId }, { $set: { publicVersion: randomUUID() } })
}

// Read just one field. Updating it and the exact JSON byte count under one
// revision guard prevents simultaneous contact requests overwriting each other.
// The callback must be pure because a conflict can cause it to run again.
export async function changeCollection(key, update, { contact = false } = {}) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const current = await Portfolio.findById(portfolioId, {
      [key]: 1,
      revision: 1,
      bytes: 1,
    }).lean()
    if (!current) throw missing()

    const next = update(current[key])
    const bytes = current.bytes - size(current[key]) + size(next)
    checkSize(bytes, contact)
    const result = await Portfolio.updateOne(
      { _id: portfolioId, revision: current.revision },
      {
        $set: { [key]: next, bytes, ...(key !== 'messages' && { publicVersion: randomUUID() }) },
        $inc: { revision: 1 },
      },
      { runValidators: true },
    )
    if (result.matchedCount) return next
    await delay(5 + Math.random() * 10 * (attempt + 1))
  }
  throw new HttpError(409, 'Another update is in progress. Please retry.')
}
