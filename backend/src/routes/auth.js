import { Router, json } from 'express'
import { login, me } from '../controllers/auth.js'
import { validate } from '../middleware/validate.js'
import { loginSchema } from '../validators/validators.js'

export function authRoutes({ secret, requireAdmin, limits }) {
  const router = Router()
  router.post(
    '/login',
    limits.login,
    json({ limit: '4kb', inflate: false }),
    validate(loginSchema),
    login(secret),
  )
  router.get('/me', requireAdmin, me)
  return router
}
