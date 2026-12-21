export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function errorHandler(error, _req, res, next) {
  if (res.headersSent) return next(error)
  if (error instanceof HttpError) {
    return res.status(error.status).json({ message: error.message })
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body exceeds the size limit.' })
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body must be valid JSON.' })
  }
  if (error.status === 415) {
    return res.status(415).json({ message: 'Send UTF-8 JSON without compression.' })
  }
  if (error instanceof URIError || error.status === 400) {
    return res.status(400).json({ message: 'Invalid request.' })
  }
  // Log only a safe classification. Driver errors can include private content.
  console.error('API error:', error.name)
  return res.status(500).json({ message: 'Server error. Please try again later.' })
}
