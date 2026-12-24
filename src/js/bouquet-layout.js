// Original automatic botanical arrangement solver for SunnyRose Studio Buket.
// Uses golden-angle phyllotaxis, greedy color dispersion, circle-packing repulsion,
// auto-greenery framing, and deterministic seeded shuffling.

import { CONTAINER_GEOM, getShapeById } from '../data/studio-catalog.js'

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
const DOME_ASPECT = 0.84
const PACK_ITERATIONS = 60
const PACK_OVERLAP_RATIO = 0.78
const MIN_DOME_RADIUS = 162
const PX_PER_CM = 15.5

export function createRng(seed = 1) {
  let a = (Number(seed) | 0) ^ 0x6d2b79f5
  return {
    next() {
      a = (a + 0x6d2b79f5) | 0
      let t = Math.imul(a ^ (a >>> 15), 1 | a)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    },
    range(lo, hi) {
      return lo + (hi - lo) * this.next()
    }
  }
}

function parseHexRgb(hex) {
  let clean = String(hex || '#d699ab').trim().replace(/^#/, '')
  if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
  if (!/^[0-9a-f]{6}$/i.test(clean)) return [214, 153, 171]
  const n = parseInt(clean, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function colorsTooClose(hexA, hexB) {
  if (!hexA || !hexB) return false
  const [r1, g1, b1] = parseHexRgb(hexA)
  const [r2, g2, b2] = parseHexRgb(hexB)
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2) < 65
}

function itemRadius(item) {
  const shape = getShapeById(item.shapeId)
  const cm = shape?.bloomCm || 10.5
  return (cm * PX_PER_CM) / 2
}

// Greedy color-dispersion swap against spiral neighbors so identical hues do not clump
function disperseColors(entries, rng) {
  const arr = [...entries]
  const n = arr.length
  if (n < 3) return arr

  const neighbors = idx =>
    [idx - 1, idx + 1, idx - 5, idx + 5, idx - 8, idx + 8].filter(j => j >= 0 && j < n)

  const clashCount = idx => {
    const col = arr[idx].colorHex
    return neighbors(idx).filter(j => colorsTooClose(col, arr[j].colorHex)).length
  }

  for (let step = 0; step < n * 6; step++) {
    const a = Math.floor(rng.next() * n)
    const b = Math.floor(rng.next() * n)
    if (a === b) continue
    if (Math.abs(arr[a].radius - arr[b].radius) > 22) continue
    const before = clashCount(a) + clashCount(b)
    if (before === 0) continue
    const tmp = arr[a]
    arr[a] = arr[b]
    arr[b] = tmp
    const after = clashCount(a) + clashCount(b)
    if (after > before) {
      arr[b] = arr[a]
      arr[a] = tmp
    }
  }
  return arr
}

function packPhyllotaxis(items, baseAngle, rng) {
  if (!items.length) return []

  const weighted = items
    .map(item => ({
      item,
      colorHex: item.colorHex || getShapeById(item.shapeId)?.defaultHex || '#eb8eb1',
      radius: itemRadius(item),
      sortWeight: itemRadius(item) * rng.range(0.82, 1.18)
    }))
    .sort((a, b) => b.sortWeight - a.sortWeight)

  const ordered = disperseColors(weighted, rng)
  const areaSum = ordered.reduce((acc, e) => acc + e.radius * e.radius, 0)
  const initSpread = Math.max(40, Math.sqrt(areaSum) * 0.84)

  const nodes = ordered.map((entry, idx) => {
    const radial = Math.sqrt((idx + 0.5) / ordered.length)
    const theta = idx * GOLDEN_ANGLE + baseAngle
    return {
      ...entry,
      x: Math.cos(theta) * initSpread * radial,
      y: Math.sin(theta) * initSpread * radial * DOME_ASPECT
    }
  })

  // 60 iterations of circle-packing soft repulsion + gentle cohesion
  for (let iter = 0; iter < PACK_ITERATIONS; iter++) {
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i]
        const b = nodes[j]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const dist = Math.hypot(dx, dy) || 0.001
        const target = (a.radius + b.radius) * PACK_OVERLAP_RATIO
        const overlap = target - dist
        if (overlap <= 0) continue
        const push = overlap / dist / 2
        a.x -= dx * push
        a.y -= dy * push
        b.x += dx * push
        b.y += dy * push
      }
    }
    for (const node of nodes) {
      node.x *= 0.985
      node.y *= 0.985
    }
  }

  const meanX = nodes.reduce((s, n) => s + n.x, 0) / nodes.length
  const meanY = nodes.reduce((s, n) => s + n.y, 0) / nodes.length
  return nodes.map(n => ({ ...n, x: n.x - meanX, y: n.y - meanY }))
}

export function getContainerScale(containerGeom, domeRadius) {
  if (!containerGeom) return 1
  if (containerGeom.openingPerDomeRadius) {
    const openW = Math.max(120, containerGeom.openingRight - containerGeom.openingLeft)
    const raw = (containerGeom.openingPerDomeRadius * domeRadius) / openW
    return Math.min(1.18, Math.max(0.56, raw))
  }
  const bodyW = Math.max(180, containerGeom.right - containerGeom.left)
  return Math.min(1.06, Math.max(0.68, (domeRadius * 2.15) / bodyW))
}

