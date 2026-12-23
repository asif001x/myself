import { Router, json } from 'express'
import { deleteCv, downloadCv, getCvMeta, setCvVisibility, uploadCv } from '../controllers/cv.js'
import { validate } from '../middleware/validate.js'
import { cvUploadSchema, cvVisibilitySchema } from '../validators/validators.js'

export function cvRoutes({ requireAdmin }) {
  const router = Router()
  router.get(
    '/cv',
    (req, _res, next) => (req.query.all === '1' ? next() : next('route')),
    requireAdmin,
    getCvMeta(true),
  )
  router.get('/cv', getCvMeta(false))
  router.get(
    '/cv/download',
    (req, _res, next) => (req.query.all === '1' ? next() : next('route')),
    requireAdmin,
    downloadCv(true),
  )
  router.get('/cv/download', downloadCv(false))
  router.put(
    '/cv',
    requireAdmin,
    json({ limit: '5mb', inflate: false }),
    validate(cvUploadSchema),
    uploadCv,
  )
  router.put(
    '/cv/visibility',
    requireAdmin,
    json({ limit: '4kb', inflate: false }),
    validate(cvVisibilitySchema),
    setCvVisibility,
  )
  router.delete('/cv', requireAdmin, deleteCv)
  return router
}
