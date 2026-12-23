import {
  BriefcaseBusiness,
  FileDown,
  FileText,
  FolderKanban,
  GraduationCap,
  Inbox,
  KeyRound,
  LayoutDashboard,
  NotebookPen,
  UserRound,
} from 'lucide-react'

export const sections = {
  overview: { title: 'Overview', icon: LayoutDashboard },
  profile: { title: 'About & Profile', icon: UserRound },
  projects: {
    title: 'Projects',
    item: 'project',
    icon: FolderKanban,
    main: 'title',
    detail: 'category',
  },
  experience: {
    title: 'Experience',
    item: 'role',
    icon: BriefcaseBusiness,
    main: 'role',
    detail: 'organization',
  },
  education: {
    title: 'Education',
    item: 'qualification',
    icon: GraduationCap,
    main: 'degree',
    detail: 'institution',
  },
  blogs: { title: 'Blog posts', item: 'post', icon: NotebookPen, main: 'title', detail: 'tag' },
  articles: {
    title: 'Articles & Journal',
    item: 'article',
    icon: FileText,
    main: 'title',
    detail: 'venue',
  },
  messages: { title: 'Inbox', item: 'message', icon: Inbox, main: 'subject', detail: 'email' },
  cv: { title: 'CV / Resume', icon: FileDown },
  security: { title: 'Password & Security', icon: KeyRound },
}

export function queryFor(key) {
  return key === 'blogs' ? 'blogs?all=1' : key
}

const categories = ['Full-Stack', 'Mobile', 'Hardware & Systems']
const topics = ['Engineering', 'MERN', 'Flutter', 'Career', 'Tutorials']
const statuses = ['Manuscript', 'In Review', 'Preprint', 'Published']

export const filters = {
  projects: { title: 'All categories', options: categories, field: 'category' },
  blogs: { title: 'All posts', options: ['Published', 'Draft'], field: 'published' },
  articles: { title: 'All statuses', options: statuses, field: 'status' },
  messages: { title: 'All messages', options: ['Unread', 'Read'], field: 'read' },
}

export function filterLabel(key, row) {
  if (key === 'messages') return row.read ? 'Read' : 'Unread'
  if (key === 'blogs') return row.published ? 'Published' : 'Draft'
  return filters[key] && row[filters[key].field]
}

export function describeError(error) {
  return error?.data?.message || error?.message || 'Could not complete the request. Please try again.'
}

export function localDate() {
  const date = new Date()
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}

const field = (key, label, extras = {}) => ({ key, label, ...extras })
const link = (key, label) => field(key, label, { type: 'url', placeholder: 'https://', optional: true })
const wide = { wide: true }
const title = field('title', 'Title', wide)
const dates = field('dates', 'Date range', { optional: true, placeholder: '2024 – Present' })
const location = field('location', 'Location', { optional: true })
const date = field('date', 'Publication date', { type: 'date' })

export const fields = {
  projects: [
    title,
    field('category', 'Category', { options: categories }),
    field('art', 'Illustration', {
      options: ['code', 'store', 'mobile', 'campus', 'weather', 'hardware'],
    }),
    field('summary', 'Summary', { ...wide, rows: 3 }),
    field('tech', 'Technologies', { ...wide, list: ', ', hint: 'Separate technologies with commas.' }),
    link('demoUrl', 'Live demo URL'),
    link('githubUrl', 'GitHub URL'),
    field('featured', 'Featured project', { ...wide, type: 'checkbox' }),
  ],
  experience: [
    field('role', 'Role'),
    field('organization', 'Organization'),
    dates,
    location,
    field('highlights', 'Highlights', {
      ...wide,
      rows: 6,
      list: '\n',
      hint: 'Enter one bullet per line.',
    }),
  ],
  education: [
    field('degree', 'Degree or certification', wide),
    field('institution', 'Institution', wide),
    dates,
    location,
  ],
  blogs: [
    title,
    field('tag', 'Tag', { options: topics }),
    field('readTime', 'Read time', { placeholder: '5 min' }),
    date,
    link('coverUrl', 'Cover image URL'),
    field('body', 'Post body', { ...wide, rows: 10, hint: 'Markdown and plain text are supported.' }),
    field('published', 'Published', {
      ...wide,
      type: 'checkbox',
      hint: 'Keep this off to save a draft.',
    }),
  ],
  articles: [
    title,
    field('venue', 'Journal or venue', { ...wide, optional: true }),
    field('status', 'Status', { options: statuses }),
    date,
    field('abstract', 'Abstract', { ...wide, rows: 6 }),
    link('pdfUrl', 'PDF URL'),
    link('doiUrl', 'DOI URL'),
    { ...link('externalUrl', 'External URL'), ...wide },
  ],
}

export const profileGroups = [
  [
    'Introduction',
    [
      field('name', 'Display name'),
      field('status', 'Availability'),
      field('headline', 'Headline', { ...wide, rows: 2 }),
      field('subline', 'Supporting text', { ...wide, rows: 2 }),
      field('bio', 'Biography', { ...wide, rows: 4 }),
    ],
  ],
  [
    'Contact & social links',
    [
      field('email', 'Public email', { type: 'email' }),
      field('domain', 'Domain'),
      field('github', 'GitHub URL', { type: 'url' }),
      field('linkedin', 'LinkedIn URL', { type: 'url' }),
    ],
  ],
  [
    'About',
    [
      field('location', 'Location'),
      field('languages', 'Languages'),
      field('focus', 'Focus'),
      field('stack', 'Tech stack'),
    ],
  ],
  [
    'MERN case study',
    [
      field('caseTitle', 'Case study title', {
        ...wide,
        optional: true,
        hint: 'Clear the title to hide this section.',
      }),
      field('caseOverview', 'Overview', { ...wide, rows: 5, optional: true }),
      field('caseTech', 'Technologies', {
        ...wide,
        list: ', ',
        optional: true,
        hint: 'Separate technologies with commas.',
      }),
    ],
  ],
  [
    'Technical capabilities',
    Array.from({ length: 4 }, (_, i) => [
      field(`capabilities.${i}.title`, `Group ${i + 1}`),
      field(`capabilities.${i}.skills`, `Group ${i + 1} skills`, {
        list: ', ',
        hint: 'Separate skills with commas.',
      }),
    ]).flat(),
  ],
]

fields.profile = profileGroups.flatMap(([, group]) => group)
