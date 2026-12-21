import { verifyToken } from '../utils/token.js'
import { Admin, adminId } from '../models/Admin.js'
import { HttpError } from './errorHandler.js'

export const authMiddleware = (secret) => async (req, _res, next) => {
  const token = /^Bearer (\S+)$/i.exec(req.get('Authorization') ?? '')?.[1]
  const denied = new HttpError(401, 'Please sign in again.')
  if (!token) throw denied
  let claims
  try {
    claims = verifyToken(token, secret)
  } catch {
    throw denied
  }
  const admin = await Admin.findById(adminId).lean()
  if (!admin || admin.sessionVersion !== claims.sessionVersion) throw denied
  req.admin = { email: admin.email }
  next()
}
