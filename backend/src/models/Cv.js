import { Schema, model } from 'mongoose'

const cvSchema = new Schema(
  {
    _id: String,
    filename: { type: String, required: true, maxlength: 140 },
    mimeType: { type: String, required: true, enum: ['application/pdf'] },
    size: { type: Number, required: true, min: 1 },
    data: { type: Buffer, required: true },
    visible: { type: Boolean, default: true, required: true },
    updatedAt: { type: Date, default: Date.now, required: true },
  },
  { versionKey: false, strict: 'throw' },
)

export const Cv = model('Cv', cvSchema)
export const cvId = 'cv'
