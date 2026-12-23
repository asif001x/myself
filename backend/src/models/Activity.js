import { Schema, model } from 'mongoose'

const activitySchema = new Schema(
  {
    resource: {
      type: String,
      required: true,
      enum: [
        'profile',
        'projects',
        'experience',
        'education',
        'blogs',
        'articles',
        'messages',
        'cv',
        'security',
      ],
    },
    action: {
      type: String,
      required: true,
      enum: ['created', 'updated', 'deleted'],
    },
    target: { type: String, required: true, maxlength: 260 },
    summary: { type: String, required: true, maxlength: 320 },
    createdAt: { type: Date, default: Date.now, required: true },
  },
  { versionKey: false, strict: 'throw' },
)

activitySchema.index({ createdAt: -1 })

export const Activity = model('Activity', activitySchema)
