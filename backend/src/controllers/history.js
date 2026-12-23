import { clearActivity, listActivity } from '../utils/activity.js'

export async function getHistory(_req, res) {
  res.json(await listActivity())
}

export async function deleteHistory(_req, res) {
  await clearActivity()
  res.json({ ok: true })
}
