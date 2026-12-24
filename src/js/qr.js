import {
  SHAPES,
  CONTAINERS,
  BACKDROPS,
  PAPER_TYPES,
  TIE_STYLES,
  TIE_MATS,
  TIE_COLORS,
  MONEY_DENOMS,
  BUDGET_HINTS
} from '../data/studio-catalog.js'

// ---------------------------------------------------------------------------
// QR Code Encoder — ISO/IEC 18004 (Versions 1–10, Byte Mode, EC Level L)
// Zero external dependencies, pixel-aligned Canvas output.
// ---------------------------------------------------------------------------

// [totalDataCodewords, ecCodewordsPerBlock, group1Blocks, group1Data, group2Blocks, group2Data]
const VERSION_SPEC_L = [
  null,
  [19, 7, 1, 19, 0, 0],     // V1  (21x21)
  [34, 10, 1, 34, 0, 0],    // V2  (25x25)
  [55, 15, 1, 55, 0, 0],    // V3  (29x29)
  [80, 20, 1, 80, 0, 0],    // V4  (33x33)
  [108, 26, 1, 108, 0, 0],  // V5  (37x37)
  [136, 18, 2, 68, 0, 0],   // V6  (41x41)
  [156, 20, 2, 78, 0, 0],   // V7  (45x45)
  [194, 24, 2, 97, 0, 0],   // V8  (49x49)
  [232, 30, 2, 116, 0, 0],  // V9  (53x53)
  [274, 18, 2, 68, 2, 69]   // V10 (57x57)
]

const ALIGN_POS = [
  null,
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50]
]

// GF(256) exp & log tables for primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11D)
const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)
for (let i = 0, x = 1; i < 255; i++) {
  GF_EXP[i] = x
  GF_LOG[x] = i
  x <<= 1
  if (x & 0x100) x ^= 0x11d
}
for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255]

function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]]
}

function rsGenerator(degree) {
  let poly = new Uint8Array([1])
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1)
    const root = GF_EXP[i]
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j]
      next[j + 1] ^= gfMul(poly[j], root)
    }
    poly = next
  }
  return poly
}

function rsRemainder(data, ecCount) {
  const gen = rsGenerator(ecCount)
  const buf = new Uint8Array(data.length + ecCount)
  buf.set(data, 0)
  for (let i = 0; i < data.length; i++) {
    const factor = buf[i]
    if (factor === 0) continue
    for (let j = 1; j < gen.length; j++) {
      buf[i + j] ^= gfMul(gen[j], factor)
    }
  }
  return buf.slice(data.length)
}

function chooseVersion(byteLen) {
  for (let v = 1; v <= 10; v++) {
    const countBits = v <= 9 ? 8 : 16
    const overheadBits = 4 + countBits
    const dataCapBytes = VERSION_SPEC_L[v][0]
    if (overheadBits + byteLen * 8 <= dataCapBytes * 8) return v
  }
  throw new Error('Data terlalu panjang untuk QR code (maksimal versi 10 / 271 byte).')
}

function buildCodewords(bytes, version) {
  const [totalData, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data] = VERSION_SPEC_L[version]
  const countBits = version <= 9 ? 8 : 16
  const bits = []
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1)
  }

  // Byte mode indicator (0100) + character count + payload bytes
  pushBits(0b0100, 4)
  pushBits(bytes.length, countBits)
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8)

  // Terminator (up to 4 zero bits)
  const maxBits = totalData * 8
  const termLen = Math.min(4, maxBits - bits.length)
  for (let i = 0; i < termLen; i++) bits.push(0)

  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0)

  const data = new Uint8Array(totalData)
  let di = 0
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0
    for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i + b]
    data[di++] = byte
  }

  // Alternating pad bytes 0xEC, 0x11
  let padToggle = 0
  while (di < totalData) {
    data[di++] = padToggle === 0 ? 0xec : 0x11
    padToggle ^= 1
  }

  // Split into RS blocks & compute EC per block
  const dataBlocks = []
  const ecBlocks = []
  let offset = 0
  for (let i = 0; i < g1Blocks; i++) {
    const blk = data.slice(offset, offset + g1Data)
    offset += g1Data
    dataBlocks.push(blk)
    ecBlocks.push(rsRemainder(blk, ecPerBlock))
  }
  for (let i = 0; i < g2Blocks; i++) {
    const blk = data.slice(offset, offset + g2Data)
    offset += g2Data
    dataBlocks.push(blk)
    ecBlocks.push(rsRemainder(blk, ecPerBlock))
  }

  // Interleave data codewords, then EC codewords
  const out = []
  const maxDataLen = Math.max(...dataBlocks.map(b => b.length))
  for (let col = 0; col < maxDataLen; col++) {
    for (let b = 0; b < dataBlocks.length; b++) {
      if (col < dataBlocks[b].length) out.push(dataBlocks[b][col])
    }
  }
  for (let col = 0; col < ecPerBlock; col++) {
    for (let b = 0; b < ecBlocks.length; b++) {
      out.push(ecBlocks[b][col])
    }
  }
  return new Uint8Array(out)
}

