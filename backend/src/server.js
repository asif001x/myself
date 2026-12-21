import { once } from 'node:events'
import { createApp } from './app.js'
import { runtimeEnv } from './config/env.js'
import { connect, disconnect } from './config/db.js'
import { Admin, adminId } from './models/Admin.js'
import { Portfolio, portfolioId } from './models/Portfolio.js'

const config = runtimeEnv()
try {
  await connect(config.MONGO_URI)
  const [admin, portfolio] = await Promise.all([
    Admin.exists({ _id: adminId }),
    Portfolio.exists({ _id: portfolioId }),
  ])
  if (!admin || !portfolio) {
    console.error('Database has not been initialized. Run npm run seed first.')
    await disconnect()
    process.exitCode = 1
  } else {
    const app = createApp(config)
    const server = app.listen(config.PORT)
    await once(server, 'listening')
    console.log(`Portfolio API listening on port ${config.PORT}.`)
    server.requestTimeout = 30_000
    server.headersTimeout = 15_000
    let closing = false
    function shutdown() {
      if (closing) return
      closing = true
      app.locals.events.close()
      const timeout = setTimeout(() => server.closeAllConnections(), 10_000)
      timeout.unref()
      server.close(async () => {
        clearTimeout(timeout)
        await disconnect()
      })
    }
    process.once('SIGINT', shutdown)
    process.once('SIGTERM', shutdown)
  }
} catch (err) {
  console.error('Cannot start the API. Check the database and PORT settings.', err.code ?? err.name)
  await disconnect()
  process.exitCode = 1
}
