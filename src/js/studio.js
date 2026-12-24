import { STORE } from '../data/store.js'
import {
  STUDIO_TABS,
  PICKER_CATEGORIES,
  QUICK_FLOWER_PICKS,
  CONTAINERS,
  PAPER_TYPES,
  TIE_STYLES,
  TIE_MATS,
  TIE_COLORS,
  ITEM_PALETTES,
  MONEY_DENOMS,
  SHAPES,
  BACKDROPS,
  BUDGET_HINTS,
  HARMONIES,
  TEMPLATES,
  TEMPLATE_LIST,
  PRESET_TO_STUDIO,
  GREETING_RECIPIENTS,
  GREETING_TONES,
  GREETING_IDEAS,
  getShapeById,
  findColorName,
  getColorMeaning,
  computeScale
} from '../data/studio-catalog.js'
import { initSprites, getShapePreviewUrl } from './studio-sprites.js'
import { buildArrangement } from './bouquet-layout.js'
import { BouquetStage } from './bouquet-stage.js'
import { analyzeOutfitImage } from './color-match.js'
import {
  drawQrToCanvas,
  makeDraftCode,
  encodeStudioState,
  decodeStudioState
} from './qr.js'

const $ = id => document.getElementById(id)
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const MAX_ITEMS = 30
const MAX_HISTORY = 45
const DRAFT_STORAGE_KEY = 'sr_studio_draft_v3'
const CANONICAL_SHARE_ORIGIN = location.origin.startsWith('http')
  ? `${location.origin}${location.pathname}`
  : 'https://sunnyrose-florist.vercel.app/'

function makeEl(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function formatRupiah(num) {
  return 'Rp' + Math.round(Number(num) || 0).toLocaleString('id-ID')
}

function parseHexRgb(hex) {
  let clean = String(hex || '#d699ab').trim().replace(/^#/, '')
  if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
  if (!/^[0-9a-f]{6}$/i.test(clean)) return [214, 153, 171]
  const n = parseInt(clean, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function sameColor(hexA, hexB, tol = 18) {
  const a = String(hexA || '').toLowerCase()
  const b = String(hexB || '').toLowerCase()
  if (a === b) return true
  const [r1, g1, b1] = parseHexRgb(a)
  const [r2, g2, b2] = parseHexRgb(b)
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2) <= tol
}

function normalizeState(raw) {
  const fallback = TEMPLATES.bunga()
  if (!raw || typeof raw !== 'object') return fallback
  const container = CONTAINERS.some(c => c.id === raw.container) ? raw.container : 'bouquet'
  const paperType = clamp(raw.paperType | 0, 0, PAPER_TYPES.length - 1)
  const paperColor = clamp(raw.paperColor | 0, 0, (PAPER_TYPES[paperType]?.colors.length || 1) - 1)
  const tieStyle = clamp(raw.tieStyle | 0, 0, TIE_STYLES.length - 1)
  const tieMat = clamp(raw.tieMat | 0, 0, TIE_MATS.length - 1)
  const tieColor = clamp(raw.tieColor | 0, 0, TIE_COLORS.length - 1)
  const backdrop = BACKDROPS.some(b => b.id === raw.backdrop) ? raw.backdrop : 'cream'
  const fulfillment = raw.fulfillment === 'delivery' || raw.fulfillment === 'courier' ? 'delivery' : 'pickup'
  const budgetHint = BUDGET_HINTS.includes(raw.budgetHint) ? raw.budgetHint : BUDGET_HINTS[0]
  const autoGreenery = raw.autoGreenery === undefined ? true : Boolean(raw.autoGreenery)
  const seedRaw = Number(raw.seed)
  const seed = Number.isFinite(seedRaw) && seedRaw > 0 ? Math.floor(seedRaw) & 0xffff || 42 : 42

  const seenUids = new Set()
  let seq = 1
  const items = (Array.isArray(raw.items) ? raw.items : [])
    .slice(0, MAX_ITEMS)
    .map(it => {
      const shapeId = it?.shapeId || it?.id
      const shape = getShapeById(shapeId)
      if (!shape) return null
      const colorRaw = it.colorHex || it.hex
      const colorHex = typeof colorRaw === 'string' && /^#[0-9a-f]{3,6}$/i.test(colorRaw)
        ? colorRaw.toLowerCase()
        : shape.defaultHex
      let uid = Number(it.uid) | 0
      if (uid <= 0 || seenUids.has(uid)) {
        while (seenUids.has(seq)) seq++
        uid = seq++
      }
      seenUids.add(uid)
      const item = { uid, shapeId: shape.id, colorHex }
      const denomId = it.denomId || it.denom
      if (shape.id === 'money_fan') {
        item.denomId = MONEY_DENOMS.some(d => d.id === denomId) ? denomId : '50k'
      } else if (denomId && MONEY_DENOMS.some(d => d.id === denomId)) {
        item.denomId = denomId
      }
      return item
    })
    .filter(Boolean)

  return {
    container,
    paperType,
    paperColor,
    tieStyle,
    tieMat,
    tieColor,
    backdrop,
    autoGreenery,
    seed,
    snackNote: String(raw.snackNote || '').slice(0, 80),
    note: String(raw.note || '').slice(0, 160),
    surpriseGift: Boolean(raw.surpriseGift),
    fulfillment,
    budgetHint,
    items
  }
}

function truncateLine(ctx, str, maxWidth) {
  const s = String(str || '').trim()
  if (ctx.measureText(s).width <= maxWidth) return s
  let out = s.replace(/…+$/, '').trim()
  while (out.length > 0 && ctx.measureText(out + '…').width > maxWidth) {
    out = out.slice(0, -1).trimEnd()
  }
  return out + '…'
}

function wrapCanvasLines(ctx, text, maxWidth, maxLines = 12) {
  const paragraphs = String(text || '').split(/\n+/)
  const out = []
  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean)
    if (!words.length) continue
    let line = ''
    for (const word of words) {
      const test = line ? line + ' ' + word : word
      if (ctx.measureText(test).width <= maxWidth) {
        line = test
      } else {
        if (line) {
          out.push(line)
          if (out.length === maxLines) {
            out[maxLines - 1] = truncateLine(ctx, out[maxLines - 1], maxWidth)
            return out
          }
          line = word
        } else {
          out.push(truncateLine(ctx, word, maxWidth))
          if (out.length === maxLines) return out
          line = ''
        }
      }
    }
    if (line) {
      out.push(ctx.measureText(line).width > maxWidth ? truncateLine(ctx, line, maxWidth) : line)
      if (out.length === maxLines) return out
    }
  }
  return out
}

function drawGoldDiamond(ctx, cx, cy, r, fill = '#ba883b') {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(Math.PI / 4)
  ctx.fillStyle = fill
  ctx.fillRect(-r, -r, r * 2, r * 2)
  ctx.restore()
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r)
  } else {
    const rr = Math.min(r, w / 2, h / 2)
    ctx.moveTo(x + rr, y)
    ctx.arcTo(x + w, y, x + w, y + h, rr)
    ctx.arcTo(x + w, y + h, x, y + h, rr)
    ctx.arcTo(x, y + h, x, y, rr)
    ctx.arcTo(x, y, x + w, y, rr)
    ctx.closePath()
  }
}

function makeUndoableToast(el, message, onUndo) {
  if (!el) return
  el.replaceChildren()
  el.append(makeEl('span', '', message))
  if (onUndo) {
    const btn = makeEl('button', 'st-toast-undo', 'Urungkan')
    btn.type = 'button'
    btn.onclick = () => {
      onUndo()
      el.replaceChildren()
    }
    el.append(btn)
  }
}

