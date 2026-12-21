import { randomUUID } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { connect, disconnect } from '../config/db.js'
import { seedEnv } from '../config/env.js'
import { Admin, adminId } from '../models/Admin.js'
import { initializePortfolio } from './portfolio.js'
import { hashPassword } from './password.js'

export async function seedDatabase(email, password, { insertOnly = false } = {}) {
  const passwordHash = await hashPassword(password)
  await initializePortfolio()
  await Admin.updateOne(
    { _id: adminId },
    {
      [insertOnly ? '$setOnInsert' : '$set']: { email, passwordHash, sessionVersion: randomUUID() },
    },
    { upsert: true, runValidators: true },
  )
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const env = seedEnv()
  try {
    await connect(env.MONGO_URI)
    await seedDatabase(env.ADMIN_EMAIL, env.ADMIN_PASSWORD)
    console.log('Portfolio initialized. Admin credentials set and existing sessions revoked.')
  } catch (err) {
    console.error('Seed failed. Check MongoDB availability and seed format.', err.name)
    process.exitCode = 1
  } finally {
    await disconnect()
  }
}
