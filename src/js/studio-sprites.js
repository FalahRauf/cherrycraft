import assets from './pieces.js'
import {
  SHAPES,
  PAPER_TYPES,
  TIE_STYLES,
  TIE_MATS,
  TIE_COLORS,
  MONEY_DENOMS
} from '../data/studio-catalog.js'

const ART_SIZE = 1100
const VECTOR_SIZE = 256
const PREVIEW_SIZE = 128
const HIT_SIZE = 64

class LruCache {
  constructor(limit) {
    this.limit = limit
    this.map = new Map()
  }
  get(key) {
    if (!this.map.has(key)) return undefined
    const value = this.map.get(key)
    this.map.delete(key)
    this.map.set(key, value)
    return value
  }
  set(key, value) {
    if (this.map.has(key)) this.map.delete(key)
    else if (this.map.size >= this.limit) {
      const oldest = this.map.keys().next().value
      this.map.delete(oldest)
    }
    this.map.set(key, value)
    return value
  }
}

const imgs = {}
const hitMasks = new Map()
const shapeCache = new LruCache(80)
const tintCache = new LruCache(60)
const previewCache = new LruCache(96)

const RASTER_FALLBACK = {
  rose: 'piece4',
  aster: 'piece0',
  hydrangea: 'piece1',
  gerbera: 'piece2',
  pompon: 'piece5'
}

let initPromise = null

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const clamp255 = v => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v))

function hexRgb(hex) {
  let clean = String(hex || '#d699ab').trim().replace(/^#/, '')
  if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
  if (!/^[0-9a-f]{6}$/i.test(clean)) clean = 'd699ab'
  const n = parseInt(clean, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbCss(r, g, b, a = 1) {
  return a >= 1
    ? `rgb(${clamp255(r)},${clamp255(g)},${clamp255(b)})`
    : `rgba(${clamp255(r)},${clamp255(g)},${clamp255(b)},${clamp(a, 0, 1).toFixed(3)})`
}

function shadeHex(hex, factor, alpha = 1) {
  const [r, g, b] = hexRgb(hex)
  if (factor >= 1) {
    const t = factor - 1
    return rgbCss(r + (255 - r) * t, g + (255 - g) * t, b + (255 - b) * t, alpha)
  }
  return rgbCss(r * factor, g * factor, b * factor, alpha)
}

function mixHex(hexA, hexB, t, alpha = 1) {
  const [r1, g1, b1] = hexRgb(hexA)
  const [r2, g2, b2] = hexRgb(hexB)
  const u = clamp(t, 0, 1)
  return rgbCss(r1 + (r2 - r1) * u, g1 + (g2 - g1) * u, b1 + (b2 - b1) * u, alpha)
}

function makeCanvas(w, h) {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  return cv
}

function getShapeMeta(shapeId) {
  return SHAPES.find(s => s.id === shapeId) || null
}

function getRasterKey(shape) {
  if (!shape) return null
  return shape.rasterKey || RASTER_FALLBACK[shape.id] || null
}

function buildAlphaMask(source) {
  const tile = makeCanvas(HIT_SIZE, HIT_SIZE)
  const c = tile.getContext('2d', { willReadFrequently: true })
  c.clearRect(0, 0, HIT_SIZE, HIT_SIZE)
  c.drawImage(source, 0, 0, HIT_SIZE, HIT_SIZE)
  const data = c.getImageData(0, 0, HIT_SIZE, HIT_SIZE).data
  const mask = new Uint8Array(HIT_SIZE * HIT_SIZE)
  for (let i = 0; i < mask.length; i++) {
    mask[i] = data[i * 4 + 3]
  }
  return mask
}

// ---------------------------------------------------------------------------
// Raster Flower Luminance-Preserving Tint (preserves green foliage/calyx)
// ---------------------------------------------------------------------------
function tintRasterFlower(srcImg, hex) {
  const w = srcImg.naturalWidth || VECTOR_SIZE
  const h = srcImg.naturalHeight || VECTOR_SIZE
  const cv = makeCanvas(w, h)
  const c = cv.getContext('2d', { willReadFrequently: true })
  c.drawImage(srcImg, 0, 0, w, h)
  const id = c.getImageData(0, 0, w, h)
  const d = id.data
  const [tr, tg, tb] = hexRgb(hex)
  const targetLum = (tr * 0.299 + tg * 0.587 + tb * 0.114) / 255

  // Collect luminance histogram of non-green petal pixels to anchor highlights cleanly
  const hist = new Uint32Array(256)
  let petalCount = 0
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]
    if (a < 20) continue
    const r = d[i], g = d[i + 1], b = d[i + 2]
    if (g > r * 1.07 && g > b * 1.07) continue
    const l = Math.min(255, Math.round(r * 0.299 + g * 0.587 + b * 0.114))
    hist[l]++
    petalCount++
  }

  let refLum = 0.88
  if (petalCount > 40) {
    const targetBin = Math.floor(petalCount * 0.92)
    let acc = 0
    for (let i = 0; i < 256; i++) {
      acc += hist[i]
      if (acc >= targetBin) {
        refLum = clamp(i / 255, 0.56, 0.96)
        break
      }
    }
  }

  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]
    if (a < 10) continue
    const r = d[i], g = d[i + 1], b = d[i + 2]
    // Preserve green foliage & calyx pixels
    if (g > r * 1.07 && g > b * 1.07 && a > 20) continue

    const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255
    const rel = clamp(lum / refLum, 0.18, 1.18)
    const shadow = rel < 0.85 ? Math.pow(rel / 0.85, 1.14) * 0.85 : rel
    const lift = Math.max(0, (rel - 0.87) / 0.31)
    const liftAmt = lift * lift * (targetLum < 0.32 ? 0.28 : 0.46)

    const br = tr * shadow
    const bg = tg * shadow
    const bb = tb * shadow
    d[i] = clamp255(br + (255 - br) * liftAmt)
    d[i + 1] = clamp255(bg + (255 - bg) * liftAmt)
    d[i + 2] = clamp255(bb + (255 - bb) * liftAmt)
  }

  c.putImageData(id, 0, 0)
  return cv
}

// ---------------------------------------------------------------------------
// Procedural Editorial Botanical Vector Shapes (256x256)
// ---------------------------------------------------------------------------
function drawSunflower(c, hex) {
  const base = hex || '#e8b32d'
  const cx = 128, cy = 128

  const drawPetalRing = (count, offset, innerR, outerR, halfW, shade) => {
    for (let i = 0; i < count; i++) {
      const ang = offset + (i / count) * Math.PI * 2
      const jitter = Math.sin(i * 3.17) * 4.5
      const len = outerR + jitter
      c.save()
      c.translate(cx, cy)
      c.rotate(ang)
      const grad = c.createLinearGradient(0, -innerR + 6, 0, -len)
      grad.addColorStop(0, shadeHex(base, 0.58 * shade))
      grad.addColorStop(0.28, shadeHex(base, 0.92 * shade))
      grad.addColorStop(0.75, shadeHex(base, 1.06 * shade))
      grad.addColorStop(1, shadeHex(base, 1.24))

      c.beginPath()
      c.moveTo(0, -innerR + 6)
      c.bezierCurveTo(-halfW * 1.15, -innerR - (len - innerR) * 0.24, -halfW * 0.9, -len + 20, 0, -len)
      c.bezierCurveTo(halfW * 0.9, -len + 20, halfW * 1.15, -innerR - (len - innerR) * 0.24, 0, -innerR + 6)
      c.closePath()
      c.fillStyle = grad
      c.fill()

      // Delicate warm shadow vein
      c.strokeStyle = shadeHex(base, 0.52, 0.24)
      c.lineWidth = 1.1
      c.beginPath()
      c.moveTo(0, -innerR)
      c.lineTo(0, -len + 14)
      c.stroke()

      c.strokeStyle = shadeHex(base, 0.48, 0.14)
      c.lineWidth = 0.8
      c.beginPath()
      c.moveTo(-2, -innerR - 6)
      c.quadraticCurveTo(-halfW * 0.42, -(innerR + len) * 0.52, -halfW * 0.22, -len + 22)
      c.moveTo(2, -innerR - 6)
      c.quadraticCurveTo(halfW * 0.42, -(innerR + len) * 0.52, halfW * 0.22, -len + 22)
      c.stroke()
      c.restore()
    }
  }

  // Soft outer petals + staggered front petals
  drawPetalRing(18, 0, 42, 114, 15.5, 0.88)
  drawPetalRing(16, Math.PI / 18, 40, 102, 14.5, 1.04)

  // Calyx ring hugging seed disk
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2
    c.save()
    c.translate(cx, cy)
    c.rotate(a)
    c.fillStyle = i % 2 === 0 ? 'rgba(90, 56, 22, 0.65)' : 'rgba(138, 86, 24, 0.45)'
    c.beginPath()
    c.ellipse(0, -45, 5.5, 7, 0, 0, Math.PI * 2)
    c.fill()
    c.restore()
  }

  // Seed disk base
  const diskR = 45
  const dg = c.createRadialGradient(cx - 10, cy - 10, 4, cx, cy, diskR)
  dg.addColorStop(0, '#4f2f17')
  dg.addColorStop(0.55, '#3b200f')
  dg.addColorStop(0.84, '#2a160a')
  dg.addColorStop(1, '#6d401c')
  c.beginPath()
  c.arc(cx, cy, diskR, 0, Math.PI * 2)
  c.fillStyle = dg
  c.fill()

  // Golden-angle Fibonacci seed stippling
  const golden = Math.PI * (3 - Math.sqrt(5))
  const count = 165
  for (let i = 0; i < count; i++) {
    const t = Math.sqrt(i / count)
    const r = t * (diskR - 3.5)
    const theta = i * golden
    const sx = cx + Math.cos(theta) * r
    const sy = cy + Math.sin(theta) * r
    const dotR = 1.6 + t * 1.45

    c.beginPath()
    c.arc(sx, sy, dotR, 0, Math.PI * 2)
    if (t > 0.78) {
      c.fillStyle = i % 2 === 0 ? '#a8712c' : '#85511f'
    } else if (t > 0.42) {
      c.fillStyle = i % 3 === 0 ? '#6e4220' : '#4a2912'
    } else {
      c.fillStyle = i % 2 === 0 ? '#2b1609' : '#3d2210'
    }
    c.fill()

    if (t > 0.6 && i % 3 === 0) {
      c.beginPath()
      c.arc(sx - 0.5, sy - 0.6, 0.75, 0, Math.PI * 2)
      c.fillStyle = 'rgba(255, 224, 150, 0.45)'
      c.fill()
    }
  }

  // Subtle rim highlight on upper-left of disk
  c.save()
  c.beginPath()
  c.arc(cx, cy, diskR - 1.5, Math.PI * 0.92, Math.PI * 1.62)
  c.strokeStyle = 'rgba(255, 214, 130, 0.36)'
  c.lineWidth = 2.6
  c.lineCap = 'round'
  c.stroke()
  c.restore()
}

