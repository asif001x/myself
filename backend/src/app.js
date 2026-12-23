import express from 'express'
import helmet from 'helmet'
import { createEventStream } from './controllers/events.js'
import { allowOrigins } from './config/cors.js'
import { ready } from './config/db.js'
import { authMiddleware } from './middleware/authMiddleware.js'
import { errorHandler } from './middleware/errorHandler.js'
import { createLimiters } from './middleware/limits.js'
import { authRoutes } from './routes/auth.js'
import { contentRoutes } from './routes/content.js'
import { backupRoutes } from './routes/backup.js'
import { cvRoutes } from './routes/cv.js'
import { historyRoutes } from './routes/history.js'
import { readCollection } from './utils/portfolio.js'

export function createApp(config, { prepare, rateStores } = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.disable('etag')
  app.set('trust proxy', config.TRUST_PROXY_HOPS)
  app.use(helmet())
  app.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  app.use(allowOrigins(config.CORS_ORIGIN, Boolean(prepare)))
  if (prepare) app.use('/api', prepare)
  const context = {
    secret: config.JWT_SECRET,
    requireAdmin: authMiddleware(config.JWT_SECRET),
    limits: createLimiters(rateStores),
  }
  app.get('/api/health', (_req, res) => {
    const ok = ready()
    res.status(ok ? 200 : 503).json({ ok })
  })
  app.use('/api', context.limits.api)
  app.locals.events = createEventStream()
  // Support the Vercel client in local preview as well. Only the standalone
  // server can broadcast a persistent EventSource stream.
  app.get('/api/changes', async (_req, res) => {
    res.json({ version: (await readCollection('publicVersion')) ?? 'initial' })
  })
  if (!prepare) app.get('/api/events', app.locals.events.subscribe)
  app.use('/api/auth', authRoutes(context))
  app.use('/api', contentRoutes(context))
  app.use('/api', backupRoutes(context))
  app.use('/api', cvRoutes(context))
  app.use('/api', historyRoutes(context))
  app.use((_req, res) => res.status(404).json({ message: 'Route not found.' }))
  app.use(errorHandler)
  return app
}
