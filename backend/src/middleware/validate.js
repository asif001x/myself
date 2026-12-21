import { HttpError } from './errorHandler.js'

export const validate = (schema) => (req, _res, next) => {
  if (!req.is('application/json')) throw new HttpError(415, 'Use application/json.')
  const result = schema.safeParse(req.body)
  if (!result.success) {
    const issue = result.error.issues[0]
    const path = issue.path.join('.')
    throw new HttpError(400, path ? `${path}: ${issue.message}` : issue.message)
  }
  req.validated = result.data
  next()
}

export function validateId(req, _res, next) {
  if (!/^[0-9a-f]{24}$/.test(req.params.id)) throw new HttpError(400, 'Invalid item ID.')
  next()
}
