import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { handleNour } from './server/nour.ts'

/** Serves POST /api/nour in `vite dev` and `vite preview` (server-side; no key in the client bundle). */
function nourApi(): Plugin {
  return {
    name: 'nour-api',
    configureServer(server) {
      server.middlewares.use('/api/nour', (req, res) => void handleNour(req, res))
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/nour', (req, res) => void handleNour(req, res))
    },
  }
}

export default defineConfig({
  plugins: [react(), nourApi()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1400,
  },
})
