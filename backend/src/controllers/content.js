import { Types } from 'mongoose'
import { changeCollection, readCollection } from '../utils/portfolio.js'
import { HttpError } from '../middleware/errorHandler.js'

export const getResource =
  (key, includeDrafts = false) =>
  async (_req, res) => {
    const data = await readCollection(key)
    res.json(key === 'blogs' && !includeDrafts ? data.filter((blog) => blog.published) : data)
  }

export async function updateProfile(req, res) {
  const result = await changeCollection('profile', () => req.validated)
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
  req.app.locals.events.publish(key)
  res.status(201).json(contact ? { ok: true } : item)
}

export const updateItem = (key) => async (req, res) => {
  const { id } = req.params
  const saved = await changeCollection(key, (rows) => {
    const index = locate(rows, id)
    const updated =
      key === 'messages' ? { ...rows[index], read: req.validated.read } : { ...req.validated, id }
    return rows.with(index, updated)
  })
  req.app.locals.events.publish(key)
  res.json(saved.find((item) => item.id === id))
}

export const deleteItem = (key) => async (req, res) => {
  await changeCollection(key, (rows) => rows.toSpliced(locate(rows, req.params.id), 1))
  req.app.locals.events.publish(key)
  res.json({ ok: true })
}
