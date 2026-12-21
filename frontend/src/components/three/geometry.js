// A unit icosahedron described by two staggered pentagons and their poles.
function ring(side) {
  return Array.from({ length: 5 }, (_, i) => {
    const a = ((i + (side < 0 ? 0.5 : 0)) * Math.PI * 2) / 5 + 0.48
    return [(Math.cos(a) * 2) / Math.sqrt(5), side / Math.sqrt(5), (Math.sin(a) * 2) / Math.sqrt(5)]
  })
}
const points = [[0, 1, 0], ...ring(1), ...ring(-1), [0, -1, 0]]
function spin([x, y, z]) {
  const t = -0.28,
    u = 0.32
  const a = y * Math.cos(u) - z * Math.sin(u)
  return [
    x * Math.cos(t) - a * Math.sin(t),
    x * Math.sin(t) + a * Math.cos(t),
    y * Math.sin(u) + z * Math.cos(u),
  ]
}
export const vertices = points.map(spin)
export const triangles = Array.from({ length: 5 }, (_, i) => {
  const b = i + 1,
    c = b + 5,
    d = ((i + 1) % 5) + 1,
    e = d + 5
  return [
    [0, b, d],
    [b, d, c],
    [c, e, d],
    [c, e, 11],
  ]
}).flat()
export function randomSequence() {
  let s = 746627
  return () => (s = Math.imul(s, 16807) >>> 0) / 4294967296
}