function bchFormatBits(mask) {
  // EC Level L indicator = 01
  const data = (0b01 << 3) | (mask & 7)
  let rem = data << 10
  for (let bit = 14; bit >= 10; bit--) {
    if ((rem >> bit) & 1) rem ^= 0x537 << (bit - 10)
  }
  return ((data << 10) | rem) ^ 0x5412
}

function bchVersionBits(version) {
  let rem = version << 12
  for (let bit = 17; bit >= 12; bit--) {
    if ((rem >> bit) & 1) rem ^= 0x1f25 << (bit - 12)
  }
  return (version << 12) | rem
}

function createBaseMatrix(version) {
  const size = 17 + 4 * version
  const modules = new Uint8Array(size * size)
  const isFunc = new Uint8Array(size * size)

  const setFunc = (r, c, val) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return
    const idx = r * size + c
    modules[idx] = val ? 1 : 0
    isFunc[idx] = 1
  }

  // 7x7 finder patterns + 1-module white separators
  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr, c = c0 + dc
        if (r < 0 || r >= size || c < 0 || c >= size) continue
        const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6
        const dark =
          inBox &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4))
        setFunc(r, c, dark ? 1 : 0)
      }
    }
  }
  drawFinder(0, 0)
  drawFinder(0, size - 7)
  drawFinder(size - 7, 0)

  // Alignment patterns (V2+)
  const pos = ALIGN_POS[version]
  for (const ar of pos) {
    for (const ac of pos) {
      if ((ar <= 8 && ac <= 8) || (ar <= 8 && ac >= size - 9) || (ar >= size - 9 && ac <= 8)) {
        continue
      }
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc))
          setFunc(ar + dr, ac + dc, dist !== 1 ? 1 : 0)
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, (i & 1) === 0 ? 1 : 0)
    setFunc(i, 6, (i & 1) === 0 ? 1 : 0)
  }

  // Dark module at (4*v + 9, 8)
  setFunc(4 * version + 9, 8, 1)

  // Reserve Format Info slots (filled after mask selection)
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      setFunc(8, i, 0)
      setFunc(i, 8, 0)
    }
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 8 + i, 0)
  }
  for (let i = 0; i < 7; i++) {
    setFunc(size - 7 + i, 8, 0)
  }

  // Version Info bits for V7–V10
  if (version >= 7) {
    const vBits = bchVersionBits(version)
    for (let i = 0; i < 18; i++) {
      const bit = (vBits >> i) & 1
      const a = size - 11 + (i % 3)
      const b = Math.floor(i / 3)
      setFunc(a, b, bit) // bottom-left
      setFunc(b, a, bit) // top-right
    }
  }

  return { size, modules, isFunc }
}

function placeDataBits(size, modules, isFunc, codewords) {
  let bitIdx = 0
  const totalBits = codewords.length * 8
  let upward = true

  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step
      for (let j = 0; j < 2; j++) {
        const c = right - j
        const idx = r * size + c
        if (isFunc[idx]) continue
        let bit = 0
        if (bitIdx < totalBits) {
          bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1
          bitIdx++
        }
        modules[idx] = bit
      }
    }
    upward = !upward
  }
}

function maskBit(mask, r, c) {
  switch (mask) {
    case 0: return ((r + c) & 1) === 0
    case 1: return (r & 1) === 0
    case 2: return c % 3 === 0
    case 3: return (r + c) % 3 === 0
    case 4: return ((Math.floor(r / 2) + Math.floor(c / 3)) & 1) === 0
    case 5: return ((r * c) & 1) + ((r * c) % 3) === 0
    case 6: return ((((r * c) & 1) + ((r * c) % 3)) & 1) === 0
    case 7: return ((((r + c) & 1) + ((r * c) % 3)) & 1) === 0
    default: return false
  }
}

