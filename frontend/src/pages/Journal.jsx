import { BookOpen, ExternalLink, FileText, Link2 } from 'lucide-react'
import { Section, Reveal } from '../components/ui/Section'

export default function Journal({ items }) {
  return (
    <Section id="journal" title="Articles & Journal">
      {items.map((p) => (
        <Reveal key={p.id} className="journal-entry">
          <div className="journal-meta">
            <BookOpen size={27} strokeWidth={1.5} />
            <span>{p.status}</span>
            <time dateTime={p.date.slice(0, 7)}>
              {new Date(p.date + 'T12:00:00').toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
              })}
            </time>
            {p.venue && <p>{p.venue}</p>}
          </div>
          <div>
            <h3>{p.title}</h3>
            <p className="body-copy">{p.abstract}</p>
            <div className="project-buttons">
              {p.doiUrl && (
                <a href={p.doiUrl} target="_blank" rel="noreferrer">
                  <Link2 size={16} /> DOI
                </a>
              )}
              {p.pdfUrl && (
                <a href={p.pdfUrl} target="_blank" rel="noreferrer">
                  <FileText size={16} /> PDF
                </a>
              )}
              {p.externalUrl && (
                <a href={p.externalUrl} target="_blank" rel="noreferrer">
                  <ExternalLink size={16} /> External link
                </a>
              )}
            </div>
          </div>
        </Reveal>
      ))}
      {!items.length && <p className="empty">No articles yet.</p>}
    </Section>
  )
}
