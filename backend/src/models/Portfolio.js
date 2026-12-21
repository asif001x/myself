import { Schema, model } from 'mongoose'

// Zod enforces the API contract. These embedded schemas preserve field types
// and isolate each collection while allowing an atomic, standalone restore.
const embedded = (fields) => new Schema(fields, { _id: false, id: false, strict: 'throw' })
const id = { type: String, required: true, match: /^[0-9a-f]{24}$/ }
const capability = embedded({ title: String, skills: [String] })

export const Profile = embedded({
  name: String,
  status: String,
  headline: String,
  subline: String,
  bio: String,
  email: String,
  github: String,
  linkedin: String,
  location: String,
  focus: String,
  caseTitle: { type: String, default: '' },
  caseOverview: { type: String, default: '' },
  caseTech: [String],
  domain: String,
  languages: String,
  stack: String,
  capabilities: [capability],
})
export const Project = embedded({
  id,
  title: String,
  category: String,
  summary: String,
  tech: [String],
  demoUrl: String,
  githubUrl: String,
  featured: Boolean,
  art: String,
})
export const Experience = embedded({
  id,
  role: String,
  organization: String,
  dates: String,
  location: String,
  highlights: [String],
})
export const Education = embedded({
  id,
  degree: String,
  institution: String,
  dates: String,
  location: String,
})
export const Blog = embedded({
  id,
  title: String,
  tag: String,
  readTime: String,
  date: String,
  body: String,
  published: Boolean,
  coverUrl: String,
})
export const Article = embedded({
  id,
  title: String,
  venue: String,
  status: String,
  abstract: String,
  date: String,
  pdfUrl: String,
  doiUrl: String,
  externalUrl: String,
})
export const Message = embedded({
  id,
  name: String,
  email: String,
  subject: String,
  message: String,
  read: Boolean,
  createdAt: String,
})

const portfolioSchema = new Schema(
  {
    _id: String,
    revision: { type: Number, required: true },
    publicVersion: String,
    bytes: { type: Number, required: true },
    profile: { type: Profile, required: true },
    projects: [Project],
    experience: [Experience],
    education: [Education],
    blogs: [Blog],
    articles: [Article],
    messages: [Message],
  },
  { versionKey: false, strict: 'throw' },
)

export const Portfolio = model('Portfolio', portfolioSchema)
export const portfolioId = 'portfolio'
