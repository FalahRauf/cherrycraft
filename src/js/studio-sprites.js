// Photorealistic studio sprite loader, botanical luminance-preserving shaders,
// paper/container layers, ribbon tinting, AO disc cache, and generic vector drawers.
// 100% Canvas 2D — zero WebGL contexts added.

import {
  SHAPES,
  PAPER_TYPES,
  TIE_STYLES,
  TIE_MATS,
  TIE_COLORS,
  MONEY_DENOMS
} from '../data/studio-catalog.js'

const SPRITE_BASE = 'assets/studio/'
const CONTAINER_W = 560
const CONTAINER_H = 840
const VECTOR_SIZE = 256
const PREVIEW_SIZE = 144
const HIT_SIZE = 64

const PHOTO_FILES = [
  'wrap_back.webp',
  'wrap_front.webp',
  'ribbon_satin.webp',
  'flower_rose.webp',
  'flower_ranunculus.webp',
  'flower_tulip.webp',
  'flower_hydrangea.webp',
  'flower_carnation.webp',
  'flower_aster.webp',
  'flower_gerbera.webp',
  'flower_sunflower.webp',
  'leaf_eucalyptus.webp',
  'leaf_fern.webp',
  'leaf_babysbreath.webp'
]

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
const shapeCache = new LruCache(96)
const tintCache = new LruCache(64)
const shadowCache = new LruCache(24)
const previewCache = new LruCache(128)
let aoDiscCanvas = null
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

function rgbDist(hexA, hexB) {
  const [r1, g1, b1] = hexRgb(hexA)
  const [r2, g2, b2] = hexRgb(hexB)
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2)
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

function makeGoldGradient(c, x0, y0, x1, y1) {
  const g = c.createLinearGradient(x0, y0, x1, y1)
  g.addColorStop(0, '#896021')
  g.addColorStop(0.24, '#e6c273')
  g.addColorStop(0.45, '#ba883b')
  g.addColorStop(0.68, '#f4dc9d')
  g.addColorStop(1, '#8c6122')
  return g
}

function getShapeMeta(shapeId) {
  return SHAPES.find(s => s.id === shapeId) || null
}

function buildAlphaMask(source) {
  const tile = makeCanvas(HIT_SIZE, HIT_SIZE)
  const c = tile.getContext('2d', { willReadFrequently: true })
  c.clearRect(0, 0, HIT_SIZE, HIT_SIZE)
  c.drawImage(source, 0, 0, HIT_SIZE, HIT_SIZE)
  const data = c.getImageData(0, 0, HIT_SIZE, HIT_SIZE).data
  const mask = new Uint8Array(HIT_SIZE * HIT_SIZE)
  for (let i = 0; i < mask.length; i++) mask[i] = data[i * 4 + 3]
  return mask
}

function loadImageWithRetry(file, retries = 2) {
  return new Promise((resolve, reject) => {
    const attempt = left => {
      const im = new Image()
      im.decoding = 'async'
      im.onload = () => resolve(im)
      im.onerror = () => {
        if (left > 0) setTimeout(() => attempt(left - 1), 500)
        else reject(new Error(`Failed to load ${file}`))
      }
      im.src = SPRITE_BASE + file
    }
    attempt(retries)
  })
}

// ---------------------------------------------------------------------------
// Luminance-Preserving Botanical Tint (keeps green calyx & dark floral discs intact)
// ---------------------------------------------------------------------------
function tintRasterFlower(srcImg, hex, shapeId) {
  const w = srcImg.naturalWidth || 384
  const h = srcImg.naturalHeight || 384
  const cv = makeCanvas(w, h)
  const c = cv.getContext('2d', { willReadFrequently: true })
  c.drawImage(srcImg, 0, 0, w, h)
  const id = c.getImageData(0, 0, w, h)
  const d = id.data
  const [tr, tg, tb] = hexRgb(hex)
  const targetLum = (tr * 0.299 + tg * 0.587 + tb * 0.114) / 255
  const preserveDarkDisc = shapeId === 'sunflower' || shapeId === 'gerbera' || shapeId === 'aster'
  const cx = w * 0.5
  const cy = h * 0.5
  const discR = shapeId === 'aster' ? w * 0.2 : shapeId === 'sunflower' ? w * 0.25 : w * 0.14

  const hist = new Uint32Array(256)
  let petalCount = 0
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 24) continue
    const r = d[i], g = d[i + 1], b = d[i + 2]
    if (g > r * 1.07 && g > b * 1.07) continue
    const lum = Math.min(255, Math.round(r * 0.299 + g * 0.587 + b * 0.114))
    hist[lum]++
    petalCount++
  }

  let refLum = 0.88
  if (petalCount > 40) {
    const targetBin = Math.floor(petalCount * 0.9)
    let acc = 0
    for (let i = 0; i < 256; i++) {
      acc += hist[i]
      if (acc >= targetBin) {
        refLum = clamp(i / 255, 0.56, 0.96)
        break
      }
    }
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const a = d[i + 3]
      if (a < 10) continue
      const r = d[i], g = d[i + 1], b = d[i + 2]

      // Keep natural green stems/calyx untouched
      if (g > r * 1.06 && g > b * 1.06) continue

      // Keep golden/brown center discs on aster, sunflower & gerbera untouched
      if (preserveDarkDisc) {
        const dist = Math.hypot(x - cx, y - cy)
        if (dist < discR) continue
        if (shapeId === 'aster' && r > 155 && g > 75 && b < 85 && dist < discR * 1.35) continue
      }

      const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255
      const rel = clamp(lum / refLum, 0.2, 1.18)
      const rawShadow = rel < 0.86 ? Math.pow(rel / 0.86, 1.06) * 0.86 : rel
      // Subsurface petal bounce so cream/white & pastel flowers stay luminous instead of gray
      const shadow = targetLum > 0.78
        ? 0.52 + rawShadow * 0.48
        : targetLum > 0.52
          ? 0.26 + rawShadow * 0.74
          : rawShadow
      const lift = Math.max(0, (rel - 0.82) / 0.36)
      const liftAmt = lift * lift * (targetLum < 0.3 ? 0.24 : targetLum > 0.78 ? 0.62 : 0.48)

      const br = tr * shadow
      const bg = tg * shadow
      const bb = tb * shadow
      d[i] = clamp255(br + (255 - br) * liftAmt)
      d[i + 1] = clamp255(bg + (255 - bg) * liftAmt)
      d[i + 2] = clamp255(bb + (255 - bb) * liftAmt)
    }
  }

  c.putImageData(id, 0, 0)
  return cv
}

