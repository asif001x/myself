import { Types } from 'mongoose'
import { changeCollection, readCollection } from '../utils/portfolio.js'
import { recordActivity } from '../utils/activity.js'
import { HttpError } from '../middleware/errorHandler.js'

export const getResource =
  (key, includeDrafts = false) =>
  async (_req, res) => {
    const data = await readCollection(key)
    res.json(key === 'blogs' && !includeDrafts ? data.filter((blog) => blog.published) : data)
  }

export async function updateProfile(req, res) {
  let previous
  const result = await changeCollection('profile', (current) => {
    previous = current
    return req.validated
  })
  await recordActivity('profile', 'updated', { before: previous, after: result })
  req.app.locals.events.publish('profile')
  res.json(result)
}

function locate(rows, id) {
  const index = rows.findIndex((row) => row.id === id)
  if (index < 0) throw new HttpError(404, 'Item not found.')
  return index
}

export const createItem = (key) => async (req, res) => {
  const contact = key === 'messages'
  const item = {
    ...req.validated,
    id: new Types.ObjectId().toHexString(),
    ...(contact && { read: false, createdAt: new Date().toISOString() }),
  }
  await changeCollection(
    key,
    (rows) => {
      if (contact && rows.length >= 1000) throw new HttpError(503, 'Inbox is full. Please use email.')
      if (!contact && rows.length >= 300) throw new HttpError(409, 'This list already has 300 entries.')
      return [item, ...rows]
    },
    { contact },
  )
  if (!contact) await recordActivity(key, 'created', { after: item })
  req.app.locals.events.publish(key)
  res.status(201).json(contact ? { ok: true } : item)
}

export const updateItem = (key) => async (req, res) => {
  const { id } = req.params
  let previous
  let updated
  const saved = await changeCollection(key, (rows) => {
    const index = locate(rows, id)
    previous = rows[index]
    updated =
      key === 'messages' ? { ...rows[index], read: req.validated.read } : { ...req.validated, id }
    return rows.with(index, updated)
  })
  await recordActivity(key, 'updated', { before: previous, after: updated })
  req.app.locals.events.publish(key)
  res.json(saved.find((item) => item.id === id))
}

export const deleteItem = (key) => async (req, res) => {
  let removed
  await changeCollection(key, (rows) => {
    const index = locate(rows, req.params.id)
    removed = rows[index]
    return rows.toSpliced(index, 1)
  })
  await recordActivity(key, 'deleted', { before: removed })
  req.app.locals.events.publish(key)
  res.json({ ok: true })
}
