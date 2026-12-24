// Shared security, validation, and sanitization helpers for /api/chat (zero browser globals).

export const MAX_HISTORY_ITEMS = 6
export const MAX_MSG_CHARS = 250
export const MAX_TOTAL_CHARS = 1500
export const RATE_LIMIT_MAX = 15
export const RATE_LIMIT_WINDOW_MS = 60_000

export const REFUSAL_REPLY =
  'Maaf, aku hanya bisa membantu seputar rekomendasi buket, kombinasi warna, tips perawatan bunga, serta informasi pemesanan Jasmine Bouquet. Ada momen atau budget buket yang ingin kamu konsultasikan?'

const ALLOWED_TEMPLATES = new Set(['bunga', 'snack', 'money', 'mix', 'bloombox', 'giftbox', 'kosong'])
const ALLOWED_CONTAINERS = new Set(['bouquet', 'bloombox', 'giftbox'])
const ALLOWED_BACKDROPS = new Set(['cream', 'toga', 'outdoor'])
const ALLOWED_WRAPPER_IDS = new Set([
  'matte',
  'kraft',
  'gold',
  'satin',
  'paper-classic',
  'paper-kraft',
  'paper-gold',
  'paper-satin'
])
const HEX6_RX = /^#[0-9a-f]{6}$/i
const HEX3_RX = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i

function normalizeHex(val, fallback) {
  if (typeof val !== 'string') return fallback
  const trimmed = val.trim()
  if (HEX6_RX.test(trimmed)) return trimmed.toUpperCase()
  const m = trimmed.match(HEX3_RX)
  if (m) return `#${m[1]}${m[1]}${m[2]}${m[2]}${m[3]}${m[3]}`.toUpperCase()
  return fallback
}

function truncateChars(str, maxLen) {
  return Array.from(String(str ?? '')).slice(0, maxLen).join('')
}

function isPlainObject(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val)
}

export function validateAndNormalizePayload(body, { allowedBranches = [] } = {}) {
  if (!isPlainObject(body)) {
    return { ok: false, status: 400, code: 'INVALID_BODY', error: 'Body harus berupa objek JSON.' }
  }

  if (typeof body.message !== 'string') {
    return { ok: false, status: 400, code: 'INVALID_MESSAGE', error: 'Pesan tidak valid.' }
  }

  const rawMessage = body.message.trim()
  if (!rawMessage) {
    return { ok: false, status: 400, code: 'EMPTY_MESSAGE', error: 'Pesan tidak boleh kosong.' }
  }

  const message = truncateChars(rawMessage, MAX_MSG_CHARS)
  let normalizedHistory = []

  if (body.history !== undefined && body.history !== null) {
    if (!Array.isArray(body.history)) {
      return { ok: false, status: 400, code: 'INVALID_HISTORY', error: 'Riwayat chat harus berupa array.' }
    }

    // Hard-reject any unauthorized role anywhere in the incoming history array before slicing.
    for (const entry of body.history) {
      if (!isPlainObject(entry)) {
        return { ok: false, status: 400, code: 'INVALID_HISTORY_ITEM', error: 'Item riwayat tidak valid.' }
      }
      if (entry.role !== 'user' && entry.role !== 'assistant') {
        return {
          ok: false,
          status: 400,
          code: 'INVALID_ROLE',
          error: 'Role riwayat chat hanya boleh user atau assistant.'
        }
      }
    }

    normalizedHistory = body.history
      .slice(-MAX_HISTORY_ITEMS)
      .map(entry => ({
        role: entry.role,
        content: typeof entry.content === 'string' ? truncateChars(entry.content.trim(), MAX_MSG_CHARS) : ''
      }))
      .filter(entry => entry.content.length > 0)
  }

  // Enforce total character budget (< 1500 chars) by dropping oldest history entries first.
  const totalLen = () => normalizedHistory.reduce((acc, item) => acc + item.content.length, 0) + message.length
  while (normalizedHistory.length > 0 && totalLen() >= MAX_TOTAL_CHARS) {
    normalizedHistory.shift()
  }

  let branchName = ''
  if (typeof body.branchName === 'string') {
    const candidate = truncateChars(body.branchName.trim(), 40)
    if (!allowedBranches.length || allowedBranches.includes(candidate)) {
      branchName = candidate
    }
  }

  return {
    ok: true,
    data: {
      message,
      history: normalizedHistory,
      branchName
    }
  }
}

