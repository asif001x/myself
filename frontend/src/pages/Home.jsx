import { useState, useEffect } from 'react'
import {
  MapPin,
  Focus,
  Globe,
  Languages,
  PanelsTopLeft,
  Database,
  ShieldCheck,
  Workflow,
  GraduationCap,
  BriefcaseBusiness,
} from 'lucide-react'
import { useDataQuery } from '../features/api'
import Navbar, { Rail, sections } from '../components/Navbar'
import Hero from '../components/Hero'
import { Section, Reveal, Tags } from '../components/ui/Section'
import Projects from '../components/Projects'
import Blog from './BlogPostReader'
import Journal from './Journal'
import Contact from '../components/Contact'
import Footer from '../components/Footer'
import '../styles/home.css'

function About({ p }) {
  const skills = [PanelsTopLeft, Database, ShieldCheck, Workflow]
  return (
    <Section id="about" title="About me">
      <div className="about-grid">
        <Reveal className="bio">{p.bio}</Reveal>
        <dl className="facts">
          {[
            [MapPin, 'Location', p.location],
            [Focus, 'Focus', p.focus],
            [Globe, 'Domain', p.domain],
            [Languages, 'Languages', p.languages],
          ].map(([Icon, k, v]) => (
            <div key={k}>
              <dt>
                <Icon size={16} />
                {k}
              </dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <h3 className="tech-title">Technical capabilities</h3>
      <div className="capabilities">
        {p.capabilities.map(({ title, skills: items }, i) => {
          const Icon = skills[i]
          return (
            <Reveal key={i} delay={i * 0.055}>
              <Icon size={23} strokeWidth={1.6} />
              <h4>{title}</h4>
              <Tags items={items} />
            </Reveal>
          )
        })}
      </div>
    </Section>
  )
}
function Timeline({ id, title, items, Icon }) {
  return (
    <Section id={id} title={title} className="history">
      <div className="timeline">
        {items.map((item) => (
          <Reveal key={item.id}>
            <div className="milestone">
              <Icon size={19} />
            </div>
            <div>
              <h3>{item.role || item.degree}</h3>
              <p>{item.organization || item.institution}</p>
              {item.highlights && (
                <ul className="points">
                  {item.highlights.map((text, i) => (
                    <li key={i}>{text}</li>
                  ))}
                </ul>
              )}
            </div>
            <div className="history-meta">
              {item.dates && <span>{item.dates}</span>}
              {item.location && <span>{item.location}</span>}
            </div>
          </Reveal>
        ))}
      </div>
      {!items.length && <p className="empty">No entries yet.</p>}
    </Section>
  )
}

const ids = ['home', ...sections.map((i) => i.toLowerCase())]
function Portfolio({ p, projects, experience, education, blogs, articles, cv }) {
  const [current, setCurrent] = useState(0)
  useEffect(() => {
    document.title = p.name + ' · Full-Stack Web & Mobile Developer'
  }, [p.name])
  useEffect(() => {
    let frame
    const nodes = ids.map((id) => document.getElementById(id))
    function sync() {
      const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 3
      const index = nodes.findLastIndex(
        (node) => node.getBoundingClientRect().top <= Math.max(96, innerHeight * 0.29),
      )
      setCurrent(atEnd ? ids.length - 1 : Math.max(0, index))
    }
    function schedule() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(sync)
    }
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    const anchor = location.hash.slice(1)
    if (ids.includes(anchor)) document.getElementById(anchor).scrollIntoView({ behavior: 'instant' })
    sync()
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
    }
  }, [])
  return (
    <div className="portfolio">
      <a className="skip" href="#home">
        Skip to main content
      </a>
      <Navbar name={p.name} current={current} cv={cv} />
      <Rail current={current} />
      <main>
        <Hero p={p} cv={cv} />
        <About p={p} />
        <Projects p={p} items={projects} />
        <Timeline title="Experience" id="experience" items={experience} Icon={BriefcaseBusiness} />
        <Timeline title="Education" id="education" items={education} Icon={GraduationCap} />
        <Blog items={blogs} />
        <Journal items={articles} />
        <Contact p={p} cv={cv} />
      </main>
      <Footer p={p} />
    </div>
  )
}
export default function Home() {
  const queries = [
    useDataQuery('profile'),
    useDataQuery('projects'),
    useDataQuery('experience'),
    useDataQuery('education'),
    useDataQuery('blogs'),
    useDataQuery('articles'),
  ]
  const { data: cv } = useDataQuery('cv')
  const failure = queries.find((q) => q.error && !q.data)
  if (failure)
    return (
      <div className="loading-view" role="alert">
        <p>{failure.error.data?.message || 'The portfolio could not load.'}</p>
        <button className="action" onClick={() => queries.forEach((q) => q.refetch())}>
          Try again
        </button>
      </div>
    )
  if (queries.some((q) => !q.data))
    return (
      <div className="loading-view" role="status">
        <img src="/mark.svg" width="54" alt="Loading portfolio" />
      </div>
    )
  const [p, projects, experience, education, blogs, articles] = queries.map((q) => q.data)
  return <Portfolio {...{ p, projects, experience, education, blogs, articles, cv }} />
}