function applyFormatBits(size, modules, mask) {
  const f = bchFormatBits(mask)
  const bit = i => (f >> i) & 1

  // Copy 1 (around top-left finder)
  const c1Cols = [0, 1, 2, 3, 4, 5, 7, 8]
  for (let i = 0; i < 8; i++) modules[8 * size + c1Cols[i]] = bit(14 - i)
  const c1Rows = [7, 5, 4, 3, 2, 1, 0]
  for (let i = 0; i < 7; i++) modules[c1Rows[i] * size + 8] = bit(6 - i)

  // Copy 2 (split bottom-left col 8 & top-right row 8)
  for (let i = 0; i < 7; i++) modules[(size - 1 - i) * size + 8] = bit(14 - i)
  for (let i = 0; i < 8; i++) modules[8 * size + (size - 8 + i)] = bit(7 - i)
}

function penaltyScore(size, modules) {
  let score = 0

  // Rule 1: 5+ consecutive same-color modules in rows & columns
  for (let r = 0; r < size; r++) {
    let runVal = modules[r * size], runLen = 1
    for (let c = 1; c < size; c++) {
      const v = modules[r * size + c]
      if (v === runVal) runLen++
      else {
        if (runLen >= 5) score += 3 + (runLen - 5)
        runVal = v; runLen = 1
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5)
  }
  for (let c = 0; c < size; c++) {
    let runVal = modules[c], runLen = 1
    for (let r = 1; r < size; r++) {
      const v = modules[r * size + c]
      if (v === runVal) runLen++
      else {
        if (runLen >= 5) score += 3 + (runLen - 5)
        runVal = v; runLen = 1
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5)
  }

  // Rule 2: 2x2 same-color blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = modules[r * size + c]
      if (
        v === modules[r * size + c + 1] &&
        v === modules[(r + 1) * size + c] &&
        v === modules[(r + 1) * size + c + 1]
      ) {
        score += 3
      }
    }
  }

  // Rule 3: finder-like patterns 10111010000 or 00001011101
  const matchPattern = (arr, start, pat) => {
    for (let i = 0; i < 11; i++) if (arr[start + i] !== pat[i]) return false
    return true
  }
  const patA = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0]
  const patB = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1]
  const line = new Uint8Array(size)

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) line[c] = modules[r * size + c]
    for (let c = 0; c <= size - 11; c++) {
      if (matchPattern(line, c, patA) || matchPattern(line, c, patB)) score += 40
    }
  }
  for (let c = 0; c < size; c++) {
    for (let r = 0; r < size; r++) line[r] = modules[r * size + c]
    for (let r = 0; r <= size - 11; r++) {
      if (matchPattern(line, r, patA) || matchPattern(line, r, patB)) score += 40
    }
  }

  // Rule 4: dark module ratio balance
  let dark = 0
  for (let i = 0; i < modules.length; i++) dark += modules[i]
  const percent = (dark * 100) / modules.length
  const prev5 = Math.abs(Math.floor(percent / 5) * 5 - 50) / 5
  const next5 = Math.abs(Math.ceil(percent / 5) * 5 - 50) / 5
  score += Math.min(prev5, next5) * 10

  return score
}

export function encodeQrMatrix(text) {
  const encoder = new TextEncoder()
  const bytes = encoder.encode(String(text ?? ''))
  const version = chooseVersion(bytes.length)
  const codewords = buildCodewords(bytes, version)
  const { size, modules: baseModules, isFunc } = createBaseMatrix(version)

  placeDataBits(size, baseModules, isFunc, codewords)

  let bestMask = 0
  let bestScore = Infinity
  let bestModules = null

  for (let mask = 0; mask < 8; mask++) {
    const candidate = baseModules.slice()
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const idx = r * size + c
        if (!isFunc[idx] && maskBit(mask, r, c)) candidate[idx] ^= 1
      }
    }
    applyFormatBits(size, candidate, mask)
    const sc = penaltyScore(size, candidate)
    if (sc < bestScore) {
      bestScore = sc
      bestMask = mask
      bestModules = candidate
    }
  }

  return { size, modules: bestModules, version, mask: bestMask }
}