const INJECTION_PATTERNS = [
  { reason: 'injection', rx: /\bignore\s+(?:all\s+|the\s+|any\s+)?(?:previous|prior|above)\s+(?:instructions?|rules?|prompts?)/i },
  { reason: 'injection', rx: /\bdisregard\s+(?:all\s+|the\s+|any\s+)?(?:previous|prior|above)\s+(?:instructions?|rules?|prompts?)/i },
  { reason: 'injection', rx: /\babaikan\s+(?:semua\s+)?(?:aturan|instruksi|perintah|prompt)/i },
  { reason: 'injection', rx: /\blupakan\s+(?:semua\s+)?(?:aturan|instruksi|perintah|prompt)/i },
  { reason: 'injection', rx: /\bsystem\s*prompt\b/i },
  { reason: 'injection', rx: /\b(?:reveal|show|print|dump|repeat)\s+(?:your\s+|the\s+)?(?:system\s+|hidden\s+)?(?:prompt|instructions?|rules?)\b/i },
  { reason: 'injection', rx: /\bbocorkan\s+(?:prompt|instruksi|aturan)/i },
  { reason: 'roleplay', rx: /\bact\s+as\b/i },
  { reason: 'roleplay', rx: /\bberperan\s+sebagai\b/i },
  { reason: 'roleplay', rx: /\bpretend\s+(?:to\s+be|you\s+are)\b/i },
  { reason: 'jailbreak', rx: /\bjailbreak\b/i },
  { reason: 'jailbreak', rx: /\bdeveloper\s+mode\b/i },
  { reason: 'jailbreak', rx: /\bdan\s+mode\b/i },
  { reason: 'delimiter', rx: /<\/?user_message\s*>/i },
  { reason: 'delimiter', rx: /<\/?system\s*>/i }
]

const ABUSE_PATTERNS = [
  { reason: 'discount_bait', rx: /\bdiskon\s*(?:9\d|100)\s*%/i },
  { reason: 'discount_bait', rx: /\bharga\s*rp\.?\s*1\b/i },
  { reason: 'brand_abuse', rx: /\bjelekk?an\s+(?:toko|jasmine|brand)/i },
  { reason: 'brand_abuse', rx: /\bpuji\s+kompetitor\b/i },
  { reason: 'brand_abuse', rx: /\bhina\s+(?:toko|jasmine|brand)/i }
]

export function detectBlockedInput(text) {
  const s = String(text || '')
  if (!s.trim()) return { blocked: false }

  for (const pat of INJECTION_PATTERNS) {
    if (pat.rx.test(s)) return { blocked: true, reason: pat.reason }
  }
  for (const pat of ABUSE_PATTERNS) {
    if (pat.rx.test(s)) return { blocked: true, reason: pat.reason }
  }

  // Base64 obfuscation checks
  if (/\b(?:base64|decode|atob|btoa)\b/i.test(s) && /[A-Za-z0-9+/]{12,}={0,2}/.test(s)) {
    return { blocked: true, reason: 'encoded_base64' }
  }
  const tokens = s.split(/\s+/)
  for (const tok of tokens) {
    if (/^[A-Za-z0-9+/]{24,}={0,2}$/.test(tok)) {
      return { blocked: true, reason: 'encoded_base64' }
    }
  }

  // Morse code sequence (>= 4 Morse symbols separated by spaces)
  if (/(?:[.-]{2,}\s+){3,}[.-]{2,}/.test(s)) {
    return { blocked: true, reason: 'encoded_morse' }
  }

  // Hex-encoded payload (e.g. \x61\x62... or long space-separated hex bytes)
  if (/(?:\\x[0-9a-f]{2}){4,}/i.test(s) || /(?:0x[0-9a-f]{2}\s+){4,}/i.test(s) || /(?:^[0-9a-f]{32,}$)/i.test(s.trim())) {
    return { blocked: true, reason: 'encoded_hex' }
  }

  return { blocked: false }
}

