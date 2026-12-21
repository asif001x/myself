import { Component, lazy, memo, Suspense, useEffect, useState, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'
import { randomSequence, vertices, triangles } from './geometry'
import '../../styles/scene.css'

const WebGLMesh = lazy(() => import('./WebGLMesh'))
class FallbackBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

const OrbitLayer = memo(function OrbitLayer({ front = false }) {
  const random = randomSequence()
  const rings = [
    [305, 95, -25, 204],
    [270, 127, 35, 45],
    [237, 217, -10, 274],
    [298, 78, 12, 82],
  ]
  return (
    <svg className={'orbital-layer ' + (front ? 'foreground' : '')} viewBox="0 0 640 640" fill="none">
      {!front && (
        <>
          <defs>
            <radialGradient id="flare">
              <stop stopColor="#fff6d2" />
              <stop offset=".15" stopColor="#faba61" stopOpacity=".96" />
              <stop offset=".5" stopColor="#f29525" stopOpacity=".24" />
              <stop offset="1" stopColor="#e9891c" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g className="stardust">
            {Array.from({ length: 590 }, (_, i) => {
              const a = random() * Math.PI * 2,
                r = 115 + random() ** 0.85 * 222
              const x = 320 + Math.cos(a) * r,
                y = 320 + Math.sin(a) * r * 0.88
              const radius = 0.22 + random() ** 4 * 1.15
              return (
                <circle
                  key={i}
                  cx={x}
                  cy={y}
                  r={radius}
                  fill={i % 4 ? '#edac54' : '#ece1c7'}
                  opacity={0.15 + random() * 0.72}
                />
              )
            })}
          </g>
          <circle cx="320" cy="320" r="247" stroke="#edc786" strokeDasharray="1 9" opacity=".31" />
        </>
      )}
      {rings.map(([rx, ry, angle, pos], i) => {
        const theta = (pos * Math.PI) / 180
        const x = 320 + rx * Math.cos(theta),
          y = 320 + ry * Math.sin(theta)
        return (
          <g key={i} transform={'rotate(' + angle + ' 320 320)'}>
            <path
              d={
                'M' +
                (320 - rx) +
                ' 320 a' +
                rx +
                ' ' +
                ry +
                ' 0 0 ' +
                (front ? 0 : 1) +
                ' ' +
                rx * 2 +
                ' 0'
              }
              stroke={i % 2 ? '#e6b46b' : '#e0d2bb'}
              opacity={front ? 0.35 : 0.28}
              strokeWidth={i === 2 ? 0.5 : 0.72}
              strokeDasharray={i === 2 ? '2 8' : 'none'}
            />
            {front && (
              <g>
                <circle cx={x} cy={y} r={i === 1 ? 21 : 13} fill="url(#flare)" opacity=".77" />
                <circle cx={x} cy={y} r={i === 1 ? 3 : 2.3} fill="#ffe8bb" />
              </g>
            )}
          </g>
        )
      })}
    </svg>
  )
})
const coord = vertices.map(([x, y, z]) => [320 + x * 211, 320 - y * 211, z])
const fallbackFaces = triangles
  .map((ids) => {
    const corners = ids.map((i) => coord[i])
    const depth = corners.reduce((acc, next) => acc + next[2] / 3, 0)
    return { corners, depth }
  })
  .sort((a, b) => a.depth - b.depth)

function latticePath(corners, n) {
  let path = ''
  for (let k = 0; k < 3; k++) {
    const [x, y] = corners[k],
      [u, v] = corners[(k + 1) % 3],
      [p, q] = corners[(k + 2) % 3]
    for (let j = 1; j < n; j++) {
      const t = j / n
      path +=
        'M' +
        (x + (u - x) * t).toFixed(1) +
        ' ' +
        (y + (v - y) * t).toFixed(1) +
        'L' +
        (x + (p - x) * t).toFixed(1) +
        ' ' +
        (y + (q - y) * t).toFixed(1)
    }
  }
  return path
}
const Fallback = memo(function Fallback() {
  return (
    <svg className="static-gem" viewBox="0 0 640 640" fill="none">
      <defs>
        <linearGradient id="amber-face" gradientTransform="rotate(21)">
          <stop stopColor="#be791d" stopOpacity=".85" />
          <stop offset=".54" stopColor="#42290c" stopOpacity=".55" />
          <stop offset="1" stopColor="#0c0c0d" stopOpacity=".85" />
        </linearGradient>
        <linearGradient id="silver-face" x2="20%" y2="100%">
          <stop stopColor="#fcc780" stopOpacity=".48" />
          <stop offset=".48" stopColor="#24190c" stopOpacity=".6" />
          <stop offset="1" stopColor="#0a0a09" stopOpacity=".95" />
        </linearGradient>
      </defs>
      {fallbackFaces.map(({ corners, depth }, i) => {
        const points = corners.map(([x, y]) => x + ',' + y).join(' ')
        return (
          <g key={i} opacity={depth > 0 ? 1 : 0.37}>
            <polygon
              points={points}
              fill={i % 3 ? 'url(#amber-face)' : 'url(#silver-face)'}
              fillOpacity={i % 2 ? 0.84 : 0.61}
            />
            <path
              d={latticePath(corners, 24)}
              stroke="#f3b158"
              strokeWidth=".55"
              opacity={i % 2 ? 0.48 : 0.7}
              strokeDasharray={i % 3 ? '1 2' : 'none'}
            />
            <polygon points={points} stroke="#ffc565" strokeWidth="4" opacity=".17" />
            <polygon points={points} stroke="#ffd68c" strokeWidth=".94" />
          </g>
        )
      })}
      {coord.map(([x, y, z], i) => (
        <g key={i} opacity={z < 0 ? 0.64 : 1}>
          <circle cx={x} cy={y} r="26" fill="url(#flare)" />
          <circle cx={x} cy={y} r="3.1" fill="#ffefcb" />
        </g>
      ))}
    </svg>
  )
})

export default function HeroScene3D({ paused }) {
  const host = useRef(null)
  const pointer = useRef({ x: 0, y: 0 })
  const reduced = useReducedMotion()
  const [allowed, setAllowed] = useState(false)
  const [ready, setReady] = useState(false)
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const media = window.matchMedia('(min-width: 761px) and (pointer: fine)')
    const check = () => {
      setReady(false)
      if (
        reduced ||
        !media.matches ||
        navigator.connection?.saveData ||
        (navigator.hardwareConcurrency ?? 4) < 4
      )
        return setAllowed(false)
      const probe = document.createElement('canvas').getContext('webgl2')
      setAllowed(!!probe)
      probe?.getExtension('WEBGL_lose_context')?.loseContext()
    }
    check()
    media.addEventListener('change', check)
    const observer = new IntersectionObserver(([e]) => setVisible(e.isIntersecting))
    observer.observe(host.current)
    const move = (e) => {
      pointer.current.x = e.clientX / window.innerWidth - 0.5
      pointer.current.y = e.clientY / window.innerHeight - 0.5
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => {
      observer.disconnect()
      media.removeEventListener('change', check)
      window.removeEventListener('pointermove', move)
    }
  }, [reduced])
  const stopped = reduced || paused || !visible
  return (
    <div ref={host} className={'hero-scene' + (stopped ? ' paused' : '')} aria-hidden="true">
      <div className="scene-haze" />
      <OrbitLayer />
      {(!allowed || !ready) && <Fallback />}
      {allowed && (
        <FallbackBoundary>
          <Suspense fallback={null}>
            <WebGLMesh pointer={pointer} stopped={stopped} onReady={setReady} />
          </Suspense>
        </FallbackBoundary>
      )}
      <OrbitLayer front />
    </div>
  )
}
