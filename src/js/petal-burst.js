// Zero-WebGL Canvas 2D floral petal burst & botanical halo ring effect
// for bouquet swap transitions in #showcase-tour.

const TAU = Math.PI * 2
const rand = (min, max) => min + Math.random() * (max - min)

function hexToRgb(hex) {
  const clean = String(hex || '#f0b6c4').trim().replace(/^#/, '')
  const full = clean.length === 3
    ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
    : clean
  if (!/^[0-9a-f]{6}$/i.test(full)) return [240, 182, 196]
  const n = parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgba([r, g, b], a) {
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`
}

function drawPetal(ctx, p, alpha) {
  const s = p.size
  const [r, g, b] = p.rgb
  const grad = ctx.createRadialGradient(-s * 0.14, -s * 0.25, s * 0.08, 0, 0, s * 1.15)
  grad.addColorStop(0, rgba([Math.min(255, r + 38), Math.min(255, g + 34), Math.min(255, b + 32)], alpha * 0.96))
  grad.addColorStop(0.58, rgba(p.rgb, alpha * 0.92))
  grad.addColorStop(1, rgba([Math.max(0, r - 28), Math.max(0, g - 28), Math.max(0, b - 24)], alpha * 0.55))

  ctx.beginPath()
  ctx.moveTo(0, s * 0.95)
  ctx.bezierCurveTo(s * 0.86, s * 0.42, s * 0.78, -s * 0.65, 0, -s)
  ctx.bezierCurveTo(-s * 0.78, -s * 0.65, -s * 0.86, s * 0.42, 0, s * 0.95)
  ctx.closePath()
  ctx.fillStyle = grad
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(0, s * 0.65)
  ctx.quadraticCurveTo(s * 0.08, -s * 0.1, 0, -s * 0.65)
  ctx.strokeStyle = rgba([255, 250, 240], alpha * 0.42)
  ctx.lineWidth = Math.max(0.7, s * 0.06)
  ctx.stroke()
}

function drawBlossom(ctx, p, alpha) {
  const s = p.size
  const petals = 5
  for (let i = 0; i < petals; i++) {
    ctx.save()
    ctx.rotate((i / petals) * TAU)
    ctx.beginPath()
    ctx.ellipse(0, -s * 0.52, s * 0.34, s * 0.54, 0, 0, TAU)
    ctx.fillStyle = rgba(p.rgb, alpha * 0.92)
    ctx.fill()
    ctx.restore()
  }
  ctx.beginPath()
  ctx.arc(0, 0, s * 0.24, 0, TAU)
  ctx.fillStyle = rgba([242, 204, 128], alpha * 0.95)
  ctx.fill()
}

function drawSparkle(ctx, p, alpha) {
  const s = p.size
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? s : s * 0.26
    const a = (i / 8) * TAU
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fillStyle = rgba(p.rgb, alpha * 0.95)
  ctx.fill()
}

export function createPetalBurst(canvas, reduced) {
  if (!canvas) {
    return { resize() {}, burst() {}, clear() {} }
  }
  const ctx = canvas.getContext('2d')
  let width = 0
  let height = 0
  let dpr = 1
  let rafId = 0
  let lastT = 0
  const particles = []
  const rings = []

  function resize(w, h) {
    width = Math.max(1, Math.round(w))
    height = Math.max(1, Math.round(h))
    dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  function clear() {
    particles.length = 0
    rings.length = 0
    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
    ctx?.clearRect(0, 0, width, height)
  }

  function tick(now) {
    rafId = 0
    if (!ctx) return
    const dt = Math.min(0.05, Math.max(0.004, (now - (lastT || now - 16)) / 1000))
    lastT = now

    ctx.clearRect(0, 0, width, height)

    // 1. Expanding soft botanical halo rings
    for (let i = rings.length - 1; i >= 0; i--) {
      const ring = rings[i]
      ring.age += dt
      const t = ring.age / ring.life
      if (t >= 1) {
        rings.splice(i, 1)
        continue
      }
      const ease = 1 - Math.pow(1 - t, 3)
      const rad = ring.r0 + (ring.r1 - ring.r0) * ease
      const alpha = (1 - t) * (1 - t) * ring.alpha
      ctx.save()
      ctx.beginPath()
      ctx.arc(ring.x, ring.y, rad, 0, TAU)
      ctx.strokeStyle = rgba(ring.rgb, alpha)
      ctx.lineWidth = ring.lineWidth * (1 - ease * 0.55)
      ctx.stroke()

      if (ring.glow) {
        const g = ctx.createRadialGradient(ring.x, ring.y, rad * 0.45, ring.x, ring.y, rad)
        g.addColorStop(0, rgba(ring.rgb, 0))
        g.addColorStop(0.82, rgba(ring.rgb, alpha * 0.22))
        g.addColorStop(1, rgba(ring.rgb, 0))
        ctx.fillStyle = g
        ctx.fill()
      }
      ctx.restore()
    }

    // 2. Swirling petals, mini-blossoms, and pollen sparkles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.age += dt
      const t = p.age / p.life
      if (t >= 1) {
        particles.splice(i, 1)
        continue
      }

      // Tangential vortex swirl + drag + gentle buoyancy
      const swirlForce = p.swirl * (1 - t) * dt
      const dx = p.x - p.ox
      const dy = p.y - p.oy
      const dist = Math.hypot(dx, dy) || 1
      p.vx += (-dy / dist) * swirlForce
      p.vy += (dx / dist) * swirlForce

      const drag = Math.exp(-p.drag * dt)
      p.vx *= drag
      p.vy *= drag
      p.vy += p.gravity * dt

      p.x += p.vx * dt
      p.y += p.vy * dt
      p.rot += p.vRot * dt
      p.flip += p.vFlip * dt

      const fadeIn = Math.min(1, t / 0.14)
      const fadeOut = 1 - Math.pow(Math.max(0, (t - 0.38) / 0.62), 1.8)
      const alpha = fadeIn * fadeOut * p.alpha
      const scaleX = p.kind === 'sparkle' ? 0.65 + 0.35 * Math.cos(p.flip) : 0.22 + 0.78 * Math.abs(Math.cos(p.flip))
      const scale = p.kind === 'sparkle' ? 1 - t * 0.35 : 0.72 + 0.32 * Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5)

      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      ctx.scale(scaleX * scale, scale)
      if (p.kind === 'blossom') drawBlossom(ctx, p, alpha)
      else if (p.kind === 'sparkle') drawSparkle(ctx, p, alpha)
      else drawPetal(ctx, p, alpha)
      ctx.restore()
    }

    if (particles.length || rings.length) {
      rafId = requestAnimationFrame(tick)
    } else {
      ctx.clearRect(0, 0, width, height)
    }
  }

  function burst({ x, y, palette = ['#d46c88', '#f4cad7', '#fff2df', '#c9974c'], dir = 1, intensity = 1 } = {}) {
    if (reduced?.matches || !ctx) return
    const cx = Number.isFinite(x) ? x : width * 0.34
    const cy = Number.isFinite(y) ? y : height * 0.46
    const rgbs = (Array.isArray(palette) && palette.length ? palette : ['#d46c88', '#f4cad7', '#fff2df', '#c9974c']).map(hexToRgb)
    const d = dir >= 0 ? 1 : -1
    const baseRadius = Math.min(width, height) * 0.28

    // Soft botanical halo ring(s)
    rings.push({
      x: cx,
      y: cy,
      r0: baseRadius * 0.18,
      r1: baseRadius * (intensity >= 0.8 ? 1.15 : 0.78),
      life: intensity >= 0.8 ? 0.68 : 0.52,
      age: 0,
      rgb: rgbs[0],
      alpha: intensity >= 0.8 ? 0.46 : 0.34,
      lineWidth: intensity >= 0.8 ? 2.4 : 1.6,
      glow: intensity >= 0.8
    })
    if (intensity >= 0.8) {
      rings.push({
        x: cx,
        y: cy,
        r0: baseRadius * 0.1,
        r1: baseRadius * 0.88,
        life: 0.78,
        age: 0,
        rgb: rgbs[Math.min(1, rgbs.length - 1)],
        alpha: 0.36,
        lineWidth: 1.4,
        glow: false
      })
    }

    const count = Math.round(rand(26, 32) * Math.max(0.35, intensity))
    for (let i = 0; i < count; i++) {
      const roll = Math.random()
      const kind = roll < 0.56 ? 'petal' : (roll < 0.78 ? 'blossom' : 'sparkle')
      const angle = (i / count) * TAU + rand(-0.28, 0.28)
      const startR = rand(10, baseRadius * 0.26)
      const radSpeed = kind === 'sparkle' ? rand(95, 210) : rand(80, 195)
      const tangSpeed = d * rand(90, 210) * (intensity >= 0.8 ? 1 : 0.75)

      const ux = Math.cos(angle)
      const uy = Math.sin(angle)
      const tx = -uy
      const ty = ux

      const color = kind === 'sparkle'
        ? (Math.random() < 0.65 ? hexToRgb('#e2b866') : rgbs[rgbs.length - 1])
        : rgbs[i % rgbs.length]

      particles.push({
        kind,
        ox: cx,
        oy: cy,
        x: cx + ux * startR,
        y: cy + uy * startR,
        vx: (ux * radSpeed + tx * tangSpeed) * (0.72 + intensity * 0.28),
        vy: (uy * radSpeed + ty * tangSpeed) * (0.72 + intensity * 0.28) - rand(12, 42),
        swirl: d * rand(110, 220),
        drag: rand(1.9, 2.75),
        gravity: kind === 'sparkle' ? rand(-24, 18) : rand(28, 68),
        size: kind === 'petal' ? rand(7.5, 13.5) : (kind === 'blossom' ? rand(5.8, 9.2) : rand(3.5, 6.2)),
        rot: rand(0, TAU),
        vRot: d * rand(2.2, 5.6),
        flip: rand(0, TAU),
        vFlip: rand(2.8, 6.8),
        alpha: kind === 'sparkle' ? rand(0.72, 0.96) : rand(0.78, 0.96),
        life: rand(0.85, 1.25),
        age: 0,
        rgb: color
      })
    }

    if (!rafId) {
      lastT = performance.now()
      rafId = requestAnimationFrame(tick)
    }
  }

  return { resize, burst, clear }
}
