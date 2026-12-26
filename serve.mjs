import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('./dist/', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
}
const end = (res, code, msg = '') => {
  res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end(msg)
}
export function createPreview() {
  return createServer(async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return end(res, 405, 'Use GET or HEAD')
    try {
      const url = new URL(req.url, 'http://127.0.0.1')
      const pathname = decodeURIComponent(url.pathname)
      if (!/^\/[\w./-]*$/.test(pathname) || pathname.includes('..'))
        return end(res, 400, 'Invalid path')
      const entry = !path.extname(pathname)
      const filename = path.resolve(root, entry ? 'index.html' : '.' + pathname)
      if (!filename.startsWith(root)) return end(res, 404, 'File missing')
      const mime = types[path.extname(filename)]
      if (!mime) return end(res, 404, 'File missing')
      const data = await readFile(filename)
      res.writeHead(200, {
        'Content-Type': mime,
        'Content-Length': data.length,
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'same-origin',
      })
      res.end(req.method === 'HEAD' ? undefined : data)
    } catch {
      end(res, 404, 'File missing. Check the dist folder.')
    }
  })
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] || process.env.PORT || 4178)
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw Error('Provide a local port from 1 to 65535')
  createPreview()
    .on('error', (e) => {
      console.error(
        e.code === 'EADDRINUSE' ? 'Port in use. Try node serve.mjs ' + (port + 1) : e.message,
      )
      process.exitCode = 1
    })
    .listen(port, '127.0.0.1', () => console.log('Capillo preview at http://127.0.0.1:' + port + '/'))
}
