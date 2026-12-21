import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
export default function SpotlightButton({ as = 'a', className = '', children, ...props }) {
  const reduce = useReducedMotion()
  const x = useMotionValue(0),
    y = useMotionValue(0)
  const physics = { stiffness: 260, damping: 20 }
  const Component = as === 'a' ? motion.a : motion.button
  const style = { x: useSpring(x, physics), y: useSpring(y, physics) }
  return (
    <Component
      {...props}
      className={'action ' + className}
      style={style}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== 'mouse') return
        const r = e.currentTarget.getBoundingClientRect()
        x.set((e.clientX - r.left - r.width / 2) * 0.065)
        y.set((e.clientY - r.top - r.height / 2) * 0.1)
      }}
      onPointerLeave={() => {
        x.set(0)
        y.set(0)
      }}
    >
      {children}
    </Component>
  )
}
