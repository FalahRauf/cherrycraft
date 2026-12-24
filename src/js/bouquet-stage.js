// Original multi-pass studio softbox Canvas 2D renderer & spring-physics stage
// for SunnyRose Studio Buket Custom (100% Canvas 2D, zero extra WebGL contexts).

import { CONTAINER_GEOM, getShapeById } from '../data/studio-catalog.js'
import {
  getShapeCanvas,
  getContainerCanvas,
  getContainerWallShadow,
  getTintedRibbon,
  getAoDisc,
  hitTestAlpha,
  drawMiniGreetingCard
} from './studio-sprites.js'

const BLOOM_BASE_SIZE = 320
const VECTOR_BASE_SIZE = 210
const LEAF_BASE_W = 285
const LEAF_BASE_H = 380

export class BouquetStage {
  constructor(canvas, { onTapItem = null, onHoverItem = null } = {}) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.onTapItem = onTapItem
    this.onHoverItem = onHoverItem

    this.scene = null
    this.live = new Map()
    this.cam = { x: 0, y: -120, s: 0.56, pulse: 0, pulseV: 0 }
    this.containerScale = 1
    this.shownContainerId = ''
    this.hoveredUid = null
    this.pointerDown = null

    this.backingLayer = null
    this.bloomLayer = null
    this.isOnScreen = true
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    this.size = { w: 1, h: 1, dpr: 1 }
    this.time = 0
    this.lastFrame = 0
    this.raf = 0
    this.hasRevealed = false
    this.snapCam = true

    this._onResize = () => this.resize()
    this.resizeObserver = new ResizeObserver(this._onResize)
    this.resizeObserver.observe(canvas)

