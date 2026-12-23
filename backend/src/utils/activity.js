import { Activity } from '../models/Activity.js'

const MAX_HISTORY = 250

const fieldLabels = {
  profile: {
    name: 'Display name',
    status: 'Availability',
    headline: 'Headline',
    subline: 'Supporting text',
    bio: 'Biography',
    email: 'Public email',
    domain: 'Domain',
    github: 'GitHub URL',
    linkedin: 'LinkedIn URL',
    location: 'Location',
    languages: 'Languages',
    focus: 'Focus',
    stack: 'Tech stack',
    caseTitle: 'Case study title',
    caseOverview: 'Case study overview',
    caseTech: 'Case study technologies',
    capabilities: 'Technical capabilities',
  },
  projects: {
    title: 'Title',
    category: 'Category',
    art: 'Illustration',
    summary: 'Summary',
    tech: 'Technologies',
    demoUrl: 'Live demo URL',
    githubUrl: 'GitHub URL',
    featured: 'Featured status',
  },
  experience: {
    role: 'Role',
    organization: 'Organization',
    dates: 'Date range',
    location: 'Location',
    highlights: 'Highlights',
  },
  education: {
    degree: 'Degree',
    institution: 'Institution',
    dates: 'Date range',
    location: 'Location',
  },
  blogs: {
    title: 'Title',
    tag: 'Tag',
    readTime: 'Read time',
    date: 'Publication date',
    coverUrl: 'Cover image',
    body: 'Post body',
    published: 'Publish status',
  },
  articles: {
    title: 'Title',
    venue: 'Journal or venue',
    status: 'Status',
    date: 'Publication date',
    abstract: 'Abstract',
    pdfUrl: 'PDF URL',
    doiUrl: 'DOI URL',
    externalUrl: 'External URL',
  },
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function clip(value, max) {
  const text = String(value ?? '').trim()
  return text.length > max ? text.slice(0, max - 1) + '…' : text
}

function diffKeys(resource, before, after) {
  const labels = fieldLabels[resource] || {}
  return Object.keys(labels).filter(
    (key) => JSON.stringify(before?.[key] ?? null) !== JSON.stringify(after?.[key] ?? null),
  )
}

function formatUpdatedFields(resource, keys) {
  if (!keys.length) return 'Saved without field changes'
  const labels = fieldLabels[resource] || {}
  const names = keys.map((key) => labels[key] || key)
  if (names.length <= 3) return `Updated ${names.join(', ')}`
  return `Updated ${names.slice(0, 3).join(', ')} +${names.length - 3} more`
}

export function describeChange(resource, action, { before, after } = {}) {
  let target = 'Portfolio'
  let summary = `${action} ${resource}`

  if (resource === 'profile') {
    target = 'About & Profile'
    summary = formatUpdatedFields('profile', diffKeys('profile', before, after))
  } else if (resource === 'projects') {
    const item = after || before
    target = item?.title || 'Project'
    if (action === 'created') {
      summary = item.featured
        ? `Added ${item.category} project (Featured)`
        : `Added ${item.category} project`
    } else if (action === 'deleted') {
      summary = `Deleted ${item.category} project`
    } else {
      const changed = diffKeys('projects', before, after)
      summary =
        changed.length === 1 && changed[0] === 'featured'
          ? after.featured
            ? 'Marked project as featured'
            : 'Removed project from featured'
          : formatUpdatedFields('projects', changed)
    }
  } else if (resource === 'experience') {
    const item = after || before
    target = item?.role || 'Experience'
    if (action === 'created') summary = `Added role at ${item.organization}`
    else if (action === 'deleted') summary = `Deleted role at ${item.organization}`
    else summary = formatUpdatedFields('experience', diffKeys('experience', before, after))
  } else if (resource === 'education') {
    const item = after || before
    target = item?.degree || 'Education'
    if (action === 'created') summary = `Added qualification at ${item.institution}`
    else if (action === 'deleted') summary = `Deleted qualification at ${item.institution}`
    else summary = formatUpdatedFields('education', diffKeys('education', before, after))
  } else if (resource === 'blogs') {
    const item = after || before
    target = item?.title || 'Blog post'
    if (action === 'created') {
      summary = item.published ? `Published ${item.tag} post` : `Saved ${item.tag} draft`
    } else if (action === 'deleted') {
      summary = `Deleted ${item.published ? 'published post' : 'draft'}`
    } else {
      const changed = diffKeys('blogs', before, after)
      summary =
        changed.length === 1 && changed[0] === 'published'
          ? after.published
            ? 'Published post'
            : 'Moved post to draft'
          : formatUpdatedFields('blogs', changed)
    }
  } else if (resource === 'articles') {
    const item = after || before
    target = item?.title || 'Article'
    if (action === 'created') {
      summary = `Added article (${item.status})`
    } else if (action === 'deleted') {
      summary = 'Deleted article'
    } else {
      const changed = diffKeys('articles', before, after)
      summary =
        changed.length === 1 && changed[0] === 'status'
          ? `Changed status from ${before.status} to ${after.status}`
          : formatUpdatedFields('articles', changed)
    }
  } else if (resource === 'messages') {
    const item = before || after
    target = item?.subject || 'Message'
    if (action === 'deleted') {
      summary = `Deleted message from ${item?.name || 'visitor'}`
    } else {
      summary = after?.read
        ? `Marked message from ${item?.name || 'visitor'} as read`
        : `Marked message from ${item?.name || 'visitor'} as unread`
    }
  } else if (resource === 'cv') {
    const item = after || before
    const sizeText = formatBytes(item?.size)
    target = item?.filename || 'CV.pdf'
    if (action === 'deleted') {
      summary = 'Removed CV from portfolio'
    } else if (action === 'created') {
      summary = sizeText ? `Uploaded CV (${sizeText})` : 'Uploaded CV'
    } else if (
      typeof before?.visible === 'boolean' &&
      typeof after?.visible === 'boolean' &&
      before.visible !== after.visible &&
      before.filename === after.filename &&
      before.size === after.size
    ) {
      summary = after.visible ? 'Shown CV to public viewers' : 'Hidden CV from public viewers'
    } else {
      summary = sizeText ? `Replaced CV (${sizeText})` : 'Replaced CV'
    }
  } else if (resource === 'security') {
    target = 'Admin password'
    summary = 'Changed admin password and revoked older sessions'
  }

  return {
    target: clip(target, 240),
    summary: clip(summary, 300),
  }
}

export async function recordActivity(resource, action, detail) {
  try {
    const { target, summary } = describeChange(resource, action, detail)
    await Activity.create({
      resource,
      action,
      target,
      summary,
      createdAt: new Date(),
    })
    const stale = await Activity.find({}, { _id: 1 })
      .sort({ createdAt: -1, _id: -1 })
      .skip(MAX_HISTORY)
      .lean()
    if (stale.length) {
      await Activity.deleteMany({ _id: { $in: stale.map((row) => row._id) } })
    }
  } catch (error) {
    console.error('Activity log error:', error.name)
  }
}

export async function listActivity(limit = 200) {
  const rows = await Activity.find({}).sort({ createdAt: -1, _id: -1 }).limit(limit).lean()
  return rows.map((row) => ({
    id: row._id.toString(),
    resource: row.resource,
    action: row.action,
    target: row.target,
    summary: row.summary,
    createdAt: row.createdAt.toISOString(),
  }))
}

export async function clearActivity() {
  await Activity.deleteMany({})
}