// ---------------------------------------------------------------------------
// Generic Trademark-Free Vector Drawers (Snack, Teddy, Topper, Money Fan)
// ---------------------------------------------------------------------------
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
  c.rotate((-13 * Math.PI) / 180)
  const w = 104, h = 186, halfW = w / 2, halfH = h / 2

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

  for (let i = 0; i < 12; i++) {
    const rx = -halfW + i * (w / 12)
    c.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)'
    c.fillRect(rx, -halfH, w / 12, 16)
    c.fillRect(rx, halfH - 16, w / 12, 16)
  }

  c.beginPath()
  c.moveTo(-halfW - 8, -26)
  c.bezierCurveTo(-18, -46, 18, -2, halfW + 8, -20)
  c.lineTo(halfW + 8, 22)
  c.bezierCurveTo(18, 42, -18, -2, -halfW - 8, 16)
  c.closePath()
  c.fillStyle = 'rgba(255, 245, 232, 0.88)'
  c.fill()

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

  c.fillStyle = shadeHex(base, 0.85, 0.55)
  for (const [dx, dy, r] of [[-24, -10, 4.2], [0, 3, 5.2], [24, 12, 3.8]]) {
    c.beginPath()
    c.arc(dx, dy, r, 0, Math.PI * 2)
    c.fill()
  }

  const sheen = c.createLinearGradient(-halfW, -halfH, halfW, halfH)
  sheen.addColorStop(0.26, 'rgba(255,255,255,0)')
  sheen.addColorStop(0.36, 'rgba(255,255,255,0.34)')
  sheen.addColorStop(0.42, 'rgba(255,255,255,0.08)')
  sheen.addColorStop(0.75, 'rgba(255,255,255,0.2)')
  sheen.addColorStop(0.82, 'rgba(255,255,255,0)')
  c.fillStyle = sheen
  c.fillRect(-halfW - 10, -halfH, w + 20, h)
  c.restore()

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
  c.rotate((6 * Math.PI) / 180)
  const w = 136, h = 166, hw = w / 2, hh = h / 2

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

  const dome = c.createRadialGradient(-16, -12, 10, 0, 0, 104)
  dome.addColorStop(0, 'rgba(255,255,255,0.28)')
  dome.addColorStop(0.6, 'rgba(255,255,255,0)')
  dome.addColorStop(1, 'rgba(26,12,8,0.28)')
  c.fillStyle = dome
  c.fillRect(-hw - 24, -hh - 12, w + 48, h + 24)

  c.fillStyle = 'rgba(255, 245, 232, 0.72)'
  c.fillRect(-hw - 20, hh - 36, w + 40, 12)
  c.fillStyle = '#ba883b'
  c.fillRect(-hw - 20, hh - 39, w + 40, 3)

  c.save()
  c.beginPath()
  c.arc(0, -6, 36, 0, Math.PI * 2)
  c.fillStyle = 'rgba(255, 248, 236, 0.92)'
  c.fill()
  c.lineWidth = 3
  c.strokeStyle = '#ba883b'
  c.stroke()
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
  c.fillStyle = '#ba883b'
  for (const [dx, dy, r] of [[-12, -16, 3.3], [2, -20, 4.1], [15, -14, 2.9]]) {
    c.beginPath()
    c.arc(dx, dy, r, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()

  const gloss = c.createLinearGradient(-46, 0, -14, 0)
  gloss.addColorStop(0, 'rgba(255,255,255,0)')
  gloss.addColorStop(0.45, 'rgba(255,255,255,0.34)')
  gloss.addColorStop(0.85, 'rgba(255,255,255,0.06)')
  gloss.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = gloss
  c.fillRect(-46, -hh - 10, 32, h + 20)
  c.restore()
  c.restore()
}

function drawSnackBox(c, hex) {
  const base = hex || '#b84a55'
  c.save()
  c.translate(128, 134)
  c.rotate((-6 * Math.PI) / 180)

  const drawStick = (x, y, ang) => {
    c.save()
    c.translate(x, y)
    c.rotate(ang)
    c.fillStyle = '#d9a464'
    c.beginPath()
    c.roundRect(-6.5, -54, 13, 62, 6.5)
    c.fill()
    c.fillStyle = '#411e12'
    c.beginPath()
    c.roundRect(-7.2, -55, 14.4, 42, 7.2)
    c.fill()
    c.restore()
  }
  drawStick(12, -58, 0.16)
  drawStick(-10, -56, -0.22)

  const bw = 112, bh = 152, side = 22
  const x0 = -bw / 2 - 4, y0 = -bh / 2 + 12

  c.beginPath()
  c.moveTo(x0 + bw, y0)
  c.lineTo(x0 + bw + side, y0 - 12)
  c.lineTo(x0 + bw + side, y0 + bh - 12)
  c.lineTo(x0 + bw, y0 + bh)
  c.closePath()
  c.fillStyle = shadeHex(base, 0.62)
  c.fill()

  c.beginPath()
  c.moveTo(x0, y0)
  c.lineTo(x0 + side, y0 - 12)
  c.lineTo(x0 + bw + side, y0 - 12)
  c.lineTo(x0 + bw, y0)
  c.closePath()
  c.fillStyle = shadeHex(base, 0.45)
  c.fill()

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

  c.save()
  c.translate(x0 + bw * 0.5, y0 + 74)
  c.rotate((-12 * Math.PI) / 180)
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
  c.restore()
  c.restore()
}

function drawSnackCandy(c, hex) {
  const base = hex || '#df7a96'
  c.save()
  c.translate(128, 128)
  c.rotate((10 * Math.PI) / 180)

  const stickGrad = c.createLinearGradient(-6, 0, 6, 0)
  stickGrad.addColorStop(0, '#d8cab8')
  stickGrad.addColorStop(0.35, '#fffaf4')
  stickGrad.addColorStop(1, '#c4b49e')
  c.fillStyle = stickGrad
  c.beginPath()
  c.roundRect(-5.5, 30, 11, 84, 5)
  c.fill()

  const cy = -24, r = 61
  c.save()
  c.beginPath()
  c.arc(0, cy, r, 0, Math.PI * 2)
  c.fillStyle = '#fff5ec'
  c.fill()
  c.clip()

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

  const dome = c.createRadialGradient(-18, cy - 22, 6, 0, cy, r + 4)
  dome.addColorStop(0, 'rgba(255,255,255,0.34)')
  dome.addColorStop(0.62, 'rgba(255,255,255,0)')
  dome.addColorStop(1, 'rgba(54,18,30,0.28)')
  c.fillStyle = dome
  c.fillRect(-r, cy - r, r * 2, r * 2)

  c.strokeStyle = 'rgba(255,255,255,0.72)'
  c.lineWidth = 7.5
  c.lineCap = 'round'
  c.beginPath()
  c.arc(0, cy, r - 15, Math.PI * 1.08, Math.PI * 1.48)
  c.stroke()
  c.restore()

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

function drawTeddyBear(c, hex) {
  const fur = hex || '#c89d76'
  c.save()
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
  c.fillStyle = furGrad(128, 166, 54)
  c.beginPath()
  c.ellipse(128, 166, 48, 44, 0, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = mixHex(fur, '#f7e6d6', 0.55)
  c.beginPath()
  c.ellipse(128, 172, 27, 24, 0, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = furGrad(128, 96, 58)
  c.beginPath()
  c.ellipse(128, 96, 56, 48, 0, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = 'rgba(222, 128, 138, 0.28)'
  c.beginPath()
  c.ellipse(90, 109, 11, 7, 0, 0, Math.PI * 2)
  c.ellipse(166, 109, 11, 7, 0, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = mixHex(fur, '#faf0e6', 0.72)
  c.beginPath()
  c.ellipse(128, 110, 22, 16, 0, 0, Math.PI * 2)
  c.fill()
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
  c.fillStyle = '#40261e'
  c.beginPath()
  c.ellipse(128, 104, 7.5, 5.2, 0, 0, Math.PI * 2)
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

  c.save()
  c.translate(128, 140)
  c.fillStyle = '#7d2136'
  c.beginPath()
  c.ellipse(-18, 0, 16, 9, -0.22, 0, Math.PI * 2)
  c.ellipse(18, 0, 16, 9, 0.22, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = '#ba883b'
  c.beginPath()
  c.arc(0, 0, 5.8, 0, Math.PI * 2)
  c.fill()
  c.restore()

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

  c.save()
  c.strokeStyle = goldGrad
  c.lineCap = 'round'
  c.lineWidth = 6
  c.beginPath()
  c.moveTo(cx, cy + r)
  c.lineTo(cx, 244)
  c.stroke()
  c.lineWidth = 5
  c.beginPath()
  c.arc(cx, cy, r, 0, Math.PI * 2)
  c.stroke()
  c.lineWidth = 2.1
  c.beginPath()
  c.arc(cx, cy, r - 8, 0.25, Math.PI * 2 - 0.15)
  c.stroke()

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
        c.restore()
      }
    })
  }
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
    c.rotate((angleDeg * Math.PI) / 180)
    const w = 104, h = 180, x0 = -w / 2, y0 = -h
    c.shadowColor = 'rgba(42, 18, 22, 0.22)'
    c.shadowBlur = 10
    c.shadowOffsetY = 5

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

    c.strokeStyle = 'rgba(255, 250, 240, 0.86)'
    c.lineWidth = 2.6
    c.strokeRect(x0 + 7, y0 + 7, w - 14, h - 14)

    c.fillStyle = accentHex
    c.fillRect(x0 + 7, y0 + 7, w - 14, 24)

    c.fillStyle = 'rgba(255, 250, 242, 0.42)'
    c.beginPath()
    c.arc(0, y0 + 114, 24, 0, Math.PI * 2)
    c.fill()

    if (isFront) {
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = '#fffaf3'
      c.font = '700 12.5px "DM Sans", system-ui, sans-serif'
      c.fillText('ILUSTRASI', 0, y0 + 19.5)

      c.fillStyle = shadeHex(accentHex, 0.82)
      c.font = '700 22px "DM Sans", system-ui, sans-serif'
      c.fillText(label, 0, y0 + 58)

      c.save()
      c.translate(0, y0 + 102)
      c.rotate((-6 * Math.PI) / 180)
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

      c.fillStyle = 'rgba(255, 250, 243, 0.92)'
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

  drawSheet(-23, false)
  drawSheet(23, false)
  drawSheet(0, true)

  const wrapG = c.createLinearGradient(96, 212, 160, 212)
  wrapG.addColorStop(0, '#8d6423')
  wrapG.addColorStop(0.35, '#eed28b')
  wrapG.addColorStop(0.7, '#ba883b')
  wrapG.addColorStop(1, '#7c551c')
  c.fillStyle = wrapG
  c.beginPath()
  c.roundRect(96, 211, 64, 22, 6)
  c.fill()
}

function renderVectorShape(shapeId, hex, denom) {
  const cv = makeCanvas(VECTOR_SIZE, VECTOR_SIZE)
  const c = cv.getContext('2d')
  switch (shapeId) {
    case 'snack_bar': drawSnackBar(c, hex); break
    case 'snack_pouch': drawSnackPouch(c, hex); break
    case 'snack_box': drawSnackBox(c, hex); break
    case 'snack_candy': drawSnackCandy(c, hex); break
    case 'acc_bear': drawTeddyBear(c, hex); break
    case 'acc_topper': drawTopper(c, hex); break
    case 'money_fan': drawMoneyFan(c, denom); break
    default: drawSnackBar(c, hex); break
  }
  return cv
}

// ---------------------------------------------------------------------------
// Public Sprite Loading, Lookup, Preview & AO Disc
// ---------------------------------------------------------------------------
export function initSprites() {
  if (initPromise) return initPromise
  initPromise = (async () => {
    await Promise.all(
      PHOTO_FILES.map(async file => {
        imgs[file] = await loadImageWithRetry(file)
      })
    )

    for (const shape of SHAPES) {
      if (shape.source === 'photo' && shape.spriteFile && imgs[shape.spriteFile]) {
        hitMasks.set(shape.id, buildAlphaMask(imgs[shape.spriteFile]))
      } else {
        const cv = renderVectorShape(shape.id, shape.defaultHex, MONEY_DENOMS[2]?.id || '50k')
        hitMasks.set(shape.id, buildAlphaMask(cv))
        const key = `${shape.id}|${String(shape.defaultHex || '').toLowerCase()}|${shape.id === 'money_fan' ? '50k' : ''}`
        shapeCache.set(key, cv)
      }
    }
  })()
  return initPromise
}

export function getShapeCanvas(shapeId, hex, denom) {
  const shape = getShapeMeta(shapeId)
  const effectiveHex = String(hex || shape?.defaultHex || '#ee9cb2').trim()
  const effectiveDenom = shapeId === 'money_fan' ? (denom || '50k') : ''

  if (shape?.source === 'photo' && shape.spriteFile) {
    const srcImg = imgs[shape.spriteFile]
    if (!srcImg) return null
    // Skip tinting when requested hex is close to the original studio photograph!
    if (!shape.tintable || rgbDist(effectiveHex, shape.defaultHex) < 26) {
      return srcImg
    }
    const key = `${shapeId}|${effectiveHex.toLowerCase()}|`
    const cached = shapeCache.get(key)
    if (cached) return cached
    return shapeCache.set(key, tintRasterFlower(srcImg, effectiveHex, shapeId))
  }

  const key = `${shapeId}|${effectiveHex.toLowerCase()}|${effectiveDenom}`
  const cached = shapeCache.get(key)
  if (cached) return cached
  return shapeCache.set(key, renderVectorShape(shapeId, effectiveHex, effectiveDenom))
}

export function getShapePreviewUrl(shapeId, hex, denom) {
  const shape = getShapeMeta(shapeId)
  const effectiveHex = String(hex || shape?.defaultHex || '#ee9cb2').trim().toLowerCase()
  const effectiveDenom = shapeId === 'money_fan' ? (denom || '50k') : ''
  const key = `${shapeId}|${effectiveHex}|${effectiveDenom}`
  const cached = previewCache.get(key)
  if (cached) return cached

  const src = getShapeCanvas(shapeId, effectiveHex, effectiveDenom)
  if (!src) return ''
  const cv = makeCanvas(PREVIEW_SIZE, PREVIEW_SIZE)
  const c = cv.getContext('2d')
  const sw = src.naturalWidth || src.width || 384
  const sh = src.naturalHeight || src.height || 384
  const scale = Math.min((PREVIEW_SIZE * 0.9) / sw, (PREVIEW_SIZE * 0.9) / sh)
  const dw = sw * scale
  const dh = sh * scale
  c.drawImage(src, (PREVIEW_SIZE - dw) / 2, (PREVIEW_SIZE - dh) / 2, dw, dh)
  return previewCache.set(key, cv.toDataURL('image/png'))
}

export function getAoDisc() {
  if (aoDiscCanvas) return aoDiscCanvas
  const S = 128
  const cv = makeCanvas(S, S)
  const c = cv.getContext('2d')
  const g = c.createRadialGradient(S / 2, S / 2, S * 0.16, S / 2, S / 2, S / 2)
  g.addColorStop(0, 'rgba(24, 16, 18, 0.34)')
  g.addColorStop(0.62, 'rgba(24, 16, 18, 0.18)')
  g.addColorStop(1, 'rgba(24, 16, 18, 0)')
  c.fillStyle = g
  c.fillRect(0, 0, S, S)
  aoDiscCanvas = cv
  return cv
}

// ---------------------------------------------------------------------------
// Paper & Container Shaders (Korean Wrap Photo Split + Bloombox + Gift Box)
// ---------------------------------------------------------------------------
function getTintedBouquetPaper(layerKind, typeIdx, colorIdx) {
  const pt = PAPER_TYPES[clamp(typeIdx | 0, 0, PAPER_TYPES.length - 1)]
  const pc = pt.colors[clamp(colorIdx | 0, 0, pt.colors.length - 1)] || pt.colors[0]
  const file = layerKind === 'back' ? 'wrap_back.webp' : 'wrap_front.webp'
  const srcImg = imgs[file]
  if (!srcImg) return null

  // Pure oatmeal-beige original linen photo renders untouched for peak realism!
  if (pt.mode === 'matte' && !pc.holo && rgbDist(pc.hex, '#e8dbc6') < 18) {
    return srcImg
  }

  const cacheKey = `c:bouquet:${layerKind}:${typeIdx}:${colorIdx}`
  const cached = tintCache.get(cacheKey)
  if (cached) return cached

  const w = srcImg.naturalWidth || CONTAINER_W
  const h = srcImg.naturalHeight || CONTAINER_H
  const cv = makeCanvas(w, h)
  const c = cv.getContext('2d', { willReadFrequently: true })
  c.drawImage(srcImg, 0, 0, w, h)
  const id = c.getImageData(0, 0, w, h)
  const d = id.data
  const [tr, tg, tb] = hexRgb(pc.hex)
  const mode = pt.mode
  const refLum = 0.805 // measured luminance of warm linen wrap_base highlights

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const a = d[i + 3]
      if (a < 4) continue
      const r = d[i], g = d[i + 1], b = d[i + 2]
      const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255
      const rel = clamp(lum / refLum, 0.24, 1.15)

      if (pc.holo) {
        // Soft pearl-iridescent sheen wave across paper folds
        const wave = Math.sin((x + y * 0.8) * 0.018) * 0.5 + 0.5
        const hr = 240 * (1 - wave) + 216 * wave
        const hg = 228 * (1 - wave) + 236 * wave
        const hb = 246 * (1 - wave) + 228 * wave
        const spec = Math.pow(Math.max(0, rel - 0.8), 1.6) * 46
        d[i] = clamp255(hr * rel + spec)
        d[i + 1] = clamp255(hg * rel + spec)
        d[i + 2] = clamp255(hb * rel + spec)
      } else if (mode === 'kraft') {
        const fiber = ((Math.sin(x * 0.9 + y * 0.15) + Math.cos(y * 1.4 - x * 0.2)) * 0.018)
        const s = clamp(rel + fiber, 0.28, 1.12)
        d[i] = clamp255(tr * s)
        d[i + 1] = clamp255(tg * s)
        d[i + 2] = clamp255(tb * s)
      } else if (mode === 'satin') {
        const s = clamp(Math.pow(rel, 0.94), 0.24, 1.12)
        const spec = Math.pow(Math.max(0, rel - 0.72) / 0.42, 2.0) * 62
        d[i] = clamp255(tr * s + spec)
        d[i + 1] = clamp255(tg * s + spec)
        d[i + 2] = clamp255(tb * s + spec)
      } else {
        // Matte or Gold base color preserving exact linen fold shading
        const s = clamp(rel, 0.26, 1.09)
        const hi = Math.max(0, rel - 0.92) * 26
        d[i] = clamp255(tr * s + hi)
        d[i + 1] = clamp255(tg * s + hi)
        d[i + 2] = clamp255(tb * s + hi)
      }
    }
  }
  c.putImageData(id, 0, 0)

  // Subtle gilded rim line along upper lip for List Emas papers
  if (mode === 'gold') {
    c.save()
    c.globalCompositeOperation = 'source-atop'
    c.strokeStyle = makeGoldGradient(c, 30, 0, w - 30, h * 0.5)
    c.lineWidth = 7
    if (layerKind === 'front') {
      c.beginPath()
      c.moveTo(22, 252)
      c.quadraticCurveTo(w * 0.5, 378, w - 22, 252)
      c.stroke()
    } else {
      c.beginPath()
      c.moveTo(22, 200)
      c.lineTo(132, 46)
      c.lineTo(w - 132, 46)
      c.lineTo(w - 22, 200)
      c.stroke()
    }
    c.restore()
  }

  // Upward soft rim shadow on front wrap lip so stems look tucked inside cone
  if (layerKind === 'front') {
    const out = makeCanvas(w, h)
    const oc = out.getContext('2d')
    oc.shadowColor = 'rgba(48, 28, 16, 0.22)'
    oc.shadowBlur = 16
    oc.shadowOffsetY = -5
    oc.drawImage(cv, 0, 0)
    return tintCache.set(cacheKey, out)
  }

  return tintCache.set(cacheKey, cv)
}

function drawTissuePleats(c, cx, baseY, spreadW, peakH) {
  c.save()
  const folds = [
    [-0.9, 0.72, -0.3, '#f4e9da'],
    [-0.6, 0.94, -0.17, '#fbf4ea'],
    [-0.26, 1.0, -0.04, '#fffaf3'],
    [0.08, 0.92, 0.08, '#f5ebdd'],
    [0.42, 0.98, 0.2, '#fff8ef'],
    [0.74, 0.76, 0.32, '#f2e6d5']
  ]
  for (const [pos, hRatio, tilt, fill] of folds) {
    const x = cx + pos * spreadW * 0.5
    const h = peakH * hRatio
    c.save()
    c.translate(x, baseY)
    c.rotate(tilt)
    const g = c.createLinearGradient(0, -h, 0, 10)
    g.addColorStop(0, fill)
    g.addColorStop(0.65, '#f4e7d6')
    g.addColorStop(1, '#dfd0be')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(-40, 10)
    c.quadraticCurveTo(-36, -h * 0.75, -12, -h)
    c.quadraticCurveTo(4, -h + 10, 16, -h * 0.92)
    c.quadraticCurveTo(38, -h * 0.58, 40, 10)
    c.closePath()
    c.fill()
    c.restore()
  }
  c.restore()
}

// Bloombox & Giftbox in exact 560x840 reference space matching CONTAINER_GEOM
function drawBloomboxLayer(layerKind, hex) {
  const cv = makeCanvas(CONTAINER_W, CONTAINER_H)
  const c = cv.getContext('2d')
  const cx = 280, topY = 442, botY = 742, rx = 148, ry = 32

  if (layerKind === 'back') {
    drawTissuePleats(c, cx, topY + 6, 260, 74)
    c.fillStyle = shadeHex(hex, 0.92)
    c.beginPath()
    c.ellipse(cx, topY, rx + 6, ry + 5, 0, Math.PI, Math.PI * 2)
    c.lineTo(cx + rx + 6, topY + 12)
    c.ellipse(cx, topY + 12, rx + 6, ry + 5, 0, 0, Math.PI, true)
    c.closePath()
    c.fill()

    const well = c.createRadialGradient(cx, topY + 4, 24, cx, topY + 8, rx)
    well.addColorStop(0, '#2a151b')
    well.addColorStop(0.7, '#3c1e26')
    well.addColorStop(1, shadeHex(hex, 0.34))
    c.fillStyle = well
    c.beginPath()
    c.ellipse(cx, topY + 4, rx - 2, ry - 1, 0, 0, Math.PI * 2)
    c.fill()

    c.strokeStyle = makeGoldGradient(c, cx - rx, topY, cx + rx, topY)
    c.lineWidth = 3
    c.beginPath()
    c.ellipse(cx, topY, rx + 6, ry + 5, 0, Math.PI, Math.PI * 2)
    c.stroke()
    return cv
  }

  c.save()
  c.beginPath()
  c.moveTo(cx - rx, topY + 10)
  c.lineTo(cx - rx, botY)
  c.ellipse(cx, botY, rx, ry, 0, Math.PI, 0, true)
  c.lineTo(cx + rx, topY + 10)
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

  const lidSh = c.createLinearGradient(0, topY + 40, 0, topY + 66)
  lidSh.addColorStop(0, 'rgba(30, 12, 16, 0.32)')
  lidSh.addColorStop(1, 'rgba(30, 12, 16, 0)')
  c.fillStyle = lidSh
  c.fillRect(cx - rx, topY + 40, rx * 2, 26)

  const gTrim = makeGoldGradient(c, cx - rx, 0, cx + rx, 0)
  c.strokeStyle = gTrim
  c.lineWidth = 4
  c.beginPath()
  c.ellipse(cx, botY - 12, rx + 1, ry, 0, 0, Math.PI)
  c.stroke()
  c.restore()

  const lrx = rx + 6, lry = ry + 5, collarH = 38
  c.beginPath()
  c.moveTo(cx - lrx, topY)
  c.lineTo(cx - lrx, topY + collarH)
  c.ellipse(cx, topY + collarH, lrx, lry, 0, Math.PI, 0, true)
  c.lineTo(cx + lrx, topY)
  c.ellipse(cx, topY, lrx, lry, 0, 0, Math.PI, false)
  c.closePath()
  const rimG = c.createLinearGradient(cx - lrx, 0, cx + lrx, 0)
  rimG.addColorStop(0, shadeHex(hex, 0.66))
  rimG.addColorStop(0.24, shadeHex(hex, 1.04))
  rimG.addColorStop(0.38, shadeHex(hex, 1.24))
  rimG.addColorStop(0.68, shadeHex(hex, 1.0))
  rimG.addColorStop(1, shadeHex(hex, 0.58))
  c.fillStyle = rimG
  c.fill()

  const gCollar = makeGoldGradient(c, cx - lrx, 0, cx + lrx, 0)
  c.strokeStyle = gCollar
  c.lineWidth = 3.2
  c.beginPath()
  c.ellipse(cx, topY, lrx, lry, 0, 0, Math.PI)
  c.stroke()
  c.beginPath()
  c.ellipse(cx, topY + collarH - 4, lrx, lry, 0, 0, Math.PI)
  c.stroke()

  c.save()
  c.translate(cx, 628)
  c.fillStyle = 'rgba(255, 250, 243, 0.16)'
  c.strokeStyle = makeGoldGradient(c, -30, -30, 30, 30)
  c.lineWidth = 2.6
  c.beginPath()
  c.moveTo(0, -30)
  c.lineTo(30, 0)
  c.lineTo(0, 30)
  c.lineTo(-30, 0)
  c.closePath()
  c.fill()
  c.stroke()
  c.fillStyle = '#e7c677'
  for (let i = 0; i < 4; i++) {
    c.save()
    c.rotate((i * Math.PI) / 2)
    c.beginPath()
    c.ellipse(0, -8, 4, 8, 0, 0, Math.PI * 2)
    c.fill()
    c.restore()
  }
  c.restore()
  return cv
}

function drawGiftboxLayer(layerKind, hex) {
  const cv = makeCanvas(CONTAINER_W, CONTAINER_H)
  const c = cv.getContext('2d')
  const x0 = 118, y0 = 466, w = 286, h = 278, dx = 52, dy = -24

  if (layerKind === 'back') {
    c.beginPath()
    c.moveTo(x0, y0)
    c.lineTo(x0 + dx, y0 + dy)
    c.lineTo(x0 + w + dx, y0 + dy)
    c.lineTo(x0 + w, y0)
    c.closePath()
    c.fillStyle = '#331b22'
    c.fill()
    drawTissuePleats(c, x0 + w * 0.5 + dx * 0.35, y0 + 6, 270, 78)
    c.strokeStyle = makeGoldGradient(c, x0 + dx, y0 + dy, x0 + w + dx, y0 + dy)
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(x0, y0)
    c.lineTo(x0 + dx, y0 + dy)
    c.lineTo(x0 + w + dx, y0 + dy)
    c.stroke()
    return cv
  }

  c.beginPath()
  c.moveTo(x0 + w, y0)
  c.lineTo(x0 + w + dx, y0 + dy)
  c.lineTo(x0 + w + dx, y0 + h + dy)
  c.lineTo(x0 + w, y0 + h)
  c.closePath()
  const sideG = c.createLinearGradient(x0 + w, y0, x0 + w + dx, y0 + h)
  sideG.addColorStop(0, shadeHex(hex, 0.72))
  sideG.addColorStop(1, shadeHex(hex, 0.5))
  c.fillStyle = sideG
  c.fill()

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

  c.fillStyle = 'rgba(30,12,18,0.22)'
  c.fillRect(x0, y0 + 44, w, 14)
  c.fillStyle = shadeHex(hex, 1.06)
  c.fillRect(x0 - 4, y0, w + 8, 44)
  const g = makeGoldGradient(c, x0, y0, x0 + w, y0 + h)
  c.strokeStyle = g
  c.lineWidth = 3.5
  c.beginPath()
  c.moveTo(x0, y0 + h - 18)
  c.lineTo(x0 + w, y0 + h - 18)
  c.stroke()
  c.restore()

  c.beginPath()
  c.moveTo(x0 + w, y0)
  c.lineTo(x0 + w + dx + 3, y0 + dy)
  c.lineTo(x0 + w + dx + 3, y0 + dy + 44)
  c.lineTo(x0 + w, y0 + 44)
  c.closePath()
  c.fillStyle = shadeHex(hex, 0.64)
  c.fill()

  const trim = makeGoldGradient(c, x0, y0, x0 + w + dx, y0 + h)
  c.strokeStyle = trim
  c.lineWidth = 3.2
  c.beginPath()
  c.moveTo(x0, y0)
  c.lineTo(x0 + w, y0)
  c.lineTo(x0 + w + dx + 3, y0 + dy)
  c.moveTo(x0, y0 + 44)
  c.lineTo(x0 + w, y0 + 44)
  c.lineTo(x0 + w + dx + 3, y0 + dy + 44)
  c.stroke()
  return cv
}

export function getContainerCanvas(layerKind, containerId, paperType, paperColor) {
  const kind = layerKind === 'back' ? 'back' : 'front'
  const cid = containerId || 'bouquet'
  if (cid === 'bouquet') return getTintedBouquetPaper(kind, paperType, paperColor)

  const pt = PAPER_TYPES[clamp(paperType | 0, 0, PAPER_TYPES.length - 1)]
  const pc = pt.colors[clamp(paperColor | 0, 0, pt.colors.length - 1)] || pt.colors[0]
  const hex = pc.hex || '#f4cad7'
  const key = `c:${cid}:${kind}:${hex.toLowerCase()}`
  const cached = tintCache.get(key)
  if (cached) return cached
  return tintCache.set(key, cid === 'bloombox' ? drawBloomboxLayer(kind, hex) : drawGiftboxLayer(kind, hex))
}

export function getContainerWallShadow(containerId, paperType, paperColor) {
  if (containerId !== 'bouquet') return null
  const key = `ws:${containerId}`
  const cached = shadowCache.get(key)
  if (cached) return cached

  const src = imgs['wrap_back.webp']
  if (!src) return null
  const pad = 84
  const w = (src.naturalWidth || CONTAINER_W) + pad * 2
  const h = (src.naturalHeight || CONTAINER_H) + pad * 2
  const cv = makeCanvas(w, h)
  const c = cv.getContext('2d')
  c.shadowColor = 'rgba(54, 34, 24, 0.25)'
  c.shadowBlur = 42
  c.shadowOffsetX = w + 18
  c.shadowOffsetY = 26
  c.drawImage(src, pad - w, pad)
  return shadowCache.set(key, { canvas: cv, pad })
}

// ---------------------------------------------------------------------------
// Satin Ribbon Bow Photo Shader (3 styles x 3 materials x 8 colors)
// ---------------------------------------------------------------------------
export function getTintedRibbon(styleIdx, matIdx, colorIdx) {
  const sIdx = clamp(styleIdx | 0, 0, TIE_STYLES.length - 1)
  const mIdx = clamp(matIdx | 0, 0, TIE_MATS.length - 1)
  const cIdx = clamp(colorIdx | 0, 0, TIE_COLORS.length - 1)
  const cacheKey = `t:${sIdx}:${mIdx}:${cIdx}`
  const cached = tintCache.get(cacheKey)
  if (cached) return cached

  const srcImg = imgs['ribbon_satin.webp']
  if (!srcImg) return null
  const col = TIE_COLORS[cIdx] || TIE_COLORS[4]
  const mat = TIE_MATS[mIdx]?.id || 'satin'
  const styleId = TIE_STYLES[sIdx]?.id || 'classic'

  const w = srcImg.naturalWidth || 480
  const h = srcImg.naturalHeight || 480
  const baseCv = makeCanvas(w, h)
  const bc = baseCv.getContext('2d', { willReadFrequently: true })
  bc.drawImage(srcImg, 0, 0, w, h)

  // Skip tinting for exact sage-green satin classic
  if (!(mat === 'satin' && rgbDist(col.hex, '#8da484') < 20)) {
    const id = bc.getImageData(0, 0, w, h)
    const d = id.data
    const [tr, tg, tb] = hexRgb(col.hex)
    const refLum = 0.65

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4
        const a = d[i + 3]
        if (a < 4) continue
        const lum = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255
        const rel = clamp(lum / refLum, 0.25, 1.38)

        if (mat === 'gingham') {
          const gx = (x >> 3) & 1
          const gy = (y >> 3) & 1
          const mix = gx && gy ? 1.0 : gx || gy ? 0.48 : 0.06
          const cr = 250 * (1 - mix) + tr * mix
          const cg = 248 * (1 - mix) + tg * mix
          const cb = 246 * (1 - mix) + tb * mix
          const s = clamp(rel * 0.88, 0.36, 1.08)
          d[i] = clamp255(cr * s)
          d[i + 1] = clamp255(cg * s)
          d[i + 2] = clamp255(cb * s)
        } else if (mat === 'organza') {
          const weave = (x + y) & 1 ? 1.04 : 0.96
          const s = clamp(rel * weave, 0.5, 1.2)
          const glow = Math.max(0, rel - 0.95) * 70
          const lr = tr * 0.7 + 255 * 0.3
          const lg = tg * 0.7 + 255 * 0.3
          const lb = tb * 0.7 + 255 * 0.3
          d[i] = clamp255(lr * s + glow)
          d[i + 1] = clamp255(lg * s + glow)
          d[i + 2] = clamp255(lb * s + glow)
          d[i + 3] = Math.round(a * (rel > 1.05 ? 0.86 : 0.72))
        } else {
          const s = clamp(Math.pow(rel, 0.95), 0.28, 1.15)
          const spec = Math.pow(Math.max(0, rel - 0.92) / 0.48, 1.8) * 76
          d[i] = clamp255(tr * s + spec)
          d[i + 1] = clamp255(tg * s + spec)
          d[i + 2] = clamp255(tb * s + spec)
        }
      }
    }
    bc.putImageData(id, 0, 0)
  }

  // Style variations: classic (standard), double (layered extra fuller bow), minimal (compact narrow bow)
  if (styleId === 'double') {
    const out = makeCanvas(w, h)
    const oc = out.getContext('2d')
    oc.save()
    oc.translate(w / 2, 118)
    oc.scale(1.16, 0.92)
    oc.rotate(0.08)
    oc.drawImage(baseCv, -w / 2, -118)
    oc.restore()
    oc.drawImage(baseCv, 0, 0)
    return tintCache.set(cacheKey, out)
  }

  if (styleId === 'minimal') {
    const out = makeCanvas(w, h)
    const oc = out.getContext('2d')
    oc.save()
    oc.translate(w / 2, 118)
    oc.scale(0.84, 0.82)
    oc.drawImage(baseCv, -w / 2, -118)
    oc.restore()
    return tintCache.set(cacheKey, out)
  }

  return tintCache.set(cacheKey, baseCv)
}