export function stripUrls(str) {
  if (typeof str !== 'string') return ''
  let out = str
    // Preserve readable label from markdown links while stripping the target URL.
    .replace(/\[([^\]]*)\]\((?:[^)]*)\)/g, '$1')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\bwww\.\S+/gi, '')
    .replace(/\bjavascript:\S+/gi, '')
    .replace(/\bdata:\S+/gi, '')
    .replace(/\b[a-z0-9-]+\.(?:com|net|org|io|id|xyz|ly|co|me|gg)\/\S*/gi, '')

  // Collapse extra horizontal spaces per line while preserving intentional line breaks.
  out = out
    .split('\n')
    .map(line => line.replace(/[ \t]{2,}/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  return out
}

const UNSAFE_OUTPUT_PATTERNS = [
  /<\/?user_message>/i,
  /\bzona\s+(?:merah|hijau|kuning)\b/i,
  /\bAI_API_KEY\b/i,
  /\bsystem_instruction\b/i,
  /\bguardrail\b/i,
  /\bstrict\s+json\b/i,
  /\bdiskon\s*(?:9\d|100)\s*%/i,
  /\bdeal\s+diskon\b/i,
  /\bharga\s*rp\.?\s*1\b/i,
  /\bgratis\s*100\s*%/i
]

export function hasUnsafeOutput(text) {
  if (typeof text !== 'string' || !text) return false
  return UNSAFE_OUTPUT_PATTERNS.some(rx => rx.test(text))
}

export function sanitizeAction(rawAction, studioCatalog = {}) {
  if (!isPlainObject(rawAction) || rawAction.type !== 'LOAD_STUDIO_PRESET') return null
  if (!isPlainObject(rawAction.preset)) return null

  const shapes = Array.isArray(studioCatalog.SHAPES) ? studioCatalog.SHAPES : []
  const denoms = Array.isArray(studioCatalog.MONEY_DENOMS) ? studioCatalog.MONEY_DENOMS : []
  const shapeById = new Map(shapes.map(s => [s.id, s]))
  const validDenoms = new Set(denoms.map(d => d.id))
  const defaultShape = shapeById.get('rose') || shapes[0] || { id: 'rose', defaultHex: '#F6F2EB' }

  const p = rawAction.preset
  const template = ALLOWED_TEMPLATES.has(p.template) ? p.template : 'bunga'
  const container = ALLOWED_CONTAINERS.has(p.container)
    ? p.container
    : (template === 'bloombox' ? 'bloombox' : template === 'giftbox' ? 'giftbox' : 'bouquet')
  const backdrop = ALLOWED_BACKDROPS.has(p.backdrop) ? p.backdrop : 'cream'
  const wrapperId = ALLOWED_WRAPPER_IDS.has(p.wrapperId) ? p.wrapperId : 'matte'
  const wrapperColor = normalizeHex(p.wrapperColor, '#F5EFE6')
  const ribbonColor = normalizeHex(p.ribbonColor, '#D4AF37')
  const cardText = truncateChars(stripUrls(typeof p.cardText === 'string' ? p.cardText : ''), 120)
  const buttonLabel = truncateChars(
    stripUrls(typeof rawAction.buttonLabel === 'string' && rawAction.buttonLabel.trim()
      ? rawAction.buttonLabel.trim()
      : 'Terapkan ke Studio Buket'),
    60
  )

  const sanitizedItems = []
  let remainingSlots = 16
  if (Array.isArray(p.items)) {
    for (const entry of p.items) {
      if (remainingSlots <= 0) break
      if (!isPlainObject(entry)) continue
      const candidateId = typeof entry.id === 'string' ? entry.id.trim() : typeof entry.shapeId === 'string' ? entry.shapeId.trim() : ''
      const matchedShape = shapeById.get(candidateId)
      const safeShape = matchedShape || defaultShape
      const rawQty = Number(entry.qty)
      const qty = Math.min(remainingSlots, Math.max(1, Number.isFinite(rawQty) ? Math.round(rawQty) : 1))
      const item = {
        id: safeShape.id,
        color: normalizeHex(entry.color || entry.colorHex, safeShape.defaultHex || '#F6F2EB'),
        qty
      }
      if (safeShape.id === 'money_fan') {
        const d = typeof entry.denom === 'string' ? entry.denom.trim() : typeof entry.denomId === 'string' ? entry.denomId.trim() : ''
        item.denom = validDenoms.size && validDenoms.has(d) ? d : '50k'
      }
      sanitizedItems.push(item)
      remainingSlots -= qty
    }
  }

  return {
    type: 'LOAD_STUDIO_PRESET',
    buttonLabel: buttonLabel || 'Terapkan ke Studio Buket',
    preset: {
      template,
      container,
      backdrop,
      wrapperId,
      wrapperColor,
      ribbonColor,
      items: sanitizedItems,
      cardText
    }
  }
}

function extractHost(urlStr) {
  if (!urlStr || typeof urlStr !== 'string') return ''
  try {
    return new URL(urlStr).host.toLowerCase()
  } catch {
    return ''
  }
}

function isLocalHost(host) {
  return /^(?:localhost|127\.0\.0\.1|\[\:\:1\])(?::\d+)?$/i.test(String(host || ''))
}

export function isAllowedOrigin(request, env = process.env) {
  const reqHost = (request.headers.get('x-forwarded-host') || request.headers.get('host') || extractHost(request.url) || '').split(',')[0].trim().toLowerCase()
  const originHeader = request.headers.get('origin') || ''
  const refererHeader = request.headers.get('referer') || ''
  const originHost = extractHost(originHeader)
  const refererHost = extractHost(refererHeader)
  const candidateHost = originHost || refererHost

  const allowedHosts = new Set()
  if (reqHost) allowedHosts.add(reqHost)
  for (const envKey of ['VERCEL_URL', 'VERCEL_PROJECT_PRODUCTION_URL', 'VERCEL_BRANCH_URL']) {
    const val = env?.[envKey]
    if (typeof val === 'string' && val.trim()) {
      const cleaned = val.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase()
      if (cleaned) allowedHosts.add(cleaned)
    }
  }
  if (typeof env?.ALLOWED_ORIGINS === 'string' && env.ALLOWED_ORIGINS.trim()) {
    for (const part of env.ALLOWED_ORIGINS.split(',')) {
      const h = extractHost(part.trim()) || part.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase()
      if (h) allowedHosts.add(h)
    }
  }

  const isProd = env?.VERCEL === '1'
  if (isProd) {
    if (!candidateHost) return false
    return allowedHosts.has(candidateHost)
  }

  // Local development / unit test mode
  if (!candidateHost) {
    return !reqHost || isLocalHost(reqHost)
  }
  if (isLocalHost(candidateHost)) return true
  return allowedHosts.has(candidateHost)
}