export function getContainerRimOffset(containerGeom, containerScale) {
  if (!containerGeom) return 180
  return (containerGeom.binding[1] - containerGeom.rimLowest) * containerScale
}

function makePlacement(item, role, x, y, scale, rotation, z, flip = false, extra = {}) {
  const shape = getShapeById(item.shapeId)
  const isLeaf = shape?.cat === 'daun' || Boolean(shape?.id?.startsWith('leaf_'))
  const baseDy = isLeaf ? 225 * scale : 112 * scale
  return {
    uid: item.uid,
    shapeId: item.shapeId,
    cat: shape?.cat || 'bunga',
    stem: shape?.stem || 'green',
    role,
    colorHex: item.colorHex || shape?.defaultHex || '#eb8eb1',
    denomId: item.denomId || null,
    x,
    y,
    scale,
    rotation,
    z,
    flip,
    isLeaf,
    baseX: x - Math.sin(rotation) * baseDy,
    baseY: y + Math.cos(rotation) * baseDy,
    ...extra
  }
}

export function buildArrangement({
  items = [],
  containerId = 'bouquet',
  autoGreenery = true,
  seed = 1
} = {}) {
  const geom = CONTAINER_GEOM[containerId] || CONTAINER_GEOM.bouquet
  const rng = createRng(seed)
  const baseAngle = rng.range(0, Math.PI * 2)

  const mainItems = []
  const fillerItems = []
  const userGreenery = []
  const frontAcc = []

  let hasFlora = false
  for (const it of items) {
    const shape = getShapeById(it.shapeId)
    if (!shape) continue
    if (shape.stem === 'green') hasFlora = true
    if (shape.role === 'front_acc') frontAcc.push(it)
    else if (shape.role === 'filler') fillerItems.push(it)
    else if (shape.role === 'greenery') userGreenery.push(it)
    else mainItems.push(it)
  }

  const packedMain = packPhyllotaxis(mainItems, baseAngle, rng)
  const extents = packedMain.map(n => Math.hypot(n.x, n.y / DOME_ASPECT) + n.radius * 0.42)
  const domeRadius = Math.max(
    MIN_DOME_RADIUS,
    ...extents,
    Math.sqrt(fillerItems.length * 640),
    Math.sqrt(frontAcc.length * 800) + 120,
    mainItems.length === 0 ? 150 : 0
  )

  const containerScale = getContainerScale(geom, domeRadius)
  const rimOffset = getContainerRimOffset(geom, containerScale)
  const domeLowest = packedMain.length
    ? Math.max(...packedMain.map(n => n.y + n.radius * 0.68))
    : domeRadius * 0.42

  // Lift dome cleanly above the front lip so wraps cradle flowers snugly
  const seatFactor = containerId === 'bouquet' ? 0.86 : 0.72
  const domeCy = -rimOffset - domeLowest * seatFactor + (containerId === 'bouquet' ? 28 : 14)

  const placements = []
  const userCount = items.length

  // Automatic backing foliage & arching perimeter greenery (synthetic negative UIDs)
  if (autoGreenery && userCount >= 2) {
    const leafPool = hasFlora
      ? ['leaf_fern', 'leaf_eucalyptus']
      : ['leaf_eucalyptus', 'leaf_fern']

    const backingCount = hasFlora
      ? Math.min(16, Math.ceil(userCount * 0.95))
      : Math.min(8, Math.ceil(userCount * 0.5))

    for (let i = 0; i < backingCount; i++) {
      const shapeId = leafPool[(i * 3 + seed) % leafPool.length]
      const radial = Math.sqrt((i + 0.45) / backingCount) * 0.88
      const theta = i * GOLDEN_ANGLE + baseAngle
      const x = Math.cos(theta) * domeRadius * radial * 1.02
      const y = domeCy + Math.sin(theta) * domeRadius * radial * DOME_ASPECT - domeRadius * 0.14
      const scale = Math.min(0.92, (domeRadius * (hasFlora ? 0.96 : 0.78)) / 360) * rng.range(0.86, 1.08)
      const rot = Math.atan2(x, Math.max(40, -y)) * 0.82 + rng.range(-0.14, 0.14)
      placements.push(
        makePlacement(
          { uid: -200 - i, shapeId, colorHex: getShapeById(shapeId).defaultHex },
          'backing',
          x,
          y,
          scale,
          rot,
          12 + rng.range(0, 12),
          rng.next() < 0.5
        )
      )
    }

    const periCount = hasFlora
      ? Math.min(6, Math.max(2, Math.round(userCount * 0.25)))
      : Math.min(3, Math.max(1, Math.round(userCount * 0.18)))

    for (let i = 0; i < periCount; i++) {
      const shapeId = leafPool[(i * 5 + seed + 1) % leafPool.length]
      const arc = (periCount === 1 ? 0 : i / (periCount - 1) - 0.5) * Math.PI * 1.16 + rng.range(-0.08, 0.08)
      const reach = domeRadius * rng.range(0.96, 1.12)
      const x = Math.sin(arc) * reach * 1.06
      const y = domeCy - Math.cos(arc) * reach * 0.92
      const scale = Math.min(0.94, (domeRadius * 0.92) / 360) * rng.range(0.88, 1.1)
      const rot = Math.atan2(x, Math.max(40, -y)) * 1.18 + rng.range(-0.1, 0.1)
      placements.push(
        makePlacement(
          { uid: -1 - i, shapeId, colorHex: getShapeById(shapeId).defaultHex },
          'greenery',
          x,
          y,
          scale,
          rot,
          48 + rng.range(0, 18),
          x < 0
        )
      )
    }
  }

  // User-picked greenery sprigs fanning gracefully around perimeter
  userGreenery.forEach((it, idx) => {
    const arc = (userGreenery.length === 1 ? 0 : idx / (userGreenery.length - 1) - 0.5) * Math.PI * 1.12 + rng.range(-0.08, 0.08)
    const reach = domeRadius * rng.range(0.94, 1.08)
    const x = Math.sin(arc) * reach * 1.04
    const y = domeCy - Math.cos(arc) * reach * 0.92
    const scale = Math.min(1.02, (domeRadius * 0.98) / 350) * rng.range(0.9, 1.08)
    const rot = Math.atan2(x, Math.max(40, -y)) * 1.15 + rng.range(-0.09, 0.09)
    placements.push(
      makePlacement(it, 'greenery', x, y, scale, rot, 68 + rng.range(0, 18), x < 0)
    )
  })

  // Filler sprites (e.g. Baby's Breath) on an offset golden spiral
  fillerItems.forEach((it, idx) => {
    const radial = Math.sqrt((idx + 0.65) / (fillerItems.length + 0.45)) * (mainItems.length ? 1.04 : 0.72)
    const theta = idx * GOLDEN_ANGLE + baseAngle + Math.PI
    const x = Math.cos(theta) * domeRadius * radial * 1.02
    const y = domeCy + Math.sin(theta) * domeRadius * radial * 0.9 - domeRadius * 0.08
    const scale = Math.min(0.96, (domeRadius * (mainItems.length ? 0.88 : 1.08)) / 360) * rng.range(0.88, 1.08)
    const rot = Math.atan2(x, Math.max(40, -y)) * 0.9 + rng.range(-0.14, 0.14)
    placements.push(
      makePlacement(it, 'filler', x, y, scale, rot, 125 + rng.range(0, 25), rng.next() < 0.5)
    )
  })

  // Focal & secondary blooms, snacks, and money fans
  for (const node of packedMain) {
    const shape = getShapeById(node.item.shapeId)
    const baseSize = shape?.source === 'photo' ? 320 : 210
    const scale = ((node.radius * 2) / baseSize) * rng.range(0.94, 1.06)
    const x = node.x
    const y = domeCy + node.y
    const depthScore = 1 - Math.min(1, Math.hypot(node.x, node.y) / domeRadius)
    const sizeScore = 1 - Math.min(1, node.radius / 150)
    const z = 200 + depthScore * 60 + sizeScore * 50 + rng.range(0, 5)
    const tiltFactor = shape?.cat === 'snack' || shape?.cat === 'uang' ? 0.42 : 0.58
    const rot = Math.atan2(x, Math.max(80, -y)) * tiltFactor + rng.range(-0.12, 0.12)
    placements.push(
      makePlacement(
        node.item,
        shape?.role || 'focal',
        x,
        y,
        scale,
        rot,
        z,
        shape?.cat === 'bunga' ? rng.next() < 0.5 : false
      )
    )
  }

  // Front accessories (Teddy Bear, Gold Topper) seated clearly in front/accent zone
  frontAcc.forEach((it, idx) => {
    const shape = getShapeById(it.shapeId)
    const isTopper = shape?.id === 'acc_topper'
    const spreadX = frontAcc.length === 1 ? (isTopper ? domeRadius * 0.24 : 0) : ((idx / (frontAcc.length - 1)) - 0.5) * domeRadius * 0.9
    const x = spreadX + rng.range(-12, 12)
    const y = isTopper
      ? domeCy - domeRadius * rng.range(0.45, 0.72)
      : domeCy + domeRadius * rng.range(0.18, 0.42)
    const targetDiam = (shape?.bloomCm || 12) * PX_PER_CM
    const scale = (targetDiam / 215) * rng.range(0.96, 1.05)
    const rot = Math.atan2(x, Math.max(90, -y)) * 0.32 + rng.range(-0.08, 0.08)
    placements.push(
      makePlacement(it, 'front_acc', x, y, scale, rot, (isTopper ? 278 : 288) + idx * 2, false)
    )
  })

  placements.sort((a, b) => a.z - b.z)

  return {
    placements,
    geometry: { cx: 0, cy: domeCy, radius: domeRadius },
    containerId,
    containerScale,
    rimOffset,
    fill: Math.min(1, userCount / 24)
  }
}
