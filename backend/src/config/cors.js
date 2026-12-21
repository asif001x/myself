import cors from 'cors'
import { HttpError } from '../middleware/errorHandler.js'

export function allowOrigins(origins, sameOrigin = false) {
  return cors((req, done) => {
    const origin = req.get('Origin')
    const host = req.get('Host')
    // Vercel terminates HTTPS before handing a request to Node. Match the
    // exact host, never a suffix such as *.vercel.app.
    const local = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host || '')
    const self = sameOrigin && host &&
      (origin === 'https://' + host || (local && origin === 'http://' + host))
    if (origin && !self && !origins.includes(origin)) {
      return done(new HttpError(403, 'Origin is not allowed.'))
    }
    done(null, {
      origin: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600,
    })
  })
}