export function createStudio({ presets = [] } = {}) {
  const studioEl = $('studio')
  const deskEl = studioEl?.querySelector('.desk') || null
  const canvas = $('art')

  const saveBtn = $('save')
  const waBtn = $('wa')
  const copyLinkBtn = $('copyLink')
  const countEl = $('count')
  const scaleEl = $('studio-scale')
  const backdropsEl = $('studio-backdrops')
  const templatesEl = $('studio-templates')
  const pagesEl = $('studio-pages')
  const statusEl = $('status')
  const tapoutEl = $('st-tapout')
  const undoBtn = $('btn-undo')
  const redoBtn = $('btn-redo')
  const shuffleBtn = $('btn-shuffle')
  const sheetEl = $('stem-sheet')
  const sheetTitleEl = $('stem-sheet-title')
  const sheetListEl = $('stem-sheet-list')
  const sheetCloseBtn = $('stem-sheet-close')
  const cardDotEl = $('card-dot')
  const bottomBarBtns = Array.from(studioEl?.querySelectorAll('.st-bar-icon[data-tab-target]') || [])

  const drafts = new Map()
  let state = normalizeState(TEMPLATES.bunga())
  let currentScene = buildArrangement({
    items: state.items,
    containerId: state.container,
    autoGreenery: state.autoGreenery,
    seed: state.seed
  })
  let nextUid = 100
  let previous = []
  let future = []
  let activePreset = -1
  let activeTemplateId = 'bunga'
  let activeHarmonyId = null
  let activeTabId = 'picker'
  let activePickerCat = 'populer'
  let loaded = false
  let noticeTimer = 0
  let saveTimer = 0
  let hasOpenedOnce = false
  let hasTappedOut = false
  let loadedFromUrl = false
  let lockUrlHydration = false
  let skipAutoSaveLoad = new URLSearchParams(location.search).has('racik')
  let sheetOpen = false

  const activeTints = {
    bunga: ITEM_PALETTES.bunga[1]?.hex || '#ee9cb2',
    snack: ITEM_PALETTES.snack[0]?.hex || '#3e72b5',
    aksesoris: ITEM_PALETTES.aksesoris[0]?.hex || '#a8764d'
  }
  let greetingRecipient = GREETING_RECIPIENTS[0]
  let greetingTone = GREETING_TONES[0]
  let lastColorMatch = null
  let lastRenderedPaperType = -1

  function bumpUidCounter(items) {
    for (const it of items || []) {
      if ((it.uid | 0) >= nextUid) nextUid = (it.uid | 0) + 1
    }
  }
  bumpUidCounter(state.items)

  if (saveBtn) {
    saveBtn.disabled = true
    saveBtn.textContent = 'Memuat…'
  }

  const list = () => state.items
  const clone = () => structuredClone(state)

  function tell(text, duration = 2200, onUndo = null) {
    if (!statusEl) return
    clearTimeout(noticeTimer)
    makeUndoableToast(statusEl, text, onUndo)
    if (tapoutEl) tapoutEl.classList.add('is-hidden')
    noticeTimer = setTimeout(() => {
      statusEl.replaceChildren()
      if (tapoutEl && !hasTappedOut && list().length > 0) {
        tapoutEl.classList.remove('is-hidden')
      }
    }, duration)
  }

  function scheduleAutoSave() {
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({
            state,
            activeTemplateId,
            activeHarmonyId,
            updatedAt: Date.now()
          })
        )
      } catch {
        // Ignore storage errors (private mode / quota)
      }
    }, 300)
  }

  function readSavedDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY) || localStorage.getItem('sr_studio_draft_v2')
      if (!raw) return null
      const parsed = JSON.parse(raw)
      if (!parsed?.state) return null
      return {
        state: normalizeState(parsed.state),
        activeTemplateId: typeof parsed.activeTemplateId === 'string' ? parsed.activeTemplateId : null,
        activeHarmonyId: typeof parsed.activeHarmonyId === 'string' ? parsed.activeHarmonyId : null
      }
    } catch {
      return null
    }
  }

  function record(before) {
    previous.push(before)
    if (previous.length > MAX_HISTORY) previous.shift()
    future = []
  }

  function change(fn) {
    record(clone())
    fn()
    bumpUidCounter(state.items)
    sync()
    scheduleAutoSave()
  }

  function rewind(from, to) {
    if (!from.length) return
    to.push(clone())
    state = normalizeState(from.pop())
    bumpUidCounter(state.items)
    sync()
    scheduleAutoSave()
  }

  function initialPreset(i) {
    const fn = PRESET_TO_STUDIO[i]
    return normalizeState(fn ? fn() : TEMPLATES.bunga())
  }

  function containerInfo() {
    return CONTAINERS.find(c => c.id === state.container) || CONTAINERS[0]
  }

  function paperInfo() {
    const pt = PAPER_TYPES[state.paperType] || PAPER_TYPES[0]
    const pc = pt.colors[state.paperColor] || pt.colors[0]
    return { pt, pc }
  }

  function paperLabel() {
    const { pt, pc } = paperInfo()
    return `${pt.name} · ${pc.name}`
  }

  function tieInfo() {
    const st = TIE_STYLES[state.tieStyle] || TIE_STYLES[0]
    const mat = TIE_MATS[state.tieMat] || TIE_MATS[0]
    const col = TIE_COLORS[state.tieColor] || TIE_COLORS[0]
    return { st, mat, col }
  }

  function tieLabel() {
    const { st, mat, col } = tieInfo()
    return `${st.name} · ${mat.name} · ${col.name}`
  }

  function inspirationLabel() {
    if (activeTemplateId) {
      const tpl = TEMPLATE_LIST.find(t => t.id === activeTemplateId)
      if (tpl) return `Template ${tpl.label}`
      const con = CONTAINERS.find(c => c.id === activeTemplateId)
      if (con) return `Template ${con.label}`
    }
    return presets[activePreset]?.[0] || 'Custom Studio'
  }

  function summarizeCategories() {
    const groups = { bunga: new Map(), daun: new Map(), snack: new Map(), aksesoris: new Map(), uang: new Map() }
    let moneySheets = 0
    let moneyTotal = 0

    for (const it of list()) {
      const shape = getShapeById(it.shapeId)
      if (!shape) continue
      if (shape.cat === 'uang') {
        const d = MONEY_DENOMS.find(m => m.id === it.denomId) || MONEY_DENOMS[2]
        groups.uang.set(d.label, (groups.uang.get(d.label) || 0) + 1)
        moneySheets += 1
        moneyTotal += d.value
      } else {
        const cName = shape.tintable ? findColorName(it.colorHex) : ''
        const key = cName ? `${shape.name} (${cName})` : shape.name
        const m = groups[shape.cat]
        if (m) m.set(key, (m.get(key) || 0) + 1)
      }
    }

    const fmtMap = m => Array.from(m.entries()).map(([k, n]) => `${n} × ${k}`).join(', ')
    return {
      bungaText: fmtMap(groups.bunga),
      daunText: fmtMap(groups.daun),
      snackText: fmtMap(groups.snack),
      aksesorisText: fmtMap(groups.aksesoris),
      uangText: fmtMap(groups.uang),
      moneySheets,
      moneyTotal
    }
  }

  function buildShareUrl(includeText = true) {
    const encoded = encodeStudioState(state, { includeText })
    const base = location.origin.startsWith('http')
      ? `${location.origin}${location.pathname}`
      : CANONICAL_SHARE_ORIGIN
    return `${base}?racik=${encoded}`
  }

  function buildQrPayload() {
    const shareBase = location.origin.startsWith('http') && location.origin.length + location.pathname.length <= 44
      ? `${location.origin}${location.pathname}?racik=`
      : `${CANONICAL_SHARE_ORIGIN}?racik=`
    const withText = shareBase + encodeStudioState(state, {
      includeText: true,
      maxQrBytes: 270,
      baseUrl: shareBase
    })
    if (new TextEncoder().encode(withText).length <= 270) return withText

    const noText = shareBase + encodeStudioState(state, { includeText: false })
    if (new TextEncoder().encode(noText).length <= 270) return noText

    const compactParam = '?racik=' + encodeStudioState(state, { includeText: false })
    if (new TextEncoder().encode(compactParam).length <= 270) return compactParam

    return makeDraftCode(state)
  }

  // -------------------------------------------------------------------------
  // Interactive Canvas Stage (100% Canvas 2D, multi-pass softbox + springs)
  // -------------------------------------------------------------------------
  function removeItemByUid(uid, announceTapOut = false) {
    const idx = state.items.findIndex(it => it.uid === uid)
    if (idx < 0) return
    const removed = state.items[idx]
    const shape = getShapeById(removed.shapeId)
    const colorName = shape?.tintable ? findColorName(removed.colorHex) : ''
    const label = colorName ? `${shape.name} ${colorName}` : (shape?.name || 'Isi buket')
    const snapshot = clone()
    record(snapshot)
    state.items.splice(idx, 1)
    if (announceTapOut) hasTappedOut = true
    sync()
    scheduleAutoSave()
    tell(`${label} dikeluarkan`, 6000, () => {
      state = normalizeState(snapshot)
      bumpUidCounter(state.items)
      sync()
      scheduleAutoSave()
    })
  }

  const stage = new BouquetStage(canvas, {
    onTapItem: uid => removeItemByUid(uid, true)
  })

  // -------------------------------------------------------------------------
  // Controls: Undo, Redo, Shuffle, Reset, Stem Sheet, Backdrops, Templates
  // -------------------------------------------------------------------------
  if (undoBtn) undoBtn.onclick = () => rewind(previous, future)
  if (redoBtn) redoBtn.onclick = () => rewind(future, previous)
  if (shuffleBtn) {
    shuffleBtn.onclick = () => {
      if (!list().length) {
        tell('Tambahkan isi dulu untuk diacak.')
        return
      }
      change(() => {
        state.seed = (((state.seed || 42) + 137) % 65535) + 1
      })
      tell('Susunan diacak ulang ✨', 1400)
    }
  }

  function setSheetOpen(open) {
    sheetOpen = Boolean(open)
    if (sheetEl) sheetEl.hidden = !sheetOpen
    if (countEl) countEl.setAttribute('aria-expanded', String(sheetOpen))
    if (sheetOpen) renderStemSheet()
  }

  if (countEl) {
    countEl.onclick = () => setSheetOpen(!sheetOpen)
  }
  if (sheetCloseBtn) {
    sheetCloseBtn.onclick = () => setSheetOpen(false)
  }

  function bindResetButtons() {
    studioEl?.querySelectorAll('.js-clear').forEach(btn => {
      btn.onclick = () => {
        if (!list().length) return
        change(() => {
          state.items = []
        })
        tell('Buket dikosongkan.', 1800)
      }
    })
    studioEl?.querySelectorAll('.js-reset').forEach(btn => {
      btn.onclick = () => {
        change(() => {
          if (activeTemplateId && TEMPLATES[activeTemplateId]) {
            state = normalizeState(TEMPLATES[activeTemplateId]())
          } else {
            state = normalizeState(TEMPLATES.bunga())
            activeTemplateId = 'bunga'
          }
        })
        tell('Contoh awal dipulihkan.', 1800)
      }
    })
  }
  bindResetButtons()

  if (scaleEl) {
    scaleEl.innerHTML = '<span class="st-scale-label">Medium</span><span class="st-scale-bar" aria-hidden="true"><i></i></span>'
  }

  if (backdropsEl) {
    backdropsEl.replaceChildren()
    BACKDROPS.forEach(bd => {
      const b = makeEl('button', '', bd.label)
      b.type = 'button'
      b.dataset.backdrop = bd.id
      b.onclick = () => {
        if (state.backdrop === bd.id) return
        state.backdrop = bd.id
        syncBackdrop()
        scheduleAutoSave()
      }
      backdropsEl.append(b)
    })
  }

  if (templatesEl) {
    templatesEl.replaceChildren()
    TEMPLATE_LIST.forEach(tpl => {
      const b = makeEl('button', '', tpl.label)
      b.type = 'button'
      b.dataset.template = tpl.id
      b.onclick = () => applyTemplate(tpl.id)
      templatesEl.append(b)
    })
    const surpriseBtn = makeEl('button', 'st-surprise-pill', 'Kejutkan ✨')
    surpriseBtn.type = 'button'
    surpriseBtn.title = 'Ganti nuansa warna & acak susunan'
    surpriseBtn.onclick = () => {
      const pool = HARMONIES
      const pick = pool[Math.floor(Math.random() * pool.length)]
      if (!list().length) {
        applyTemplate('bunga')
      }
      change(() => {
        state.paperType = pick.paperType
        state.paperColor = pick.paperColor
        state.tieStyle = pick.tieStyle
        state.tieMat = pick.tieMat
        state.tieColor = pick.tieColor
        state.seed = (((state.seed || 1) + 211 + Math.floor(Math.random() * 500)) % 65535) + 1
        activeHarmonyId = pick.id
        let i = 0
        for (const it of state.items) {
          const sh = getShapeById(it.shapeId)
          if (sh?.cat === 'bunga' && sh.tintable) {
            it.colorHex = i % 3 === 2 ? pick.accentHex : pick.flowerHex
            i++
          }
        }
      })
      tell(`Nuansa ${pick.name} & susunan baru ✨`, 1800)
    }
    templatesEl.append(surpriseBtn)
  }

  // -------------------------------------------------------------------------
  // 3 Clean Bottom-Bar Views: picker, holder, card
  // -------------------------------------------------------------------------
  const pageMap = {}
  if (pagesEl) {
    pagesEl.replaceChildren()
    STUDIO_TABS.forEach(t => {
      const page = makeEl('div', 'st-page')
      page.dataset.tab = t.id
      page.hidden = t.id !== 'picker'
      pagesEl.append(page)
      pageMap[t.id] = page
    })
  }

  function switchTab(tabIdOrIdx) {
    let targetId = 'picker'
    if (typeof tabIdOrIdx === 'number') {
      targetId = STUDIO_TABS[clamp(tabIdOrIdx, 0, STUDIO_TABS.length - 1)]?.id || 'picker'
    } else if (STUDIO_TABS.some(t => t.id === tabIdOrIdx)) {
      targetId = tabIdOrIdx
    }
    activeTabId = targetId
    Object.entries(pageMap).forEach(([id, node]) => {
      node.hidden = id !== targetId
    })
    bottomBarBtns.forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.tabTarget === targetId))
    })
    if (pagesEl) pagesEl.scrollTop = 0
  }

  bottomBarBtns.forEach(btn => {
    btn.onclick = () => switchTab(btn.dataset.tabTarget)
  })

  // ---- VIEW 1: PICKER (Bunchy quick-pick circular cards + categories) ----
  let catChipsHost, autoGreenBtn, tintRowHost, meaningEl, pickerGridHost
  let snackNoteBox, snackNoteInput, moneySummaryBox, moneyTotalEl, moneyBreakEl
  let renderedCards = []

  if (pageMap.picker) {
    const p = pageMap.picker

    const catRow = makeEl('div', 'st-cat-bar')
    catChipsHost = makeEl('div', 'st-cat-chips')
    catChipsHost.setAttribute('role', 'tablist')
    catChipsHost.setAttribute('aria-label', 'Kategori isi buket')
    PICKER_CATEGORIES.forEach(cat => {
      const b = makeEl('button', 'st-cat-chip', cat.label)
      b.type = 'button'
      b.dataset.cat = cat.id
      b.setAttribute('role', 'tab')
      b.setAttribute('aria-selected', String(cat.id === activePickerCat))
      b.onclick = () => {
        activePickerCat = cat.id
        renderPickerCategory()
      }
      catChipsHost.append(b)
    })

    autoGreenBtn = makeEl('button', 'st-auto-green', 'Daun Otomatis')
    autoGreenBtn.type = 'button'
    autoGreenBtn.setAttribute('aria-pressed', String(state.autoGreenery))
    autoGreenBtn.title = 'Tambahkan bingkai daun hijau alami secara otomatis'
    autoGreenBtn.onclick = () => {
      change(() => {
        state.autoGreenery = !state.autoGreenery
      })
      tell(state.autoGreenery ? 'Daun otomatis aktif.' : 'Daun otomatis dimatikan.', 1400)
    }

    catRow.append(catChipsHost, autoGreenBtn)

    tintRowHost = makeEl('div', 'st-tint-row')
    meaningEl = makeEl('p', 'st-meaning', '')

    pickerGridHost = makeEl('div', 'st-bunchy-grid')
    pickerGridHost.setAttribute('aria-label', 'Pilihan isi buket')

    snackNoteBox = makeEl('div', 'st-snack-note')
    snackNoteBox.append(makeEl('small', '', 'Ilustrasi generik tanpa logo merek · tulis merek pilihan di bawah.'))
    snackNoteInput = document.createElement('input')
    snackNoteInput.type = 'text'
    snackNoteInput.id = 'snackNote'
    snackNoteInput.maxLength = 80
    snackNoteInput.placeholder = 'Contoh: cokelat batang 2, wafer cokelat 2, keripik biru 1'
    snackNoteInput.oninput = () => {
      state.snackNote = snackNoteInput.value.slice(0, 80)
      updateOutputs()
      scheduleAutoSave()
    }
    snackNoteBox.append(snackNoteInput)

    moneySummaryBox = makeEl('div', 'st-money-box')
    moneySummaryBox.id = 'money-summary'
    moneyTotalEl = makeEl('strong', '', 'Belum ada kipas uang di rancangan')
    moneyBreakEl = makeEl('small', '')
    const moneyWarn = makeEl(
      'small',
      'st-money-warn',
      'ILUSTRASI / CONTOH (bukan uang asli) · nominal belum termasuk jasa rangkai & bahan — konfirmasi admin.'
    )
    moneySummaryBox.append(moneyTotalEl, moneyBreakEl, moneyWarn)

    p.append(catRow, tintRowHost, meaningEl, pickerGridHost, snackNoteBox, moneySummaryBox)
  }

  function addItem(spec) {
    if (list().length >= MAX_ITEMS) {
      tell(`Maksimal ${MAX_ITEMS} tangkai/isi per buket.`, 2000)
      return
    }
    const shape = getShapeById(spec.shapeId)
    if (!shape) return
    const item = {
      uid: nextUid++,
      shapeId: shape.id,
      colorHex: (spec.colorHex || shape.defaultHex).toLowerCase()
    }
    if (shape.id === 'money_fan') {
      item.denomId = spec.denomId || '50k'
    } else if (spec.denomId) {
      item.denomId = spec.denomId
    }
    try { navigator.vibrate?.(6) } catch {}
    change(() => {
      state.items.push(item)
    })
  }

  function removeMatchingLast(matcher) {
    for (let i = state.items.length - 1; i >= 0; i--) {
      if (matcher(state.items[i])) {
        removeItemByUid(state.items[i].uid, false)
        return
      }
    }
  }

  function makeCircleCard({ label, shapeId, colorHex, denomId = null, matchFn, addSpec }) {
    const wrap = makeEl('div', 'st-pick-card')
    const mainBtn = document.createElement('button')
    mainBtn.type = 'button'
    mainBtn.className = 'st-pick-btn'
    mainBtn.setAttribute('aria-label', `Tambah ${label}`)

    const thumb = makeEl('span', 'st-pick-thumb')
    const img = document.createElement('img')
    img.draggable = false
    img.alt = ''
    if (loaded) {
      const url = getShapePreviewUrl(shapeId, colorHex, denomId)
      if (url) img.src = url
    }
    thumb.append(img)

    const badge = makeEl('span', 'st-pick-badge', '+')
    badge.setAttribute('aria-hidden', 'true')
    const text = makeEl('span', 'st-pick-label', label)
    mainBtn.append(badge, thumb, text)
    mainBtn.onclick = () => addItem(addSpec)

    const minusBtn = makeEl('button', 'st-pick-minus', '−')
    minusBtn.type = 'button'
    minusBtn.hidden = true
    minusBtn.setAttribute('aria-label', `Kurangi ${label}`)
    minusBtn.onclick = e => {
      e.stopPropagation()
      removeMatchingLast(matchFn)
    }

    wrap.append(mainBtn, minusBtn)
    return { wrap, img, badge, minusBtn, shapeId, colorHex, denomId, matchFn }
  }

  function renderTintControls(catId) {
    if (!tintRowHost) return
    const palette = ITEM_PALETTES[catId]
    if (!palette || catId === 'populer' || catId === 'uang' || catId === 'daun') {
      tintRowHost.hidden = true
      tintRowHost.replaceChildren()
      return
    }
    tintRowHost.hidden = false
    tintRowHost.replaceChildren()
    tintRowHost.append(makeEl('span', 'st-tint-label', 'Warna:'))
    const targetHex = String(activeTints[catId] || '').toLowerCase()
    palette.forEach(sw => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'dot'
      b.title = sw.name
      b.setAttribute('aria-label', `Warna ${catId} ${sw.name}`)
      b.setAttribute('aria-pressed', String(sw.hex.toLowerCase() === targetHex))
      b.style.setProperty('--c', sw.hex)
      b.onclick = () => {
        activeTints[catId] = sw.hex
        renderPickerCategory()
      }
      tintRowHost.append(b)
    })
  }

  function renderPickerCategory() {
    if (!pickerGridHost) return
    if (catChipsHost) {
      Array.from(catChipsHost.children).forEach(b => {
        b.setAttribute('aria-selected', String(b.dataset.cat === activePickerCat))
      })
    }

    renderTintControls(activePickerCat)

    if (meaningEl) {
      if (activePickerCat === 'bunga' || activePickerCat === 'aksesoris') {
        const sw = (ITEM_PALETTES[activePickerCat] || []).find(
          s => s.hex.toLowerCase() === String(activeTints[activePickerCat] || '').toLowerCase()
        )
        meaningEl.hidden = !sw?.meaning
        meaningEl.textContent = sw ? `${sw.name}: ${sw.meaning}` : ''
      } else {
        meaningEl.hidden = true
        meaningEl.textContent = ''
      }
    }

    if (snackNoteBox) snackNoteBox.hidden = activePickerCat !== 'snack'
    if (moneySummaryBox) moneySummaryBox.hidden = activePickerCat !== 'uang'

    pickerGridHost.replaceChildren()
    renderedCards = []

    if (activePickerCat === 'populer') {
      QUICK_FLOWER_PICKS.forEach(pick => {
        const card = makeCircleCard({
          label: pick.label,
          shapeId: pick.shapeId,
          colorHex: pick.colorHex,
          matchFn: it => it.shapeId === pick.shapeId && sameColor(it.colorHex, pick.colorHex, 24),
          addSpec: { shapeId: pick.shapeId, colorHex: pick.colorHex }
        })
        pickerGridHost.append(card.wrap)
        renderedCards.push(card)
      })
    } else if (activePickerCat === 'uang') {
      MONEY_DENOMS.forEach(d => {
        const card = makeCircleCard({
          label: `${d.label} (Contoh)`,
          shapeId: 'money_fan',
          colorHex: d.hex,
          denomId: d.id,
          matchFn: it => it.shapeId === 'money_fan' && it.denomId === d.id,
          addSpec: { shapeId: 'money_fan', colorHex: d.hex, denomId: d.id }
        })
        pickerGridHost.append(card.wrap)
        renderedCards.push(card)
      })
    } else {
      const shapes = SHAPES.filter(s => s.cat === activePickerCat)
      shapes.forEach(shape => {
        const col = shape.tintable ? (activeTints[activePickerCat] || shape.defaultHex) : shape.defaultHex
        const card = makeCircleCard({
          label: shape.name,
          shapeId: shape.id,
          colorHex: col,
          matchFn: it => it.shapeId === shape.id,
          addSpec: { shapeId: shape.id, colorHex: col }
        })
        pickerGridHost.append(card.wrap)
        renderedCards.push(card)
      })
    }

    syncPickerBadges()
  }

  function refreshPickerThumbnails() {
    if (!loaded) return
    renderedCards.forEach(c => {
      const url = getShapePreviewUrl(c.shapeId, c.colorHex, c.denomId)
      if (url && c.img.src !== url) c.img.src = url
    })
  }

  function syncPickerBadges() {
    const items = list()
    renderedCards.forEach(c => {
      const n = items.filter(c.matchFn).length
      if (n > 0) {
        c.badge.textContent = String(n)
        c.badge.classList.add('is-count')
        c.minusBtn.hidden = false
        c.wrap.classList.add('is-added')
      } else {
        c.badge.textContent = '+'
        c.badge.classList.remove('is-count')
        c.minusBtn.hidden = true
        c.wrap.classList.remove('is-added')
      }
    })
  }

  // ---- VIEW 2: HOLDER (Containers, Paper, Ribbon, Harmonies, Color-Match) ----
  const containerBtns = []
  const harmonyHosts = []
  let paperSummaryEl, paperTypesHost, paperColorsHost
  let tieSummaryEl, tieStylesHost, tieMatsHost, tieColorsHost
  let cmStatusEl, cmResultWrap, cmPreviewImg, cmSwatchesEl, cmReasonEl, cmStrategyEl, cmApplyBtn

  function buildHarmonyGrid() {
    const grid = makeEl('div', 'st-harmonies')
    HARMONIES.forEach(h => {
      const b = document.createElement('button')
      b.type = 'button'
      b.dataset.harmony = h.id
      b.title = h.desc
      const paperHex = PAPER_TYPES[h.paperType]?.colors[h.paperColor]?.hex || '#f5cad8'
      const tieHex = TIE_COLORS[h.tieColor]?.hex || '#8da484'
      b.innerHTML = `<strong>${h.name}</strong><span class="st-dots" aria-hidden="true"><i style="background:${paperHex}"></i><i style="background:${tieHex}"></i><i style="background:${h.flowerHex}"></i></span>`
      b.onclick = () => applyHarmony(h.id)
      grid.append(b)
    })
    return grid
  }

  if (pageMap.holder) {
    const p = pageMap.holder

    // Containers
    const secCon = makeEl('div', 'st-section')
    const conHead = makeEl('div', 'st-subhead', 'Wadah')
    const conDesc = makeEl('span', '', containerInfo().desc)
    conHead.append(conDesc)
    const conGrid = makeEl('div', 'st-container-grid')
    CONTAINERS.forEach(con => {
      const b = document.createElement('button')
      b.type = 'button'
      b.dataset.container = con.id
      b.innerHTML = `<strong>${con.label}</strong><small>${con.desc}</small>`
      b.onclick = () => {
        if (state.container === con.id) return
        change(() => {
          state.container = con.id
        })
      }
      conGrid.append(b)
      containerBtns.push({ btn: b, con, descEl: conDesc })
    })
    secCon.append(conHead, conGrid)

    // Paper Types & Colors
    const secPaper = makeEl('div', 'st-section')
    const pHead = makeEl('div', 'st-subhead', 'Kertas')
    paperSummaryEl = makeEl('span', '')
    pHead.append(paperSummaryEl)
    paperTypesHost = makeEl('div', 'sw-pills')
    paperTypesHost.id = 'paperTypes'
    PAPER_TYPES.forEach((pt, i) => {
      const b = makeEl('button', '', pt.name)
      b.type = 'button'
      b.onclick = () => {
        if (state.paperType === i) return
        change(() => {
          state.paperType = i
          state.paperColor = Math.min(state.paperColor, PAPER_TYPES[i].colors.length - 1)
          activeHarmonyId = null
        })
      }
      paperTypesHost.append(b)
    })
    paperColorsHost = makeEl('div', 'sw-colors')
    paperColorsHost.id = 'paperColors'
    secPaper.append(pHead, paperTypesHost, makeEl('div', 'sw-sublabel', 'Warna kertas'), paperColorsHost)

    // Ribbon 3x3x8
    const secTie = makeEl('div', 'st-section')
    const tHead = makeEl('div', 'st-subhead', 'Pita')
    tieSummaryEl = makeEl('span', '')
    tHead.append(tieSummaryEl)
    tieStylesHost = makeEl('div', 'sw-pills')
    TIE_STYLES.forEach((ts, i) => {
      const b = makeEl('button', '', ts.name)
      b.type = 'button'
      b.onclick = () => {
        if (state.tieStyle === i) return
        change(() => {
          state.tieStyle = i
          activeHarmonyId = null
        })
      }
      tieStylesHost.append(b)
    })
    tieMatsHost = makeEl('div', 'sw-pills')
    TIE_MATS.forEach((tm, i) => {
      const b = makeEl('button', '', tm.name)
      b.type = 'button'
      b.onclick = () => {
        if (state.tieMat === i) return
        change(() => {
          state.tieMat = i
          activeHarmonyId = null
        })
      }
      tieMatsHost.append(b)
    })
    tieColorsHost = makeEl('div', 'sw-colors')
    TIE_COLORS.forEach((tc, i) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'dot'
      b.title = tc.name
      b.setAttribute('aria-label', 'Warna pita ' + tc.name)
      b.style.setProperty('--c', tc.hex)
      b.onclick = () => {
        if (state.tieColor === i) return
        change(() => {
          state.tieColor = i
          activeHarmonyId = null
        })
      }
      tieColorsHost.append(b)
    })
    secTie.append(
      tHead,
      tieStylesHost,
      makeEl('div', 'sw-sublabel', 'Bahan pita'),
      tieMatsHost,
      makeEl('div', 'sw-sublabel', 'Warna pita'),
      tieColorsHost
    )

    // Harmonies
    const secHarm = makeEl('div', 'st-section')
    const hHead = makeEl('div', 'st-subhead', 'Serasikan Warna')
    hHead.append(makeEl('span', '', '1 ketuk harmonis'))
    const hGrid = buildHarmonyGrid()
    harmonyHosts.push(hGrid)
    secHarm.append(hHead, hGrid)

    // Auto Color-Match Outfit (local Canvas API)
    const secCM = makeEl('div', 'st-section')
    const cmHead = makeEl('div', 'st-subhead', 'Auto Color-Match Outfit')
    cmHead.append(makeEl('span', '', 'Lokal di browser'))
    const cmPanel = makeEl('div', 'st-colormatch-panel')
    const cmLabel = document.createElement('label')
    const cmInput = document.createElement('input')
    cmInput.type = 'file'
    cmInput.accept = 'image/*'
    cmLabel.append(document.createTextNode('Cocokkan dari Foto Outfit / Kebaya'), cmInput)
    cmStatusEl = makeEl('small', '', 'Unggah foto baju/kebaya untuk menyarankan kertas, pita, dan bunga serasi.')
    cmResultWrap = makeEl('div', 'st-cm-result')
    cmResultWrap.hidden = true
    cmPreviewImg = document.createElement('img')
    cmPreviewImg.alt = 'Pratinjau foto outfit'
    cmSwatchesEl = makeEl('div', 'st-cm-swatches')
    cmStrategyEl = makeEl('strong', 'st-cm-title')
    cmReasonEl = makeEl('small', 'st-cm-reason')
    cmApplyBtn = makeEl('button', 'st-cm-apply', 'Terapkan ke Buket')
    cmApplyBtn.type = 'button'
    cmApplyBtn.onclick = () => {
      if (!lastColorMatch) return
      const res = lastColorMatch
      change(() => {
        state.paperType = clamp(res.paperType | 0, 0, PAPER_TYPES.length - 1)
        state.paperColor = clamp(res.paperColor | 0, 0, (PAPER_TYPES[state.paperType]?.colors.length || 1) - 1)
        state.tieStyle = clamp(res.tieStyle | 0, 0, TIE_STYLES.length - 1)
        state.tieMat = clamp(res.tieMat | 0, 0, TIE_MATS.length - 1)
        state.tieColor = clamp(res.tieColor | 0, 0, TIE_COLORS.length - 1)
        activeHarmonyId = null
        activeTints.bunga = res.flowerHex
        for (const it of state.items) {
          const sh = getShapeById(it.shapeId)
          if (sh?.cat === 'bunga' && sh.tintable) it.colorHex = res.flowerHex
        }
      })
      tell(`Palet "${res.strategyLabel}" diterapkan ke buket.`)
    }
    cmResultWrap.append(cmPreviewImg, cmSwatchesEl, cmStrategyEl, cmReasonEl, cmApplyBtn)

    cmInput.onchange = async () => {
      const file = cmInput.files?.[0]
      if (!file) return
      cmStatusEl.textContent = 'Menganalisis warna dominan foto…'
      cmResultWrap.hidden = true
      try {
        const res = await analyzeOutfitImage(file)
        lastColorMatch = res
        cmPreviewImg.src = res.previewUrl
        cmSwatchesEl.replaceChildren()
        for (const hx of res.extractedHexes) {
          const chip = makeEl('span', 'st-cm-chip')
          const dot = document.createElement('i')
          dot.style.background = hx
          chip.append(dot, document.createTextNode(hx.toUpperCase()))
          cmSwatchesEl.append(chip)
        }
        cmStrategyEl.textContent = `${res.strategyLabel} · Dominan ${res.dominantName}`
        cmReasonEl.textContent = res.reason
        cmResultWrap.hidden = false
        cmStatusEl.textContent = 'Analisis selesai (100% lokal, foto tidak diunggah).'
      } catch (err) {
        lastColorMatch = null
        cmResultWrap.hidden = true
        cmStatusEl.textContent = err?.message || 'Gagal membaca warna foto.'
      } finally {
        cmInput.value = ''
      }
    }

    cmPanel.append(cmLabel, cmStatusEl, cmResultWrap)
    secCM.append(cmHead, cmPanel)

    p.append(secCon, secPaper, secTie, secHarm, secCM)
  }

  // ---- VIEW 3: CARD (Greeting generator, live mini card, WA options) ----
  let noteInput, lengthEl, surpriseCb, budgetSelect, ideasHost
  const fulfillBtns = []
  const recipientBtns = []
  const toneBtns = []

  function renderGreetingIdeas() {
    if (!ideasHost) return
    recipientBtns.forEach(({ btn, rec }) => btn.setAttribute('aria-pressed', String(rec === greetingRecipient)))
    toneBtns.forEach(({ btn, tone }) => btn.setAttribute('aria-pressed', String(tone === greetingTone)))
    ideasHost.replaceChildren()
    const ideas = GREETING_IDEAS[greetingRecipient]?.[greetingTone] || []
    ideas.forEach(txt => {
      const b = makeEl('button', 'st-idea-btn', `“${txt}”`)
      b.type = 'button'
      b.onclick = () => {
        state.note = txt.slice(0, 160)
        if (noteInput) noteInput.value = state.note
        sync()
        scheduleAutoSave()
      }
      ideasHost.append(b)
    })
  }

  if (pageMap.card) {
    const p = pageMap.card

    const genWrap = makeEl('div', 'st-greeting-gen')
    const gHead = makeEl('div', 'st-subhead', 'Ide Kartu Ucapan')
    gHead.append(makeEl('span', '', 'Ketuk untuk mengisi'))
    const recRow = makeEl('div', 'st-gen-row')
    GREETING_RECIPIENTS.forEach(rec => {
      const b = makeEl('button', '', rec)
      b.type = 'button'
      b.setAttribute('aria-pressed', String(rec === greetingRecipient))
      b.onclick = () => {
        greetingRecipient = rec
        renderGreetingIdeas()
      }
      recRow.append(b)
      recipientBtns.push({ btn: b, rec })
    })
    const toneRow = makeEl('div', 'st-gen-row')
    GREETING_TONES.forEach(tone => {
      const b = makeEl('button', '', tone)
      b.type = 'button'
      b.setAttribute('aria-pressed', String(tone === greetingTone))
      b.onclick = () => {
        greetingTone = tone
        renderGreetingIdeas()
      }
      toneRow.append(b)
      toneBtns.push({ btn: b, tone })
    })
    ideasHost = makeEl('div', 'st-ideas')
    genWrap.append(gHead, recRow, toneRow, ideasHost)

    const noteHead = makeEl('div', 'st-subhead', 'Pesan di Kartu')
    lengthEl = makeEl('span', '', '0/160')
    noteHead.append(lengthEl)

    noteInput = document.createElement('textarea')
    noteInput.id = 'note'
    noteInput.rows = 3
    noteInput.maxLength = 160
    noteInput.placeholder = 'Tulis pesan singkat — akan tampil langsung sebagai kartu mini di buket.'
    noteInput.oninput = () => {
      state.note = noteInput.value.slice(0, 160)
      stage.setVisualOptions(visualOpts())
      if (lengthEl) lengthEl.textContent = `${state.note.length}/160`
      if (cardDotEl) cardDotEl.hidden = !state.note.trim()
      updateOutputs()
      scheduleAutoSave()
    }

    const waOpts = makeEl('div', 'st-wa-opts')
    const surpLbl = document.createElement('label')
    surpriseCb = document.createElement('input')
    surpriseCb.type = 'checkbox'
    surpriseCb.id = 'optSurprise'
    surpriseCb.onchange = () => {
      state.surpriseGift = surpriseCb.checked
      updateOutputs()
      scheduleAutoSave()
    }
    surpLbl.append(surpriseCb, document.createTextNode('Kado kejutan (tanpa nota)'))

    const fulfillWrap = makeEl('div', 'st-fulfill-row')
    ;[['pickup', 'Ambil di toko'], ['delivery', 'Kurir / Ojol']].forEach(([val, lbl]) => {
      const l = document.createElement('label')
      const r = document.createElement('input')
      r.type = 'radio'
      r.name = 'srFulfill'
      r.value = val
      r.checked = state.fulfillment === val
      r.onchange = () => {
        if (!r.checked) return
        state.fulfillment = val
        updateOutputs()
        scheduleAutoSave()
      }
      l.append(r, document.createTextNode(lbl))
      fulfillWrap.append(l)
      fulfillBtns.push({ radio: r, val })
    })

    budgetSelect = document.createElement('select')
    budgetSelect.className = 'st-select'
    budgetSelect.id = 'optBudget'
    budgetSelect.setAttribute('aria-label', 'Patokan budget')
    BUDGET_HINTS.forEach(bh => {
      const opt = document.createElement('option')
      opt.value = bh
      opt.textContent = bh === 'Belum ditentukan' ? 'Budget: fleksibel' : bh
      budgetSelect.append(opt)
    })
    budgetSelect.onchange = () => {
      state.budgetHint = budgetSelect.value
      updateOutputs()
      scheduleAutoSave()
    }

    waOpts.append(surpLbl, fulfillWrap, budgetSelect)
    p.append(genWrap, noteHead, noteInput, waOpts)
    renderGreetingIdeas()
  }

  // -------------------------------------------------------------------------
  // Stem Summary Sheet (click #count pill)
  // -------------------------------------------------------------------------
  function renderStemSheet() {
    if (!sheetListEl || !sheetTitleEl) return
    const items = list()
    const sc = computeScale(items)
    sheetTitleEl.textContent = `${items.length} / ${MAX_ITEMS} isi · ${sc.level}`
    sheetListEl.replaceChildren()

    if (!items.length) {
      sheetListEl.append(makeEl('li', 'st-sheet-empty', 'Belum ada isi di buket. Ketuk kartu bunga untuk mulai menyusun.'))
      return
    }

    const grouped = new Map()
    for (const it of items) {
      const sh = getShapeById(it.shapeId)
      if (!sh) continue
      const key = it.shapeId === 'money_fan'
        ? `money_fan:${it.denomId || '50k'}`
        : `${it.shapeId}:${it.colorHex.toLowerCase()}`
      if (!grouped.has(key)) {
        grouped.set(key, {
          key,
          shapeId: it.shapeId,
          colorHex: it.colorHex,
          denomId: it.denomId || null,
          label: it.shapeId === 'money_fan'
            ? `Kipas ${MONEY_DENOMS.find(d => d.id === it.denomId)?.label || 'Rp50rb'} (Contoh)`
            : `${sh.name}${sh.tintable ? ' · ' + (findColorName(it.colorHex) || it.colorHex) : ''}`,
          count: 0
        })
      }
      grouped.get(key).count++
    }

    for (const g of grouped.values()) {
      const li = makeEl('li', 'st-sheet-row')
      const thumb = document.createElement('img')
      thumb.alt = ''
      thumb.src = loaded ? (getShapePreviewUrl(g.shapeId, g.colorHex, g.denomId) || '') : ''
      const name = makeEl('span', 'st-sheet-name', g.label)

      const ctrl = makeEl('div', 'st-stepper')
      const dec = makeEl('button', '', '−')
      dec.type = 'button'
      dec.setAttribute('aria-label', `Kurangi ${g.label}`)
      dec.onclick = () => {
        removeMatchingLast(it =>
          g.shapeId === 'money_fan'
            ? it.shapeId === 'money_fan' && it.denomId === g.denomId
            : it.shapeId === g.shapeId && it.colorHex.toLowerCase() === g.colorHex.toLowerCase()
        )
      }
      const qty = makeEl('strong', '', String(g.count))
      const inc = makeEl('button', '', '+')
      inc.type = 'button'
      inc.disabled = items.length >= MAX_ITEMS
      inc.setAttribute('aria-label', `Tambah ${g.label}`)
      inc.onclick = () => addItem({ shapeId: g.shapeId, colorHex: g.colorHex, denomId: g.denomId })
      ctrl.append(dec, qty, inc)

      li.append(thumb, name, ctrl)
      sheetListEl.append(li)
    }
  }

  // -------------------------------------------------------------------------
  // State <-> DOM <-> Stage Sync
  // -------------------------------------------------------------------------
  function visualOpts() {
    return {
      note: state.note,
      paperType: state.paperType,
      paperColor: state.paperColor,
      tieStyle: state.tieStyle,
      tieMat: state.tieMat,
      tieColor: state.tieColor
    }
  }

  function syncPaperColorSwatches() {
    if (!paperColorsHost) return
    const pt = PAPER_TYPES[state.paperType] || PAPER_TYPES[0]
    if (lastRenderedPaperType !== state.paperType) {
      lastRenderedPaperType = state.paperType
      paperColorsHost.replaceChildren()
      pt.colors.forEach((pc, i) => {
        const b = document.createElement('button')
        b.type = 'button'
        b.className = 'dot'
        b.title = pc.name
        b.setAttribute('aria-label', 'Warna kertas ' + pc.name)
        b.style.setProperty('--c', pc.hex)
        b.onclick = () => {
          if (state.paperColor === i) return
          change(() => {
            state.paperColor = i
            activeHarmonyId = null
          })
        }
        paperColorsHost.append(b)
      })
    }
    Array.from(paperColorsHost.children).forEach((b, i) => {
      b.setAttribute('aria-pressed', String(state.paperColor === i))
    })
  }

  function syncBackdrop() {
    if (deskEl) deskEl.dataset.backdrop = state.backdrop
    if (backdropsEl) {
      Array.from(backdropsEl.children).forEach(b => {
        b.setAttribute('aria-pressed', String(b.dataset.backdrop === state.backdrop))
      })
    }
  }

  function syncTemplates() {
    if (!templatesEl) return
    Array.from(templatesEl.children).forEach(b => {
      if (b.dataset.template) {
        b.setAttribute('aria-pressed', String(b.dataset.template === activeTemplateId))
      }
    })
  }

  function syncHarmonies() {
    harmonyHosts.forEach(host => {
      Array.from(host.children).forEach(b => {
        b.setAttribute('aria-pressed', String(b.dataset.harmony === activeHarmonyId))
      })
    })
  }

  function syncScaleBadge() {
    const sc = computeScale(list())
    if (scaleEl) {
      const lbl = scaleEl.querySelector('.st-scale-label')
      const bar = scaleEl.querySelector('.st-scale-bar > i')
      if (lbl) lbl.textContent = sc.level
      if (bar) bar.style.setProperty('--scale-pct', `${sc.pct}%`)
      scaleEl.title = `${sc.level} (${sc.count} isi) — ${sc.desc}`
    }
    return sc
  }

  function syncLiveBranch() {
    try {
      const saved = localStorage.getItem('jasmine.branch')
      if (saved === '0' || saved === '1') {
        STORE.branchIndex = Number(saved)
      }
    } catch {}
    return STORE.address?.name || ''
  }

  function updateOutputs() {
    syncLiveBranch()
    const total = list().length
    const summary = summarizeCategories()
    const scale = computeScale(list())
    const code = makeDraftCode(state)
    const { pc } = paperInfo()
    const { col: tieCol } = tieInfo()

    if (lengthEl) lengthEl.textContent = `${state.note.length}/160`
    if (cardDotEl) cardDotEl.hidden = !state.note.trim()

    if (moneyTotalEl && moneyBreakEl) {
      if (summary.moneySheets > 0) {
        moneyTotalEl.textContent = `Total simulasi: ${summary.moneySheets} lembar · ${formatRupiah(summary.moneyTotal)}`
        moneyBreakEl.textContent = summary.uangText
      } else {
        moneyTotalEl.textContent = 'Belum ada kipas uang di rancangan'
        moneyBreakEl.textContent = ''
      }
    }

    if (waBtn) {
      waBtn.textContent = total ? `Pesan Buket Ini (${total}) ↗` : 'Tambah isi dulu'
      waBtn.setAttribute('aria-disabled', String(!total))

      const catLines = [
        summary.bungaText ? `• Bunga: ${summary.bungaText}` : '',
        summary.daunText ? `• Daun pilihan: ${summary.daunText}` : '',
        summary.snackText ? `• Snack: ${summary.snackText}` : '',
        summary.aksesorisText ? `• Aksesoris: ${summary.aksesorisText}` : '',
        summary.moneySheets > 0
          ? `• Uang (ilustrasi contoh, bukan uang asli): ${summary.moneySheets} lembar (${summary.uangText}, simulasi ${formatRupiah(summary.moneyTotal)})`
          : ''
      ].filter(Boolean)

      const fullLink = buildShareUrl(true)
      const waShareLink = fullLink.length <= 360 ? fullLink : buildShareUrl(false)

      const lines = [
        `Halo ${STORE.brandName}! Boleh cek stok & estimasi harga racikan custom ini?`,
        `Kode Racikan: ${code}`,
        `Inspirasi: ${inspirationLabel()}`,
        `Skala: ${scale.level} (${scale.count} tangkai/isi · ${state.autoGreenery ? 'daun otomatis aktif' : 'tanpa daun otomatis'} · seed #${state.seed})`,
        `Wadah & Kertas: ${containerInfo().label} · ${paperLabel()} (${pc.hex})`,
        `Pita: ${tieLabel()} (${tieCol.hex})`,
        catLines.length ? 'Daftar isi:\n' + catLines.join('\n') : '',
        state.snackNote.trim() ? `Catatan merek snack: ${state.snackNote.trim()}` : '',
        state.note.trim() ? `Ucapan: "${state.note.trim()}"` : '',
        state.surpriseGift ? 'Kado kejutan: Ya (tanpa nota harga)' : '',
        `Pengambilan: ${state.fulfillment === 'delivery' ? 'Kirim Kurir / Ojol' : 'Ambil di Toko'}`,
        state.budgetHint && state.budgetHint !== 'Belum ditentukan' ? `Patokan budget: ${state.budgetHint}` : '',
        waShareLink.length <= 360 ? `Tautan racikan: ${waShareLink}` : ''
      ].filter(Boolean)

      if (total) waBtn.href = STORE.whatsappUrl(lines.join('\n'))
      else waBtn.removeAttribute('href')
    }
  }

  function sync() {
    const total = list().length
    const sc = syncScaleBadge()

    if (countEl) {
      countEl.textContent = `${total} tangkai · ${sc.level} ▾`
    }

    syncBackdrop()
    syncTemplates()
    syncHarmonies()

    if (undoBtn) undoBtn.disabled = !previous.length
    if (redoBtn) {
      redoBtn.hidden = !future.length
      redoBtn.disabled = !future.length
    }
    if (shuffleBtn) shuffleBtn.disabled = total < 2

    if (tapoutEl) {
      tapoutEl.classList.toggle('is-hidden', hasTappedOut || total === 0 || Boolean(statusEl?.textContent))
    }

    studioEl?.querySelectorAll('.js-clear').forEach(b => {
      b.disabled = !total
    })

    if (saveBtn) {
      if (!loaded) {
        saveBtn.disabled = true
        saveBtn.textContent = 'Memuat…'
      } else {
        saveBtn.disabled = !total
        saveBtn.textContent = 'Unduh Blueprint PNG ↓'
      }
    }

    if (autoGreenBtn) {
      autoGreenBtn.setAttribute('aria-pressed', String(state.autoGreenery))
    }

    containerBtns.forEach(({ btn, con, descEl }) => {
      const active = state.container === con.id
      btn.setAttribute('aria-pressed', String(active))
      if (active && descEl) descEl.textContent = con.desc
    })

    if (paperSummaryEl) {
      const { pc } = paperInfo()
      paperSummaryEl.textContent = `${paperLabel()} (${pc.hex})`
    }
    if (paperTypesHost) {
      Array.from(paperTypesHost.children).forEach((b, i) => {
        b.setAttribute('aria-pressed', String(state.paperType === i))
      })
    }
    syncPaperColorSwatches()

    if (tieSummaryEl) tieSummaryEl.textContent = tieLabel()
    if (tieStylesHost) {
      Array.from(tieStylesHost.children).forEach((b, i) => b.setAttribute('aria-pressed', String(state.tieStyle === i)))
    }
    if (tieMatsHost) {
      Array.from(tieMatsHost.children).forEach((b, i) => b.setAttribute('aria-pressed', String(state.tieMat === i)))
    }
    if (tieColorsHost) {
      Array.from(tieColorsHost.children).forEach((b, i) => b.setAttribute('aria-pressed', String(state.tieColor === i)))
    }

    if (snackNoteInput && snackNoteInput.value !== state.snackNote) {
      snackNoteInput.value = state.snackNote
    }
    if (noteInput && noteInput.value !== state.note) {
      noteInput.value = state.note
    }
    if (surpriseCb) surpriseCb.checked = Boolean(state.surpriseGift)
    fulfillBtns.forEach(({ radio, val }) => {
      radio.checked = state.fulfillment === val
    })
    if (budgetSelect && budgetSelect.value !== state.budgetHint) {
      budgetSelect.value = state.budgetHint
    }

    syncPickerBadges()
    if (sheetOpen) renderStemSheet()
    updateOutputs()

    currentScene = buildArrangement({
      items: state.items,
      containerId: state.container,
      autoGreenery: state.autoGreenery,
      seed: state.seed
    })
    stage.setVisualOptions(visualOpts())
    stage.setScene(currentScene)
  }

  // Keyboard shortcuts when focus is inside #studio
  studioEl?.addEventListener('keydown', e => {
    const tag = e.target?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      if (e.shiftKey) rewind(future, previous)
      else rewind(previous, future)
    } else if (e.key === 'Escape' && sheetOpen) {
      setSheetOpen(false)
    } else if ((e.key === 'Backspace' || e.key === 'Delete') && e.target === canvas && list().length) {
      e.preventDefault()
      removeItemByUid(list()[list().length - 1].uid, false)
    }
  })

  // -------------------------------------------------------------------------
  // Output Actions: Copy Share Link & Order Blueprint Ticket PNG (1100 × 1780)
  // -------------------------------------------------------------------------
  if (copyLinkBtn) {
    const defaultLabel = copyLinkBtn.textContent || 'Salin Link'
    let copyTimer = 0
    copyLinkBtn.onclick = async () => {
      const url = buildShareUrl(true)
      let copied = false
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(url)
          copied = true
        } catch {
          copied = false
        }
      }
      if (!copied) {
        try {
          const ta = document.createElement('textarea')
          ta.value = url
          ta.style.position = 'fixed'
          ta.style.opacity = '0'
          document.body.append(ta)
          ta.select()
          copied = document.execCommand('copy')
          ta.remove()
        } catch {
          copied = false
        }
      }
      clearTimeout(copyTimer)
      copyLinkBtn.textContent = copied ? 'Tersalin ✓' : 'Salin gagal'
      tell(copied ? 'Tautan racikan tersalin.' : 'Gagal menyalin tautan — coba dari HTTPS.')
      copyTimer = setTimeout(() => {
        copyLinkBtn.textContent = defaultLabel
      }, 2000)
    }
  }

  if (saveBtn) {
    saveBtn.onclick = () => {
      if (!loaded || !list().length) return
      const W = 1100
      const H = 1780
      const cv = document.createElement('canvas')
      cv.width = W
      cv.height = H
      const c = cv.getContext('2d')

      const code = makeDraftCode(state, 'JB')
      const scale = computeScale(list())
      const summary = summarizeCategories()
      const { pc } = paperInfo()
      const { col: tieCol } = tieInfo()
      const dateStr = new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(new Date())

      c.fillStyle = '#fff4ee'
      c.fillRect(0, 0, W, H)

      c.strokeStyle = '#ba883b'
      c.lineWidth = 3
      c.strokeRect(24, 24, W - 48, H - 48)
      c.strokeStyle = 'rgba(186, 136, 59, 0.52)'
      c.lineWidth = 1.2
      c.strokeRect(36, 36, W - 72, H - 72)
      for (const [dx, dy] of [[36, 36], [W - 36, 36], [36, H - 36], [W - 36, H - 36]]) {
        drawGoldDiamond(c, dx, dy, 6, '#ba883b')
      }

      c.textAlign = 'center'
      c.fillStyle = '#53172c'
      c.font = '600 50px "Fraunces", "Cormorant Garamond", Georgia, serif'
      c.fillText(STORE.brandName, W / 2, 92)

      c.fillStyle = '#8a5664'
      c.font = '600 16px "DM Sans", system-ui, sans-serif'
      c.fillText('ORDER BLUEPRINT  ·  PATOKAN VISUAL', W / 2, 126)

      c.strokeStyle = 'rgba(186, 136, 59, 0.55)'
      c.lineWidth = 1.4
      c.beginPath()
      c.moveTo(120, 148)
      c.lineTo(W / 2 - 22, 148)
      c.moveTo(W / 2 + 22, 148)
      c.lineTo(W - 120, 148)
      c.stroke()
      drawGoldDiamond(c, W / 2, 148, 5.5, '#ba883b')

      c.font = '700 20px "DM Sans", system-ui, sans-serif'
      c.fillStyle = '#702437'
      c.textAlign = 'left'
      c.fillText(`Kode: ${code}`, 76, 182)
      c.textAlign = 'right'
      c.font = '500 18px "DM Sans", system-ui, sans-serif'
      c.fillStyle = '#6c3b48'
      c.fillText(dateStr, W - 76, 182)

      // Clean cream mat housing full photorealistic bouquet render
      drawRoundedRect(c, 74, 200, W - 148, 902, 22)
      c.fillStyle = '#fffdf9'
      c.fill()
      c.strokeStyle = 'rgba(186, 136, 59, 0.42)'
      c.lineWidth = 1.8
      c.stroke()

      stage.renderStillTo(c, { x: 108, y: 210, width: 884, height: 884 }, currentScene, visualOpts())

      const lx = 74
      const maxW = 664
      let y = 1148

      const badgeTxt = `${scale.level} · ${scale.count} tangkai · ${containerInfo().label}`
      c.font = '600 19px "DM Sans", system-ui, sans-serif'
      const badgeW = Math.min(maxW, c.measureText(badgeTxt).width + 34)
      drawRoundedRect(c, lx, y - 26, badgeW, 38, 19)
      c.fillStyle = '#702437'
      c.fill()
      c.textAlign = 'left'
      c.fillStyle = '#fff8ee'
      c.fillText(badgeTxt, lx + 17, y)
      y += 46

      const drawSpecDot = (label, value, hex) => {
        c.beginPath()
        c.arc(lx + 11, y - 6, 10, 0, Math.PI * 2)
        c.fillStyle = hex
        c.fill()
        c.strokeStyle = 'rgba(71, 28, 35, 0.25)'
        c.lineWidth = 1.6
        c.stroke()

        c.font = '700 19px "DM Sans", system-ui, sans-serif'
        c.fillStyle = '#53172c'
        c.fillText(label, lx + 30, y)
        const offX = lx + 30 + c.measureText(label).width + 8
        c.font = '400 19px "DM Sans", system-ui, sans-serif'
        c.fillStyle = '#471c23'
        c.fillText(truncateLine(c, `${value} (${hex})`, maxW - (offX - lx)), offX, y)
        y += 34
      }
      drawSpecDot('Kertas:', paperLabel(), pc.hex)
      drawSpecDot('Pita:', tieLabel(), tieCol.hex)

      y += 4
      c.strokeStyle = 'rgba(112, 36, 55, 0.16)'
      c.lineWidth = 1.4
      c.beginPath()
      c.moveTo(lx, y)
      c.lineTo(lx + maxW, y)
      c.stroke()
      y += 30

      const writeCat = (title, body, color = '#471c23', maxL = 2) => {
        if (!body) return
        c.font = '700 17px "DM Sans", system-ui, sans-serif'
        c.fillStyle = '#702437'
        const tw = c.measureText(title + ' ').width
        c.fillText(title, lx, y)
        c.font = '400 17px "DM Sans", system-ui, sans-serif'
        c.fillStyle = color
        const lines = wrapCanvasLines(c, body, maxW - tw, maxL)
        lines.forEach((ln, idx) => {
          c.fillText(ln, idx === 0 ? lx + tw : lx, y)
          y += 24
        })
        y += 4
      }
      writeCat('Bunga:', summary.bungaText, '#471c23', 3)
      writeCat('Daun:', summary.daunText, '#471c23', 2)
      writeCat('Snack:', summary.snackText, '#471c23', 2)
      writeCat('Aksesoris:', summary.aksesorisText, '#471c23', 2)

      if (state.snackNote.trim()) {
        c.font = 'italic 16.5px "Cormorant Garamond", Georgia, serif'
        c.fillStyle = '#7e525d'
        wrapCanvasLines(c, `Catatan snack: ${state.snackNote.trim()}`, maxW, 2).forEach(ln => {
          c.fillText(ln, lx, y)
          y += 22
        })
        y += 4
      }

      if (summary.moneySheets > 0) {
        c.font = '600 16.5px "DM Sans", system-ui, sans-serif'
        c.fillStyle = '#8d2a42'
        wrapCanvasLines(
          c,
          `Uang ilustrasi contoh (bukan uang asli): ${summary.moneySheets} lembar · ${formatRupiah(summary.moneyTotal)} (${summary.uangText})`,
          maxW,
          2
        ).forEach(ln => {
          c.fillText(ln, lx, y)
          y += 22
        })
        y += 6
      }

      if (state.note.trim()) {
        y += 6
        c.font = 'italic 27px "Cormorant Garamond", "Fraunces", Georgia, serif'
        c.fillStyle = '#53172c'
        wrapCanvasLines(c, `“${state.note.trim().replace(/\s+/g, ' ')}”`, maxW - 12, 3).forEach(ln => {
          if (y < 1620) {
            c.fillText(ln, lx + 4, y)
            y += 33
          }
        })
        y += 6
      }

      const activeBranch = syncLiveBranch()
      const metaTags = [
        activeBranch ? `Cabang ${activeBranch}` : '',
        state.fulfillment === 'delivery' ? 'Kirim Kurir / Ojol' : 'Ambil di Toko',
        state.surpriseGift ? 'Kado Kejutan (tanpa nota)' : '',
        state.budgetHint && state.budgetHint !== 'Belum ditentukan' ? `Budget: ${state.budgetHint}` : ''
      ].filter(Boolean)
      const metaY = Math.min(Math.max(y + 18, 1618), 1672)
      c.font = '500 16px "DM Sans", system-ui, sans-serif'
      c.fillStyle = '#6c3b48'
      c.fillText(metaTags.join('   ·   '), lx, metaY)

      // QR v3 Card
      const qx = 766
      const qy = 1132
      const qw = 260
      const qh = 326
      drawRoundedRect(c, qx, qy, qw, qh, 16)
      c.fillStyle = '#fffaf3'
      c.fill()
      c.strokeStyle = 'rgba(186, 136, 59, 0.58)'
      c.lineWidth = 1.8
      c.stroke()

      const qrPayload = buildQrPayload()
      try {
        drawQrToCanvas(c, qrPayload, qx + 16, qy + 16, 228, {
          fg: '#471c23',
          bg: '#fffaf3',
          quiet: 4
        })
      } catch {
        drawQrToCanvas(c, code, qx + 16, qy + 16, 228, {
          fg: '#471c23',
          bg: '#fffaf3',
          quiet: 4
        })
      }

      c.textAlign = 'center'
      c.font = '600 16.5px "DM Sans", system-ui, sans-serif'
      c.fillStyle = '#702437'
      c.fillText('Scan untuk buka & edit', qx + qw / 2, qy + 274)
      c.font = '500 14.5px "DM Sans", system-ui, sans-serif'
      c.fillStyle = '#8a5664'
      c.fillText(code, qx + qw / 2, qy + 298)

      c.textAlign = 'center'
      c.font = '400 15.5px "DM Sans", system-ui, sans-serif'
      c.fillStyle = '#8a5664'
      c.fillText(
        'Patokan visual untuk konsultasi · stok & total akhir dikonfirmasi admin via WhatsApp',
        W / 2,
        1726
      )

      const link = document.createElement('a')
      link.download = `${STORE.shortName}-Blueprint-${code}.png`
      link.href = cv.toDataURL('image/png')
      link.click()
      tell(`Blueprint ${code} tersimpan. Lampirkan saat chat admin.`)
    }
  }

  // -------------------------------------------------------------------------
  // Public API: openPreset(i), applyTemplate, applyHarmony, applyChatbotPreset, loadEncoded, getEncoded
  // -------------------------------------------------------------------------
  const WRAPPER_ALIAS_MAP = {
    matte: 0,
    'paper-classic': 0,
    cellophane: 0,
    kraft: 1,
    'paper-kraft': 1,
    gold: 2,
    'paper-gold': 2,
    'list-emas': 2,
    satin: 3,
    holo: 3,
    'paper-satin': 3
  }

  function findClosestColorIndex(hex, colorList) {
    if (!Array.isArray(colorList) || !colorList.length || typeof hex !== 'string') return 0
    const clean = hex.trim().replace(/^#/, '')
    const full = clean.length === 3 ? clean.split('').map(ch => ch + ch).join('') : clean
    if (!/^[0-9a-fA-F]{6}$/.test(full)) return 0
    const target = [
      parseInt(full.slice(0, 2), 16),
      parseInt(full.slice(2, 4), 16),
      parseInt(full.slice(4, 6), 16)
    ]
    let bestIdx = 0
    let bestDist = Infinity
    for (let i = 0; i < colorList.length; i++) {
      const cHex = String(colorList[i]?.hex || '').replace(/^#/, '')
      if (!/^[0-9a-fA-F]{6}$/.test(cHex)) continue
      const r = parseInt(cHex.slice(0, 2), 16)
      const g = parseInt(cHex.slice(2, 4), 16)
      const b = parseInt(cHex.slice(4, 6), 16)
      const d = Math.hypot(target[0] - r, target[1] - g, target[2] - b)
      if (d < bestDist) {
        bestDist = d
        bestIdx = i
      }
    }
    return bestIdx
  }

  function stripPresetUrls(text) {
    return String(text || '')
      .replace(/\[([^\]]*)\]\((?:[^)]*)\)/g, '$1')
      .replace(/https?:\/\/\S+/gi, '')
      .replace(/\bwww\.\S+/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim()
  }

  function applyChatbotPreset(preset) {
    if (!preset || typeof preset !== 'object') return false
    const templateKey = TEMPLATES[preset.template] ? preset.template : 'bunga'
    const baseState = normalizeState(TEMPLATES[templateKey]())

    const container = CONTAINERS.some(c => c.id === preset.container)
      ? preset.container
      : (templateKey === 'bloombox' ? 'bloombox' : templateKey === 'giftbox' ? 'giftbox' : baseState.container)
    const backdrop = BACKDROPS.some(b => b.id === preset.backdrop) ? preset.backdrop : baseState.backdrop

    const wrapperKey = String(preset.wrapperId || '').trim().toLowerCase()
    const paperType = Object.prototype.hasOwnProperty.call(WRAPPER_ALIAS_MAP, wrapperKey)
      ? WRAPPER_ALIAS_MAP[wrapperKey]
      : 0
    const paperColor = findClosestColorIndex(preset.wrapperColor, PAPER_TYPES[paperType]?.colors || [])
    const tieColor = findClosestColorIndex(preset.ribbonColor, TIE_COLORS)

    const nextItems = []
    if (Array.isArray(preset.items) && preset.items.length > 0) {
      let budget = MAX_ITEMS
      for (const entry of preset.items) {
        if (budget <= 0) break
        if (!entry || typeof entry !== 'object') continue
        const rawId = typeof entry.id === 'string' ? entry.id.trim() : typeof entry.shapeId === 'string' ? entry.shapeId.trim() : ''
        const shape = getShapeById(rawId) || getShapeById('rose') || SHAPES[0]
        const rawHex = typeof (entry.color || entry.colorHex) === 'string' ? String(entry.color || entry.colorHex).trim() : ''
        const colorHex = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(rawHex) ? rawHex.toLowerCase() : shape.defaultHex
        const rawQty = Number(entry.qty)
        const qty = Math.min(budget, Math.max(1, Number.isFinite(rawQty) ? Math.round(rawQty) : 1))
        const rawDenom = typeof (entry.denom || entry.denomId) === 'string' ? String(entry.denom || entry.denomId).trim() : ''
        const denomId = shape.id === 'money_fan'
          ? (MONEY_DENOMS.some(d => d.id === rawDenom) ? rawDenom : '50k')
          : null

        for (let i = 0; i < qty; i++) {
          const item = { shapeId: shape.id, colorHex }
          if (denomId) item.denomId = denomId
          nextItems.push(item)
        }
        budget -= qty
      }
    }

    const cleanNote = stripPresetUrls(preset.cardText).slice(0, 160)

    lockUrlHydration = false
    loadedFromUrl = false
    skipAutoSaveLoad = true
    hasOpenedOnce = true
    change(() => {
      state = normalizeState({
        ...baseState,
        container,
        backdrop,
        paperType,
        paperColor,
        tieColor,
        note: cleanNote,
        items: nextItems.length ? nextItems : baseState.items
      })
      bumpUidCounter(state.items)
      activeTemplateId = templateKey
      activeHarmonyId = null
    })
    renderPickerCategory()
    tell('Racikan dari Asisten diterapkan ke Studio.', 2800)
    return true
  }

  function applyTemplate(templateId) {
    const factory = TEMPLATES[templateId]
    if (!factory) return false
    lockUrlHydration = false
    change(() => {
      state = normalizeState(factory())
      activeTemplateId = templateId
      activeHarmonyId = null
    })
    const tplLabel =
      TEMPLATE_LIST.find(t => t.id === templateId)?.label ||
      CONTAINERS.find(c => c.id === templateId)?.label ||
      templateId
    tell(`Template ${tplLabel} diterapkan.`)
    return true
  }

  function applyHarmony(harmonyId) {
    const h = HARMONIES.find(x => x.id === harmonyId)
    if (!h) return false
    change(() => {
      state.paperType = h.paperType
      state.paperColor = h.paperColor
      state.tieStyle = h.tieStyle
      state.tieMat = h.tieMat
      state.tieColor = h.tieColor
      activeHarmonyId = h.id
      activeTints.bunga = h.flowerHex
      let fIdx = 0
      for (const it of state.items) {
        const sh = getShapeById(it.shapeId)
        if (sh?.cat === 'bunga' && sh.tintable) {
          it.colorHex = fIdx % 3 === 2 ? h.accentHex : h.flowerHex
          fIdx++
        }
      }
    })
    renderPickerCategory()
    tell(`Harmoni ${h.name} diterapkan.`)
    return true
  }

  function loadEncoded(encodedStr) {
    const decoded = decodeStudioState(encodedStr)
    if (!decoded) return false
    skipAutoSaveLoad = true
    loadedFromUrl = true
    lockUrlHydration = true
    hasOpenedOnce = true
    record(clone())
    state = normalizeState(decoded)
    bumpUidCounter(state.items)
    activeTemplateId = null
    activeHarmonyId = null
    sync()
    scheduleAutoSave()
    tell('Racikan dari tautan dimuat.', 3200)
    return true
  }

  function getEncoded() {
    return encodeStudioState(state, { includeText: true })
  }

  // Initial render & lazy sprite loading
  renderPickerCategory()

  initSprites()
    .then(() => {
      loaded = true
      refreshPickerThumbnails()
      if (sheetOpen) renderStemSheet()
      sync()
      stage.renderFrame()
    })
    .catch(() => {
      tell('Gagal memuat aset foto studio.')
    })

  function openPreset(i, opts = {}) {
    const explicit = Boolean(opts && opts.explicit)
    const idx = clamp(Number(i) || 0, 0, Math.max(0, PRESET_TO_STUDIO.length - 1))

    // Never let passive scroll activation overwrite a ?racik= deep-link bouquet
    if ((lockUrlHydration || (skipAutoSaveLoad && loadedFromUrl)) && !explicit) {
      return
    }
    if (explicit) {
      lockUrlHydration = false
      loadedFromUrl = false
    }

    if (!hasOpenedOnce) {
      hasOpenedOnce = true
      activePreset = idx
      if (!skipAutoSaveLoad && !explicit) {
        const saved = readSavedDraft()
        if (saved?.state) {
          state = saved.state
          bumpUidCounter(state.items)
          activeTemplateId = saved.activeTemplateId
          activeHarmonyId = saved.activeHarmonyId
          previous = []
          future = []
          switchTab('picker')
          sync()
          return
        }
      }
      if (explicit) {
        state = initialPreset(idx)
        activeTemplateId = null
      } else {
        state = normalizeState(TEMPLATES.bunga())
        activeTemplateId = 'bunga'
      }
      bumpUidCounter(state.items)
      activeHarmonyId = null
      previous = []
      future = []
      switchTab('picker')
      sync()
      return
    }

    if (!explicit && activePreset === idx) return
    const prevWasDefault = explicit && activePreset === idx && activeTemplateId === 'bunga' && previous.length === 0
    if (activePreset >= 0 && activePreset !== idx) {
      drafts.set(activePreset, { state, previous, future, activeTemplateId, activeHarmonyId })
    }
    activePreset = idx
    const stored = drafts.get(idx)
    if (stored && !(explicit && stored.activeTemplateId === 'bunga' && (!stored.previous || stored.previous.length === 0))) {
      state = stored.state
      previous = stored.previous
      future = stored.future
      activeTemplateId = stored.activeTemplateId
      activeHarmonyId = stored.activeHarmonyId
    } else if (!stored || prevWasDefault || explicit) {
      state = initialPreset(idx)
      previous = []
      future = []
      activeTemplateId = null
      activeHarmonyId = null
    }
    bumpUidCounter(state.items)
    switchTab('picker')
    sync()
  }

  openPreset.applyTemplate = applyTemplate
  openPreset.applyHarmony = applyHarmony
  openPreset.applyChatbotPreset = applyChatbotPreset
  openPreset.loadEncoded = loadEncoded
  openPreset.getEncoded = getEncoded

  return openPreset
}
