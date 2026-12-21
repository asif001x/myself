import { useReducedMotion } from 'framer-motion'

export default function TiltCard({ children, className = '' }) {
  const reduce = useReducedMotion()
  function tilt(e) {
    if (reduce || e.pointerType !== 'mouse') return
    const el = e.currentTarget,
      r = el.getBoundingClientRect()
    const x = e.clientX - r.left,
      y = e.clientY - r.top
    el.style.setProperty('--spot-x', x + 'px')
    el.style.setProperty('--spot-y', y + 'px')
    el.style.transform =
      'perspective(1100px) rotateY(' +
      (x / r.width - 0.5) * 4 +
      'deg) rotateX(' +
      (0.5 - y / r.height) * 4 +
      'deg)'
  }
  return (
    <article
      className={'tilt-card ' + className}
      onPointerMove={tilt}
      onPointerLeave={(e) => {
        e.currentTarget.style.transform = ''
      }}
    >
      {children}
    </article>
  )
}
