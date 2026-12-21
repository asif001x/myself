import { Schema, model } from 'mongoose'

const adminSchema = new Schema(
  {
    _id: String,
    email: { type: String, required: true },
    passwordHash: { type: String, required: true, select: false },
    sessionVersion: { type: String, required: true },
  },
  { versionKey: false, strict: 'throw' },
)

export const Admin = model('Admin', adminSchema)
export const adminId = 'owner'