export function drawQrToCanvas(
  ctx,
  text,
  x,
  y,
  sizePx,
  { fg = '#471c23', bg = '#fffaf3', quiet = 4 } = {}
) {
  const { size, modules } = encodeQrMatrix(text)
  const totalModules = size + quiet * 2
  const rawCell = sizePx / totalModules
  const cell = rawCell >= 1 ? Math.floor(rawCell) : rawCell
  const drawSize = totalModules * cell
  const ox = Math.floor(x + (sizePx - drawSize) / 2)
  const oy = Math.floor(y + (sizePx - drawSize) / 2)

  ctx.save()
  ctx.fillStyle = bg
  ctx.fillRect(x, y, sizePx, sizePx)

  ctx.fillStyle = fg
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!modules[r * size + c]) continue
      ctx.fillRect(ox + (c + quiet) * cell, oy + (r + quiet) * cell, cell, cell)
    }
  }
  ctx.restore()
}

// ---------------------------------------------------------------------------
// Deterministic Draft Code & Ultra-Compact Binary v3 Studio State Codec
// ---------------------------------------------------------------------------
// Binary v3 layout (base64url encoded, fits 30 stems + seed + full URL inside V10-L):
//   Header (7 bytes):
//     [0] 0x03 format version
//     [1] container(2b) | backdrop(2b) | fulfillment(1b) | surpriseGift(1b) | autoGreenery(1b) | hasMeta(1b)
//     [2] paperType(3b) | paperColor(5b)
//     [3] tieStyle(3b)  | tieMat(2b)   | tieColor(3b)
//     [4] budgetHint(3b)| itemCount(5b, max 30)
//     [5..6] seed (uint16 LE)
//   Items (4 bytes each, automatic layout handles positioning from seed):
//     [0] shapeIdx(5b, 0..31) | denomIdx(3b, 7 = none)
//     [1..3] R, G, B exact color
//   Optional trailing metadata (only when hasMeta === 1):
//     [noteLen (1b)] [...noteUtf8] [snackLen (1b)] [...snackUtf8]
//
// Byte sizes (v3):
//   0 items (no text)  ->   7B raw ->  10 chars b64url
//   14 items (no text) ->  63B raw ->  84 chars b64url
//   30 items (no text) -> 127B raw -> 170 chars b64url (+44B URL = 214B <= 271B V10-L)

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const FULFILLMENT_KEYS = ['pickup', 'delivery']
const FORMAT_V2 = 0x02
const FORMAT_V3 = 0x03
const HEADER_V2_BYTES = 5
const ITEM_V2_BYTES = 8
const HEADER_V3_BYTES = 7
const ITEM_V3_BYTES = 4
const NO_DENOM_V2 = 0x0f
const NO_DENOM_V3 = 0x07
const MAX_ITEMS_V2 = 16
const MAX_ITEMS_V3 = 30
const MAX_NOTE_BYTES = 160
const MAX_SNACK_BYTES = 80

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const utf8Enc = new TextEncoder()
const utf8Dec = new TextDecoder()

