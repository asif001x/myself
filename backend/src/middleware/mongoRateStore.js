import { createHmac } from 'node:crypto'
import mongoose from 'mongoose'

// Share sign-in and contact limits across independent function instances.
// The TTL index removes old counters. Raw client IPs are never persisted.
const counters = () => mongoose.connection.db.collection('portfolio_rate_limits')
export const prepareRateStore = () => counters().createIndex({ expires: 1 }, { expireAfterSeconds: 0 })

export function mongoRateStore(prefix, secret) {
  const id = (key) => createHmac('sha256', secret).update(prefix + ':' + key).digest('hex')
  let windowMs
  return {
    prefix,
    init(options) {
      windowMs = options.windowMs
    },
    async increment(key) {
      const now = new Date()
      const open = { $gt: ['$expires', now] }
      const result = await counters().findOneAndUpdate(
        { _id: id(key) },
        [{ $set: {
          hits: { $cond: [open, { $add: ['$hits', 1] }, 1] },
          expires: { $cond: [open, '$expires', new Date(now.getTime() + windowMs)] },
        } }],
        { upsert: true, returnDocument: 'after', includeResultMetadata: false },
      )
      return { totalHits: result.hits, resetTime: result.expires }
    },
    async decrement(key) {
      await counters().updateOne(
        { _id: id(key), hits: { $gt: 0 }, expires: { $gt: new Date() } },
        { $inc: { hits: -1 } },
      )
    },
    async resetKey(key) {
      await counters().deleteOne({ _id: id(key) })
    },
  }
}
