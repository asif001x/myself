import { useState } from 'react'
import { Github, ExternalLink, Star, PanelsTopLeft } from 'lucide-react'
import ArchitectureDiagram from './ArchitectureDiagram'
import { Section, Reveal, Filters, Tags } from './ui/Section'
import ProjectArt from './ProjectArt'
import TiltCard from './ui/TiltCard'
import GlassModal from './ui/GlassModal'

function Study({ p }) {
  const [tab, setTab] = useState('Overview')
  return (
    <Reveal className="study">
      <div>
        <p className="kicker">Featured case study</p>
        <h3>{p.caseTitle}</h3>
        <Filters
          label="Case study"
          options={['Overview', 'Tech Stack', 'Architecture Highlights']}
          value={tab}
          onChange={setTab}
        />
        {tab === 'Overview' && <p className="body-copy">{p.caseOverview}</p>}
        {tab === 'Tech Stack' && <Tags items={p.caseTech} />}
        {tab === 'Architecture Highlights' && (
          <ul className="points">
            <li>React and Vite serve the storefront. RTK Query keeps product data current.</li>
            <li>Express validates requests with Zod and handles identity with JWT and Argon2.</li>
            <li>
              Mongoose manages MongoDB records. S3, Resend and Steadfast handle media, email and
              shipping.
            </li>
          </ul>
        )}
      </div>
      <ArchitectureDiagram />
    </Reveal>
  )
}

function Links({ project }) {
  return (
    <>
      {project.demoUrl && (
        <a href={project.demoUrl} target="_blank" rel="noreferrer">
          <ExternalLink size={16} /> Live Demo
        </a>
      )}
      {project.githubUrl && (
        <a href={project.githubUrl} target="_blank" rel="noreferrer">
          <Github size={16} /> GitHub
        </a>
      )}
    </>
  )
}

export default function Projects({ p, items }) {
  const [filter, setFilter] = useState('All')
  const [open, setOpen] = useState(null)
  const project = items.find((i) => i.id === open)
  const cards = items
    .filter((i) => filter === 'All' || i.category === filter)
    .sort((a, b) => Number(b.featured) - Number(a.featured))
  return (
    <Section id="projects" title="Projects">
      {p.caseTitle && <Study p={p} />}
      <Filters
        label="Project category"
        value={filter}
        onChange={setFilter}
        options={['All', 'Full-Stack', 'Mobile', 'Hardware & Systems']}
      />
      <div className="projects-grid">
        {cards.map((item, index) => (
          <Reveal className="project-wrap" key={item.id} delay={0.045 * (index % 3)}>
            <TiltCard className="project">
              <button
                className="art-window"
                aria-label={'View ' + item.title}
                onClick={() => setOpen(item.id)}
              >
                <ProjectArt art={item.art} />
              </button>
              <div className="project-content">
                <div className="kicker">
                  {item.category}
                  {item.featured && (
                    <span>
                      <Star size={14} /> Featured
                    </span>
                  )}
                </div>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
                <Tags items={item.tech} />
                <div className="project-buttons">
                  <button onClick={() => setOpen(item.id)}>
                    <PanelsTopLeft size={16} /> View project
                  </button>
                  <Links project={item} />
                </div>
              </div>
            </TiltCard>
          </Reveal>
        ))}
      </div>
      {!cards.length && <p className="empty">No projects in this category.</p>}
      {project && (
        <GlassModal title={project.title} className="project-modal" onClose={() => setOpen(null)}>
          <div className="art-window">
            <ProjectArt art={project.art} />
          </div>
          <div className="project-content">
            <span className="kicker">{project.category}</span>
            <p>{project.summary}</p>
            <Tags items={project.tech} />
            <div className="project-buttons">
              <Links project={project} />
            </div>
          </div>
        </GlassModal>
      )}
    </Section>
  )
}
