import { randomUUID } from 'node:crypto'
import { Admin, adminId } from '../models/Admin.js'
import { HttpError } from '../middleware/errorHandler.js'
import { issueToken } from '../utils/token.js'
import { hashPassword, verifyPassword } from '../utils/password.js'
import { recordActivity } from '../utils/activity.js'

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

export const changePassword = (secret) => async (req, res) => {
  const { currentPassword, newPassword } = req.validated
  const admin = await Admin.findById(adminId).select('+passwordHash').lean()
  if (!admin) throw new HttpError(503, 'Admin account is unavailable.')
  const valid = await verifyPassword(admin.passwordHash, currentPassword)
  if (!valid) {
    throw new HttpError(400, 'Current password is incorrect.')
  }
  if (currentPassword === newPassword) {
    throw new HttpError(400, 'New password must be different from your current password.')
  }
  const passwordHash = await hashPassword(newPassword)
  const sessionVersion = randomUUID()
  await Admin.updateOne(
    { _id: adminId },
    { $set: { passwordHash, sessionVersion } },
    { runValidators: true },
  )
  await recordActivity('security', 'updated', {})
  res.json({ token: issueToken({ sessionVersion }, secret), email: admin.email })
}

export const me = (req, res) => res.json(req.admin)
