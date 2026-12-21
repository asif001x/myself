import { Admin, adminId } from '../models/Admin.js'
import { HttpError } from '../middleware/errorHandler.js'
import { issueToken } from '../utils/token.js'
import { verifyPassword } from '../utils/password.js'

export const login = (secret) => async (req, res) => {
  const { email, password } = req.validated
  const admin = await Admin.findById(adminId).select('+passwordHash').lean()
  // Check the password even when the address differs to avoid an email timing oracle.
  const valid = admin && (await verifyPassword(admin.passwordHash, password))
  if (!valid || admin.email !== email.toLowerCase()) {
    throw new HttpError(401, 'Incorrect email or password.')
  }
  res.json({ token: issueToken(admin, secret), email: admin.email })
}

export const me = (req, res) => res.json(req.admin)
