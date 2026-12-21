import test from 'node:test'
import assert from 'node:assert/strict'
import { triangles, vertices } from './geometry.js'

test('the fallback and WebGL model use a closed regular icosahedron', () => {
  assert.equal(vertices.length, 12)
  assert.equal(triangles.length, 20)
  const edges = new Map()
  for (const face of triangles)
    for (let i = 0; i < 3; i++) {
      const a = face[i],
        b = face[(i + 1) % 3]
      const id = [a, b].sort((a, b) => a - b).join('-')
      const length = Math.hypot(...vertices[a].map((n, j) => n - vertices[b][j]))
      assert.ok(Math.abs(length - Math.sqrt(2 - 2 / Math.sqrt(5))) < 1e-8)
      edges.set(id, (edges.get(id) || 0) + 1)
    }
  assert.equal(edges.size, 30)
  assert.ok([...edges.values()].every((count) => count === 2))
})
