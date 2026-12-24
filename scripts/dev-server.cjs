const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const rootDir = path.resolve(__dirname, '..')
const distDir = path.join(rootDir, 'dist')
const port = Number(process.env.PORT || 4173)

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return
  const raw = fs.readFileSync(filePath, 'utf8')
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIdx = trimmed.indexOf('=')
    if (eqIdx <= 0) continue
    const key = trimmed.slice(0, eqIdx).trim()
    let val = trimmed.slice(eqIdx + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (process.env[key] === undefined) {
      process.env[key] = val
    }
  }
}

// Load local env files without logging any secret values
loadEnvFile(path.join(rootDir, '.env.local'))
loadEnvFile(path.join(rootDir, '.env'))

const SECURITY_HEADERS = {
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "frame-ancestors 'none';",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin'
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon'
}

let chatModulePromise = null
function getChatModule() {
  if (!chatModulePromise) {
    chatModulePromise = import(pathToFileURL(path.join(rootDir, 'api', 'chat.js')).href)
  }
  return chatModulePromise
}

function readRawBody(req, limitBytes = 16384) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', chunk => {
      size += chunk.length
      if (size > limitBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

async function handleApiChat(req, res) {
  try {
    const mod = await getChatModule()
    const handler = req.method === 'OPTIONS' ? mod.OPTIONS : mod.POST
    if (typeof handler !== 'function') {
      res.writeHead(405, { ...SECURITY_HEADERS, 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify({ error: 'METHOD_NOT_ALLOWED' }))
      return
    }

    const bodyBuf = req.method === 'POST' ? await readRawBody(req) : undefined
    const host = req.headers.host || `127.0.0.1:${port}`
    const fullUrl = `http://${host}${req.url}`
    const headers = new Headers()
    for (const [k, v] of Object.entries(req.headers)) {
      if (Array.isArray(v)) headers.set(k, v.join(', '))
      else if (typeof v === 'string') headers.set(k, v)
    }

    const webReq = new Request(fullUrl, {
      method: req.method,
      headers,
      body: req.method === 'POST' ? bodyBuf : undefined
    })

    const webRes = await handler(webReq)
    const outHeaders = { ...SECURITY_HEADERS }
    webRes.headers.forEach((value, key) => {
      outHeaders[key] = value
    })
    res.writeHead(webRes.status, outHeaders)
    const outText = await webRes.text()
    res.end(outText)
  } catch (err) {
    if (err?.message === 'PAYLOAD_TOO_LARGE') {
      res.writeHead(413, { ...SECURITY_HEADERS, 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify({ error: 'PAYLOAD_TOO_LARGE' }))
      return
    }
    console.error('[dev-server] /api/chat error:', err?.message || err)
    res.writeHead(500, { ...SECURITY_HEADERS, 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ error: 'INTERNAL_ERROR' }))
  }
}

function resolveStaticFile(urlPath) {
  const cleanRel = decodeURIComponent(urlPath.split('?')[0]).replace(/^\/+/, '')
  const rel = cleanRel === '' ? 'index.html' : cleanRel
  const candidates = [distDir, rootDir]

  for (const base of candidates) {
    const resolved = path.resolve(base, rel)
    if (!resolved.startsWith(base + path.sep) && resolved !== base) continue
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      return resolved
    }
  }
  return null
}

const server = http.createServer((req, res) => {
  const pathname = (req.url || '/').split('?')[0]

  if (pathname === '/api/chat') {
    handleApiChat(req, res)
    return
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Method Not Allowed')
    return
  }

  const filePath = resolveStaticFile(pathname)
  if (!filePath) {
    res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Not Found')
    return
  }

  const ext = path.extname(filePath).toLowerCase()
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream'
  })
  if (req.method === 'HEAD') {
    res.end()
    return
  }
  fs.createReadStream(filePath).pipe(res)
})

server.listen(port, '127.0.0.1', () => {
  console.log(`Dev server running at http://127.0.0.1:${port}`)
  console.log(`AI_API_KEY configured: ${Boolean(process.env.AI_API_KEY)}`)
})
