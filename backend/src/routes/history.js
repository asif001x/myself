import { Router } from 'express'
import { deleteHistory, getHistory } from '../controllers/history.js'

export function historyRoutes({ requireAdmin }) {
  const router = Router()
  router.get('/history', requireAdmin, getHistory)
  router.delete('/history', requireAdmin, deleteHistory)
  return router
}
