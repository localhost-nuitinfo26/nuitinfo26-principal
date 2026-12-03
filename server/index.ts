/**
 * Production server: serves the built site from dist/ and the NOUR endpoint.
 *   npm run build && npm start      (PORT defaults to 8046)
 * Credentials for live AI: `ant auth login`, or set ANTHROPIC_API_KEY on this server.
 */
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { handleNour } from './nour.ts'

const root = resolve(fileURLToPath(new URL('../dist', import.meta.url)))
const port = Number(process.env.PORT) || 8046
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost')
  if (url.pathname === '/api/nour') return handleNour(req, res)
  const path = normalize(join(root, decodeURIComponent(url.pathname)))
  if (!path.startsWith(root)) {
    res.statusCode = 403
    return res.end()
  }
  try {
    const file = (await stat(path)).isDirectory() ? join(path, 'index.html') : path
    const data = await readFile(file)
    res.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream')
    if (file.includes(`${join('dist', 'assets')}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    res.end(data)
  } catch {
    const html = await readFile(join(root, 'index.html'))
    res.setHeader('Content-Type', TYPES['.html'])
    res.end(html)
  }
}).listen(port, () => console.log(`MUSEUM 2046 on http://localhost:${port}`))