function drawCrimpEdge(c, x, y, w, h, teeth, top) {
  const step = w / teeth
  c.beginPath()
  if (top) {
    c.moveTo(x, y + h)
    for (let i = 0; i < teeth; i++) {
      c.lineTo(x + i * step + step * 0.5, y)
      c.lineTo(x + (i + 1) * step, y + h)
    }
    c.closePath()
  } else {
    c.moveTo(x, y)
    for (let i = 0; i < teeth; i++) {
      c.lineTo(x + i * step + step * 0.5, y + h)
      c.lineTo(x + (i + 1) * step, y)
    }
    c.closePath()
  }
}

function drawSnackBar(c, hex) {
  const base = hex || '#6d4030'
  c.save()
  c.translate(128, 128)
  c.rotate(-13 * Math.PI / 180)

  const w = 104, h = 186, halfW = w / 2, halfH = h / 2

  // Crimped foil ends
  const endGrad = c.createLinearGradient(-halfW, 0, halfW, 0)
  endGrad.addColorStop(0, shadeHex(base, 0.55))
  endGrad.addColorStop(0.28, shadeHex(base, 1.18))
  endGrad.addColorStop(0.65, shadeHex(base, 0.78))
  endGrad.addColorStop(1, shadeHex(base, 0.5))

  drawCrimpEdge(c, -halfW - 2, -halfH - 18, w + 4, 20, 12, true)
  c.fillStyle = endGrad
  c.fill()
  drawCrimpEdge(c, -halfW - 2, halfH - 2, w + 4, 20, 12, false)
  c.fillStyle = endGrad
  c.fill()

  // Main wrapper body with metallic pillow shading
  c.save()
  c.beginPath()
  c.moveTo(-halfW, -halfH)
  c.quadraticCurveTo(-halfW - 5, 0, -halfW, halfH)
  c.lineTo(halfW, halfH)
  c.quadraticCurveTo(halfW + 5, 0, halfW, -halfH)
  c.closePath()

  const bodyGrad = c.createLinearGradient(-halfW, 0, halfW, 0)
  bodyGrad.addColorStop(0, shadeHex(base, 0.56))
  bodyGrad.addColorStop(0.18, shadeHex(base, 1.02))
  bodyGrad.addColorStop(0.32, shadeHex(base, 1.32))
  bodyGrad.addColorStop(0.55, base)
  bodyGrad.addColorStop(0.84, shadeHex(base, 0.72))
  bodyGrad.addColorStop(1, shadeHex(base, 0.48))
  c.fillStyle = bodyGrad
  c.fill()
  c.clip()

  // Embossed crimp ridges top & bottom
  for (let i = 0; i < 12; i++) {
    const rx = -halfW + i * (w / 12)
    c.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)'
    c.fillRect(rx, -halfH, w / 12, 16)
    c.fillRect(rx, halfH - 16, w / 12, 16)
  }

  // Minimalist cream wavy ribbon band (purely decorative, zero brand marks)
  c.beginPath()
  c.moveTo(-halfW - 8, -26)
  c.bezierCurveTo(-18, -46, 18, -2, halfW + 8, -20)
  c.lineTo(halfW + 8, 22)
  c.bezierCurveTo(18, 42, -18, -2, -halfW - 8, 16)
  c.closePath()
  c.fillStyle = 'rgba(255, 245, 232, 0.88)'
  c.fill()

  // Thin gilded gold accent waves
  c.strokeStyle = '#ba883b'
  c.lineWidth = 2.6
  c.beginPath()
  c.moveTo(-halfW - 8, -32)
  c.bezierCurveTo(-18, -52, 18, -8, halfW + 8, -26)
  c.stroke()
  c.beginPath()
  c.moveTo(-halfW - 8, 22)
  c.bezierCurveTo(-18, 4, 18, 48, halfW + 8, 28)
  c.stroke()

  // Subtle decorative pearl dots along center cream band
  c.fillStyle = shadeHex(base, 0.85, 0.55)
  for (const [dx, dy, r] of [[-24, -10, 4.2], [0, 3, 5.2], [24, 12, 3.8]]) {
    c.beginPath()
    c.arc(dx, dy, r, 0, Math.PI * 2)
    c.fill()
  }

  // Diagonal glossy foil specular band
  const sheen = c.createLinearGradient(-halfW, -halfH, halfW, halfH)
  sheen.addColorStop(0.26, 'rgba(255,255,255,0)')
  sheen.addColorStop(0.36, 'rgba(255,255,255,0.34)')
  sheen.addColorStop(0.42, 'rgba(255,255,255,0.08)')
  sheen.addColorStop(0.68, 'rgba(255,255,255,0)')
  sheen.addColorStop(0.75, 'rgba(255,255,255,0.2)')
  sheen.addColorStop(0.8, 'rgba(255,255,255,0)')
  c.fillStyle = sheen
  c.fillRect(-halfW - 10, -halfH, w + 20, h)
  c.restore()

  // Crisp subtle seal line shadows
  c.strokeStyle = 'rgba(30, 14, 10, 0.22)'
  c.lineWidth = 1.6
  c.beginPath()
  c.moveTo(-halfW, -halfH + 16)
  c.lineTo(halfW, -halfH + 16)
  c.moveTo(-halfW, halfH - 16)
  c.lineTo(halfW, halfH - 16)
  c.stroke()
  c.restore()
}