    this.visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        this.isOnScreen = entry ? entry.isIntersecting : true
        if (this.isOnScreen) this.wake()
      },
      { threshold: 0.01 }
    )
    this.visibilityObserver.observe(canvas)

    this._onPointerMove = e => this.handleHover(this.hitItem(e.clientX, e.clientY))
    this._onPointerDown = e => {
      if (!e.isPrimary || e.button !== 0) return
      this.pointerDown = { x: e.clientX, y: e.clientY }
    }
    this._onPointerUp = e => {
      const start = this.pointerDown
      this.pointerDown = null
      if (!start || !this.onTapItem || e.button !== 0) return
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) return
      const uid = this.hitItem(e.clientX, e.clientY)
      if (uid !== null) {
        try { navigator.vibrate?.(8) } catch {}
        this.onTapItem(uid)
      }
    }
    this._onPointerLeave = () => this.handleHover(null)

    canvas.addEventListener('pointermove', this._onPointerMove)
    canvas.addEventListener('pointerdown', this._onPointerDown)
    canvas.addEventListener('pointerup', this._onPointerUp)
    canvas.addEventListener('pointerleave', this._onPointerLeave)

    this.resize()
    this.wake()
  }

  destroy() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.resizeObserver.disconnect()
    this.visibilityObserver.disconnect()
    this.canvas.removeEventListener('pointermove', this._onPointerMove)
    this.canvas.removeEventListener('pointerdown', this._onPointerDown)
    this.canvas.removeEventListener('pointerup', this._onPointerUp)
    this.canvas.removeEventListener('pointerleave', this._onPointerLeave)
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.max(1, this.canvas.clientWidth || 560)
    const h = Math.max(1, this.canvas.clientHeight || 620)
    this.size = { w, h, dpr }
    const pw = Math.round(w * dpr)
    const ph = Math.round(h * dpr)
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw
      this.canvas.height = ph
    }
    this.snapCam = true
    if (this.scene) {
      this.step(0)
      this.renderFrame()
    }
    this.wake()
  }

  setScene(scene) {
    const isFirst = !this.hasRevealed
    this.hasRevealed = true
    this.scene = scene

    const activeUids = new Set()
    const list = scene?.placements || []
    list.forEach((p, idx) => {
      activeUids.add(p.uid)
      const existing = this.live.get(p.uid)
      if (existing) {
        existing.p = p
        existing.leaving = false
        return
      }
      const instant = this.reduced
      this.live.set(p.uid, {
        p,
        x: p.x,
        y: instant ? p.y : p.y - 38,
        rot: p.rotation,
        s: instant ? 1 : 0,
        vx: 0,
        vy: 0,
        vrot: 0,
        vs: instant ? 0 : isFirst ? 0 : 8.5,
        wob: 0,
        wobV: 0,
        phase: Math.random() * Math.PI * 2,
        phase2: Math.random() * Math.PI * 2,
        leaving: false,
        delay: instant ? 0 : isFirst ? idx * 0.022 : 0
      })
      if (!isFirst && !instant && p.role !== 'backing') {
        this.knock(p.x, p.y)
      }
    })

    for (const [uid, entry] of this.live) {
      if (!activeUids.has(uid)) {
        entry.leaving = true
        if (this.reduced) this.live.delete(uid)
      }
    }

    if (this.reduced) {
      this.containerScale = scene?.containerScale || 1
      this.shownContainerId = scene?.containerId || 'bouquet'
      this.snapCam = true
      this.step(0)
      this.renderFrame()
      return
    }
    this.wake()
  }

  knock(x, y) {
    for (const entry of this.live.values()) {
      const dist = Math.hypot(entry.p.x - x, entry.p.y - y)
      const force = Math.max(0, 1 - dist / 300) * 0.32 + 0.03
      entry.wobV += (entry.p.x < x ? -1 : 1) * force * (0.6 + Math.random() * 0.5)
    }
    this.cam.pulseV += 0.22
  }

  isSettled() {
    if (this.reduced) return true
    if (Math.abs(this.cam.pulse) > 0.002 || Math.abs(this.cam.pulseV) > 0.02) return false
    for (const e of this.live.values()) {
      if (e.leaving) return false
      if (
        Math.abs(1 - e.s) > 0.006 ||
        Math.abs(e.p.x - e.x) > 0.6 ||
        Math.abs(e.p.y - e.y) > 0.6 ||
        Math.abs(e.wob) > 0.003 ||
        Math.abs(e.wobV) > 0.025
      ) {
        return false
      }
    }
    return true
  }

  wake() {
    if (this.raf) return
    this.lastFrame = 0
    this.raf = requestAnimationFrame(this._loop)
  }

  _loop = now => {
    const dt = Math.min(0.033, Math.max(0, (now - (this.lastFrame || now)) / 1000))
    this.lastFrame = now

    if (this.isOnScreen && this.scene) {
      this.time += dt
      this.step(dt)
      this.renderFrame()
    }

    if (this.isOnScreen && (!this.isSettled() || (this.scene && !this.reduced && this.live.size > 0 && this.time < 2.2))) {
      this.raf = requestAnimationFrame(this._loop)
    } else {
      this.raf = 0
    }
  }

  computeBounds(scene) {
    const geom = CONTAINER_GEOM[scene.containerId] || CONTAINER_GEOM.bouquet
    const cs = scene.containerScale || 1
    let x0 = (geom.left - geom.binding[0]) * cs
    let x1 = (geom.right - geom.binding[0]) * cs
    let y0 = (geom.top - geom.binding[1]) * cs
    let y1 = (geom.bottom - geom.binding[1]) * cs

    for (const p of scene.placements || []) {
      if (p.role === 'backing') continue
      const r = p.isLeaf ? 120 * p.scale : 148 * p.scale
      x0 = Math.min(x0, p.x - r)
      x1 = Math.max(x1, p.x + r)
      y0 = Math.min(y0, p.y - r * (p.isLeaf ? 1.2 : 1.0))
      y1 = Math.max(y1, p.y + r * 0.4)
    }

    const padX = Math.max(46, (x1 - x0) * 0.085)
    const padTop = Math.max(48, (y1 - y0) * 0.075)
    const padBot = Math.max(42, (y1 - y0) * 0.06)
    return {
      x0: x0 - padX,
      x1: x1 + padX,
      y0: y0 - padTop,
      y1: y1 + padBot
    }
  }

  step(dt) {
    if (!this.scene) return
    const k = this.reduced ? 400 : 155
    const damp = this.reduced ? 40 : 16

    for (const [uid, e] of this.live) {
      if (e.delay > 0 && !e.leaving) {
        e.delay = Math.max(0, e.delay - dt)
        continue
      }
      const targetS = e.leaving ? 0 : 1
      e.vx += (k * (e.p.x - e.x) - damp * e.vx) * dt
      e.vy += (k * (e.p.y - e.y) - damp * e.vy) * dt
      e.vrot += (k * (e.p.rotation - e.rot) - damp * e.vrot) * dt
      e.vs += (220 * (targetS - e.s) - 14 * e.vs) * dt
      e.wobV += (-78 * e.wob - 3.6 * e.wobV) * dt

      e.x += e.vx * dt
      e.y += e.vy * dt
      e.rot += e.vrot * dt
      e.s = Math.max(0, e.s + e.vs * dt)
      e.wob += e.wobV * dt

      if (e.leaving && e.s < 0.02) this.live.delete(uid)
    }

    this.cam.pulseV += (-160 * this.cam.pulse - 9.5 * this.cam.pulseV) * dt
    this.cam.pulse += this.cam.pulseV * dt

    const targetCs = this.scene.containerScale || 1
    if (this.scene.containerId !== this.shownContainerId || this.reduced) {
      this.shownContainerId = this.scene.containerId
      this.containerScale = targetCs
    } else {
      this.containerScale += (targetCs - this.containerScale) * (1 - Math.exp(-dt * 8))
    }

    const b = this.computeBounds(this.scene)
    const targetS = Math.min(this.size.w / (b.x1 - b.x0), this.size.h / (b.y1 - b.y0))
    const targetX = (b.x0 + b.x1) / 2
    const targetY = (b.y0 + b.y1) / 2
    const alpha = this.snapCam || this.reduced ? 1 : 1 - Math.exp(-dt * 6)
    this.snapCam = false
    this.cam.x += (targetX - this.cam.x) * alpha
    this.cam.y += (targetY - this.cam.y) * alpha
    this.cam.s += (targetS - this.cam.s) * alpha
  }

  getDrawDims(p) {
    const shape = getShapeById(p.shapeId)
    if (p.isLeaf) return { w: LEAF_BASE_W * p.scale, h: LEAF_BASE_H * p.scale, anchorY: 0.56 }
    if (shape?.source === 'photo') return { w: BLOOM_BASE_SIZE * p.scale, h: BLOOM_BASE_SIZE * p.scale, anchorY: 0.5 }
    return { w: VECTOR_BASE_SIZE * p.scale, h: VECTOR_BASE_SIZE * p.scale, anchorY: 0.5 }
  }

  drawSingleItem(targetCtx, item, sScale = 1, x = item.x, y = item.y, rot = item.rot, wobble = 0) {
    if (sScale <= 0.015) return
    const p = item.p || item
    const spr = getShapeCanvas(p.shapeId, p.colorHex, p.denomId)
    if (!spr) return
    const dims = this.getDrawDims(p)
    const dw = dims.w * sScale
    const dh = dims.h * sScale

    targetCtx.save()
    targetCtx.translate(x, y)
    targetCtx.rotate(rot + wobble)
    if (p.flip) targetCtx.scale(-1, 1)
    targetCtx.drawImage(spr, -dw / 2, -dh * dims.anchorY, dw, dh)
    targetCtx.restore()
  }

  ensureOffscreen(prop, pw, ph) {
    if (!this[prop]) this[prop] = document.createElement('canvas')
    const cv = this[prop]
    if (cv.width !== pw || cv.height !== ph) {
      cv.width = pw
      cv.height = ph
    }
    return cv
  }

  drawScenePass(targetCtx, pw, ph, cssW, cssH, dpr, cam, scene, cs, poseItems, opts = {}) {
    const {
      note = '',
      paperType = 0,
      paperColor = 2,
      tieStyle = 0,
      tieMat = 0,
      tieColor = 4,
      interactive = true
    } = opts

    const geom = CONTAINER_GEOM[scene.containerId] || CONTAINER_GEOM.bouquet
    const scaleEff = cam.s * (1 + (cam.pulse || 0) * 0.025)

    targetCtx.setTransform(1, 0, 0, 1, 0, 0)
    targetCtx.clearRect(0, 0, pw, ph)

    const setWorld = c => {
      c.setTransform(
        dpr * scaleEff,
        0,
        0,
        dpr * scaleEff,
        dpr * (cssW / 2 - cam.x * scaleEff),
        dpr * (cssH / 2 - cam.y * scaleEff)
      )
    }

    setWorld(targetCtx)

    // Pass 1: Grounded contact / studio wall drop shadow
    if (scene.containerId === 'bouquet') {
      const ws = getContainerWallShadow(scene.containerId, paperType, paperColor)
      if (ws) {
        const sx = -(geom.binding[0] + ws.pad) * cs
        const sy = -(geom.binding[1] + ws.pad) * cs
        targetCtx.drawImage(ws.canvas, sx, sy, ws.canvas.width * cs, ws.canvas.height * cs)
      }
    } else {
      const floorY = (geom.bottom - geom.binding[1]) * cs + 6
      const radX = ((geom.right - geom.left) * cs) * 0.56
      targetCtx.save()
      targetCtx.translate(0, floorY)
      targetCtx.scale(1, 0.14)
      const g = targetCtx.createRadialGradient(0, 0, radX * 0.1, 0, 0, radX)
      g.addColorStop(0, 'rgba(38, 22, 18, 0.28)')
      g.addColorStop(1, 'rgba(38, 22, 18, 0)')
      targetCtx.fillStyle = g
      targetCtx.fillRect(-radX, -radX, radX * 2, radX * 2)
      targetCtx.restore()
    }

    // Pass 2: Back container
    const back = getContainerCanvas('back', scene.containerId, paperType, paperColor)
    if (back) {
      targetCtx.drawImage(
        back,
        -geom.binding[0] * cs,
        -geom.binding[1] * cs,
        geom.width * cs,
        geom.height * cs
      )
    }

    // Pass 3: Tapered curved stems anchored cleanly into container binding point
    const isBouquet = scene.containerId === 'bouquet'
    const rimY = (geom.rimLowest - geom.binding[1]) * cs
    targetCtx.save()
    targetCtx.lineCap = 'round'
    for (const item of poseItems) {
      const p = item.p
      if (p.role === 'backing' || p.role === 'greenery') continue
      if (item.s <= 0.05) continue
      const bx = p.baseX ?? item.x
      const by = Math.min(p.baseY ?? item.y + 40, rimY + 34)
      const isWood = p.stem === 'wood'
      targetCtx.strokeStyle = isWood ? '#ae8c62' : '#4a663d'
      targetCtx.lineWidth = (isWood ? 6 : 6.8) * Math.min(1, item.s)
      targetCtx.beginPath()
      targetCtx.moveTo(bx, by)
      targetCtx.quadraticCurveTo(bx * 0.48, (by + (isBouquet ? 0 : rimY + 46)) * 0.52, 0, isBouquet ? 0 : rimY + 46)
      targetCtx.stroke()
    }
    targetCtx.restore()

    // Pass 4: Perimeter greenery & filler sprigs
    targetCtx.save()
    for (const item of poseItems) {
      if (item.p.role === 'greenery' || item.p.role === 'filler') {
        this.drawSingleItem(targetCtx, item, item.s, item.x, item.y, item.rot, item.wob)
      }
    }
    targetCtx.restore()

    // Pass 5: Offscreen backing foliage with cavity AO + vertical throat fade
    const backingItems = poseItems.filter(it => it.p.role === 'backing')
    if (backingItems.length > 0) {
      const bCv = this.ensureOffscreen('backingLayer', pw, ph)
      const bc = bCv.getContext('2d')
      bc.setTransform(1, 0, 0, 1, 0, 0)
      bc.clearRect(0, 0, pw, ph)
      setWorld(bc)
      for (const item of backingItems) {
        this.drawSingleItem(bc, item, item.s, item.x, item.y, item.rot, item.wob)
      }
      // Core cavity shade behind blooms
      const { cx, cy, radius } = scene.geometry
      bc.globalCompositeOperation = 'source-atop'
      const cav = bc.createRadialGradient(cx, cy, radius * 0.3, cx, cy, radius * 1.15)
      cav.addColorStop(0, 'rgba(14, 22, 10, 0.38)')
      cav.addColorStop(0.65, 'rgba(14, 22, 10, 0.2)')
      cav.addColorStop(1, 'rgba(14, 22, 10, 0)')
      bc.fillStyle = cav
      bc.fillRect(cx - radius * 1.5, cy - radius * 1.5, radius * 3, radius * 3)

      // Vertical rim throat fade so backing stems dissolve naturally into wrapper
      bc.globalCompositeOperation = 'destination-in'
      const fadeTop = rimY - radius * 0.22
      const fadeBot = rimY + radius * 0.14
      const fade = bc.createLinearGradient(0, fadeTop, 0, fadeBot)
      fade.addColorStop(0, 'rgba(0,0,0,1)')
      fade.addColorStop(1, 'rgba(0,0,0,0)')
      bc.fillStyle = fade
      bc.fillRect(-1400, -1400, 2800, 2800)
      bc.globalCompositeOperation = 'source-over'

      targetCtx.save()
      targetCtx.setTransform(1, 0, 0, 1, 0, 0)
      targetCtx.drawImage(bCv, 0, 0)
      targetCtx.restore()
    }

    // Pass 6: Inter-bloom soft ambient occlusion behind focal/secondary items
    const bloomItems = poseItems.filter(
      it => it.p.role === 'focal' || it.p.role === 'secondary' || it.p.role === 'front_acc'
    )
    if (bloomItems.length > 0) {
      const ao = getAoDisc()
      targetCtx.save()
      setWorld(targetCtx)
      targetCtx.globalCompositeOperation = 'source-atop'
      targetCtx.globalAlpha = Math.min(0.75, 0.25 + bloomItems.length * 0.05)
      for (const item of bloomItems) {
        if (item.s <= 0.04) continue
        const r = 148 * item.p.scale * item.s
        targetCtx.drawImage(ao, item.x - r, item.y - r, r * 2, r * 2)
      }
      targetCtx.restore()
    }

    // Pass 7: Offscreen unified softbox bloomLayer
    if (bloomItems.length > 0) {
      const lCv = this.ensureOffscreen('bloomLayer', pw, ph)
      const lc = lCv.getContext('2d')
      lc.setTransform(1, 0, 0, 1, 0, 0)
      lc.clearRect(0, 0, pw, ph)
      setWorld(lc)

      for (const item of bloomItems) {
        // Subtle per-bloom drop shadow beneath overlapping petals
        lc.save()
        lc.shadowColor = 'rgba(34, 18, 22, 0.20)'
        lc.shadowBlur = 13 * item.s
        lc.shadowOffsetX = 2 * item.s
        lc.shadowOffsetY = 6 * item.s
        this.drawSingleItem(lc, item, item.s, item.x, item.y, item.rot, item.wob)
        lc.restore()
      }

      // Single unified studio dome lighting + warm keylight pass across all blooms
      const { cx, cy, radius } = scene.geometry
      lc.globalCompositeOperation = 'source-atop'
      const dome = lc.createRadialGradient(
        cx - radius * 0.16,
        cy - radius * 0.22,
        radius * 0.34,
        cx,
        cy,
        radius * 1.32
      )
      dome.addColorStop(0, 'rgba(20, 10, 15, 0)')
      dome.addColorStop(1, 'rgba(20, 10, 15, 0.17)')
      lc.fillStyle = dome
      lc.fillRect(cx - radius * 2, cy - radius * 2, radius * 4, radius * 4)

      const key = lc.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius)
      key.addColorStop(0, 'rgba(255, 245, 232, 0.09)')
      key.addColorStop(0.5, 'rgba(255, 245, 232, 0)')
      key.addColorStop(1, 'rgba(26, 14, 24, 0.07)')
      lc.fillStyle = key
      lc.fillRect(cx - radius * 2, cy - radius * 2, radius * 4, radius * 4)
      lc.globalCompositeOperation = 'source-over'

      targetCtx.save()
      targetCtx.setTransform(1, 0, 0, 1, 0, 0)
      targetCtx.drawImage(lCv, 0, 0)
      targetCtx.restore()
    }

    // Pass 8: Front container + satin ribbon bow + mini greeting card
    setWorld(targetCtx)
    const front = getContainerCanvas('front', scene.containerId, paperType, paperColor)
    if (front) {
      targetCtx.drawImage(
        front,
        -geom.binding[0] * cs,
        -geom.binding[1] * cs,
        geom.width * cs,
        geom.height * cs
      )
    }

    const tie = getTintedRibbon(tieStyle, tieMat, tieColor)
    if (tie) {
      const tieSize = isBouquet
        ? Math.max(210 * cs, geom.waistWidth * cs * 3.15)
        : 245 * cs
      const knotYFrac = 118 / 480
      const tieY = isBouquet ? -tieSize * knotYFrac : (geom.top - geom.binding[1]) * cs + 58 * cs - tieSize * knotYFrac
      targetCtx.save()
      if (!isBouquet) {
        targetCtx.shadowColor = 'rgba(42, 16, 24, 0.22)'
        targetCtx.shadowBlur = 10
        targetCtx.shadowOffsetY = 4
      }
      targetCtx.drawImage(tie, -tieSize / 2, tieY, tieSize, tieSize)
      targetCtx.restore()
    }

    if (String(note || '').trim()) {
      const gRad = scene.geometry.radius || 180
      drawMiniGreetingCard(targetCtx, note, gRad * 0.66, scene.geometry.cy + gRad * 0.34)
    }

    // Optional hover ring cue on desktop pointer hover
    if (interactive && this.hoveredUid !== null) {
      const hov = poseItems.find(it => it.p.uid === this.hoveredUid)
      if (hov) {
        const rad = hov.p.isLeaf ? 72 * hov.p.scale : 84 * hov.p.scale
        targetCtx.save()
        targetCtx.beginPath()
        targetCtx.arc(hov.x, hov.y, rad, 0, Math.PI * 2)
        targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.85)'
        targetCtx.lineWidth = 4
        targetCtx.stroke()
        targetCtx.strokeStyle = 'rgba(112, 36, 55, 0.72)'
        targetCtx.lineWidth = 2
        targetCtx.setLineDash([7, 5])
        targetCtx.stroke()
        targetCtx.restore()
      }
    }
  }

  renderFrame() {
    if (!this.scene) return
    const { w, h, dpr } = this.size
    const pw = this.canvas.width
    const ph = this.canvas.height
    const poseItems = [...this.live.values()].sort((a, b) => a.p.z - b.p.z)
    this.drawScenePass(
      this.ctx,
      pw,
      ph,
      w,
      h,
      dpr,
      this.cam,
      this.scene,
      this.containerScale,
      poseItems,
      { ...this.visualOpts, interactive: true }
    )
  }

  setVisualOptions(opts = {}) {
    this.visualOpts = { ...(this.visualOpts || {}), ...opts }
    if (this.scene) {
      this.renderFrame()
      this.wake()
    }
  }

  renderStillTo(targetCtx, rect, scene, opts = {}) {
    if (!scene) return
    const { x = 0, y = 0, width = 880, height = 880 } = rect
    const off = document.createElement('canvas')
    off.width = Math.max(1, Math.round(width))
    off.height = Math.max(1, Math.round(height))
    const oc = off.getContext('2d')

    const b = this.computeBounds(scene)
    const cam = {
      x: (b.x0 + b.x1) / 2,
      y: (b.y0 + b.y1) / 2,
      s: Math.min(off.width / (b.x1 - b.x0), off.height / (b.y1 - b.y0)),
      pulse: 0
    }
    const poseItems = (scene.placements || []).map(p => ({
      p,
      x: p.x,
      y: p.y,
      rot: p.rotation,
      s: 1,
      wob: 0
    }))

    this.drawScenePass(oc, off.width, off.height, off.width, off.height, 1, cam, scene, scene.containerScale || 1, poseItems, {
      ...opts,
      interactive: false
    })
    targetCtx.drawImage(off, x, y, width, height)
  }

  toWorld(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect()
    const scaleEff = this.cam.s * (1 + (this.cam.pulse || 0) * 0.025)
    return {
      x: ((clientX - r.left) * (this.size.w / Math.max(1, r.width)) - this.size.w / 2) / scaleEff + this.cam.x,
      y: ((clientY - r.top) * (this.size.h / Math.max(1, r.height)) - this.size.h / 2) / scaleEff + this.cam.y
    }
  }

  hitItem(clientX, clientY) {
    if (!this.scene) return null
    const { x, y } = this.toWorld(clientX, clientY)
    // Reverse z-order, skipping synthetic auto-greenery & backing (uid < 0)
    const candidates = [...this.live.values()]
      .filter(e => !e.leaving && e.s > 0.25 && e.p.uid > 0 && e.p.role !== 'backing')
      .sort((a, b) => b.p.z - a.p.z)

    for (const e of candidates) {
      const dims = this.getDrawDims(e.p)
      const dw = dims.w * e.s
      const dh = dims.h * e.s
      const ang = -(e.rot + e.wob)
      const dx = x - e.x
      const dy = y - e.y
      let lx = dx * Math.cos(ang) - dy * Math.sin(ang)
      const ly = dx * Math.sin(ang) + dy * Math.cos(ang)
      if (e.p.flip) lx = -lx
      const u = lx / dw + 0.5
      const v = ly / dh + dims.anchorY
      if (hitTestAlpha(e.p.shapeId, u, v)) return e.p.uid
    }
    return null
  }

  handleHover(uid) {
    if (uid === this.hoveredUid) return
    this.hoveredUid = uid
    this.canvas.style.cursor = uid === null ? 'default' : 'pointer'
    if (uid !== null) {
      const entry = this.live.get(uid)
      if (entry && !this.reduced) {
        entry.wobV += (Math.random() < 0.5 ? -1 : 1) * 0.55
        this.wake()
      }
    }
    if (this.scene) this.renderFrame()
    this.onHoverItem?.(uid)
  }
}
