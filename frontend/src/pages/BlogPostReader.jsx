import { lazy, Suspense, useState } from 'react'
import { Clock3 } from 'lucide-react'
import ThemeToggle from '../components/ui/ThemeToggle'
import GlassModal from '../components/ui/GlassModal'
import { Filters, Section, Reveal } from '../components/ui/Section'
const Markdown = lazy(() => import('react-markdown'))
const topics = ['All', 'Engineering', 'MERN', 'Flutter', 'Career', 'Tutorials']

function Cover({ post }) {
  const [error, setError] = useState(false)
  const type = topics.indexOf(post.tag)
  return (
    <div className={'cover cover-' + type} aria-hidden="true">
      {post.coverUrl && !error ? (
        <img
          src={post.coverUrl}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setError(true)}
        />
      ) : (
        <svg viewBox="0 0 420 180" preserveAspectRatio="xMidYMid slice" fill="none">
          {Array.from({ length: 36 }, (_, i) => (
            <rect
              x={106 - i * 2}
              y={32 - i}
              width={164 + 4 * i}
              height={120 + 2 * i}
              key={i}
              rx={type === 1 ? 10 : 20 + type * 10}
              stroke="currentColor"
              strokeWidth=".85"
              opacity={1 - i * 0.021}
              transform={'rotate(' + (i * type * 1.65 - 30) + ' ' + (212 + i * 2) + ' 80)'}
            />
          ))}
        </svg>
      )}
    </div>
  )
}
function Byline({ post }) {
  return (
    <div className="byline">
      <span>{post.tag}</span>
      <time dateTime={post.date}>
        {new Date(post.date + 'T12:00:00').toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })}
      </time>
      <span>
        <Clock3 size={13} />
        {post.readTime}
      </span>
    </div>
  )
}
function Reader({ post, close }) {
  return (
    <GlassModal title={post.title} onClose={close} className="reader" headerAction={<ThemeToggle />}>
      <Cover key={post.coverUrl} post={post} />
      <div className="reading">
        <Byline post={post} />
        <article>
          <Suspense fallback={<p>Loading…</p>}>
            <Markdown
              skipHtml
              components={{
                a: ({ href, children }) =>
                  /^https?:\/\//i.test(href || '') ? (
                    <a href={href} target="_blank" rel="noreferrer">
                      {children}
                    </a>
                  ) : (
                    <span>{children}</span>
                  ),
                img: ({ src, alt }) =>
                  /^https?:\/\//i.test(src || '') ? (
                    <img src={src} alt={alt || ''} loading="lazy" referrerPolicy="no-referrer" />
                  ) : null,
              }}
            >
              {post.body}
            </Markdown>
          </Suspense>
        </article>
      </div>
    </GlassModal>
  )
}
export default function Blog({ items }) {
  const [topic, setTopic] = useState('All')
  const [selected, setSelected] = useState('')
  const post = items.find((i) => i.id === selected)
  const posts = items
    .filter((i) => topic === 'All' || topic === i.tag)
    .sort((a, b) => b.date.localeCompare(a.date))
  return (
    <Section
      id="blog"
      title="Blog"
      action={<Filters label="Blog topic" options={topics} value={topic} onChange={setTopic} />}
    >
      <div className="blog-grid">
        {posts.map((p, i) => (
          <Reveal key={p.id} delay={(i % 3) * 0.055}>
            <button className="post" onClick={() => setSelected(p.id)}>
              <Cover key={p.coverUrl} post={p} />
              <Byline post={p} />
              <span className="post-title">{p.title}</span>
            </button>
          </Reveal>
        ))}
      </div>
      {!posts.length && <p className="empty">No published posts in this category.</p>}
      {post && <Reader post={post} close={() => setSelected('')} />}
    </Section>
  )
}
