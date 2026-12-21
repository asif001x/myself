import { Router, json } from 'express'
import { exportBackup, importBackup, resetPortfolio } from '../controllers/backup.js'
import { validate } from '../middleware/validate.js'
import { backupSchema } from '../validators/validators.js'

export function backupRoutes({ requireAdmin }) {
  const router = Router()
  router.get('/backup', requireAdmin, exportBackup)
  // Permit common pretty-printed JSON. Zod applies the strict 4 MiB compact limit.
  router.put(
    '/backup',
    requireAdmin,
    json({ limit: '6mb', inflate: false }),
    validate(backupSchema),
    importBackup,
  )
  router.post('/reset', requireAdmin, resetPortfolio)
  return router
}
