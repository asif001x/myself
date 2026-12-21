import { Router, json } from 'express'
import {
  createItem,
  deleteItem,
  getResource,
  updateItem,
  updateProfile,
} from '../controllers/content.js'
import { validate, validateId } from '../middleware/validate.js'
import { schemas, contactSchema } from '../validators/validators.js'

export function contentRoutes({ requireAdmin, limits }) {
  const router = Router()
  const form = json({ limit: '512kb', inflate: false })
  router.get('/profile', getResource('profile'))
  router.put('/profile', requireAdmin, form, validate(schemas.profile), updateProfile)

  // Bind model fields to literal routes. Clients never provide field names or database expressions.
  for (const key of ['projects', 'experience', 'education', 'blogs', 'articles', 'messages']) {
    const path = '/' + key
    const check = validate(schemas[key])
    if (key === 'messages') {
      router.get(path, requireAdmin, getResource(key))
      router.post(
        path,
        limits.contact,
        json({ limit: '32kb', inflate: false }),
        validate(contactSchema),
        createItem(key),
      )
    } else {
      if (key === 'blogs') {
        router.get(
          path,
          (req, _res, next) => (req.query.all === '1' ? next() : next('route')),
          requireAdmin,
          getResource(key, true),
        )
      }
      router.get(path, getResource(key))
      router.post(path, requireAdmin, form, check, createItem(key))
    }
    router.put(path + '/:id', requireAdmin, validateId, form, check, updateItem(key))
    router.delete(path + '/:id', requireAdmin, validateId, deleteItem(key))
  }
  return router
}
