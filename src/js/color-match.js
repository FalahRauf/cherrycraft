import { PAPER_TYPES, TIE_COLORS, ITEM_PALETTES } from '../data/studio-catalog.js'

const SAMPLE_SIZE = 64
const PREVIEW_MAX = 160
const K_CLUSTERS = 5
const K_ITERATIONS = 10

const ID_COLORS = [
  { name: 'Marun', hex: '#7a1f31' },
  { name: 'Merah Mawar', hex: '#b82942' },
  { name: 'Merah Bata', hex: '#a64438' },
  { name: 'Terakota', hex: '#c76e52' },
  { name: 'Pink Blush', hex: '#f2c1d1' },
  { name: 'Dusty Rose', hex: '#cf8ea1' },
  { name: 'Rose Gold', hex: '#d9979e' },
  { name: 'Krem Hangat', hex: '#efe1c4' },
  { name: 'Champagne', hex: '#dfc396' },
  { name: 'Putih Salju', hex: '#f7f6f2' },
  { name: 'Karamel', hex: '#c99c6b' },
  { name: 'Cokelat Kraft', hex: '#946842' },
  { name: 'Kuning Mentega', hex: '#e6cb45' },
  { name: 'Emas', hex: '#ba883b' },
  { name: 'Hijau Sage', hex: '#8ea88d' },
  { name: 'Hijau Zaitun', hex: '#63754a' },
  { name: 'Hijau Zamrud', hex: '#2f6d52' },
  { name: 'Biru Es', hex: '#9dc6e0' },
  { name: 'Biru Muda', hex: '#7eb2d9' },
  { name: 'Biru Navy', hex: '#2a3c5c' },
  { name: 'Lilac Lembut', hex: '#dfd0ee' },
  { name: 'Lavender', hex: '#b498cf' },
  { name: 'Ungu Plum', hex: '#5f375c' },
  { name: 'Abu Lembut', hex: '#9b9699' },
  { name: 'Hitam Elegan', hex: '#2f2a2d' }
]

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

