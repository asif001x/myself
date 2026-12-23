import { useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { Mail, PanelsTopLeft, Terminal, Minus, Plus, Pause, Play, Mouse } from 'lucide-react'
import HeroScene3D from './three/HeroScene3D'
import SpotlightButton from './ui/SpotlightButton'
import CvDownload from './CvDownload'
import { Socials } from './Footer'
const seedHeadline = 'I build fast, resilient web platforms & mobile apps from schema to deployment.'

function Snapshot({ p }) {
  const [open, setOpen] = useState(true)
  const name = new URL(p.github).pathname.split('/').filter(Boolean)[0] || 'GitHub'
  return (
    <aside className={'snapshot ' + (!open ? 'compact' : '')}>
      <button onClick={() => setOpen(!open)} aria-label="Profile snapshot" aria-expanded={open}>
        <Terminal size={16} />
        <span>profile.json</span>
        {open ? <Minus size={15} /> : <Plus size={15} />}
      </button>
      {open && (
        <dl>
          <div>
            <dt>Stack</dt>
            <dd>{p.stack}</dd>
          </div>
          <div>
            <dt>Focus</dt>
            <dd>{p.focus}</dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>{p.location === 'Bashundhara R/A, Dhaka' ? 'Dhaka, BD' : p.location}</dd>
          </div>
          <div>
            <dt>GitHub</dt>
            <dd>
              <a href={p.github} target="_blank" rel="noreferrer">
                {name}
              </a>
            </dd>
          </div>
        </dl>
      )}
    </aside>
  )
}
export default function Hero({ p, cv }) {
  const [paused, setPaused] = useState(false)
  const reduce = useReducedMotion()
  const [status, ...place] = p.status.split(' · ')
  return (
    <section id="home" className="hero">
      <div className="shell hero-shell">
        <div className="hero-copy">
          <div className="availability">
            <i />
            <span>
              {status}
              {place.length > 0 && <span className="place"> · {place.join(' · ')}</span>}
            </span>
          </div>
          <h1>
            {p.headline === seedHeadline ? (
              <>
                I build fast, resilient
                <br /> <em>web platforms</em> &amp;
                <br /> <em>mobile apps</em> from
                <br /> schema to deployment<span>.</span>
              </>
            ) : (
              p.headline
            )}
          </h1>
          <p>{p.subline}</p>
          <div className="hero-actions">
            <SpotlightButton href="#projects">
              <PanelsTopLeft size={18} /> Explore Projects
            </SpotlightButton>
            <SpotlightButton href="#contact" className="secondary">
              <Mail size={18} /> Contact Me
            </SpotlightButton>
            <CvDownload cv={cv} variant="hero" />
          </div>
        </div>
        <div className="hero-art">
          <HeroScene3D paused={paused} />
          <Snapshot p={p} />
        </div>
        <div className="hero-bottom">
          <Socials p={p} withEmail />
          <a className="scroll-hint" href="#about">
            <Mouse size={17} strokeWidth={1.5} /> Scroll to explore
          </a>
          {!reduce && (
            <button
              className="motion-control"
              aria-label={paused ? 'Play animation' : 'Pause animation'}
              title={paused ? 'Play animation' : 'Pause animation'}
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play size={14} /> : <Pause size={14} />}
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
