import { rateLimit } from 'express-rate-limit'

function limiter(limit, windowMs, message, skipSuccessfulRequests = false, store) {
  return rateLimit({
    limit,
    windowMs,
    ...(store && { store }),
    skipSuccessfulRequests,
    legacyHeaders: false,
    standardHeaders: 'draft-8',
    message: { message },
  })
}

export function createLimiters(stores = {}) {
  return {
    api: limiter(600, 60_000, 'Too many requests. Please try again in a minute.'),
    login: limiter(10, 15 * 60_000, 'Too many sign-in attempts. Try again later.', true, stores.login),
    contact: limiter(8, 15 * 60_000, 'Please wait before sending another message.', false, stores.contact),
  }
}
