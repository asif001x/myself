// These schemas intentionally ship in both packages so either app can be deployed alone.
import { z } from 'zod'

const text = (max) => z.string().trim().min(1, 'Please fill in this field.').max(max)
const optional = (max) => z.string().trim().max(max)
const email = z.string().trim().max(254).email().toLowerCase()
const url = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => {
    if (!/^https?:\/\//i.test(value)) return false
    try {
      const u = new URL(value)
      return !!u.hostname && !u.username && !u.password
    } catch {
      return false
    }
  }, 'Use a complete http or https URL.')
const link = z.union([z.literal(''), url])
const list = (length, max = 40) => z.array(text(length)).min(1).max(max)
const date = z.iso.date()
const dates = optional(100)
const location = optional(130)
const id = z.string().regex(/^[0-9a-f]{24}$/)
const title = text(240)
const category = z.enum(['Full-Stack', 'Mobile', 'Hardware & Systems'])
export const contactSchema = z.strictObject({
  name: text(100),
  email,
  subject: text(180),
  message: text(4000),
})
export const loginSchema = z.strictObject({ email, password: z.string().min(1).max(256) })
export const changePasswordSchema = z.strictObject({
  currentPassword: z.string().min(1, 'Please enter your current password.').max(256),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters.')
    .max(128, 'New password must be 128 characters or fewer.')
    .refine(
      (value) => value.trim().length >= 8,
      'New password must contain at least 8 non-space characters.',
    ),
})
export const cvUploadSchema = z.strictObject({
  filename: text(180),
  data: z
    .string()
    .min(8, 'Please choose a valid PDF file.')
    .max(4_500_000, 'CV PDF must be 3 MB or smaller.'),
})
export const cvVisibilitySchema = z.strictObject({ visible: z.boolean() })
export const schemas = {
  profile: z.strictObject({
    name: text(70),
    status: text(140),
    headline: text(190),
    subline: text(400),
    bio: text(2400),
    email,
    github: url,
    linkedin: url,
    location: text(130),
    focus: text(130),
    domain: text(180),
    languages: text(120),
    stack: text(140),
    caseTitle: optional(150).default(''),
    caseOverview: optional(1800).default(''),
    caseTech: z.array(text(70)).max(48).default([]),
    capabilities: z.array(z.strictObject({ title: text(80), skills: list(60) })).length(4),
  }),
  projects: z.strictObject({
    title,
    category,
    summary: text(480),
    tech: list(70),
    demoUrl: link,
    githubUrl: link,
    featured: z.boolean(),
    art: z.enum(['store', 'mobile', 'campus', 'weather', 'hardware', 'code']),
  }),
  experience: z.strictObject({
    role: text(130),
    organization: text(160),
    dates,
    location,
    highlights: list(420, 15),
  }),
  education: z.strictObject({ degree: text(180), institution: text(180), dates, location }),
  blogs: z.strictObject({
    title,
    tag: z.enum(['Engineering', 'MERN', 'Flutter', 'Career', 'Tutorials']),
    readTime: text(40),
    date,
    body: text(80000),
    published: z.boolean(),
    coverUrl: link,
  }),
  articles: z.strictObject({
    title,
    venue: optional(220),
    status: z.enum(['Published', 'Preprint', 'In Review', 'Manuscript']),
    abstract: text(8000),
    date,
    pdfUrl: link,
    doiUrl: link,
    externalUrl: link,
  }),
  messages: z.strictObject({ read: z.boolean() }),
}
const rows = (schema, max = 300) =>
  z
    .array(schema.extend({ id }))
    .max(max)
    .refine(
      (items) => new Set(items.map((row) => row.id)).size === items.length,
      'Duplicate IDs in collection.',
    )
export const backupSchema = z
  .strictObject({
    profile: schemas.profile,
    projects: rows(schemas.projects),
    experience: rows(schemas.experience),
    education: rows(schemas.education),
    blogs: rows(schemas.blogs),
    articles: rows(schemas.articles),
    messages: rows(contactSchema.extend({ read: z.boolean(), createdAt: z.iso.datetime() }), 1000),
  })
  .refine(
    (data) => new TextEncoder().encode(JSON.stringify(data)).length <= 4 * 1024 * 1024,
    'Backup exceeds the 4 MiB size limit.',
  )
