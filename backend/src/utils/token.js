import jwt from 'jsonwebtoken'
import { adminId } from '../models/Admin.js'

const issuer = 'portfolio-cms-api'
const audience = 'portfolio-cms-admin'

export function issueToken(admin, secret) {
  return jwt.sign({ sessionVersion: admin.sessionVersion }, secret, {
    algorithm: 'HS256',
    subject: adminId,
    issuer,
    audience,
    expiresIn: '2h',
  })
}

export function verifyToken(token, secret) {
  return jwt.verify(token, secret, {
    algorithms: ['HS256'],
    subject: adminId,
    issuer,
    audience,
    maxAge: '2h',
  })
}