function hexToRgb(hex) {
  let clean = String(hex || '#d699ab').trim().replace(/^#/, '')
  if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
  if (!/^[0-9a-f]{6}$/i.test(clean)) clean = 'd699ab'
  const n = parseInt(clean, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbToHex(r, g, b) {
  const h = v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')
  return `#${h(r)}${h(g)}${h(b)}`
}

function rgbToHsl(r, g, b) {
  const rn = r / 255, gn = g / 255, bn = b / 255
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0)
  else if (max === gn) h = (bn - rn) / d + 2
  else h = (rn - gn) / d + 4
  return [h * 60, s, l]
}

// Perceptual redmean color distance (fast, zero external deps, matches human vision well)
function colorDist(a, b) {
  const rMean = (a[0] + b[0]) * 0.5
  const dr = a[0] - b[0]
  const dg = a[1] - b[1]
  const db = a[2] - b[2]
  const wr = 2 + rMean / 256
  const wg = 4
  const wb = 2 + (255 - rMean) / 256
  return Math.sqrt(wr * dr * dr + wg * dg * dg + wb * db * db)
}

function hueDelta(h1, h2) {
  const d = Math.abs(h1 - h2) % 360
  return d > 180 ? 360 - d : d
}

function closestColorName(rgb) {
  let best = ID_COLORS[0]
  let bestD = Infinity
  for (const entry of ID_COLORS) {
    const d = colorDist(rgb, hexToRgb(entry.hex))
    if (d < bestD) {
      bestD = d
      best = entry
    }
  }
  return best.name
}

function deterministicKMeans(samples, k = K_CLUSTERS, iterations = K_ITERATIONS) {
  if (!samples.length) return []
  const actualK = Math.min(k, samples.length)
  // Sort deterministically by perceived luminance so seed spacing spans dark->mid->light
  const sorted = samples.slice().sort((a, b) => {
    const la = a[0] * 0.299 + a[1] * 0.587 + a[2] * 0.114
    const lb = b[0] * 0.299 + b[1] * 0.587 + b[2] * 0.114
    return la !== lb ? la - lb : a[0] - b[0]
  })

  const centroids = []
  for (let i = 0; i < actualK; i++) {
    const idx = Math.floor(((i + 0.5) * sorted.length) / actualK)
    centroids.push(sorted[idx].slice())
  }

  const counts = new Int32Array(actualK)
  const sumR = new Float64Array(actualK)
  const sumG = new Float64Array(actualK)
  const sumB = new Float64Array(actualK)

  for (let iter = 0; iter < iterations; iter++) {
    counts.fill(0)
    sumR.fill(0)
    sumG.fill(0)
    sumB.fill(0)

    for (let s = 0; s < sorted.length; s++) {
      const px = sorted[s]
      let bestIdx = 0
      let bestD = Infinity
      for (let c = 0; c < actualK; c++) {
        const d = colorDist(px, centroids[c])
        if (d < bestD) {
          bestD = d
          bestIdx = c
        }
      }
      counts[bestIdx]++
      sumR[bestIdx] += px[0]
      sumG[bestIdx] += px[1]
      sumB[bestIdx] += px[2]
    }

    for (let c = 0; c < actualK; c++) {
      if (counts[c] > 0) {
        centroids[c][0] = sumR[c] / counts[c]
        centroids[c][1] = sumG[c] / counts[c]
        centroids[c][2] = sumB[c] / counts[c]
      }
    }
  }

  const clusters = []
  for (let c = 0; c < actualK; c++) {
    if (counts[c] > 0) {
      clusters.push({ rgb: centroids[c], count: counts[c] })
    }
  }
  clusters.sort((a, b) => b.count - a.count)
  return clusters
}

function pickBestPaper(targetFn) {
  let best = { paperType: 0, paperColor: 0, score: Infinity }
  PAPER_TYPES.forEach((pt, ti) => {
    pt.colors.forEach((pc, ci) => {
      if (pc.holo) return
      const rgb = hexToRgb(pc.hex)
      const hsl = rgbToHsl(rgb[0], rgb[1], rgb[2])
      const score = targetFn(rgb, hsl, pt, pc)
      if (score < best.score) {
        best = { paperType: ti, paperColor: ci, score }
      }
    })
  })
  return best
}

function pickBestTie(targetFn) {
  let best = { tieColor: 0, score: Infinity }
  TIE_COLORS.forEach((tc, idx) => {
    const rgb = hexToRgb(tc.hex)
    const hsl = rgbToHsl(rgb[0], rgb[1], rgb[2])
    const score = targetFn(rgb, hsl, tc)
    if (score < best.score) {
      best = { tieColor: idx, score }
    }
  })
  return best
}

function pickBestFlower(targetFn) {
  const palette = ITEM_PALETTES?.bunga || [{ name: 'Blush', hex: '#f2c1d1' }]
  let best = { hex: palette[0].hex, score: Infinity }
  for (const item of palette) {
    const rgb = hexToRgb(item.hex)
    const hsl = rgbToHsl(rgb[0], rgb[1], rgb[2])
    const score = targetFn(rgb, hsl, item)
    if (score < best.score) {
      best = { hex: item.hex, score }
    }
  }
  return best
}

function buildHarmony(dominantRgb, dominantName) {
  const [dh, ds, dl] = rgbToHsl(dominantRgb[0], dominantRgb[1], dominantRgb[2])

  if (ds < 0.14) {
    // Neutral / monochrome outfit (black kebaya, white gown, silver/grey suit)
    const isDark = dl < 0.42
    const paper = pickBestPaper((rgb, [, ps, pl], pt) => {
      if (isDark) {
        // Pair sleek cream/gold-trimmed light wrapper to frame dark attire gracefully
        const lightGoal = Math.abs(pl - 0.93) * 160
        const satPen = ps * 80
        const goldBonus = pt?.mode === 'gold' ? -8 : 0
        return lightGoal + satPen + goldBonus + (rgb[0] < rgb[2] ? 15 : 0)
      }
      // Pair warm champagne/kraft/dusty neutral against light ivory/white outfits
      const midGoal = Math.abs(pl - 0.72) * 120
      const satPen = Math.abs(ps - 0.25) * 80
      return midGoal + satPen
    })
    const tie = pickBestTie((rgb, [th, ts, tl]) => {
      if (isDark) {
        // Classic wine maroon or champagne gold accent
        const warmGold = Math.min(hueDelta(th, 38) * 1.4, hueDelta(th, 350) * 1.3)
        return warmGold + (1 - ts) * 35 + Math.abs(tl - 0.56) * 50
      }
      return Math.min(hueDelta(th, 38), hueDelta(th, 345)) * 1.3 + Math.abs(tl - 0.48) * 45
    })
    const flower = pickBestFlower((rgb, [, fs, fl]) => {
      // Soft luminous ivory/blush/champagne focal flower
      return Math.abs(fl - (isDark ? 0.78 : 0.62)) * 110 + Math.abs(fs - 0.36) * 60
    })
    return {
      paperType: paper.paperType,
      paperColor: paper.paperColor,
      tieStyle: 1,
      tieMat: 0,
      tieColor: tie.tieColor,
      flowerHex: flower.hex,
      strategyLabel: 'Monokrom Elegan',
      reason: `Busana bernuansa ${dominantName.toLowerCase()} paling anggun dibingkai kertas lembut dan pita aksen hangat.`
    }
  }

  if (ds < 0.45) {
    // Soft / pastel outfit: analogous tonal harmony
    const paper = pickBestPaper((rgb, [ph, ps, pl]) => {
      const dist = colorDist(rgb, dominantRgb)
      const lightBonus = pl > 0.72 ? -18 : 0
      const neutralBridge = ps < 0.16 ? 25 : 0
      return dist * 0.85 + hueDelta(ph, dh) * 0.55 + lightBonus + neutralBridge
    })
    const tie = pickBestTie((rgb, [th, ts]) => {
      return hueDelta(th, dh) * 1.45 + Math.abs(ts - ds) * 55 + colorDist(rgb, dominantRgb) * 0.4
    })
    const flower = pickBestFlower((rgb, [fh, , fl]) => {
      return hueDelta(fh, dh) * 1.2 + Math.abs(fl - Math.max(0.55, dl)) * 85
    })
    return {
      paperType: paper.paperType,
      paperColor: paper.paperColor,
      tieStyle: 1,
      tieMat: 0,
      tieColor: tie.tieColor,
      flowerHex: flower.hex,
      strategyLabel: 'Harmoni Senada',
      reason: `Palet kertas, pita, dan bunga diselaraskan tonal dengan nuansa ${dominantName.toLowerCase()} agar tampak serasi.`
    }
  }

  // Rich / bold outfit: soft neutral wrapper + echoing ribbon + balanced focal bloom
  const paper = pickBestPaper((rgb, [, ps, pl]) => {
    const quietNeutral = ps * 140
    const lightPref = Math.abs(pl - (dl < 0.42 ? 0.88 : 0.68)) * 120
    const warmEdge = rgb[0] >= rgb[2] - 8 ? 0 : 16
    return quietNeutral + lightPref + warmEdge
  })
  const tie = pickBestTie((rgb, [th, ts]) => {
    // Echo the outfit's hue cleanly on the ribbon for cohesive framing
    return hueDelta(th, dh) * 1.8 + colorDist(rgb, dominantRgb) * 0.35 + (ts < 0.12 ? 70 : 0)
  })
  const compHue = (dh + 25) % 360
  const flower = pickBestFlower((rgb, [fh, fs, fl]) => {
    // Soft harmonious tint slightly lighter than bold outfit so bouquet pops without clashing
    return hueDelta(fh, compHue) * 0.65 + Math.abs(fl - 0.72) * 110 + Math.abs(fs - 0.45) * 60
  })
  return {
    paperType: paper.paperType,
    paperColor: paper.paperColor,
    tieStyle: 1,
    tieMat: 0,
    tieColor: tie.tieColor,
    flowerHex: flower.hex,
    strategyLabel: 'Kontras Lembut',
    reason: `Warna ${dominantName.toLowerCase()} yang tegas diseimbangkan kertas netral lembut dengan pita pengikat senada.`
  }
}

async function decodeImageFromUrl(url) {
  const img = new Image()
  img.src = url
  try {
    await img.decode()
    return img
  } catch {
    return new Promise((resolve, reject) => {
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('Gambar tidak dapat dibaca. Pastikan file berupa JPG, PNG, atau WebP.'))
    })
  }
}

export async function analyzeOutfitImage(file) {
  if (!file || typeof file !== 'object') {
    throw new Error('Mohon pilih foto outfit terlebih dahulu.')
  }
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('Format file belum didukung. Gunakan foto JPG, PNG, atau WebP.')
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await decodeImageFromUrl(objectUrl)
    const iw = img.naturalWidth || img.width
    const ih = img.naturalHeight || img.height
    if (!iw || !ih) {
      throw new Error('Dimensi gambar tidak valid. Coba unggah foto lain.')
    }

    // Generate compact preview dataURL (max 160px)
    const pScale = Math.min(1, PREVIEW_MAX / Math.max(iw, ih))
    const pw = Math.max(1, Math.round(iw * pScale))
    const ph = Math.max(1, Math.round(ih * pScale))
    const pCanvas = document.createElement('canvas')
    pCanvas.width = pw
    pCanvas.height = ph
    const pCtx = pCanvas.getContext('2d')
    pCtx.drawImage(img, 0, 0, pw, ph)
    const previewUrl = pCanvas.toDataURL('image/jpeg', 0.84)

    // Sample pixels onto 64x64 offscreen canvas
    const sCanvas = document.createElement('canvas')
    sCanvas.width = SAMPLE_SIZE
    sCanvas.height = SAMPLE_SIZE
    const sCtx = sCanvas.getContext('2d', { willReadFrequently: true })
    sCtx.drawImage(img, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE)
    const data = sCtx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data

    const opaque = []
    const filtered = []
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3]
      if (a < 180) continue
      const r = data[i], g = data[i + 1], b = data[i + 2]
      const px = [r, g, b]
      opaque.push(px)
      const isBlownWhite = r > 242 && g > 242 && b > 242
      const isPitchBlack = r < 18 && g < 18 && b < 18
      if (!isBlownWhite && !isPitchBlack) {
        filtered.push(px)
      }
    }

    if (!opaque.length) {
      throw new Error('Foto tampak kosong atau transparan. Coba unggah foto yang lebih jelas.')
    }

    const useFallback = filtered.length < opaque.length * 0.15
    const samples = useFallback ? opaque : filtered
    const clusters = deterministicKMeans(samples, K_CLUSTERS, K_ITERATIONS)
    if (!clusters.length) {
      throw new Error('Warna dominan belum berhasil dibaca dari foto ini.')
    }

    // Extract top 3–4 distinct hex colors
    const distinct = []
    for (const cl of clusters) {
      if (distinct.every(existing => colorDist(existing.rgb, cl.rgb) >= 22)) {
        distinct.push(cl)
      }
      if (distinct.length >= 4) break
    }
    const extractedHexes = distinct.map(cl => rgbToHex(cl.rgb[0], cl.rgb[1], cl.rgb[2]))

    // Prefer strongest non-neutral accent if available; otherwise highest-weight cluster
    const accent = distinct.find(cl => {
      const [, s, l] = rgbToHsl(cl.rgb[0], cl.rgb[1], cl.rgb[2])
      return s >= 0.16 && l >= 0.12 && l <= 0.88
    }) || distinct[0]

    const dominantHex = rgbToHex(accent.rgb[0], accent.rgb[1], accent.rgb[2])
    const dominantName = closestColorName(accent.rgb)
    const harmony = buildHarmony(accent.rgb, dominantName)

    return {
      previewUrl,
      extractedHexes,
      dominantHex,
      dominantName,
      ...harmony
    }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
