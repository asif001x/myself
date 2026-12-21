import { motion } from 'framer-motion'
import { sections } from '../Navbar'

export function Reveal({ children, className = '', delay = 0 }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px 32px 0px' }}
      transition={{ duration: 0.4, ease: 'easeOut', delay }}
    >
      {children}
    </motion.div>
  )
}
export function Section({ id, title, children, className = '', action }) {
  const index = sections.findIndex((s) => s.toLowerCase() === id) + 2
  return (
    <section id={id} className={'page-section ' + className}>
      <div className="shell">
        <Reveal className="section-head">
          <div className="section-title">
            <span className="index">{String(index).padStart(2, '0')}</span>
            <h2>{title}</h2>
          </div>
          {action}
        </Reveal>
        {children}
      </div>
    </section>
  )
}
export function Filters({ options, value, onChange, label }) {
  return (
    <div className="switcher" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option} aria-pressed={option === value} onClick={() => onChange(option)}>
          {option === value && (
            <motion.span
              className="selection"
              layoutId={'selection-' + label}
              transition={{ type: 'spring', stiffness: 420, damping: 36 }}
            />
          )}
          <span>{option}</span>
        </button>
      ))}
    </div>
  )
}
export function Tags({ items }) {
  return (
    <div className="tags">
      {items.map((tag, i) => (
        <span key={i}>{tag}</span>
      ))}
    </div>
  )
}
