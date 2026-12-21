import { Github, Linkedin, Mail } from 'lucide-react'
import { Brand } from './Navbar'
export function Socials({ p, withEmail = false }) {
  return (
    <div className="socials">
      <a aria-label="GitHub" href={p.github} target="_blank" rel="noreferrer">
        <Github size={20} />
      </a>
      <a aria-label="LinkedIn" href={p.linkedin} target="_blank" rel="noreferrer">
        <Linkedin size={20} />
      </a>
      {withEmail && (
        <a aria-label="Email" href={'mailto:' + p.email}>
          <Mail size={20} />
        </a>
      )}
    </div>
  )
}
export default function Footer({ p }) {
  return (
    <footer>
      <div className="shell">
        <Brand name={p.name} />
        <span>
          © {new Date().getFullYear()} {p.name}
        </span>
        <Socials p={p} withEmail />
      </div>
    </footer>
  )
}