function drawSnackPouch(c, hex) {
  const base = hex || '#d98d3c'
  c.save()
  c.translate(128, 128)
  c.rotate(6 * Math.PI / 180)

  const w = 136, h = 166, hw = w / 2, hh = h / 2

  // Crimped top & bottom seal flanges
  const flangeGrad = c.createLinearGradient(-hw, 0, hw, 0)
  flangeGrad.addColorStop(0, shadeHex(base, 0.62))
  flangeGrad.addColorStop(0.35, shadeHex(base, 1.15))
  flangeGrad.addColorStop(0.75, shadeHex(base, 0.8))
  flangeGrad.addColorStop(1, shadeHex(base, 0.55))

  drawCrimpEdge(c, -hw + 2, -hh - 17, w - 4, 19, 14, true)
  c.fillStyle = flangeGrad
  c.fill()
  drawCrimpEdge(c, -hw + 2, hh - 2, w - 4, 19, 14, false)
  c.fillStyle = flangeGrad
  c.fill()

  // Puffy bowed pouch silhouette
  c.save()
  c.beginPath()
  c.moveTo(-hw + 3, -hh)
  c.bezierCurveTo(-hw - 16, -hh * 0.42, -hw - 16, hh * 0.42, -hw + 3, hh)
  c.quadraticCurveTo(0, hh + 6, hw - 3, hh)
  c.bezierCurveTo(hw + 16, hh * 0.42, hw + 16, -hh * 0.42, hw - 3, -hh)
  c.quadraticCurveTo(0, -hh - 6, -hw + 3, -hh)
  c.closePath()

  const hGrad = c.createLinearGradient(-hw - 12, 0, hw + 12, 0)
  hGrad.addColorStop(0, shadeHex(base, 0.56))
  hGrad.addColorStop(0.22, shadeHex(base, 1.06))
  hGrad.addColorStop(0.38, shadeHex(base, 1.24))
  hGrad.addColorStop(0.66, base)
  hGrad.addColorStop(0.88, shadeHex(base, 0.72))
  hGrad.addColorStop(1, shadeHex(base, 0.52))
  c.fillStyle = hGrad
  c.fill()
  c.clip()

  // Soft vertical pillow dome shading
  const dome = c.createRadialGradient(-16, -12, 10, 0, 0, 104)
  dome.addColorStop(0, 'rgba(255,255,255,0.28)')
  dome.addColorStop(0.6, 'rgba(255,255,255,0)')
  dome.addColorStop(1, 'rgba(26,12,8,0.28)')
  c.fillStyle = dome
  c.fillRect(-hw - 24, -hh - 12, w + 48, h + 24)

  // Bottom decorative stripe band
  c.fillStyle = 'rgba(255, 245, 232, 0.72)'
  c.fillRect(-hw - 20, hh - 36, w + 40, 12)
  c.fillStyle = '#ba883b'
  c.fillRect(-hw - 20, hh - 39, w + 40, 3)

  // Minimal generic circular emblem (abstract wave + dots, NO text/logo!)
  c.save()
  c.beginPath()
  c.arc(0, -6, 36, 0, Math.PI * 2)
  c.fillStyle = 'rgba(255, 248, 236, 0.92)'
  c.fill()
  c.lineWidth = 3
  c.strokeStyle = '#ba883b'
  c.stroke()

  // Inner abstract wave inside medallion
  c.beginPath()
  c.arc(0, -6, 30, 0, Math.PI * 2)
  c.clip()
  c.fillStyle = shadeHex(base, 0.92, 0.25)
  c.beginPath()
  c.moveTo(-34, -2)
  c.bezierCurveTo(-12, -22, 12, 12, 34, -8)
  c.lineTo(34, 34)
  c.lineTo(-34, 34)
  c.closePath()
  c.fill()
  c.strokeStyle = shadeHex(base, 0.72, 0.7)
  c.lineWidth = 2.4
  c.beginPath()
  c.moveTo(-32, 0)
  c.bezierCurveTo(-12, -16, 12, 10, 32, -6)
  c.stroke()
  // 3 playful minimalist dots
  c.fillStyle = '#ba883b'
  for (const [dx, dy, r] of [[-12, -16, 3.3], [2, -20, 4.1], [15, -14, 2.9]]) {
    c.beginPath()
    c.arc(dx, dy, r, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()

  // Subtle corner crinkle highlights
  c.strokeStyle = 'rgba(255,255,255,0.28)'
  c.lineWidth = 2.2
  c.beginPath()
  c.moveTo(-hw + 8, -hh + 6)
  c.quadraticCurveTo(-hw + 22, -hh + 26, -hw + 12, -hh + 44)
  c.moveTo(hw - 8, hh - 6)
  c.quadraticCurveTo(hw - 20, hh - 24, hw - 10, hh - 40)
  c.stroke()

  // Crisp vertical glossy reflection strip
  const gloss = c.createLinearGradient(-46, 0, -14, 0)
  gloss.addColorStop(0, 'rgba(255,255,255,0)')
  gloss.addColorStop(0.45, 'rgba(255,255,255,0.34)')
  gloss.addColorStop(0.85, 'rgba(255,255,255,0.06)')
  gloss.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = gloss
  c.fillRect(-46, -hh - 10, 32, h + 20)

  const rimGloss = c.createLinearGradient(hw - 12, 0, hw + 4, 0)
  rimGloss.addColorStop(0, 'rgba(255,255,255,0)')
  rimGloss.addColorStop(0.5, 'rgba(255,255,255,0.24)')
  rimGloss.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = rimGloss
  c.fillRect(hw - 12, -hh - 10, 16, h + 20)
  c.restore()

  // Seal crimp lines
  c.strokeStyle = 'rgba(40, 18, 12, 0.2)'
  c.lineWidth = 1.6
  c.beginPath()
  c.moveTo(-hw + 3, -hh + 3)
  c.quadraticCurveTo(0, -hh - 2, hw - 3, -hh + 3)
  c.moveTo(-hw + 3, hh - 3)
  c.quadraticCurveTo(0, hh + 2, hw - 3, hh - 3)
  c.stroke()
  c.restore()
}

function drawSnackBox(c, hex) {
  const base = hex || '#b84a55'
  c.save()
  c.translate(128, 134)
  c.rotate(-6 * Math.PI / 180)

  // Two stylized crisp biscuit sticks peeking from top
  const drawStick = (x, y, ang) => {
    c.save()
    c.translate(x, y)
    c.rotate(ang)
    c.lineCap = 'round'
    // Biscuit base
    c.fillStyle = '#d9a464'
    c.beginPath()
    c.roundRect(-6.5, -54, 13, 62, 6.5)
    c.fill()
    // Dipped cream/cocoa tip
    const dip = c.createLinearGradient(-6, -54, 6, -12)
    dip.addColorStop(0, '#5a2d1d')
    dip.addColorStop(0.65, '#411e12')
    dip.addColorStop(1, '#31150c')
    c.fillStyle = dip
    c.beginPath()
    c.roundRect(-7.2, -55, 14.4, 42, 7.2)
    c.fill()
    // Specular glaze streak
    c.strokeStyle = 'rgba(255, 232, 212, 0.4)'
    c.lineWidth = 2.2
    c.beginPath()
    c.moveTo(-2.5, -47)
    c.lineTo(-2.5, -20)
    c.stroke()
    // Tiny almond/crunch dots
    c.fillStyle = '#e7c18a'
    for (const [dx, dy] of [[2, -44], [-1.5, -34], [2.5, -26]]) {
      c.beginPath()
      c.arc(dx, dy, 1.4, 0, Math.PI * 2)
      c.fill()
    }
    c.restore()
  }
  drawStick(12, -58, 0.16)
  drawStick(-10, -56, -0.22)

  const bw = 112, bh = 152, side = 22
  const x0 = -bw / 2 - 4, y0 = -bh / 2 + 12

  // Right 3D side panel
  c.beginPath()
  c.moveTo(x0 + bw, y0)
  c.lineTo(x0 + bw + side, y0 - 12)
  c.lineTo(x0 + bw + side, y0 + bh - 12)
  c.lineTo(x0 + bw, y0 + bh)
  c.closePath()
  c.fillStyle = shadeHex(base, 0.62)
  c.fill()

  // Angled top lid rim (slightly open depth)
  c.beginPath()
  c.moveTo(x0, y0)
  c.lineTo(x0 + side, y0 - 12)
  c.lineTo(x0 + bw + side, y0 - 12)
  c.lineTo(x0 + bw, y0)
  c.closePath()
  c.fillStyle = shadeHex(base, 0.45)
  c.fill()

  // Front box face
  c.save()
  c.beginPath()
  c.roundRect(x0, y0, bw, bh, [4, 2, 4, 4])
  const fg = c.createLinearGradient(x0, y0, x0 + bw, y0 + bh)
  fg.addColorStop(0, shadeHex(base, 1.12))
  fg.addColorStop(0.55, base)
  fg.addColorStop(1, shadeHex(base, 0.8))
  c.fillStyle = fg
  c.fill()
  c.clip()

  // Playful diagonal cream band + gold trim (NO text/logo!)
  c.beginPath()
  c.moveTo(x0 - 8, y0 + 52)
  c.lineTo(x0 + bw + 8, y0 + 28)
  c.lineTo(x0 + bw + 8, y0 + 98)
  c.lineTo(x0 - 8, y0 + 122)
  c.closePath()
  c.fillStyle = '#fff5ea'
  c.fill()

  c.strokeStyle = '#ba883b'
  c.lineWidth = 3
  c.beginPath()
  c.moveTo(x0 - 8, y0 + 52)
  c.lineTo(x0 + bw + 8, y0 + 28)
  c.moveTo(x0 - 8, y0 + 122)
  c.lineTo(x0 + bw + 8, y0 + 98)
  c.stroke()

  // Abstract tilted geometric diamond & polka dots on band
  c.save()
  c.translate(x0 + bw * 0.5, y0 + 74)
  c.rotate(-12 * Math.PI / 180)
  c.fillStyle = shadeHex(base, 0.92, 0.88)
  c.beginPath()
  c.moveTo(0, -18)
  c.lineTo(18, 0)
  c.lineTo(0, 18)
  c.lineTo(-18, 0)
  c.closePath()
  c.fill()
  c.fillStyle = '#e5c174'
  c.beginPath()
  c.arc(0, 0, 5.5, 0, Math.PI * 2)
  c.fill()
  c.restore()

  c.fillStyle = '#e5c174'
  for (const [dx, dy, r] of [[24, 18, 3.5], [88, 134, 4], [22, 138, 2.8]]) {
    c.beginPath()
    c.arc(x0 + dx, y0 + dy, r, 0, Math.PI * 2)
    c.fill()
  }

  // Gloss bevel highlight along left front corner
  c.fillStyle = 'rgba(255,255,255,0.22)'
  c.fillRect(x0 + 2, y0, 4, bh)
  c.restore()

  // Crisp box fold highlight line
  c.strokeStyle = 'rgba(255, 240, 224, 0.35)'
  c.lineWidth = 1.5
  c.beginPath()
  c.moveTo(x0 + bw, y0)
  c.lineTo(x0 + bw, y0 + bh)
  c.stroke()
  c.restore()
}

function drawSnackCandy(c, hex) {
  const base = hex || '#df7a96'
  c.save()
  c.translate(128, 128)
  c.rotate(10 * Math.PI / 180)

  // Rolled cream paper stick
  const stickGrad = c.createLinearGradient(-6, 0, 6, 0)
  stickGrad.addColorStop(0, '#d8cab8')
  stickGrad.addColorStop(0.35, '#fffaf4')
  stickGrad.addColorStop(0.75, '#e7dccd')
  stickGrad.addColorStop(1, '#c4b49e')
  c.fillStyle = stickGrad
  c.beginPath()
  c.roundRect(-5.5, 30, 11, 84, 5)
  c.fill()

  // Sheer cellophane twist tail below lollipop
  const wrapGrad = c.createLinearGradient(-22, 34, 22, 82)
  wrapGrad.addColorStop(0, 'rgba(255,255,255,0.52)')
  wrapGrad.addColorStop(0.5, 'rgba(248,238,244,0.28)')
  wrapGrad.addColorStop(1, 'rgba(255,255,255,0.58)')
  c.fillStyle = wrapGrad
  c.beginPath()
  c.moveTo(-4, 34)
  c.bezierCurveTo(-18, 52, -24, 68, -14, 78)
  c.quadraticCurveTo(-5, 72, -1, 56)
  c.quadraticCurveTo(4, 72, 14, 78)
  c.bezierCurveTo(24, 68, 18, 52, 4, 34)
  c.closePath()
  c.fill()
  c.strokeStyle = 'rgba(255,255,255,0.55)'
  c.lineWidth = 1.2
  c.stroke()

  // Round candy disc
  const cy = -24, r = 61
  c.save()
  c.beginPath()
  c.arc(0, cy, r, 0, Math.PI * 2)
  c.fillStyle = '#fff5ec'
  c.fill()
  c.clip()

  // Glossy spiral ribbons radiating outward
  const arms = 6
  for (let a = 0; a < arms; a++) {
    const startAng = (a / arms) * Math.PI * 2
    c.beginPath()
    c.moveTo(0, cy)
    for (let s = 0; s <= 28; s++) {
      const t = s / 28
      const rad = t * (r + 10)
      const ang = startAng + t * 2.15
      c.lineTo(Math.cos(ang) * rad, cy + Math.sin(ang) * rad)
    }
    for (let s = 28; s >= 0; s--) {
      const t = s / 28
      const rad = t * (r + 10)
      const ang = startAng + 0.54 + t * 2.15
      c.lineTo(Math.cos(ang) * rad, cy + Math.sin(ang) * rad)
    }
    c.closePath()
    c.fillStyle = a % 2 === 0 ? base : shadeHex(base, 0.86)
    c.fill()
  }

  // Spherical dome shading
  const dome = c.createRadialGradient(-18, cy - 22, 6, 0, cy, r + 4)
  dome.addColorStop(0, 'rgba(255,255,255,0.34)')
  dome.addColorStop(0.62, 'rgba(255,255,255,0)')
  dome.addColorStop(1, 'rgba(54,18,30,0.28)')
  c.fillStyle = dome
  c.fillRect(-r, cy - r, r * 2, r * 2)

  // Crisp cel-gloss highlight arc
  c.strokeStyle = 'rgba(255,255,255,0.72)'
  c.lineWidth = 7.5
  c.lineCap = 'round'
  c.beginPath()
  c.arc(0, cy, r - 15, Math.PI * 1.08, Math.PI * 1.48)
  c.stroke()
  c.beginPath()
  c.arc(-33, cy + 5, 3.8, 0, Math.PI * 2)
  c.fillStyle = 'rgba(255,255,255,0.75)'
  c.fill()
  c.restore()

  // Thin outer candy rim & gold tie knot
  c.strokeStyle = 'rgba(255,255,255,0.65)'
  c.lineWidth = 2.4
  c.beginPath()
  c.arc(0, cy, r - 0.5, 0, Math.PI * 2)
  c.stroke()

  // Tiny gold satin ribbon knot under candy
  c.fillStyle = '#ba883b'
  c.beginPath()
  c.ellipse(-11, 37, 9, 5, -0.35, 0, Math.PI * 2)
  c.ellipse(11, 37, 9, 5, 0.35, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = '#e6c374'
  c.beginPath()
  c.arc(0, 37, 5, 0, Math.PI * 2)
  c.fill()
  c.restore()
}

function drawEucalyptus(c, hex) {
  const leafCol = hex || '#7f9b86'
  // Central arched botanical stem
  c.save()
  c.strokeStyle = shadeHex(leafCol, 0.62)
  c.lineWidth = 4.2
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(118, 240)
  c.bezierCurveTo(106, 178, 138, 108, 146, 26)
  c.stroke()

  const leaves = [
    // [x, y, rx, ry, rotDeg, shade]
    [82, 188, 30, 23, -38, 0.9],
    [154, 174, 29, 22, 34, 0.95],
    [82, 140, 28, 22, -46, 1.0],
    [164, 126, 26, 20, 42, 0.92],
    [94, 96, 24, 19, -52, 1.06],
    [164, 84, 22, 18, 48, 1.02],
    [114, 62, 19, 15, -55, 1.1],
    [160, 52, 18, 14, 52, 1.08],
    [136, 36, 15, 12, -25, 1.14],
    [152, 27, 13, 10, 24, 1.15]
  ]
  const stemAnchors = [
    [114, 196], [116, 184], [118, 152], [122, 140], [128, 112],
    [131, 100], [137, 74], [139, 66], [143, 45], [145, 36]
  ]

  leaves.forEach(([x, y, rx, ry, deg, sh], idx) => {
    const [ax, ay] = stemAnchors[idx]
    // Tiny petiole
    c.strokeStyle = shadeHex(leafCol, 0.64)
    c.lineWidth = 2.2
    c.beginPath()
    c.moveTo(ax, ay)
    c.lineTo(x, y)
    c.stroke()

    c.save()
    c.translate(x, y)
    c.rotate(deg * Math.PI / 180)
    const lg = c.createRadialGradient(-rx * 0.25, -ry * 0.25, 2, 0, 0, rx)
    lg.addColorStop(0, shadeHex(leafCol, 1.24 * sh, 0.96))
    lg.addColorStop(0.58, shadeHex(leafCol, 0.98 * sh, 0.94))
    lg.addColorStop(1, shadeHex(leafCol, 0.72 * sh, 0.9))

    c.beginPath()
    c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
    c.fillStyle = lg
    c.fill()

    // Soft silver-frosted rim highlight
    c.strokeStyle = shadeHex(leafCol, 1.38, 0.42)
    c.lineWidth = 1.2
    c.stroke()

    // Delicate midrib & side veins
    c.strokeStyle = shadeHex(leafCol, 1.4, 0.48)
    c.lineWidth = 1.15
    c.beginPath()
    c.moveTo(-rx * 0.72, 0)
    c.lineTo(rx * 0.68, 0)
    c.stroke()
    c.strokeStyle = shadeHex(leafCol, 0.65, 0.16)
    c.lineWidth = 0.85
    c.beginPath()
    c.moveTo(-rx * 0.22, 0)
    c.lineTo(rx * 0.06, -ry * 0.55)
    c.moveTo(-rx * 0.22, 0)
    c.lineTo(rx * 0.06, ry * 0.55)
    c.stroke()
    c.restore()
  })
  c.restore()
}

function drawBabysBreath(c, hex) {
  const petalHex = hex || '#f7f3eb'
  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'

  const branches = [
    [128, 240, 128, 134, 126, 62],
    [128, 178, 92, 136, 56, 98],
    [128, 172, 166, 132, 198, 94],
    [102, 148, 86, 114, 72, 68],
    [154, 144, 172, 108, 184, 62],
    [126, 134, 100, 90, 92, 42],
    [126, 132, 154, 88, 162, 40],
    [126, 96, 112, 60, 124, 28],
    [76, 122, 42, 134, 34, 128],
    [176, 118, 210, 130, 222, 124]
  ]

  // Wispy sage stems
  c.strokeStyle = '#7e9378'
  for (let i = 0; i < branches.length; i++) {
    const [x0, y0, cx, cy, x1, y1] = branches[i]
    c.lineWidth = i === 0 ? 3.2 : i < 3 ? 2.1 : 1.4
    c.beginPath()
    c.moveTo(x0, y0)
    c.quadraticCurveTo(cx, cy, x1, y1)
    c.stroke()
  }

  const drawStarlet = (x, y, r, rot) => {
    c.save()
    c.translate(x, y)
    c.rotate(rot)
    // Soft shadow aura
    c.fillStyle = shadeHex(petalHex, 0.78, 0.36)
    c.beginPath()
    c.arc(0, 1.2, r * 0.92, 0, Math.PI * 2)
    c.fill()
    // 5 crisp starlet petals
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2
      c.save()
      c.rotate(a)
      c.fillStyle = petalHex
      c.beginPath()
      c.ellipse(0, -r * 0.56, r * 0.38, r * 0.54, 0, 0, Math.PI * 2)
      c.fill()
      c.restore()
    }
    // Delicate pale-gold center
    c.fillStyle = '#e6cf92'
    c.beginPath()
    c.arc(0, 0, r * 0.24, 0, Math.PI * 2)
    c.fill()
    c.restore()
  }

  const blossoms = [
    [126, 28, 11.5], [108, 42, 10], [146, 38, 10.5], [126, 56, 12.5], [92, 46, 9.5],
    [164, 42, 10], [72, 68, 11.5], [184, 62, 11], [98, 76, 12], [154, 74, 12],
    [128, 86, 10.5], [56, 98, 11.5], [198, 94, 11], [82, 106, 10.5], [174, 104, 10.5],
    [110, 112, 10], [146, 112, 10], [38, 128, 9.5], [218, 124, 9.5], [68, 134, 9.8],
    [186, 132, 9.5], [124, 140, 9.2], [90, 152, 8.6], [164, 148, 8.8]
  ]
  blossoms.forEach(([x, y, r], i) => drawStarlet(x, y, r, i * 0.85))

  // Extra delicate pearl buds
  c.fillStyle = shadeHex(petalHex, 0.96, 0.85)
  const buds = [
    [136, 18, 3.6], [62, 82, 3.8], [194, 76, 3.5], [44, 112, 3.2],
    [212, 108, 3.2], [116, 126, 3.4], [138, 126, 3.2], [84, 60, 3.1], [170, 56, 3.1]
  ]
  buds.forEach(([x, y, r]) => {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  })
  c.restore()
}

function drawTeddyBear(c, hex) {
  const fur = hex || '#c89d76'
  c.save()

  // Slim bouquet wooden pick stem tucked behind
  c.fillStyle = '#c4a47b'
  c.beginPath()
  c.roundRect(123, 186, 10, 62, 4)
  c.fill()

  const furGrad = (cx, cy, r) => {
    const g = c.createRadialGradient(cx - r * 0.28, cy - r * 0.28, r * 0.12, cx, cy, r * 1.05)
    g.addColorStop(0, shadeHex(fur, 1.24))
    g.addColorStop(0.62, fur)
    g.addColorStop(1, shadeHex(fur, 0.68))
    return g
  }

  // Ears
  for (const ex of [82, 174]) {
    c.fillStyle = furGrad(ex, 62, 27)
    c.beginPath()
    c.arc(ex, 62, 25, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = mixHex(fur, '#f4dcd2', 0.56)
    c.beginPath()
    c.arc(ex, 63, 13.5, 0, Math.PI * 2)
    c.fill()
  }

  // Cozy rounded feet/paws behind body base
  for (const fx of [100, 156]) {
    c.fillStyle = furGrad(fx, 198, 22)
    c.beginPath()
    c.ellipse(fx, 198, 20, 17, 0, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = mixHex(fur, '#f5dfd6', 0.62)
    c.beginPath()
    c.ellipse(fx, 200, 10, 8, 0, 0, Math.PI * 2)
    c.fill()
  }

  // Plump torso
  c.fillStyle = furGrad(128, 166, 54)
  c.beginPath()
  c.ellipse(128, 166, 48, 44, 0, 0, Math.PI * 2)
  c.fill()

  // Belly cream patch
  c.fillStyle = mixHex(fur, '#f7e6d6', 0.55)
  c.beginPath()
  c.ellipse(128, 172, 27, 24, 0, 0, Math.PI * 2)
  c.fill()

  // Round head
  c.fillStyle = furGrad(128, 96, 58)
  c.beginPath()
  c.ellipse(128, 96, 56, 48, 0, 0, Math.PI * 2)
  c.fill()

  // Rosy cheeks
  c.fillStyle = 'rgba(222, 128, 138, 0.28)'
  c.beginPath()
  c.ellipse(90, 109, 11, 7, 0, 0, Math.PI * 2)
  c.ellipse(166, 109, 11, 7, 0, 0, Math.PI * 2)
  c.fill()

  // Cream snout pad
  c.fillStyle = mixHex(fur, '#faf0e6', 0.72)
  c.beginPath()
  c.ellipse(128, 110, 22, 16, 0, 0, Math.PI * 2)
  c.fill()

  // Button eyes with crisp sparkle catchlights
  for (const ex of [104, 152]) {
    c.fillStyle = '#2d1c16'
    c.beginPath()
    c.arc(ex, 93, 6.2, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#fffaf3'
    c.beginPath()
    c.arc(ex - 2, 91, 2.2, 0, Math.PI * 2)
    c.fill()
  }

  // Stitched nose & gentle smile
  c.fillStyle = '#40261e'
  c.beginPath()
  c.ellipse(128, 104, 7.5, 5.2, 0, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = 'rgba(255,255,255,0.28)'
  c.beginPath()
  c.ellipse(126, 102, 2.4, 1.3, 0, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = '#4a2d24'
  c.lineWidth = 2.2
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(128, 109)
  c.lineTo(128, 114)
  c.moveTo(128, 114)
  c.quadraticCurveTo(121, 120, 116, 116)
  c.moveTo(128, 114)
  c.quadraticCurveTo(135, 120, 140, 116)
  c.stroke()

  // Wine satin neck bow
  c.save()
  c.translate(128, 140)
  c.fillStyle = '#7d2136'
  // Tails
  c.beginPath()
  c.moveTo(-4, 2)
  c.lineTo(-17, 22)
  c.lineTo(-7, 19)
  c.lineTo(0, 6)
  c.lineTo(7, 19)
  c.lineTo(17, 22)
  c.lineTo(4, 2)
  c.closePath()
  c.fill()
  // Loops
  c.beginPath()
  c.ellipse(-18, 0, 16, 9, -0.22, 0, Math.PI * 2)
  c.ellipse(18, 0, 16, 9, 0.22, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = 'rgba(255,212,218,0.28)'
  c.lineWidth = 1.4
  c.stroke()
  // Gold center knot
  c.fillStyle = '#ba883b'
  c.beginPath()
  c.arc(0, 0, 5.8, 0, Math.PI * 2)
  c.fill()
  c.restore()

  // Tiny plump arms holding heart
  for (const [ax, ay, rot] of [[93, 168, -0.58], [163, 168, 0.58]]) {
    c.save()
    c.translate(ax, ay)
    c.rotate(rot)
    c.fillStyle = furGrad(0, 0, 19)
    c.beginPath()
    c.ellipse(0, 0, 14, 21, 0, 0, Math.PI * 2)
    c.fill()
    c.restore()
  }

  // Charming satin heart
  c.save()
  c.translate(128, 174)
  const hg = c.createRadialGradient(-5, -6, 2, 0, 2, 22)
  hg.addColorStop(0, '#ee8c9f')
  hg.addColorStop(0.55, '#c44562')
  hg.addColorStop(1, '#852139')
  c.fillStyle = hg
  c.beginPath()
  c.moveTo(0, 16)
  c.bezierCurveTo(-24, 2, -22, -19, 0, -6)
  c.bezierCurveTo(22, -19, 24, 2, 0, 16)
  c.closePath()
  c.fill()
  c.fillStyle = 'rgba(255,244,246,0.45)'
  c.beginPath()
  c.ellipse(-7, -3, 3.6, 2.2, -0.5, 0, Math.PI * 2)
  c.fill()
  c.restore()

  c.restore()
}

function drawTopper(c, hex) {
  const goldBase = hex || '#ba883b'
  const cx = 128, cy = 108, r = 68

  const goldGrad = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r)
  goldGrad.addColorStop(0, shadeHex(goldBase, 0.72))
  goldGrad.addColorStop(0.28, shadeHex(goldBase, 1.48))
  goldGrad.addColorStop(0.55, goldBase)
  goldGrad.addColorStop(0.8, shadeHex(goldBase, 1.56))
  goldGrad.addColorStop(1, shadeHex(goldBase, 0.76))

  // Twisted gilded wire pick stem
  c.save()
  c.strokeStyle = goldGrad
  c.lineCap = 'round'
  c.lineWidth = 6
  c.beginPath()
  c.moveTo(cx, cy + r)
  c.lineTo(cx, 244)
  c.stroke()
  c.strokeStyle = shadeHex(goldBase, 1.5, 0.5)
  c.lineWidth = 1.6
  c.beginPath()
  c.moveTo(cx - 1.5, cy + r + 2)
  c.lineTo(cx - 1.5, 242)
  c.stroke()

  // Delicate double circular halo
  c.strokeStyle = goldGrad
  c.lineWidth = 5
  c.beginPath()
  c.arc(cx, cy, r, 0, Math.PI * 2)
  c.stroke()
  c.lineWidth = 2.1
  c.beginPath()
  c.arc(cx, cy, r - 8, 0.25, Math.PI * 2 - 0.15)
  c.stroke()

  // Symmetrical botanical laurel leaves hugging lower 2/3 of wreath
  const leafAngles = [0.22, 0.5, 0.78, 1.06, 1.34, 1.62, 1.9, 2.18, 2.46]
  for (const side of [-1, 1]) {
    leafAngles.forEach((offset, idx) => {
      const a = Math.PI * 0.5 + side * offset
      const lx = cx + Math.cos(a) * r
      const ly = cy + Math.sin(a) * r
      const scale = 1 - idx * 0.055
      for (const branchSide of [-1, 1]) {
        c.save()
        c.translate(lx, ly)
        c.rotate(a + side * 0.42 + branchSide * 0.62)
        c.fillStyle = goldGrad
        c.beginPath()
        c.moveTo(0, 0)
        c.quadraticCurveTo(6.5 * scale, -10 * scale, 0, -21 * scale)
        c.quadraticCurveTo(-6.5 * scale, -10 * scale, 0, 0)
        c.closePath()
        c.fill()
        c.strokeStyle = shadeHex(goldBase, 0.65, 0.45)
        c.lineWidth = 0.8
        c.beginPath()
        c.moveTo(0, -2)
        c.lineTo(0, -16 * scale)
        c.stroke()
        c.restore()
      }
    })
  }

  // Shimmering faux ivory pearls
  const pearls = [
    [cx - 64, cy + 28, 7.2], [cx + 64, cy + 28, 7.2],
    [cx - 46, cy + 56, 6.2], [cx + 46, cy + 56, 6.2],
    [cx - 18, cy + 68, 7.8], [cx + 18, cy + 68, 7.8],
    [cx - 72, cy - 6, 5.4], [cx + 72, cy - 6, 5.4]
  ]
  pearls.forEach(([px, py, pr]) => {
    const pg = c.createRadialGradient(px - pr * 0.3, py - pr * 0.32, pr * 0.1, px, py, pr)
    pg.addColorStop(0, '#ffffff')
    pg.addColorStop(0.45, '#f7efe3')
    pg.addColorStop(0.85, '#d7c6b2')
    pg.addColorStop(1, '#aa9278')
    c.fillStyle = pg
    c.beginPath()
    c.arc(px, py, pr, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#fff'
    c.beginPath()
    c.arc(px - pr * 0.28, py - pr * 0.32, pr * 0.22, 0, Math.PI * 2)
    c.fill()
  })

  // Crisp 4-point diamond sparkle glints along top halo arc
  const drawSparkle = (sx, sy, sr) => {
    c.save()
    c.translate(sx, sy)
    c.fillStyle = '#fffdf7'
    c.strokeStyle = shadeHex(goldBase, 1.35, 0.75)
    c.lineWidth = 1
    c.beginPath()
    c.moveTo(0, -sr)
    c.quadraticCurveTo(0, 0, sr, 0)
    c.quadraticCurveTo(0, 0, 0, sr)
    c.quadraticCurveTo(0, 0, -sr, 0)
    c.quadraticCurveTo(0, 0, 0, -sr)
    c.closePath()
    c.fill()
    c.stroke()
    c.restore()
  }
  drawSparkle(cx, cy - r, 11)
  drawSparkle(cx - 46, cy - 49, 7.5)
  drawSparkle(cx + 46, cy - 49, 7.5)
  drawSparkle(cx, cy + 68, 6.5)
  c.restore()
}

function drawMoneyFan(c, denomId) {
  const denom = MONEY_DENOMS.find(d => d.id === denomId) || MONEY_DENOMS.find(d => d.id === '50k') || MONEY_DENOMS[0]
  const bodyHex = denom?.hex || '#6d9fc2'
  const accentHex = denom?.accent || '#325a7a'
  const label = denom?.label || 'Rp50rb'

  const drawSheet = (angleDeg, isFront) => {
    c.save()
    c.translate(128, 224)
    c.rotate(angleDeg * Math.PI / 180)
    const w = 104, h = 180, x0 = -w / 2, y0 = -h

    // Soft depth shadow
    c.shadowColor = 'rgba(42, 18, 22, 0.24)'
    c.shadowBlur = 10
    c.shadowOffsetY = 5

    // Crisp origami sheet body
    const sg = c.createLinearGradient(x0, 0, x0 + w, 0)
    sg.addColorStop(0, shadeHex(bodyHex, 0.94))
    sg.addColorStop(0.49, shadeHex(bodyHex, 1.18))
    sg.addColorStop(0.51, shadeHex(bodyHex, 0.86))
    sg.addColorStop(1, shadeHex(bodyHex, 1.04))
    c.fillStyle = sg
    c.beginPath()
    c.roundRect(x0, y0, w, h, 8)
    c.fill()
    c.shadowColor = 'transparent'

    // Clean cream decorative inner border (NO guilloche security lines — clearly illustrative!)
    c.strokeStyle = 'rgba(255, 250, 240, 0.86)'
    c.lineWidth = 2.6
    c.strokeRect(x0 + 7, y0 + 7, w - 14, h - 14)

    // Subtle geometric header band
    c.fillStyle = accentHex
    c.fillRect(x0 + 7, y0 + 7, w - 14, 24)

    // Corner minimalist dot-petal medallion
    c.fillStyle = 'rgba(255, 250, 242, 0.42)'
    c.beginPath()
    c.arc(0, y0 + 114, 24, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = 'rgba(255, 250, 242, 0.7)'
    c.lineWidth = 1.6
    c.stroke()

    // Vertical origami fold crease
    c.strokeStyle = 'rgba(255,255,255,0.28)'
    c.lineWidth = 1.5
    c.beginPath()
    c.moveTo(0, y0 + 7)
    c.lineTo(0, y0 + h - 7)
    c.stroke()

    if (isFront) {
      // Top crisp banner: ILUSTRASI
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = '#fffaf3'
      c.font = '700 12.5px "DM Sans", system-ui, sans-serif'
      c.fillText('ILUSTRASI', 0, y0 + 19.5)

      // Denomination clearly displayed
      c.fillStyle = shadeHex(accentHex, 0.82)
      c.font = '700 22px "DM Sans", system-ui, sans-serif'
      c.fillText(label, 0, y0 + 58)

      // Bold framed stamp: CONTOH
      c.save()
      c.translate(0, y0 + 102)
      c.rotate(-6 * Math.PI / 180)
      c.fillStyle = 'rgba(255, 250, 243, 0.94)'
      c.beginPath()
      c.roundRect(-39, -14, 78, 28, 5)
      c.fill()
      c.strokeStyle = accentHex
      c.lineWidth = 2.2
      c.stroke()
      c.fillStyle = accentHex
      c.font = '800 15px "DM Sans", system-ui, sans-serif'
      c.fillText('CONTOH', 0, 1)
      c.restore()

      // Lower clean reminder line
      c.fillStyle = 'rgba(255, 250, 243, 0.9)'
      c.font = '700 10px "DM Sans", system-ui, sans-serif'
      c.fillText('BUKAN UANG ASLI', 0, y0 + 140)
    } else {
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = '#fffaf3'
      c.font = '700 10px "DM Sans", system-ui, sans-serif'
      c.fillText(label, 0, y0 + 19.5)
    }

    c.restore()
  }

  // 3 fanned illustrative sheets
  drawSheet(-23, false)
  drawSheet(23, false)
  drawSheet(0, true)

  // Gilded satin wrap collar at pinched base handle
  const wrapG = c.createLinearGradient(96, 212, 160, 212)
  wrapG.addColorStop(0, '#8d6423')
  wrapG.addColorStop(0.35, '#eed28b')
  wrapG.addColorStop(0.7, '#ba883b')
  wrapG.addColorStop(1, '#7c551c')
  c.fillStyle = wrapG
  c.beginPath()
  c.roundRect(96, 211, 64, 22, 6)
  c.fill()
  c.strokeStyle = 'rgba(255,248,228,0.55)'
  c.lineWidth = 1.2
  c.stroke()
}

function renderVectorShape(shapeId, hex, denom) {
  const cv = makeCanvas(VECTOR_SIZE, VECTOR_SIZE)
  const c = cv.getContext('2d')
  c.clearRect(0, 0, VECTOR_SIZE, VECTOR_SIZE)
  switch (shapeId) {
    case 'sunflower': drawSunflower(c, hex); break
    case 'snack_bar': drawSnackBar(c, hex); break
    case 'snack_pouch': drawSnackPouch(c, hex); break
    case 'snack_box': drawSnackBox(c, hex); break
    case 'snack_candy': drawSnackCandy(c, hex); break
    case 'leaf_eucalyptus': drawEucalyptus(c, hex); break
    case 'leaf_babysbreath': drawBabysBreath(c, hex); break
    case 'acc_bear': drawTeddyBear(c, hex); break
    case 'acc_topper': drawTopper(c, hex); break
    case 'money_fan': drawMoneyFan(c, denom); break
    default: drawSunflower(c, hex); break
  }
  return cv
}

// ---------------------------------------------------------------------------
// Public Sprite Initialization & Lookup
// ---------------------------------------------------------------------------
export function initSprites() {
  if (initPromise) return initPromise
  initPromise = (async () => {
    await Promise.all(
      Object.entries(assets).map(async ([key, src]) => {
        const im = new Image()
        im.src = src
        imgs[key] = im
        await im.decode()
      })
    )

    for (const shape of SHAPES) {
      if (shape.source === 'raster') {
        const rKey = getRasterKey(shape)
        if (rKey && imgs[rKey]) {
          hitMasks.set(shape.id, buildAlphaMask(imgs[rKey]))
        }
      } else {
        const cv = renderVectorShape(shape.id, shape.defaultHex, MONEY_DENOMS[2]?.id || '50k')
        hitMasks.set(shape.id, buildAlphaMask(cv))
        const cacheKey = `${shape.id}|${String(shape.defaultHex || '').toLowerCase()}|${shape.id === 'money_fan' ? (MONEY_DENOMS[2]?.id || '50k') : ''}`
        shapeCache.set(cacheKey, cv)
      }
    }
  })()
  return initPromise
}

export function getShapeCanvas(shapeId, hex, denom) {
  const shape = getShapeMeta(shapeId)
  const effectiveHex = String(hex || shape?.defaultHex || '#d699ab').trim()
  const effectiveDenom = shapeId === 'money_fan' ? (denom || '50k') : ''

  if (shape?.source === 'raster' || (!shape && RASTER_FALLBACK[shapeId])) {
    const rKey = getRasterKey(shape || { id: shapeId })
    const srcImg = rKey ? imgs[rKey] : null
    if (!srcImg) return null
    if (!shape?.defaultHex || effectiveHex.toLowerCase() === shape.defaultHex.toLowerCase()) {
      return srcImg
    }
    const cacheKey = `${shapeId}|${effectiveHex.toLowerCase()}|`
    const cached = shapeCache.get(cacheKey)
    if (cached) return cached
    const tinted = tintRasterFlower(srcImg, effectiveHex)
    return shapeCache.set(cacheKey, tinted)
  }

  const cacheKey = `${shapeId}|${effectiveHex.toLowerCase()}|${effectiveDenom}`
  const cached = shapeCache.get(cacheKey)
  if (cached) return cached
  const vec = renderVectorShape(shapeId, effectiveHex, effectiveDenom)
  return shapeCache.set(cacheKey, vec)
}

export function getShapePreviewUrl(shapeId, hex, denom) {
  const shape = getShapeMeta(shapeId)
  const effectiveHex = String(hex || shape?.defaultHex || '#d699ab').trim().toLowerCase()
  const effectiveDenom = shapeId === 'money_fan' ? (denom || '50k') : ''
  const cacheKey = `${shapeId}|${effectiveHex}|${effectiveDenom}`
  const cached = previewCache.get(cacheKey)
  if (cached) return cached

  const src = getShapeCanvas(shapeId, effectiveHex, effectiveDenom)
  if (!src) return ''
  const cv = makeCanvas(PREVIEW_SIZE, PREVIEW_SIZE)
  const c = cv.getContext('2d')
  const sw = src.naturalWidth || src.width || VECTOR_SIZE
  const sh = src.naturalHeight || src.height || VECTOR_SIZE
  const scale = Math.min(PREVIEW_SIZE / sw, PREVIEW_SIZE / sh)
  const dw = sw * scale, dh = sh * scale
  c.drawImage(src, (PREVIEW_SIZE - dw) / 2, (PREVIEW_SIZE - dh) / 2, dw, dh)
  const url = cv.toDataURL('image/png')
  return previewCache.set(cacheKey, url)
}

// ---------------------------------------------------------------------------
// Paper & Container Shaders (Bouquet, Bloombox, Giftbox)
// ---------------------------------------------------------------------------
function getTintedBouquetPaper(layerKind, typeIdx, colorIdx) {
  const pt = PAPER_TYPES[clamp(typeIdx | 0, 0, PAPER_TYPES.length - 1)]
  const pc = pt.colors[clamp(colorIdx | 0, 0, pt.colors.length - 1)] || pt.colors[0]
  if (pc.holo) return imgs[layerKind + '0'] || null

  const cacheKey = `c:bouquet:${layerKind}:${typeIdx}:${colorIdx}`
  const cached = tintCache.get(cacheKey)
  if (cached) return cached

  const srcImg = imgs[layerKind + pt.src]
  if (!srcImg) return null
  const w = srcImg.naturalWidth || 576
  const h = srcImg.naturalHeight || 576
  const cv = makeCanvas(w, h)
  const c = cv.getContext('2d', { willReadFrequently: true })
  c.drawImage(srcImg, 0, 0, w, h)
  const id = c.getImageData(0, 0, w, h)
  const d = id.data
  const [tr, tg, tb] = hexRgb(pc.hex)
  const mode = pt.mode

  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]
    if (a < 4) continue
    const r = d[i], g = d[i + 1], b = d[i + 2]
    if (mode === 'gold') {
      const isGold = r - b > 24 && g - b > 12 && r > 115
      if (isGold) continue
      const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 236
      const s = clamp(lum, 0.18, 1.12)
      const hi = Math.max(0, lum - 0.92) * 42
      d[i] = clamp255(tr * s + hi)
      d[i + 1] = clamp255(tg * s + hi)
      d[i + 2] = clamp255(tb * s + hi)
    } else if (mode === 'kraft') {
      const lum = (r * 0.32 + g * 0.54 + b * 0.14) / 182
      const s = clamp(lum, 0.26, 1.22)
      d[i] = clamp255(tr * s)
      d[i + 1] = clamp255(tg * s)
      d[i + 2] = clamp255(tb * s)
    } else if (mode === 'satin') {
      const lum = (r * 0.45 + g * 0.35 + b * 0.2) / 126
      const base = Math.min(1.18, Math.pow(Math.max(0.08, lum), 0.85))
      const spec = Math.pow(Math.max(0, (r - 140) / 115), 2.1) * 135
      d[i] = clamp255(tr * base + spec)
      d[i + 1] = clamp255(tg * base + spec)
      d[i + 2] = clamp255(tb * base + spec)
    } else {
      const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 232
      const s = clamp(lum, 0.22, 1.08)
      const hi = Math.max(0, lum - 0.94) * 28
      d[i] = clamp255(tr * s + hi)
      d[i + 1] = clamp255(tg * s + hi)
      d[i + 2] = clamp255(tb * s + hi)
    }
  }
  c.putImageData(id, 0, 0)
  return tintCache.set(cacheKey, cv)
}

function drawTissuePleats(c, cx, baseY, spreadW, peakH) {
  c.save()
  const folds = [
    [-0.95, 0.72, -0.32, '#f4e9da'],
    [-0.64, 0.95, -0.18, '#fbf4ea'],
    [-0.28, 1.0, -0.05, '#fffaf3'],
    [0.08, 0.92, 0.08, '#f5ebdd'],
    [0.44, 0.98, 0.2, '#fff8ef'],
    [0.78, 0.76, 0.34, '#f2e6d5']
  ]
  for (const [pos, hRatio, tilt, fill] of folds) {
    const x = cx + pos * spreadW * 0.5
    const h = peakH * hRatio
    c.save()
    c.translate(x, baseY)
    c.rotate(tilt)
    const g = c.createLinearGradient(0, -h, 0, 12)
    g.addColorStop(0, fill)
    g.addColorStop(0.65, '#f4e7d6')
    g.addColorStop(1, '#dfd0be')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(-64, 14)
    c.quadraticCurveTo(-56, -h * 0.75, -18, -h)
    c.quadraticCurveTo(4, -h + 14, 24, -h * 0.92)
    c.quadraticCurveTo(60, -h * 0.58, 62, 14)
    c.closePath()
    c.fill()
    c.strokeStyle = 'rgba(130, 96, 68, 0.12)'
    c.lineWidth = 2
    c.stroke()
    c.restore()
  }
  c.restore()
}

function makeGoldGradient(c, x0, y0, x1, y1) {
  const g = c.createLinearGradient(x0, y0, x1, y1)
  g.addColorStop(0, '#896021')
  g.addColorStop(0.24, '#e6c273')
  g.addColorStop(0.45, '#ba883b')
  g.addColorStop(0.68, '#f4dc9d')
  g.addColorStop(1, '#8c6122')
  return g
}

function drawBloomboxLayer(layerKind, hex) {
  const cv = makeCanvas(ART_SIZE, ART_SIZE)
  const c = cv.getContext('2d')
  const cx = 550, topY = 594, botY = 895, rx = 278, ry = 56

  if (layerKind === 'back') {
    // Soft fanned cream tissue folds rising above box rim
    drawTissuePleats(c, cx, topY + 6, 470, 118)

    // Back curved cylindrical lip edge
    c.fillStyle = shadeHex(hex, 0.92)
    c.beginPath()
    c.ellipse(cx, topY, rx + 10, ry + 8, 0, Math.PI, Math.PI * 2)
    c.lineTo(cx + rx + 10, topY + 18)
    c.ellipse(cx, topY + 18, rx + 10, ry + 8, 0, 0, Math.PI, true)
    c.closePath()
    c.fill()

    // Velvet inner interior well
    const well = c.createRadialGradient(cx, topY + 6, 40, cx, topY + 12, rx)
    well.addColorStop(0, '#2a151b')
    well.addColorStop(0.7, '#3c1e26')
    well.addColorStop(1, shadeHex(hex, 0.34))
    c.fillStyle = well
    c.beginPath()
    c.ellipse(cx, topY + 6, rx - 4, ry - 2, 0, 0, Math.PI * 2)
    c.fill()

    // Gold hairline rear lip
    c.strokeStyle = makeGoldGradient(c, cx - rx, topY, cx + rx, topY)
    c.lineWidth = 4
    c.beginPath()
    c.ellipse(cx, topY, rx + 10, ry + 8, 0, Math.PI, Math.PI * 2)
    c.stroke()
    return cv
  }

  // Front layer: grounded contact shadow + satin cylinder + lid rim + gold seal
  c.save()
  const sh = c.createRadialGradient(cx, botY + 56, 40, cx, botY + 56, rx + 30)
  sh.addColorStop(0, 'rgba(46, 18, 24, 0.28)')
  sh.addColorStop(0.7, 'rgba(46, 18, 24, 0.1)')
  sh.addColorStop(1, 'rgba(46, 18, 24, 0)')
  c.fillStyle = sh
  c.beginPath()
  c.ellipse(cx, botY + 56, rx + 34, 34, 0, 0, Math.PI * 2)
  c.fill()

  // Main cylindrical body (front arc topY..botY)
  c.save()
  c.beginPath()
  c.moveTo(cx - rx, topY + 18)
  c.lineTo(cx - rx, botY)
  c.ellipse(cx, botY, rx, ry, 0, Math.PI, 0, true)
  c.lineTo(cx + rx, topY + 18)
  c.closePath()

  const bodyG = c.createLinearGradient(cx - rx, 0, cx + rx, 0)
  bodyG.addColorStop(0, shadeHex(hex, 0.62))
  bodyG.addColorStop(0.18, shadeHex(hex, 0.94))
  bodyG.addColorStop(0.35, shadeHex(hex, 1.18))
  bodyG.addColorStop(0.62, hex)
  bodyG.addColorStop(0.86, shadeHex(hex, 0.72))
  bodyG.addColorStop(1, shadeHex(hex, 0.56))
  c.fillStyle = bodyG
  c.fill()
  c.clip()

  // Subtle vertical satin paper grain
  for (let gx = cx - rx; gx < cx + rx; gx += 6) {
    c.fillStyle = gx % 12 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.025)'
    c.fillRect(gx, topY, 2, botY - topY + ry + 10)
  }

  // Soft cast shadow under overhanging rim collar
  const lidSh = c.createLinearGradient(0, topY + 62, 0, topY + 98)
  lidSh.addColorStop(0, 'rgba(30, 12, 16, 0.32)')
  lidSh.addColorStop(1, 'rgba(30, 12, 16, 0)')
  c.fillStyle = lidSh
  c.fillRect(cx - rx, topY + 62, rx * 2, 36)

  // Bottom double gilded trim arc
  const gTrim = makeGoldGradient(c, cx - rx, 0, cx + rx, 0)
  c.strokeStyle = gTrim
  c.lineWidth = 6
  c.beginPath()
  c.ellipse(cx, botY - 18, rx + 2, ry, 0, 0, Math.PI)
  c.stroke()
  c.lineWidth = 2.5
  c.beginPath()
  c.ellipse(cx, botY - 30, rx + 2, ry, 0, 0, Math.PI)
  c.stroke()
  c.restore()

  // Overhanging front curved collar lid rim
  const lrx = rx + 10, lry = ry + 8, collarH = 56
  c.beginPath()
  c.moveTo(cx - lrx, topY)
  c.lineTo(cx - lrx, topY + collarH)
  c.ellipse(cx, topY + collarH, lrx, lry, 0, Math.PI, 0, true)
  c.lineTo(cx + lrx, topY)
  c.ellipse(cx, topY, lrx, lry, 0, 0, Math.PI, false)
  c.closePath()
  const rimG = c.createLinearGradient(cx - lrx, 0, cx + lrx, 0)
  rimG.addColorStop(0, shadeHex(hex, 0.66))
  rimG.addColorStop(0.22, shadeHex(hex, 1.02))
  rimG.addColorStop(0.37, shadeHex(hex, 1.24))
  rimG.addColorStop(0.66, shadeHex(hex, 1.02))
  rimG.addColorStop(0.9, shadeHex(hex, 0.72))
  rimG.addColorStop(1, shadeHex(hex, 0.58))
  c.fillStyle = rimG
  c.fill()

  // Metallic double gold rim bands on front collar
  const gCollar = makeGoldGradient(c, cx - lrx, 0, cx + lrx, 0)
  c.strokeStyle = gCollar
  c.lineWidth = 5
  c.beginPath()
  c.ellipse(cx, topY, lrx, lry, 0, 0, Math.PI)
  c.stroke()
  c.lineWidth = 4
  c.beginPath()
  c.ellipse(cx, topY + collarH - 6, lrx, lry, 0, 0, Math.PI)
  c.stroke()
  c.lineWidth = 2
  c.beginPath()
  c.ellipse(cx, topY + collarH - 16, lrx, lry, 0, 0, Math.PI)
  c.stroke()

  // Generic botanical monogram diamond seal on box front
  c.save()
  c.translate(cx, 788)
  c.fillStyle = 'rgba(255, 250, 243, 0.16)'
  c.strokeStyle = makeGoldGradient(c, -46, -46, 46, 46)
  c.lineWidth = 4
  c.beginPath()
  c.moveTo(0, -48)
  c.lineTo(48, 0)
  c.lineTo(0, 48)
  c.lineTo(-48, 0)
  c.closePath()
  c.fill()
  c.stroke()

  c.lineWidth = 1.8
  c.beginPath()
  c.moveTo(0, -37)
  c.lineTo(37, 0)
  c.lineTo(0, 37)
  c.lineTo(-37, 0)
  c.closePath()
  c.stroke()

  // Delicate 4-petal botanical emblem inside diamond
  c.fillStyle = '#e7c677'
  for (let i = 0; i < 4; i++) {
    c.save()
    c.rotate((i * Math.PI) / 2)
    c.beginPath()
    c.ellipse(0, -11, 5.5, 11, 0, 0, Math.PI * 2)
    c.fill()
    c.restore()
  }
  c.fillStyle = '#fff8ea'
  c.beginPath()
  c.arc(0, 0, 4, 0, Math.PI * 2)
  c.fill()
  c.restore()

  c.restore()
  return cv
}

function drawGiftboxLayer(layerKind, hex) {
  const cv = makeCanvas(ART_SIZE, ART_SIZE)
  const c = cv.getContext('2d')
  const x0 = 266, y0 = 610, w = 508, h = 326, depthX = 82, depthY = -36

  if (layerKind === 'back') {
    // Angled interior walls of rigid gift box
    c.beginPath()
    c.moveTo(x0, y0)
    c.lineTo(x0 + depthX, y0 + depthY)
    c.lineTo(x0 + w + depthX, y0 + depthY)
    c.lineTo(x0 + w, y0)
    c.closePath()
    const inner = c.createLinearGradient(0, y0 + depthY, 0, y0 + 28)
    inner.addColorStop(0, '#2a161c')
    inner.addColorStop(1, '#47252f')
    c.fillStyle = inner
    c.fill()

    // Fanned crisp cream tissue paper peeking up
    drawTissuePleats(c, x0 + w * 0.5 + depthX * 0.35, y0 + 8, 490, 126)

    // Back lip gold hairline
    c.strokeStyle = makeGoldGradient(c, x0 + depthX, y0 + depthY, x0 + w + depthX, y0 + depthY)
    c.lineWidth = 4
    c.beginPath()
    c.moveTo(x0, y0)
    c.lineTo(x0 + depthX, y0 + depthY)
    c.lineTo(x0 + w + depthX, y0 + depthY)
    c.stroke()
    return cv
  }

  // Contact shadow
  c.save()
  const sh = c.createLinearGradient(0, y0 + h - 8, 0, y0 + h + 46)
  sh.addColorStop(0, 'rgba(42, 18, 22, 0.24)')
  sh.addColorStop(1, 'rgba(42, 18, 22, 0)')
  c.fillStyle = sh
  c.beginPath()
  c.moveTo(x0 - 16, y0 + h + 8)
  c.lineTo(x0 + w + 8, y0 + h + 16)
  c.lineTo(x0 + w + depthX + 20, y0 + h + depthY + 12)
  c.lineTo(x0 + w + depthX + 8, y0 + h + depthY + 40)
  c.lineTo(x0 + w + 8, y0 + h + 44)
  c.lineTo(x0 - 20, y0 + h + 34)
  c.closePath()
  c.fill()

  // Shaded right side panel
  c.beginPath()
  c.moveTo(x0 + w, y0)
  c.lineTo(x0 + w + depthX, y0 + depthY)
  c.lineTo(x0 + w + depthX, y0 + h + depthY)
  c.lineTo(x0 + w, y0 + h)
  c.closePath()
  const sideG = c.createLinearGradient(x0 + w, y0, x0 + w + depthX, y0 + h)
  sideG.addColorStop(0, shadeHex(hex, 0.72))
  sideG.addColorStop(1, shadeHex(hex, 0.5))
  c.fillStyle = sideG
  c.fill()

  // Front rigid face
  c.save()
  c.beginPath()
  c.rect(x0, y0, w, h)
  const frontG = c.createLinearGradient(x0, y0, x0 + w, y0 + h)
  frontG.addColorStop(0, shadeHex(hex, 1.12))
  frontG.addColorStop(0.45, hex)
  frontG.addColorStop(1, shadeHex(hex, 0.84))
  c.fillStyle = frontG
  c.fill()
  c.clip()

  // Fine linen paperboard texture
  for (let gx = x0; gx < x0 + w; gx += 8) {
    c.fillStyle = gx % 16 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.018)'
    c.fillRect(gx, y0, 2, h)
  }

  // Lid bevel shadow onto box front
  const lidSh = c.createLinearGradient(0, y0 + 62, 0, y0 + 92)
  lidSh.addColorStop(0, 'rgba(32, 14, 18, 0.28)')
  lidSh.addColorStop(1, 'rgba(32, 14, 18, 0)')
  c.fillStyle = lidSh
  c.fillRect(x0, y0 + 62, w, 30)

  // Lid front collar band
  c.fillStyle = shadeHex(hex, 1.05)
  c.fillRect(x0 - 6, y0 - 2, w + 12, 64)
  const bevel = c.createLinearGradient(x0, y0, x0 + w, y0)
  bevel.addColorStop(0, 'rgba(255,255,255,0.2)')
  bevel.addColorStop(0.4, 'rgba(255,255,255,0.06)')
  bevel.addColorStop(1, 'rgba(0,0,0,0.12)')
  c.fillStyle = bevel
  c.fillRect(x0 - 6, y0 - 2, w + 12, 64)

  // Plinth gold bottom accent
  const goldG = makeGoldGradient(c, x0, y0, x0 + w, y0 + h)
  c.strokeStyle = goldG
  c.lineWidth = 5
  c.beginPath()
  c.moveTo(x0, y0 + h - 22)
  c.lineTo(x0 + w, y0 + h - 22)
  c.stroke()
  c.restore()

  // Side panel lid collar extension
  c.beginPath()
  c.moveTo(x0 + w, y0 - 2)
  c.lineTo(x0 + w + depthX + 4, y0 + depthY - 2)
  c.lineTo(x0 + w + depthX + 4, y0 + depthY + 62)
  c.lineTo(x0 + w, y0 + 62)
  c.closePath()
  c.fillStyle = shadeHex(hex, 0.64)
  c.fill()

  // Metallic gold edge trim around box & lid
  const trimG = makeGoldGradient(c, x0, y0, x0 + w + depthX, y0 + h)
  c.strokeStyle = trimG
  c.lineWidth = 5
  c.beginPath()
  c.moveTo(x0, y0)
  c.lineTo(x0 + w, y0)
  c.lineTo(x0 + w + depthX + 4, y0 + depthY)
  c.moveTo(x0, y0 + 62)
  c.lineTo(x0 + w, y0 + 62)
  c.lineTo(x0 + w + depthX + 4, y0 + depthY + 62)
  c.stroke()

  c.lineWidth = 2.6
  c.beginPath()
  c.moveTo(x0 + w, y0)
  c.lineTo(x0 + w, y0 + h)
  c.moveTo(x0 + w, y0 + h - 22)
  c.lineTo(x0 + w + depthX, y0 + h + depthY - 22)
  c.stroke()

  // Subtle gold hairline vertical border + clasp diamond
  c.strokeStyle = 'rgba(255, 240, 210, 0.35)'
  c.lineWidth = 1.6
  c.beginPath()
  c.moveTo(x0 + 2, y0)
  c.lineTo(x0 + 2, y0 + h)
  c.stroke()

  c.save()
  c.translate(x0 + w * 0.5, y0 + 62)
  c.fillStyle = trimG
  c.beginPath()
  c.moveTo(0, -18)
  c.lineTo(22, 0)
  c.lineTo(0, 18)
  c.lineTo(-22, 0)
  c.closePath()
  c.fill()
  c.fillStyle = '#fff8ec'
  c.beginPath()
  c.arc(0, 0, 5, 0, Math.PI * 2)
  c.fill()
  c.restore()

  c.restore()
  return cv
}

export function getContainerCanvas(layerKind, containerId, paperType, paperColor) {
  const kind = layerKind === 'back' ? 'back' : 'front'
  const cid = containerId || 'bouquet'
  if (cid === 'bouquet') {
    return getTintedBouquetPaper(kind, paperType, paperColor)
  }

  const pt = PAPER_TYPES[clamp(paperType | 0, 0, PAPER_TYPES.length - 1)]
  const pc = pt.colors[clamp(paperColor | 0, 0, pt.colors.length - 1)] || pt.colors[0]
  const hex = pc.hex || '#f5cad8'
  const cacheKey = `c:${cid}:${kind}:${hex.toLowerCase()}`
  const cached = tintCache.get(cacheKey)
  if (cached) return cached

  const cv = cid === 'bloombox'
    ? drawBloomboxLayer(kind, hex)
    : drawGiftboxLayer(kind, hex)
  return tintCache.set(cacheKey, cv)
}

// ---------------------------------------------------------------------------
// Ribbon Luminance-Preserving Shader (migrated verbatim from studio.js)
// ---------------------------------------------------------------------------
export function getTintedRibbon(styleIdx, matIdx, colorIdx) {
  const sIdx = clamp(styleIdx | 0, 0, TIE_STYLES.length - 1)
  const mIdx = clamp(matIdx | 0, 0, TIE_MATS.length - 1)
  const cIdx = clamp(colorIdx | 0, 0, TIE_COLORS.length - 1)
  const cacheKey = `t:${sIdx}:${mIdx}:${cIdx}`
  const cached = tintCache.get(cacheKey)
  if (cached) return cached

  const st = TIE_STYLES[sIdx] || TIE_STYLES[0]
  const col = TIE_COLORS[cIdx] || TIE_COLORS[0]
  const mat = TIE_MATS[mIdx]?.id || 'satin'
  const srcImg = imgs[st.key]
  if (!srcImg) return null

  const w = srcImg.naturalWidth || 576
  const h = srcImg.naturalHeight || 576
  const cv = makeCanvas(w, h)
  const c = cv.getContext('2d', { willReadFrequently: true })
  c.drawImage(srcImg, 0, 0, w, h)
  const id = c.getImageData(0, 0, w, h)
  const d = id.data
  const [tr, tg, tb] = hexRgb(col.hex)

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const a = d[i + 3]
      if (a < 4) continue
      const lum = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 225
      if (mat === 'gingham') {
        const gx = (x >> 3) & 1
        const gy = (y >> 3) & 1
        const mix = gx && gy ? 1.0 : gx || gy ? 0.46 : 0.05
        const cr = 250 * (1 - mix) + tr * mix
        const cg = 248 * (1 - mix) + tg * mix
        const cb = 246 * (1 - mix) + tb * mix
        const s = clamp(lum, 0.34, 1.08)
        d[i] = clamp255(cr * s)
        d[i + 1] = clamp255(cg * s)
        d[i + 2] = clamp255(cb * s)
      } else if (mat === 'organza') {
        const weave = (x + y) & 1 ? 1.05 : 0.95
        const s = clamp(lum * weave, 0.48, 1.16)
        const edgeGlow = Math.max(0, lum - 0.85) * 85
        const lr = tr * 0.72 + 255 * 0.28
        const lg = tg * 0.72 + 255 * 0.28
        const lb = tb * 0.72 + 255 * 0.28
        d[i] = clamp255(lr * s + edgeGlow)
        d[i + 1] = clamp255(lg * s + edgeGlow)
        d[i + 2] = clamp255(lb * s + edgeGlow)
        d[i + 3] = Math.round(a * (lum > 0.92 ? 0.84 : 0.68))
      } else {
        const s = clamp(Math.pow(lum, 0.92), 0.26, 1.14)
        const spec = Math.pow(Math.max(0, lum - 0.78) / 0.28, 2.2) * 96
        d[i] = clamp255(tr * s + spec)
        d[i + 1] = clamp255(tg * s + spec)
        d[i + 2] = clamp255(tb * s + spec)
      }
    }
  }
  c.putImageData(id, 0, 0)
  return tintCache.set(cacheKey, cv)
}

export function getTrimImage() {
  return imgs.trim || null
}

export function hitTestAlpha(shapeId, u, v) {
  if (u < 0 || u >= 1 || v < 0 || v >= 1) return false
  const mask = hitMasks.get(shapeId)
  if (!mask) {
    return Math.hypot(u - 0.5, v - 0.5) <= 0.44
  }
  const x = Math.min(HIT_SIZE - 1, Math.floor(u * HIT_SIZE))
  const y = Math.min(HIT_SIZE - 1, Math.floor(v * HIT_SIZE))
  return mask[y * HIT_SIZE + x] > 20
}

// ---------------------------------------------------------------------------
// Miniature Greeting Card on Gilded Wire Pick
// ---------------------------------------------------------------------------
function wrapMiniText(c, text, maxW, maxLines) {
  const words = text.trim().replace(/\s+/g, ' ').split(' ')
  const lines = []
  let line = ''
  for (let i = 0; i < words.length; i++) {
    const word = words[i]
    const test = line ? line + ' ' + word : word
    if (c.measureText(test).width <= maxW) {
      line = test
    } else {
      if (line) lines.push(line)
      else {
        let cut = ''
        for (const ch of word) {
          if (c.measureText(cut + ch + '…').width > maxW) break
          cut += ch
        }
        lines.push(cut + '…')
      }
      line = c.measureText(word).width <= maxW ? word : ''
      if (lines.length === maxLines) {
        lines[maxLines - 1] = truncateEllipsis(c, lines[maxLines - 1], maxW)
        return lines
      }
    }
  }
  if (line) {
    if (lines.length < maxLines) lines.push(line)
    else lines[maxLines - 1] = truncateEllipsis(c, lines[maxLines - 1] + ' ' + line, maxW)
  }
  return lines
}

function truncateEllipsis(c, str, maxW) {
  let out = str.replace(/…+$/, '').trim()
  while (out.length > 0 && c.measureText(out + '…').width > maxW) {
    out = out.slice(0, -1).trimEnd()
  }
  return out + '…'
}

export function drawMiniGreetingCard(ctx, text) {
  const clean = String(text || '').trim()
  if (!clean) return

  const cw = 164, ch = 112
  ctx.save()
  ctx.translate(760, 545)
  ctx.rotate((7 * Math.PI) / 180)

  // Slim metallic gold wire pick dipping into bouquet
  ctx.save()
  ctx.strokeStyle = makeGoldGradient(ctx, -18, 52, -2, 168)
  ctx.lineWidth = 4.2
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, ch / 2 - 4)
  ctx.quadraticCurveTo(-8, ch / 2 + 48, -22, ch / 2 + 112)
  ctx.stroke()
  ctx.restore()

  // Parchment card body with soft editorial drop shadow
  ctx.save()
  ctx.shadowColor = 'rgba(46, 18, 28, 0.24)'
  ctx.shadowBlur = 16
  ctx.shadowOffsetY = 8

  const bg = ctx.createLinearGradient(0, -ch / 2, 0, ch / 2)
  bg.addColorStop(0, '#fffdf9')
  bg.addColorStop(1, '#f4e8d6')
  ctx.fillStyle = bg
  ctx.beginPath()
  ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 8)
  ctx.fill()
  ctx.restore()

  // Hairline inner gold border
  ctx.strokeStyle = 'rgba(186, 136, 59, 0.72)'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.roundRect(-cw / 2 + 7, -ch / 2 + 7, cw - 14, ch - 14, 5)
  ctx.stroke()

  // Tiny embossed wine-rose dot at top center
  ctx.fillStyle = '#9e2e49'
  ctx.beginPath()
  ctx.arc(0, -ch / 2 + 18, 4.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,244,240,0.65)'
  ctx.beginPath()
  ctx.arc(-1.2, -ch / 2 + 16.8, 1.3, 0, Math.PI * 2)
  ctx.fill()

  // Up to 3 lines of refined italic serif message
  ctx.font = 'italic 18px "Cormorant Garamond", "Fraunces", Georgia, serif'
  ctx.fillStyle = '#471c23'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const lines = wrapMiniText(ctx, clean, cw - 30, 3)
  const step = 21
  const startY = 8 - ((lines.length - 1) * step) / 2
  lines.forEach((ln, idx) => ctx.fillText(ln, 0, startY + idx * step))

  ctx.restore()
}
