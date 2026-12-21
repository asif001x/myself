import { z } from 'zod'

const database = {
  MONGO_URI: z
    .string()
    .trim()
    .regex(/^mongodb(?:\+srv)?:\/\/\S+$/),
}

const origin = z
  .string()
  .trim()
  .refine((value) => {
    try {
      const url = new URL(value)
      return (
        ['http:', 'https:'].includes(url.protocol) &&
        !url.username &&
        !url.password &&
        !url.search &&
        !url.hash &&
        url.pathname === '/'
      )
    } catch {
      return false
    }
  })
  .transform((value) => new URL(value).origin)

const runtimeSchema = z.object({
  ...database,
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CORS_ORIGIN: z
    .string()
    .transform((value) => value.split(','))
    .pipe(z.array(origin).min(1)),
  JWT_SECRET: z.string().trim().min(32),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(0),
})

const adminSchema = z.object({
  ...database,
  ADMIN_EMAIL: z.string().trim().toLowerCase().email().max(254),
  ADMIN_PASSWORD: z
    .string()
    .min(12)
    .max(128)
    .refine((value) => value.trim().length >= 12),
})

function parse(schema, source) {
  const result = schema.safeParse(source)
  if (!result.success) {
    // Never include secret values or the database connection string in logs.
    const keys = [...new Set(result.error.issues.map((issue) => issue.path[0]))]
    throw new Error(`Invalid or missing environment settings: ${keys.join(', ')}. Check .env.example.`)
  }
  return result.data
}

export const runtimeEnv = (source = process.env) => parse(runtimeSchema, source)
export const seedEnv = (source = process.env) => parse(adminSchema, source)

// Same-origin requests work on production, preview and custom domains without
// maintaining a list of deployment URLs. Extra origins are opt-in.
const vercelSchema = runtimeSchema.omit({ PORT: true, TRUST_PROXY_HOPS: true }).extend({
  CORS_ORIGIN: runtimeSchema.shape.CORS_ORIGIN.optional().default([]),
})

export function vercelEnv(source = process.env) {
  const config = parse(vercelSchema, source)
  return { ...config, TRUST_PROXY_HOPS: 1 }
}
