import { copyFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Keep /admin working on static hosts that have no SPA fallback.
const adminEntry = {
  name: 'static-admin-entry',
  apply: 'build',
  async writeBundle({ dir }) {
    if (!dir) return
    await mkdir(join(dir, 'admin'), { recursive: true })
    await copyFile(join(dir, 'index.html'), join(dir, 'admin', 'index.html'))
  },
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  // A previous localhost or remote VITE_API_URL must never leak into the
  // single-project deployment. Only the independent client accepts it.
  const combined = mode === 'vercel' || mode === 'fullstack'
  const url = combined ? '/api' : (env.VITE_API_URL || '').trim()
  if (url && !/^(https?:\/\/[^/]+)?\/[^?#]+$/.test(url)) {
    throw new Error('VITE_API_URL must be an HTTP(S) API base URL or a root-relative path such as /api.')
  }
  if (mode === 'server' && !url) {
    throw new Error('Set VITE_API_URL before running build:server. For a local demo use npm run build.')
  }
  return {
    plugins: [react(), tailwindcss(), adminEntry],
    define: { 'import.meta.env.VITE_API_URL': JSON.stringify(url) },
    server: { proxy: { '/api': 'http://127.0.0.1:5000' } },
    preview: { proxy: { '/api': 'http://127.0.0.1:5000' } },
    build: { target: 'es2022' },
  }
})