export function hitTestAlpha(shapeId, u, v) {
  if (u < 0 || u >= 1 || v < 0 || v >= 1) return false
  const mask = hitMasks.get(shapeId)
  if (!mask) return Math.hypot(u - 0.5, v - 0.5) <= 0.42
  const x = Math.min(HIT_SIZE - 1, Math.floor(u * HIT_SIZE))
  const y = Math.min(HIT_SIZE - 1, Math.floor(v * HIT_SIZE))
  return mask[y * HIT_SIZE + x] > 38
}

// ---------------------------------------------------------------------------
// Miniature Greeting Card on Gilded Wire Pick (drawn in world space)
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
  while (out.length > 0 && c.measureText(out + '…').width > maxW) out = out.slice(0, -1).trimEnd()
  return out + '…'
}

export function drawMiniGreetingCard(ctx, text, cx = 132, cy = -112) {
  const clean = String(text || '').trim()
  if (!clean) return

  const cw = 112, ch = 76
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate((7 * Math.PI) / 180)

  ctx.save()
  ctx.strokeStyle = makeGoldGradient(ctx, -12, 34, -2, 118)
  ctx.lineWidth = 3.2
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, ch / 2 - 2)
  ctx.quadraticCurveTo(-8, ch / 2 + 34, -18, ch / 2 + 86)
  ctx.stroke()
  ctx.restore()

  ctx.save()
  ctx.shadowColor = 'rgba(46, 18, 28, 0.24)'
  ctx.shadowBlur = 12
  ctx.shadowOffsetY = 6
  const bg = ctx.createLinearGradient(0, -ch / 2, 0, ch / 2)
  bg.addColorStop(0, '#fffdf9')
  bg.addColorStop(1, '#f4e8d6')
  ctx.fillStyle = bg
  ctx.beginPath()
  ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 6)
  ctx.fill()
  ctx.restore()

  ctx.strokeStyle = 'rgba(186, 136, 59, 0.72)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.roundRect(-cw / 2 + 5, -ch / 2 + 5, cw - 10, ch - 10, 4)
  ctx.stroke()

  ctx.fillStyle = '#9e2e49'
  ctx.beginPath()
  ctx.arc(0, -ch / 2 + 12, 3.2, 0, Math.PI * 2)
  ctx.fill()

  ctx.font = 'italic 12.5px "Cormorant Garamond", "Fraunces", Georgia, serif'
  ctx.fillStyle = '#471c23'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const lines = wrapMiniText(ctx, clean, cw - 20, 3)
  const step = 14.5
  const startY = 5 - ((lines.length - 1) * step) / 2
  lines.forEach((ln, idx) => ctx.fillText(ln, 0, startY + idx * step))
  ctx.restore()
}