function parseHexRgb(hex, fallback = '#d699ab') {
  let clean = String(hex || fallback).trim().replace(/^#/, '')
  if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
  if (!/^[0-9a-f]{6}$/i.test(clean)) return parseHexRgb(fallback, '#d699ab')
  const n = parseInt(clean, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbToHex(r, g, b) {
  const h = v => clamp(v | 0, 0, 255).toString(16).padStart(2, '0')
  return `#${h(r)}${h(g)}${h(b)}`
}

function utf8Truncate(str, maxBytes) {
  const limit = Math.max(0, maxBytes | 0)
  if (!limit || !str) return new Uint8Array(0)
  const raw = String(str)
  if (utf8Enc.encode(raw).length <= limit) return utf8Enc.encode(raw)
  let out = ''
  let used = 0
  for (const ch of raw) {
    const chBytes = utf8Enc.encode(ch).length
    if (used + chBytes > limit) break
    out += ch
    used += chBytes
  }
  return utf8Enc.encode(out)
}

function bytesToBase64Url(bytes) {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  const b64 = typeof btoa === 'function'
    ? btoa(binary)
    : Buffer.from(bytes).toString('base64')
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlToBytes(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4)
  if (typeof atob === 'function') {
    const bin = atob(padded)
    const out = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
    return out
  }
  return new Uint8Array(Buffer.from(padded, 'base64'))
}

function normalizeFulfillment(val) {
  return val === 'delivery' || val === 'courier' ? 1 : 0
}

function canonicalSummary(state) {
  const s = state || {}
  const items = Array.isArray(s.items) ? s.items : []
  return JSON.stringify([
    s.container || 'bouquet',
    s.paperType | 0,
    s.paperColor | 0,
    s.tieStyle | 0,
    s.tieMat | 0,
    s.tieColor | 0,
    s.backdrop || 'cream',
    s.autoGreenery === false ? 0 : 1,
    ((Number(s.seed) || 1) & 0xffff),
    FULFILLMENT_KEYS[normalizeFulfillment(s.fulfillment)],
    s.surpriseGift ? 1 : 0,
    String(s.budgetHint || 'Belum ditentukan'),
    String(s.snackNote || '').trim(),
    String(s.note || '').trim(),
    items.map(it => [
      it.shapeId || it.id || '',
      String(it.colorHex || it.hex || '').toLowerCase(),
      String(it.denomId || it.denom || '')
    ])
  ])
}

export function makeDraftCode(state, prefix = 'JB') {
  const str = canonicalSummary(state)
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  let code = ''
  for (let i = 0; i < 4; i++) {
    code += CODE_ALPHABET[(h >>> (i * 5)) & 31]
  }
  return `${prefix}-${code}`
}

export function encodeStudioState(state, { includeText = true, maxQrBytes = null, baseUrl = '' } = {}) {
  const s = state || {}
  const cIdx = clamp(Math.max(0, CONTAINERS.findIndex(c => c.id === s.container)), 0, 3)
  const bIdx = clamp(Math.max(0, BACKDROPS.findIndex(b => b.id === s.backdrop)), 0, 3)
  const fIdx = normalizeFulfillment(s.fulfillment)
  const sg = s.surpriseGift ? 1 : 0
  const ag = s.autoGreenery === false ? 0 : 1
  const pt = clamp(s.paperType | 0, 0, Math.min(7, PAPER_TYPES.length - 1))
  const pc = clamp(s.paperColor | 0, 0, Math.min(31, (PAPER_TYPES[pt]?.colors.length || 1) - 1))
  const ts = clamp(s.tieStyle | 0, 0, Math.min(7, TIE_STYLES.length - 1))
  const tm = clamp(s.tieMat | 0, 0, Math.min(3, TIE_MATS.length - 1))
  const tc = clamp(s.tieColor | 0, 0, Math.min(7, TIE_COLORS.length - 1))
  const budgetIdx = clamp(Math.max(0, BUDGET_HINTS.indexOf(s.budgetHint || 'Belum ditentukan')), 0, 7)
  const seed = ((Number(s.seed) || 1) >>> 0) & 0xffff

  const rawItems = (Array.isArray(s.items) ? s.items : []).slice(0, MAX_ITEMS_V3)
  const baseSize = HEADER_V3_BYTES + rawItems.length * ITEM_V3_BYTES

  let noteBytes = new Uint8Array(0)
  let snackBytes = new Uint8Array(0)
  if (includeText) {
    const cleanNote = String(s.note || '').trim()
    const cleanSnack = String(s.snackNote || '').trim()
    noteBytes = utf8Truncate(cleanNote, MAX_NOTE_BYTES)
    snackBytes = utf8Truncate(cleanSnack, MAX_SNACK_BYTES)

    if (typeof maxQrBytes === 'number' && maxQrBytes > 0) {
      const maxEncodedChars = Math.max(0, Math.floor(maxQrBytes) - String(baseUrl || '').length)
      const maxRawBytes = Math.floor((maxEncodedChars * 3) / 4)
      const metaAvail = maxRawBytes - baseSize - 2
      if (metaAvail <= 0) {
        noteBytes = new Uint8Array(0)
        snackBytes = new Uint8Array(0)
      } else if (noteBytes.length + snackBytes.length > metaAvail) {
        const snackTarget = Math.min(snackBytes.length, Math.max(0, Math.floor(metaAvail * 0.4)))
        snackBytes = utf8Truncate(cleanSnack, snackTarget)
        const noteAvail = metaAvail - snackBytes.length
        noteBytes = utf8Truncate(cleanNote, noteAvail)
      }
    }
  }

  const hasMeta = noteBytes.length > 0 || snackBytes.length > 0 ? 1 : 0
  const totalBytes = baseSize + (hasMeta ? 2 + noteBytes.length + snackBytes.length : 0)
  const buf = new Uint8Array(totalBytes)

  buf[0] = FORMAT_V3
  buf[1] = (cIdx & 0x03) | ((bIdx & 0x03) << 2) | (fIdx << 4) | (sg << 5) | (ag << 6) | (hasMeta << 7)
  buf[2] = (pt & 0x07) | ((pc & 0x1f) << 3)
  buf[3] = (ts & 0x07) | ((tm & 0x03) << 3) | ((tc & 0x07) << 5)
  buf[4] = (budgetIdx & 0x07) | ((rawItems.length & 0x1f) << 3)
  buf[5] = seed & 0xff
  buf[6] = (seed >> 8) & 0xff

  let off = HEADER_V3_BYTES
  for (let i = 0; i < rawItems.length; i++) {
    const it = rawItems[i] || {}
    const shapeId = it.shapeId || it.id
    const shapeIdx = clamp(Math.max(0, SHAPES.findIndex(sh => sh.id === shapeId)), 0, 31)
    const shape = SHAPES[shapeIdx]
    const denomVal = it.denomId || it.denom || ''
    const dRaw = denomVal ? MONEY_DENOMS.findIndex(d => d.id === denomVal) : -1
    const dIdx = dRaw >= 0 ? Math.min(6, dRaw) : NO_DENOM_V3
    const [r, g, b] = parseHexRgb(it.colorHex || it.hex || shape?.defaultHex, shape?.defaultHex || '#d699ab')

    buf[off++] = (shapeIdx & 0x1f) | ((dIdx & 0x07) << 5)
    buf[off++] = r
    buf[off++] = g
    buf[off++] = b
  }

  if (hasMeta) {
    buf[off++] = noteBytes.length & 0xff
    buf.set(noteBytes, off)
    off += noteBytes.length
    buf[off++] = snackBytes.length & 0xff
    buf.set(snackBytes, off)
  }

  return bytesToBase64Url(buf)
}

function decodeBinaryV3(bytes) {
  if (bytes.length < HEADER_V3_BYTES) return null
  const flags = bytes[1]
  const cIdx = flags & 0x03
  const bIdx = (flags >> 2) & 0x03
  const fIdx = (flags >> 4) & 0x01
  const surpriseGift = Boolean((flags >> 5) & 0x01)
  const autoGreenery = Boolean((flags >> 6) & 0x01)
  const hasMeta = Boolean((flags >> 7) & 0x01)

  const paperType = clamp(bytes[2] & 0x07, 0, PAPER_TYPES.length - 1)
  const paperColor = clamp((bytes[2] >> 3) & 0x1f, 0, (PAPER_TYPES[paperType]?.colors.length || 1) - 1)
  const tieStyle = clamp(bytes[3] & 0x07, 0, TIE_STYLES.length - 1)
  const tieMat = clamp((bytes[3] >> 3) & 0x03, 0, TIE_MATS.length - 1)
  const tieColor = clamp((bytes[3] >> 5) & 0x07, 0, TIE_COLORS.length - 1)

  const budgetIdx = clamp(bytes[4] & 0x07, 0, BUDGET_HINTS.length - 1)
  const itemCount = (bytes[4] >> 3) & 0x1f
  if (itemCount > MAX_ITEMS_V3) return null
  const seed = (bytes[5] | (bytes[6] << 8)) || 1

  const itemsEnd = HEADER_V3_BYTES + itemCount * ITEM_V3_BYTES
  if (bytes.length < itemsEnd) return null

  const items = []
  let off = HEADER_V3_BYTES
  for (let i = 0; i < itemCount; i++) {
    const b0 = bytes[off++]
    const r = bytes[off++]
    const g = bytes[off++]
    const b = bytes[off++]

    const shapeIdx = b0 & 0x1f
    const dIdx = (b0 >> 5) & 0x07
    const shape = SHAPES[shapeIdx]
    if (!shape) continue

    const item = {
      uid: i + 1,
      shapeId: shape.id,
      colorHex: rgbToHex(r, g, b)
    }

    if (dIdx !== NO_DENOM_V3 && MONEY_DENOMS[dIdx]) {
      item.denomId = MONEY_DENOMS[dIdx].id
    } else if (shape.id === 'money_fan') {
      item.denomId = MONEY_DENOMS[2]?.id || '50k'
    }
    items.push(item)
  }

  let note = ''
  let snackNote = ''
  if (hasMeta && off < bytes.length) {
    const noteLen = bytes[off++]
    if (off + noteLen <= bytes.length) {
      note = utf8Dec.decode(bytes.slice(off, off + noteLen)).slice(0, 160)
      off += noteLen
    }
    if (off < bytes.length) {
      const snackLen = bytes[off++]
      if (off + snackLen <= bytes.length) {
        snackNote = utf8Dec.decode(bytes.slice(off, off + snackLen)).slice(0, 80)
      }
    }
  }

  return {
    container: CONTAINERS[clamp(cIdx, 0, CONTAINERS.length - 1)]?.id || 'bouquet',
    paperType,
    paperColor,
    tieStyle,
    tieMat,
    tieColor,
    backdrop: BACKDROPS[clamp(bIdx, 0, BACKDROPS.length - 1)]?.id || 'cream',
    autoGreenery,
    seed,
    fulfillment: FULFILLMENT_KEYS[fIdx] || 'pickup',
    surpriseGift,
    budgetHint: BUDGET_HINTS[budgetIdx] || 'Belum ditentukan',
    snackNote,
    note,
    items
  }
}

function decodeBinaryV2(bytes) {
  if (bytes.length < HEADER_V2_BYTES) return null
  const flags = bytes[1]
  const cIdx = flags & 0x03
  const bIdx = (flags >> 2) & 0x03
  const fIdx = (flags >> 4) & 0x01
  const surpriseGift = Boolean((flags >> 5) & 0x01)
  const hasMeta = Boolean((flags >> 6) & 0x01)

  const paperType = clamp(bytes[2] & 0x07, 0, PAPER_TYPES.length - 1)
  const paperColor = clamp((bytes[2] >> 3) & 0x1f, 0, (PAPER_TYPES[paperType]?.colors.length || 1) - 1)
  const tieStyle = clamp(bytes[3] & 0x07, 0, TIE_STYLES.length - 1)
  const tieMat = clamp((bytes[3] >> 3) & 0x03, 0, TIE_MATS.length - 1)
  const tieColor = clamp((bytes[3] >> 5) & 0x07, 0, TIE_COLORS.length - 1)

  const budgetIdx = clamp(bytes[4] & 0x07, 0, BUDGET_HINTS.length - 1)
  const itemCount = (bytes[4] >> 3) & 0x1f
  if (itemCount > MAX_ITEMS_V2) return null

  const itemsEnd = HEADER_V2_BYTES + itemCount * ITEM_V2_BYTES
  if (bytes.length < itemsEnd) return null

  const items = []
  let off = HEADER_V2_BYTES
  for (let i = 0; i < itemCount; i++) {
    const b0 = bytes[off++]
    off += 4 // skip legacy qx, qy, qa, qk (automatic layout places items cleanly)
    const r = bytes[off++]
    const g = bytes[off++]
    const b = bytes[off++]

    const shapeIdx = b0 & 0x0f
    const dIdx = (b0 >> 4) & 0x0f
    const shape = SHAPES[shapeIdx]
    if (!shape) continue

    const item = {
      uid: i + 1,
      shapeId: shape.id,
      colorHex: rgbToHex(r, g, b)
    }

    if (dIdx !== NO_DENOM_V2 && MONEY_DENOMS[dIdx]) {
      item.denomId = MONEY_DENOMS[dIdx].id
    } else if (shape.id === 'money_fan') {
      item.denomId = MONEY_DENOMS[2]?.id || '50k'
    }
    items.push(item)
  }

  let note = ''
  let snackNote = ''
  if (hasMeta && off < bytes.length) {
    const noteLen = bytes[off++]
    if (off + noteLen <= bytes.length) {
      note = utf8Dec.decode(bytes.slice(off, off + noteLen)).slice(0, 160)
      off += noteLen
    }
    if (off < bytes.length) {
      const snackLen = bytes[off++]
      if (off + snackLen <= bytes.length) {
        snackNote = utf8Dec.decode(bytes.slice(off, off + snackLen)).slice(0, 80)
      }
    }
  }

  return {
    container: CONTAINERS[clamp(cIdx, 0, CONTAINERS.length - 1)]?.id || 'bouquet',
    paperType,
    paperColor,
    tieStyle,
    tieMat,
    tieColor,
    backdrop: BACKDROPS[clamp(bIdx, 0, BACKDROPS.length - 1)]?.id || 'cream',
    autoGreenery: true,
    seed: 1,
    fulfillment: FULFILLMENT_KEYS[fIdx] || 'pickup',
    surpriseGift,
    budgetHint: BUDGET_HINTS[budgetIdx] || 'Belum ditentukan',
    snackNote,
    note,
    items
  }
}

function decodeLegacyV1Json(bytes) {
  const parsed = JSON.parse(utf8Dec.decode(bytes))
  if (!Array.isArray(parsed) || parsed.length < 14 || parsed[0] !== 1) return null

  const [, cIdx, ptRaw, pcRaw, tsRaw, tmRaw, tcRaw, bIdx, fIdx, sg, budgetHint, snackNote, note, rawItems] = parsed
  if (!Array.isArray(rawItems)) return null

  const paperType = clamp(ptRaw | 0, 0, PAPER_TYPES.length - 1)
  const items = rawItems
    .slice(0, MAX_ITEMS_V2)
    .map((tup, idx) => {
      if (!Array.isArray(tup) || tup.length < 5) return null
      const shape = SHAPES[clamp(tup[0] | 0, 0, SHAPES.length - 1)]
      if (!shape) return null
      const colorHex = typeof tup[5] === 'string' && /^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(tup[5])
        ? '#' + tup[5].toLowerCase()
        : shape.defaultHex
      const denomIdx = typeof tup[6] === 'number' && Number.isFinite(tup[6])
        ? clamp(Math.round(tup[6]), 0, MONEY_DENOMS.length - 1)
        : -1
      const item = {
        uid: idx + 1,
        shapeId: shape.id,
        colorHex
      }
      if (shape.id === 'money_fan') {
        item.denomId = MONEY_DENOMS[denomIdx >= 0 ? denomIdx : 2]?.id || '50k'
      } else if (denomIdx >= 0 && MONEY_DENOMS[denomIdx]) {
        item.denomId = MONEY_DENOMS[denomIdx].id
      }
      return item
    })
    .filter(Boolean)

  return {
    container: CONTAINERS[clamp(cIdx | 0, 0, CONTAINERS.length - 1)]?.id || 'bouquet',
    paperType,
    paperColor: clamp(pcRaw | 0, 0, (PAPER_TYPES[paperType]?.colors.length || 1) - 1),
    tieStyle: clamp(tsRaw | 0, 0, TIE_STYLES.length - 1),
    tieMat: clamp(tmRaw | 0, 0, TIE_MATS.length - 1),
    tieColor: clamp(tcRaw | 0, 0, TIE_COLORS.length - 1),
    backdrop: BACKDROPS[clamp(bIdx | 0, 0, BACKDROPS.length - 1)]?.id || 'cream',
    autoGreenery: true,
    seed: 1,
    fulfillment: FULFILLMENT_KEYS[clamp(fIdx | 0, 0, FULFILLMENT_KEYS.length - 1)] || 'pickup',
    surpriseGift: Boolean(sg),
    budgetHint: BUDGET_HINTS.includes(budgetHint) ? budgetHint : 'Belum ditentukan',
    snackNote: typeof snackNote === 'string' ? snackNote.slice(0, 80) : '',
    note: typeof note === 'string' ? note.slice(0, 160) : '',
    items
  }
}

export function decodeStudioState(str) {
  if (!str || typeof str !== 'string' || !/^[A-Za-z0-9_-]+$/.test(str)) {
    return null
  }
  try {
    const bytes = base64UrlToBytes(str)
    if (!bytes.length) return null
    if (bytes[0] === FORMAT_V3) return decodeBinaryV3(bytes)
    if (bytes[0] === FORMAT_V2) return decodeBinaryV2(bytes)
    if (bytes[0] === 0x5b) return decodeLegacyV1Json(bytes)
    return null
  } catch {
    return null
  }
}
