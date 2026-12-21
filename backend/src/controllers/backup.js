import { exportPortfolio, initialData, replacePortfolio } from '../utils/portfolio.js'

export async function exportBackup(_req, res) {
  res.json(await exportPortfolio())
}

export async function importBackup(req, res) {
  await replacePortfolio(req.validated)
  req.app.locals.events.publish('all')
  res.json({ ok: true })
}

export async function resetPortfolio(req, res) {
  await replacePortfolio(initialData())
  req.app.locals.events.publish('all')
  res.json({ ok: true })
}
