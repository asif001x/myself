import { createApp } from './app.js'
import { connect, ready } from './config/db.js'
import { seedEnv, vercelEnv } from './config/env.js'
import { Admin, adminId } from './models/Admin.js'
import { Portfolio, portfolioId } from './models/Portfolio.js'
import { initializePortfolio } from './utils/portfolio.js'
import { seedDatabase } from './utils/seed.js'
import { mongoRateStore, prepareRateStore } from './middleware/mongoRateStore.js'

function unavailable(res, code) {
  res.writeHead(503, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Retry-After': '10',
  })
  res.end(JSON.stringify({
    ok: false,
    code,
    message: 'The portfolio service is temporarily unavailable. Please try again later.',
  }))
}

// Created once per warm instance. Public requests arriving together share
// the first connection and initialization. Failed starts can be retried.
export function createVercelApp(env = process.env) {
  let config
  try {
    config = vercelEnv(env)
  } catch (error) {
    console.error('Portfolio configuration:', error.message)
    return (_req, res) => unavailable(res, 'CONFIG_REQUIRED')
  }

  let initialized = false
  let startup
  async function initialize() {
    await connect(config.MONGO_URI)
    const [admin, portfolio] = await Promise.all([
      Admin.exists({ _id: adminId }),
      Portfolio.exists({ _id: portfolioId }),
      prepareRateStore(),
    ])
    if (!admin) {
      let owner
      try {
        owner = seedEnv(env)
      } catch (error) {
        console.error('Portfolio setup:', error.message)
        return 'OWNER_SETUP_REQUIRED'
      }
      // Concurrent cold starts can race. Atomic insert-only writes preserve
      // an existing owner, session version, edited content and private inbox.
      await seedDatabase(owner.ADMIN_EMAIL, owner.ADMIN_PASSWORD, { insertOnly: true })
    } else if (!portfolio) {
      await initializePortfolio()
    }
    initialized = true
  }

  async function prepare(_req, res, next) {
    if (initialized && ready()) return next()
    initialized = false
    startup ??= initialize().catch((error) => {
      // Driver errors can contain connection secrets. Log the class only.
      console.error('Portfolio database setup failed:', error.name)
      return 'DATABASE_UNAVAILABLE'
    }).finally(() => { startup = undefined })
    const failure = await startup
    if (failure) return unavailable(res, failure)
    next()
  }

  return createApp(config, {
    prepare,
    rateStores: {
      login: mongoRateStore('login', config.JWT_SECRET),
      contact: mongoRateStore('contact', config.JWT_SECRET),
    },
  })
}
