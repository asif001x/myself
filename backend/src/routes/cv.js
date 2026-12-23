import { Router, json } from 'express'
import { deleteCv, downloadCv, getCvMeta, uploadCv } from '../controllers/cv.js'
import { validate } from '../middleware/validate.js'
import { cvUploadSchema } from '../validators/validators.js'

export function cvRoutes({ requireAdmin }) {
  const router = Router()
  router.get('/cv', getCvMeta)
  router.get('/cv/download', downloadCv)
  router.put(
    '/cv',
    requireAdmin,
    json({ limit: '5mb', inflate: false }),
    validate(cvUploadSchema),
    uploadCv,
  )
  router.delete('/cv', requireAdmin, deleteCv)
  return router
}
