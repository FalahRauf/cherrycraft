import { STORE } from '../data/store.js'
import {
  STUDIO_TABS,
  CONTAINERS,
  PAPER_TYPES,
  TIE_STYLES,
  TIE_MATS,
  TIE_COLORS,
  ITEM_PALETTES,
  MONEY_DENOMS,
  SHAPES,
  POSITIONS_16,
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
import {
  initSprites,
  getShapeCanvas,
  getShapePreviewUrl,
  getContainerCanvas,
  getTintedRibbon,
  getTrimImage,
  hitTestAlpha,
  drawMiniGreetingCard
} from './studio-sprites.js'
import { analyzeOutfitImage } from './color-match.js'
import {
  drawQrToCanvas,
  makeDraftCode,
  encodeStudioState,
  decodeStudioState
} from './qr.js'

const $ = id => document.getElementById(id)
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const MAX_ITEMS = 16
const MAX_HISTORY = 45
const DRAFT_STORAGE_KEY = 'sr_studio_draft_v2'
const CANONICAL_SHARE_ORIGIN = location.origin + location.pathname
const MIN_SCALE = 0.62
const MAX_SCALE = 1.46

const ICONS = {
  undo: 'M9 4 3 10l6 6M3 10h12a5 5 0 0 1 0 10h-3',
  redo: 'm15 4 6 6-6 6m6-6H9a5 5 0 0 0 0 10h3',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
  rotate: 'M20 6v6h-6M20 12a8 8 0 1 0-2 6',
  up: 'M4 11 12 5l8 6-8 6zM4 16l8 6 8-6',
  trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'
}

function makeEl(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function formatRupiah(num) {
  return 'Rp' + Math.round(Number(num) || 0).toLocaleString('id-ID')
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
  const items = (Array.isArray(raw.items) ? raw.items : [])
    .slice(0, MAX_ITEMS)
    .map(it => {
      const shapeId = it?.shapeId || it?.id
      const shape = getShapeById(shapeId)
      if (!shape) return null
      const colorHex = typeof (it.colorHex || it.hex) === 'string' && /^#[0-9a-f]{3,6}$/i.test(it.colorHex || it.hex)
        ? String(it.colorHex || it.hex).toLowerCase()
        : shape.defaultHex
      const item = {
        shapeId: shape.id,
        x: clamp(Number(it.x) || 550, 40, 1060),
        y: clamp(Number(it.y) || 360, 40, 980),
        k: clamp(Number(it.k) || 1, MIN_SCALE, MAX_SCALE),
        a: (((Number(it.a) || 0) % 360) + 360) % 360,
        colorHex
      }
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
    snackNote: String(raw.snackNote || '').slice(0, 80),
    note: String(raw.note || '').slice(0, 160),
    surpriseGift: Boolean(raw.surpriseGift),
    fulfillment,
    budgetHint,
    items
  }
}

function getContainerAnchor(containerId) {
  return containerId === 'bouquet' ? [550, 680] : [550, 640]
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

function truncateLine(ctx, str, maxWidth) {
  let out = String(str || '').replace(/…+$/, '').trim()
  while (out.length > 0 && ctx.measureText(out + '…').width > maxWidth) {
    out = out.slice(0, -1).trimEnd()
  }
  return out + '…'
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

export function createStudio({ presets = [] } = {}) {
  const studioEl = $('studio')
  const deskEl = studioEl?.querySelector('.desk') || null
  const canvas = $('art')
  const ctx = canvas.getContext('2d')
  const N = canvas.width

  const saveBtn = $('save')
  const waBtn = $('wa')
  const copyLinkBtn = $('copyLink')
  const countEl = $('count')
  const scaleEl = $('studio-scale')
  const backdropsEl = $('studio-backdrops')
  const templatesEl = $('studio-templates')
  const tabsEl = $('studio-tabs')
  const pagesEl = $('studio-pages')
  const statusEl = $('status')
  const historyEl = $('history')
  const toolsEl = $('tools')
  const boardEl = $('board')

  const drafts = new Map()
  let state = normalizeState(PRESET_TO_STUDIO[0]?.() || TEMPLATES.bunga())
  let previous = []
  let future = []
  let selected = -1
  let activePreset = -1
  let activeTemplateId = null
  let activeHarmonyId = null
  let activeTabIdx = 0
  let gesture = null
  let loaded = false
  let noticeTimer = 0
  let saveTimer = 0
  let hasOpenedOnce = false
  let loadedFromUrl = false
  let skipAutoSaveLoad = new URLSearchParams(location.search).has('racik')

  // Per-category active tint state for new items & swatch selection
  const activeTints = {
    bunga: ITEM_PALETTES.bunga[1]?.hex || '#eb8eb1',
    snack: ITEM_PALETTES.snack[0]?.hex || '#3e72b5',
    aksesoris: ITEM_PALETTES.aksesoris[0]?.hex || '#6a8564'
  }
  let greetingRecipient = GREETING_RECIPIENTS[0]
  let greetingTone = GREETING_TONES[0]
  let lastColorMatch = null
  let lastRenderedPaperType = -1

  // Initial loading button UX
  if (saveBtn) {
    saveBtn.disabled = true
    saveBtn.textContent = 'Memuat…'
  }

  const list = () => state.items
  const picked = () => (selected >= 0 && selected < state.items.length ? state.items[selected] : null)
  const clone = () => structuredClone(state)

  function tell(text, duration = 2000) {
    if (!statusEl) return
    clearTimeout(noticeTimer)
    statusEl.textContent = text
    noticeTimer = setTimeout(() => {
      if (statusEl.textContent === text) statusEl.textContent = ''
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
        // Ignore storage quota or private-mode restrictions
      }
    }, 300)
  }

  function readSavedDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY)
      if (!raw) return null
      const parsed = JSON.parse(raw)
      if (!parsed || !parsed.state) return null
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
    sync()
    scheduleAutoSave()
  }

  function rewind(from, to) {
    if (!from.length) return
    to.push(clone())
    state = normalizeState(from.pop())
    selected = -1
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

  function fit(o) {
    const shape = getShapeById(o.shapeId)
    const diam = shape?.diam || 220
    const r = diam * o.k * 0.5
    if (state.container === 'bouquet') {
      o.y = clamp(o.y, r + 10, 536)
      const halfW = Math.min(525 - r, 246 + o.y * 0.36)
      o.x = clamp(o.x, 550 - halfW, 550 + halfW)
    } else if (state.container === 'bloombox') {
      o.y = clamp(o.y, r + 10, 548)
      const halfW = Math.min(500 - r, 250 + o.y * 0.25)
      o.x = clamp(o.x, 550 - halfW, 550 + halfW)
    } else {
      o.y = clamp(o.y, r + 10, 558)
      const halfW = Math.min(505 - r, 260 + o.y * 0.25)
      o.x = clamp(o.x, 532 - halfW, 532 + halfW)
    }
  }

  function summarizeCategories() {
    const groups = { bunga: new Map(), snack: new Map(), aksesoris: new Map(), uang: new Map() }
    let moneySheets = 0
    let moneyTotal = 0

    for (const it of list()) {
      const shape = getShapeById(it.shapeId)
      if (!shape) continue
      if (shape.cat === 'uang') {
        const d = MONEY_DENOMS.find(m => m.id === it.denomId) || MONEY_DENOMS[2]
        const prev = groups.uang.get(d.label) || 0
        groups.uang.set(d.label, prev + 1)
        moneySheets += 1
        moneyTotal += d.value
      } else {
        const cName = findColorName(it.colorHex)
        const key = cName ? `${shape.name} (${cName})` : shape.name
        const prev = groups[shape.cat]?.get(key) || 0
        groups[shape.cat]?.set(key, prev + 1)
      }
    }

    const fmtMap = m => Array.from(m.entries()).map(([k, n]) => `${n} × ${k}`).join(', ')
    return {
      bungaText: fmtMap(groups.bunga),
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
  // Header, History, Backdrop, Scale & Floating Tool Buttons
  // -------------------------------------------------------------------------
  function makeIconBtn(target, id, label, fn) {
    if (!target) return null
    const b = document.createElement('button')
    b.type = 'button'
    b.id = id
    b.title = label
    b.setAttribute('aria-label', label)
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[id]}"/></svg>`
    b.onclick = fn
    target.append(b)
    return b
  }

  if (historyEl) {
    historyEl.replaceChildren()
    makeIconBtn(historyEl, 'undo', 'Urungkan', () => rewind(previous, future))
    makeIconBtn(historyEl, 'redo', 'Ulangi', () => rewind(future, previous))
  }

  const hintSpan = makeEl('span', '', 'Pilih isi buket')
  if (toolsEl) {
    toolsEl.replaceChildren(hintSpan)
    const modify = fn => () => {
      const cur = picked()
      if (cur) change(() => fn(cur))
    }
    makeIconBtn(toolsEl, 'minus', 'Perkecil', modify(o => {
      o.k = clamp(Number((o.k - 0.1).toFixed(2)), MIN_SCALE, MAX_SCALE)
      fit(o)
    }))
    makeIconBtn(toolsEl, 'plus', 'Perbesar', modify(o => {
      o.k = clamp(Number((o.k + 0.1).toFixed(2)), MIN_SCALE, MAX_SCALE)
      fit(o)
    }))
    makeIconBtn(toolsEl, 'rotate', 'Putar 15°', modify(o => {
      o.a = (o.a + 15) % 360
    }))
    makeIconBtn(toolsEl, 'up', 'Bawa ke depan', modify(o => {
      const [moved] = list().splice(selected, 1)
      list().push(moved)
      selected = list().length - 1
    }))
    makeIconBtn(toolsEl, 'trash', 'Hapus objek', modify(() => {
      list().splice(selected, 1)
      selected = -1
    }))
  }

  if (scaleEl) {
    scaleEl.classList.add('st-scale-pill')
    scaleEl.innerHTML = '<span class="st-scale-label">Petite</span><span class="st-scale-bar" aria-hidden="true"><i></i></span>'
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
  }

  // -------------------------------------------------------------------------
  // Build 7 Studio Tabs & Categorized Pages
  // -------------------------------------------------------------------------
  const tabBtns = []
  const pageNodes = []
  const pageMap = {}

  if (tabsEl) {
    tabsEl.replaceChildren()
    STUDIO_TABS.forEach((t, idx) => {
      const b = makeEl('button', '', t.label)
      b.type = 'button'
      b.setAttribute('role', 'tab')
      b.setAttribute('aria-pressed', String(idx === 0))
      b.setAttribute('aria-selected', String(idx === 0))
      b.onclick = () => switchTab(idx)
      tabsEl.append(b)
      tabBtns.push(b)
    })
  }

  function makeTrayFoot(includeCanonicalIds = false) {
    const foot = makeEl('div', 'trayfoot')
    const clearBtn = makeEl('button', 'js-clear', 'Kosongkan')
    clearBtn.type = 'button'
    if (includeCanonicalIds) clearBtn.id = 'clear'
    clearBtn.onclick = () => {
      if (!list().length) return
      change(() => {
        state.items = []
        selected = -1
      })
    }
    const resetBtn = makeEl('button', 'js-reset', 'Reset contoh ↺')
    resetBtn.type = 'button'
    if (includeCanonicalIds) resetBtn.id = 'reset'
    resetBtn.onclick = () => {
      change(() => {
        if (activeTemplateId && TEMPLATES[activeTemplateId]) {
          state = normalizeState(TEMPLATES[activeTemplateId]())
        } else {
          state = initialPreset(activePreset >= 0 ? activePreset : 0)
        }
        selected = -1
      })
    }
    foot.append(clearBtn, resetBtn)
    return foot
  }

  if (pagesEl) {
    pagesEl.replaceChildren()
    STUDIO_TABS.forEach((t, idx) => {
      const page = makeEl('div', 'st-page')
      page.dataset.tab = t.id
      page.hidden = idx !== 0
      pagesEl.append(page)
      pageNodes.push(page)
      pageMap[t.id] = page
    })
  }

  // ---- TAB 1: COVER (Containers + Paper Types/Colors + Harmonies + Auto Color-Match) ----
  const containerBtns = []
  let paperSummaryEl, paperTypesHost, paperColorsHost
  const harmonyHosts = []
  let cmStatusEl, cmResultWrap, cmPreviewImg, cmSwatchesEl, cmReasonEl, cmStrategyEl, cmApplyBtn

  if (pageMap.cover) {
    const p = pageMap.cover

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
          list().forEach(fit)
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
    paperTypesHost.setAttribute('role', 'group')
    paperTypesHost.setAttribute('aria-label', 'Jenis kertas')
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
    const subCol = makeEl('div', 'sw-sublabel', 'Warna tersedia')
    paperColorsHost = makeEl('div', 'sw-colors')
    paperColorsHost.id = 'paperColors'
    paperColorsHost.setAttribute('role', 'group')
    paperColorsHost.setAttribute('aria-label', 'Warna kertas')
    secPaper.append(pHead, paperTypesHost, subCol, paperColorsHost)

    // Instant Color Harmonies
    const secHarm = makeEl('div', 'st-section')
    const hHead = makeEl('div', 'st-subhead', 'Serasikan Warna')
    hHead.append(makeEl('span', '', '1 ketuk harmonis'))
    const hGrid = buildHarmonyGrid()
    harmonyHosts.push(hGrid)
    secHarm.append(hHead, hGrid)

    // Inline Auto Color-Match Outfit Panel
    const secCM = makeEl('div', 'st-section')
    const cmHead = makeEl('div', 'st-subhead', 'Auto Color-Match Outfit')
    cmHead.append(makeEl('span', '', 'Diproses lokal di perangkat'))
    const cmPanel = makeEl('div', 'st-colormatch-panel')
    const cmLabel = document.createElement('label')
    const cmInput = document.createElement('input')
    cmInput.type = 'file'
    cmInput.accept = 'image/*'
    cmLabel.append(document.createTextNode('Cocokkan dari Foto Outfit / Kebaya'), cmInput)
    cmStatusEl = makeEl('small', '', 'Unggah foto baju/kebaya untuk menyarankan kertas, pita, dan bunga serasi.')
    cmStatusEl.style.color = '#7e525d'
    cmStatusEl.style.lineHeight = '1.35'
    cmResultWrap = makeEl('div', '')
    cmResultWrap.hidden = true
    cmResultWrap.style.display = 'none'
    cmResultWrap.style.flexDirection = 'column'
    cmResultWrap.style.gap = '8px'
    cmPreviewImg = document.createElement('img')
    cmPreviewImg.alt = 'Pratinjau foto outfit'
    cmSwatchesEl = makeEl('div', 'st-cm-swatches')
    cmStrategyEl = makeEl('strong', '')
    cmStrategyEl.style.fontSize = '12.5px'
    cmStrategyEl.style.color = 'var(--wine)'
    cmReasonEl = makeEl('small', '')
    cmReasonEl.style.color = '#6c3b48'
    cmReasonEl.style.lineHeight = '1.38'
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
      refreshCategoryPreviews('bunga')
      syncTintSwatches()
      tell(`Palet "${res.strategyLabel}" diterapkan ke buket.`)
    }
    cmResultWrap.append(cmPreviewImg, cmSwatchesEl, cmStrategyEl, cmReasonEl, cmApplyBtn)

    cmInput.onchange = async () => {
      const file = cmInput.files?.[0]
      if (!file) return
      cmStatusEl.textContent = 'Menganalisis warna dominan foto…'
      cmResultWrap.hidden = true
      cmResultWrap.style.display = 'none'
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
        cmResultWrap.style.display = 'flex'
        cmStatusEl.textContent = 'Analisis selesai (100% lokal, foto tidak diunggah ke server).'
      } catch (err) {
        lastColorMatch = null
        cmResultWrap.hidden = true
        cmResultWrap.style.display = 'none'
        cmStatusEl.textContent = err?.message || 'Gagal membaca warna foto.'
      } finally {
        cmInput.value = ''
      }
    }

    cmPanel.append(cmLabel, cmStatusEl, cmResultWrap)
    secCM.append(cmHead, cmPanel)

    p.append(secCon, secPaper, secHarm, secCM, makeTrayFoot(true))
  }

  function buildHarmonyGrid() {
    const grid = makeEl('div', 'st-harmonies')
    HARMONIES.forEach(h => {
      const b = document.createElement('button')
      b.type = 'button'
      b.dataset.harmony = h.id
      b.title = h.desc
      const paperHex = PAPER_TYPES[h.paperType]?.colors[h.paperColor]?.hex || '#f5cad8'
      const tieHex = TIE_COLORS[h.tieColor]?.hex || '#eb8eb1'
      b.innerHTML = `<strong>${h.name}</strong><span class="st-dots" aria-hidden="true"><i style="background:${paperHex}"></i><i style="background:${tieHex}"></i><i style="background:${h.flowerHex}"></i></span>`
      b.onclick = () => applyHarmony(h.id)
      grid.append(b)
    })
    return grid
  }

  // ---- TABS 2–4: CATEGORIZED ITEM GRIDS (Bunga, Snack, Aksesoris) ----
  const tintControls = {}
  const meaningEls = {}
  const itemCardRefs = { bunga: [], snack: [], aksesoris: [], uang: [] }
  let snackNoteInput = null

  function buildTintableCategoryTab(catId, shapes, disclaimerNode = null, showMeaning = true, showBandTag = false) {
    const page = pageMap[catId]
    if (!page) return

    const palette = ITEM_PALETTES[catId] || []
    const tintRow = makeEl('div', 'st-tint-row')
    tintRow.append(makeEl('span', 'st-tint-label', 'Warna:'))
    const dots = []
    palette.forEach(sw => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'dot'
      b.title = sw.name
      b.setAttribute('aria-label', `Warna ${catId} ${sw.name}`)
      b.style.setProperty('--c', sw.hex)
      b.dataset.hex = sw.hex.toLowerCase()
      b.onclick = () => {
        activeTints[catId] = sw.hex
        const cur = picked()
        const curShape = cur ? getShapeById(cur.shapeId) : null
        if (cur && curShape?.cat === catId && curShape.tintable && cur.colorHex.toLowerCase() !== sw.hex.toLowerCase()) {
          change(() => {
            cur.colorHex = sw.hex
          })
        } else {
          syncTintSwatches()
          syncMeanings()
        }
        refreshCategoryPreviews(catId)
      }
      tintRow.append(b)
      dots.push(b)
    })
    tintControls[catId] = dots
    page.append(tintRow)

    if (showMeaning) {
      const mEl = makeEl('p', 'st-meaning', '')
      meaningEls[catId] = mEl
      page.append(mEl)
    }

    const grid = makeEl('div', 'st-item-grid')
    shapes.forEach(shape => {
      const b = document.createElement('button')
      b.type = 'button'
      b.setAttribute('aria-label', `Tambah ${shape.name}`)
      b.setAttribute('data-lenis-prevent-touch', '')
      const img = document.createElement('img')
      img.draggable = false
      img.alt = ''
      const label = makeEl('span', '', shape.name)
      const plus = makeEl('b', '', '+')
      plus.setAttribute('aria-hidden', 'true')
      b.append(img, label, plus)

      if (showBandTag) {
        const tagText = shape.band === 0 ? 'Belakang' : 'Depan'
        const tag = makeEl('small', '', tagText)
        tag.style.fontSize = '9.5px'
        tag.style.color = '#8a5a66'
        tag.style.lineHeight = '1'
        b.append(tag)
      }

      const getNewSpec = () => ({
        shapeId: shape.id,
        colorHex: shape.tintable ? (activeTints[catId] || shape.defaultHex) : shape.defaultHex
      })

      b.onpointerdown = e => startGesture(e, getNewSpec())
      b.onclick = e => {
        if (e.detail === 0) addItem(getNewSpec())
      }
      b.onmouseenter = () => {
        if (showMeaning && meaningEls[catId]) {
          const cMeaning = getColorMeaning(activeTints[catId])
          meaningEls[catId].textContent = cMeaning ? `${shape.meaning} · ${cMeaning}` : shape.meaning
        }
      }

      grid.append(b)
      itemCardRefs[catId].push({ shape, btn: b, img })
    })
    page.append(grid)

    if (disclaimerNode) page.append(disclaimerNode)
    page.append(makeTrayFoot(false))
  }

  buildTintableCategoryTab('bunga', SHAPES.filter(s => s.cat === 'bunga'), null, true, false)

  if (pageMap.snack) {
    const snackBox = makeEl('div', 'st-snack-note')
    snackBox.append(makeEl('small', '', 'Ilustrasi generik tanpa logo merek · tulis merek pilihan di bawah.'))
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
    snackBox.append(snackNoteInput)
    buildTintableCategoryTab('snack', SHAPES.filter(s => s.cat === 'snack'), snackBox, false, false)
  }

  buildTintableCategoryTab('aksesoris', SHAPES.filter(s => s.cat === 'aksesoris'), null, true, true)

  // ---- TAB 5: UANG (Money Denomination Simulation Cards + Summary) ----
  let moneyTotalEl = null
  let moneyBreakEl = null

  if (pageMap.uang) {
    const p = pageMap.uang
    const head = makeEl('div', 'st-subhead', 'Pecahan Ilustrasi')
    head.append(makeEl('span', '', 'Ketuk atau seret ke buket'))
    const grid = makeEl('div', 'st-money-grid')

    MONEY_DENOMS.forEach(d => {
      const b = document.createElement('button')
      b.type = 'button'
      b.setAttribute('aria-label', `Tambah ilustrasi kipas ${d.fullLabel}`)
      b.setAttribute('data-lenis-prevent-touch', '')
      b.style.touchAction = 'none'
      b.style.userSelect = 'none'
      b.style.cursor = 'grab'

      const img = document.createElement('img')
      img.draggable = false
      img.alt = ''
      const label = makeEl('span', '', d.label)
      b.append(img, label)

      const spec = { shapeId: 'money_fan', colorHex: d.hex, denomId: d.id }
      b.onpointerdown = e => startGesture(e, spec)
      b.onclick = e => {
        if (e.detail === 0) addItem(spec)
      }
      grid.append(b)
      itemCardRefs.uang.push({ denom: d, btn: b, img })
    })

    const box = makeEl('div', 'st-money-box')
    moneyTotalEl = makeEl('strong', '', 'Belum ada kipas uang di rancangan')
    moneyBreakEl = makeEl('small', '')
    moneyBreakEl.style.color = '#6c3b48'
    const moneyWarn = makeEl(
      'small',
      '',
      'Ilustrasi contoh (bukan uang asli) · nominal belum termasuk jasa rangkai & bahan — konfirmasi admin.'
    )
    box.append(moneyTotalEl, moneyBreakEl, moneyWarn)
    p.append(head, grid, box, makeTrayFoot(false))
  }

  // ---- TAB 6: PITA (Ribbon Style, Material, Store Color + Harmony Shortcut) ----
  let tieSummaryEl, tieStylesHost, tieMatsHost, tieColorsHost

  if (pageMap.pita) {
    const p = pageMap.pita
    const secTie = makeEl('div', 'st-section')
    const tHead = makeEl('div', 'st-subhead', 'Pita')
    tieSummaryEl = makeEl('span', '')
    tHead.append(tieSummaryEl)

    tieStylesHost = makeEl('div', 'sw-pills')
    tieStylesHost.id = 'tieStyles'
    tieStylesHost.setAttribute('role', 'group')
    tieStylesHost.setAttribute('aria-label', 'Model pita')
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

    const matLbl = makeEl('div', 'sw-sublabel', 'Bahan pita')
    tieMatsHost = makeEl('div', 'sw-pills')
    tieMatsHost.id = 'tieMats'
    tieMatsHost.setAttribute('role', 'group')
    tieMatsHost.setAttribute('aria-label', 'Bahan pita')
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

    const colLbl = makeEl('div', 'sw-sublabel', 'Warna pita')
    tieColorsHost = makeEl('div', 'sw-colors')
    tieColorsHost.id = 'tieColors'
    tieColorsHost.setAttribute('role', 'group')
    tieColorsHost.setAttribute('aria-label', 'Warna pita')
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

    secTie.append(tHead, tieStylesHost, matLbl, tieMatsHost, colLbl, tieColorsHost)

    const secHarmShort = makeEl('div', 'st-section')
    const hsHead = makeEl('div', 'st-subhead', 'Serasikan Cepat')
    hsHead.append(makeEl('span', '', 'Selaraskan pita & kertas'))
    const hGrid2 = buildHarmonyGrid()
    harmonyHosts.push(hGrid2)
    secHarmShort.append(hsHead, hGrid2)

    p.append(secTie, secHarmShort)
  }

  // ---- TAB 7: UCAPAN (Greeting Generator + Note Textarea + WA Options) ----
  let noteInput = null
  let lengthEl = null
  let surpriseCb = null
  let budgetSelect = null
  const fulfillBtns = []
  let ideasHost = null
  const recipientBtns = []
  const toneBtns = []

  if (pageMap.ucapan) {
    const p = pageMap.ucapan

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
    ideasHost = makeEl('div', '')
    ideasHost.style.display = 'flex'
    ideasHost.style.flexDirection = 'column'
    ideasHost.style.gap = '6px'
    genWrap.append(gHead, recRow, toneRow, ideasHost)

    const noteLbl = makeEl('label', '', 'Kartu ucapan')
    noteLbl.htmlFor = 'note'
    noteInput = document.createElement('textarea')
    noteInput.id = 'note'
    noteInput.maxLength = 160
    noteInput.rows = 3
    noteInput.placeholder = 'Selamat wisuda! Bangga banget sama kamu.'
    noteInput.oninput = () => {
      state.note = noteInput.value.slice(0, 160)
      draw()
      updateOutputs()
      scheduleAutoSave()
    }

    const noteFoot = makeEl('div', 'trayfoot')
    noteFoot.append(makeEl('span', '', 'Ikut di kartu mini, Blueprint PNG & WhatsApp'))
    lengthEl = makeEl('span', '', '0/160')
    lengthEl.id = 'length'
    noteFoot.append(lengthEl)

    const waOpts = makeEl('div', 'st-wa-opts')
    const sgLabel = document.createElement('label')
    surpriseCb = document.createElement('input')
    surpriseCb.type = 'checkbox'
    surpriseCb.id = 'optSurprise'
    surpriseCb.onchange = () => {
      state.surpriseGift = surpriseCb.checked
      updateOutputs()
      scheduleAutoSave()
    }
    sgLabel.append(surpriseCb, document.createTextNode('Tandai sebagai Kado Kejutan (tanpa nota harga)'))

    const fulfillGroup = makeEl('div', '')
    fulfillGroup.style.display = 'flex'
    fulfillGroup.style.flexWrap = 'wrap'
    fulfillGroup.style.gap = '10px'
    ;[
      ['pickup', 'Ambil di Toko'],
      ['delivery', 'Kirim Kurir / Ojol']
    ].forEach(([val, lbl]) => {
      const l = document.createElement('label')
      const r = document.createElement('input')
      r.type = 'radio'
      r.name = 'srFulfill'
      r.value = val
      r.onchange = () => {
        if (!r.checked) return
        state.fulfillment = val
        updateOutputs()
        scheduleAutoSave()
      }
      l.append(r, document.createTextNode(lbl))
      fulfillGroup.append(l)
      fulfillBtns.push({ radio: r, val })
    })

    budgetSelect = document.createElement('select')
    budgetSelect.id = 'optBudget'
    budgetSelect.className = 'st-select'
    budgetSelect.setAttribute('aria-label', 'Patokan budget')
    BUDGET_HINTS.forEach(bh => {
      const opt = document.createElement('option')
      opt.value = bh
      opt.textContent = bh === 'Belum ditentukan' ? 'Budget: Belum ditentukan' : `Budget: ${bh}`
      budgetSelect.append(opt)
    })
    budgetSelect.onchange = () => {
      state.budgetHint = budgetSelect.value
      updateOutputs()
      scheduleAutoSave()
    }

    waOpts.append(sgLabel, fulfillGroup, budgetSelect)
    p.append(genWrap, noteLbl, noteInput, noteFoot, waOpts)
    renderGreetingIdeas()
  }

  function renderGreetingIdeas() {
    recipientBtns.forEach(({ btn, rec }) => btn.setAttribute('aria-pressed', String(rec === greetingRecipient)))
    toneBtns.forEach(({ btn, tone }) => btn.setAttribute('aria-pressed', String(tone === greetingTone)))
    if (!ideasHost) return
    ideasHost.replaceChildren()
    const ideas = GREETING_IDEAS[greetingRecipient]?.[greetingTone] || []
    ideas.forEach(line => {
      const b = makeEl('button', 'st-idea-btn', `“${line}”`)
      b.type = 'button'
      b.onclick = () => {
        state.note = line.slice(0, 160)
        if (noteInput) noteInput.value = state.note
        draw()
        updateOutputs()
        scheduleAutoSave()
        tell('Ide ucapan dipasang ke kartu mini.')
      }
      ideasHost.append(b)
    })
  }

  // -------------------------------------------------------------------------
  // Sprite Preview Refreshers & UI Sync Helpers
  // -------------------------------------------------------------------------
  function refreshCategoryPreviews(catId) {
    if (!loaded) return
    if (catId === 'uang') {
      itemCardRefs.uang.forEach(({ denom, img }) => {
        const url = getShapePreviewUrl('money_fan', denom.hex, denom.id)
        if (url && img.src !== url) img.src = url
      })
      return
    }
    const hex = activeTints[catId]
    itemCardRefs[catId].forEach(({ shape, img }) => {
      const url = getShapePreviewUrl(shape.id, shape.tintable ? hex : shape.defaultHex)
      if (url && img.src !== url) img.src = url
    })
  }

  function refreshAllPreviews() {
    refreshCategoryPreviews('bunga')
    refreshCategoryPreviews('snack')
    refreshCategoryPreviews('aksesoris')
    refreshCategoryPreviews('uang')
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

  function syncTintSwatches() {
    Object.entries(tintControls).forEach(([catId, dots]) => {
      const targetHex = String(activeTints[catId] || '').toLowerCase()
      dots.forEach(dot => {
        dot.setAttribute('aria-pressed', String(dot.dataset.hex === targetHex))
      })
    })
  }

  function syncMeanings() {
    const cur = picked()
    const curShape = cur ? getShapeById(cur.shapeId) : null
    for (const catId of ['bunga', 'aksesoris']) {
      const el = meaningEls[catId]
      if (!el) continue
      if (cur && curShape?.cat === catId) {
        const cm = getColorMeaning(cur.colorHex)
        el.textContent = cm ? `${curShape.name}: ${curShape.meaning} · ${cm}` : `${curShape.name}: ${curShape.meaning}`
      } else {
        const sw = (ITEM_PALETTES[catId] || []).find(s => s.hex.toLowerCase() === String(activeTints[catId] || '').toLowerCase())
        el.textContent = sw ? `${sw.name}: ${sw.meaning}` : 'Pilih bentuk atau warna untuk melihat makna singkat.'
      }
    }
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
      b.setAttribute('aria-pressed', String(b.dataset.template === activeTemplateId))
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
    if (!scaleEl) return sc
    const lbl = scaleEl.querySelector('.st-scale-label')
    const bar = scaleEl.querySelector('.st-scale-bar > i')
    if (lbl) lbl.textContent = sc.level
    if (bar) bar.style.setProperty('--scale-pct', `${sc.pct}%`)
    scaleEl.title = `${sc.level} (${sc.count} isi) — ${sc.desc}`
    return sc
  }

  function updateOutputs() {
    const total = list().length
    const summary = summarizeCategories()
    const scale = computeScale(list())
    const code = makeDraftCode(state)
    const { pc } = paperInfo()
    const { col: tieCol } = tieInfo()

    if (lengthEl) lengthEl.textContent = `${state.note.length}/160`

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
      const catLines = [
        summary.bungaText ? `• Bunga: ${summary.bungaText}` : '',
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
        `Skala: ${scale.level} (${scale.count} isi)`,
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

      waBtn.setAttribute('aria-disabled', String(!total))
      if (total) waBtn.href = STORE.whatsappUrl(lines.join('\n'))
      else waBtn.removeAttribute('href')
    }
  }

  // -------------------------------------------------------------------------
  // Layered Canvas Painting & Hit Testing
  // -------------------------------------------------------------------------
  function drawRibbonLayer(c) {
    const tieImg = getTintedRibbon(state.tieStyle, state.tieMat, state.tieColor)
    if (!tieImg) return
    if (state.container === 'bouquet') {
      c.drawImage(tieImg, 0, 0, N, N)
      return
    }
    // Seat ribbon neatly onto bloombox / giftbox front face
    const rw = N * 0.72
    const rh = N * 0.72
    const ox = state.container === 'giftbox' ? (520 - rw / 2) : (550 - rw / 2)
    const oy = state.container === 'giftbox' ? 236 : 244
    c.save()
    c.shadowColor = 'rgba(42, 16, 24, 0.2)'
    c.shadowBlur = 14
    c.shadowOffsetY = 6
    c.drawImage(tieImg, ox, oy, rw, rh)
    c.restore()
  }

  function paint(c, editing) {
    if (!loaded) return
    c.clearRect(0, 0, N, N)

    // Layer 1: Back container
    const back = getContainerCanvas('back', state.container, state.paperType, state.paperColor)
    if (back) c.drawImage(back, 0, 0, N, N)

    // Layer 2: Stems anchored cleanly into container mouth
    const [ax, ay] = getContainerAnchor(state.container)
    for (const o of list()) {
      const shape = getShapeById(o.shapeId)
      c.save()
      c.strokeStyle = shape?.stem === 'wood' ? '#b49268' : '#45613f'
      c.lineWidth = 7
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(ax, ay)
      c.lineTo(o.x, o.y)
      c.stroke()
      c.restore()
    }

    // Layers 3, 4, 5: band 0 (filler/leaves) -> band 1 (flowers/snacks/money) -> band 2 (front accessories)
    const curPicked = picked()
    for (const band of [0, 1, 2]) {
      for (const o of list()) {
        const shape = getShapeById(o.shapeId)
        if (!shape || shape.band !== band) continue
        const spr = getShapeCanvas(o.shapeId, o.colorHex, o.denomId)
        if (!spr) continue
        const w = shape.diam * o.k
        c.save()
        c.translate(o.x, o.y)
        c.rotate((o.a * Math.PI) / 180)
        c.shadowColor = '#3e11203d'
        c.shadowOffsetY = 10
        c.shadowBlur = 14
        c.drawImage(spr, -w / 2, -w / 2, w, w)
        c.restore()
      }
    }

    // Layer 6: Front container + floral trim (only bouquet with green-stem flora)
    const front = getContainerCanvas('front', state.container, state.paperType, state.paperColor)
    if (front) c.drawImage(front, 0, 0, N, N)
    if (state.container === 'bouquet') {
      const hasFlora = list().some(o => getShapeById(o.shapeId)?.stem === 'green')
      const trim = hasFlora ? getTrimImage() : null
      if (trim) c.drawImage(trim, 0, 0, N, N)
    }

    // Layer 7: Ribbon
    drawRibbonLayer(c)

    // Layer 8: Mini Greeting Card (when user writes a note)
    if (state.note.trim()) {
      drawMiniGreetingCard(c, state.note)
    }

    // Layer 9: Dashed selection ring (editing mode only)
    if (editing && curPicked) {
      const shape = getShapeById(curPicked.shapeId)
      const r = (shape?.diam || 220) * curPicked.k * 0.51
      c.save()
      c.beginPath()
      c.arc(curPicked.x, curPicked.y, r, 0, Math.PI * 2)
      c.strokeStyle = '#fff'
      c.lineWidth = 7
      c.stroke()
      c.strokeStyle = '#ad1b49'
      c.lineWidth = 4
      c.setLineDash([13, 8])
      c.stroke()
      c.restore()
    }
  }

  function draw() {
    paint(ctx, true)
  }

  function sync() {
    const total = list().length
    const cur = picked()
    const curShape = cur ? getShapeById(cur.shapeId) : null

    if (countEl) countEl.textContent = `${total} / ${MAX_ITEMS} isi`
    syncScaleBadge()
    syncBackdrop()
    syncTemplates()
    syncHarmonies()

    const undoBtn = $('undo')
    const redoBtn = $('redo')
    if (undoBtn) undoBtn.disabled = !previous.length
    if (redoBtn) redoBtn.disabled = !future.length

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

    if (cur && curShape) {
      const cName = curShape.cat === 'uang'
        ? (MONEY_DENOMS.find(d => d.id === cur.denomId)?.label || '')
        : findColorName(cur.colorHex)
      hintSpan.textContent = cName ? `${curShape.name} · ${cName}` : curShape.name
    } else {
      hintSpan.textContent = total ? 'Ketuk isi untuk ubah' : 'Pilih isi buket'
    }

    for (const id of ['minus', 'plus', 'rotate', 'up', 'trash']) {
      const el = $(id)
      if (el) el.hidden = !cur
    }
    if ($('minus')) $('minus').disabled = !cur || cur.k <= MIN_SCALE
    if ($('plus')) $('plus').disabled = !cur || cur.k >= MAX_SCALE
    if ($('up')) $('up').disabled = !cur || selected === total - 1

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

    syncTintSwatches()
    syncMeanings()
    draw()
    updateOutputs()
  }

  function switchTab(idx) {
    const safeIdx = clamp(idx | 0, 0, Math.max(0, STUDIO_TABS.length - 1))
    activeTabIdx = safeIdx
    tabBtns.forEach((b, j) => {
      b.setAttribute('aria-pressed', String(j === safeIdx))
      b.setAttribute('aria-selected', String(j === safeIdx))
    })
    pageNodes.forEach((p, j) => {
      p.hidden = j !== safeIdx
    })
    if (selected !== -1) {
      selected = -1
      sync()
    }
  }

  // -------------------------------------------------------------------------
  // Adding, Finding (band-aware + alpha hit test), Pointer Drag & Keyboard
  // -------------------------------------------------------------------------
  function addItem(spec, where) {
    if (list().length >= MAX_ITEMS) {
      tell(`Maksimal ${MAX_ITEMS} isi.`)
      return
    }
    const shape = getShapeById(spec.shapeId)
    if (!shape) return
    const spot = POSITIONS_16.find(([px, py]) => list().every(o => Math.hypot(o.x - px, o.y - py) > 74))
      || POSITIONS_16[list().length % POSITIONS_16.length]
    const [x, y] = where || spot
    const item = {
      shapeId: shape.id,
      x,
      y,
      k: 1,
      a: Number((((x - 550) * 0.065)).toFixed(1)),
      colorHex: spec.colorHex || shape.defaultHex
    }
    if (shape.id === 'money_fan') {
      item.denomId = spec.denomId || '50k'
    } else if (spec.denomId) {
      item.denomId = spec.denomId
    }
    fit(item)
    change(() => {
      list().push(item)
      selected = list().length - 1
    })
  }

  function canvasPoint(e) {
    const r = canvas.getBoundingClientRect()
    return [((e.clientX - r.left) * N) / r.width, ((e.clientY - r.top) * N) / r.height]
  }

  function findItem([x, y]) {
    // Hit test in exact reverse paint order: band 2 -> band 1 -> band 0
    for (const band of [2, 1, 0]) {
      for (let j = list().length - 1; j >= 0; j--) {
        const o = list()[j]
        const shape = getShapeById(o.shapeId)
        if (!shape || shape.band !== band) continue
        const rad = (-o.a * Math.PI) / 180
        const w = shape.diam * o.k
        const dx = x - o.x
        const dy = y - o.y
        const u = 0.5 + (dx * Math.cos(rad) - dy * Math.sin(rad)) / w
        const v = 0.5 + (dx * Math.sin(rad) + dy * Math.cos(rad)) / w
        if (hitTestAlpha(o.shapeId, u, v)) return j
      }
    }
    return -1
  }

  function insideDesk(e) {
    if (!deskEl) return false
    const box = deskEl.getBoundingClientRect()
    return e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom
  }

  function startGesture(e, spec = null) {
    if (!loaded || !e.isPrimary || e.button !== 0 || gesture) return
    const [x, y] = canvasPoint(e)
    if (!spec) {
      selected = findItem([x, y])
      const cur = picked()
      if (cur) {
        const sh = getShapeById(cur.shapeId)
        if (sh?.tintable && activeTints[sh.cat]) {
          activeTints[sh.cat] = cur.colorHex
        }
      }
      sync()
      if (!picked()) return
    }
    const curPicked = picked()
    gesture = {
      spec,
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      dx: curPicked ? x - curPicked.x : 0,
      dy: curPicked ? y - curPicked.y : 0,
      before: clone(),
      node: e.currentTarget,
      moved: false,
      img: null
    }
    gesture.node.setPointerCapture?.(e.pointerId)
  }

  function moveGesture(e) {
    const g = gesture
    if (!g || e.pointerId !== g.id) return
    if (!g.moved && Math.hypot(e.clientX - g.startX, e.clientY - g.startY) < 5) return
    g.moved = true

    if (g.spec) {
      if (!g.img) {
        const shape = getShapeById(g.spec.shapeId)
        const preview = getShapePreviewUrl(g.spec.shapeId, g.spec.colorHex, g.spec.denomId)
        if (preview) {
          g.img = document.createElement('img')
          g.img.id = 'floatPiece'
          g.img.src = preview
          g.img.style.width = `${Math.max(54, ((shape?.diam || 210) * canvas.clientWidth) / N)}px`
          document.body.append(g.img)
        }
        g.node.classList.add('active')
      }
      if (g.img) {
        g.img.style.left = `${e.clientX}px`
        g.img.style.top = `${e.clientY}px`
      }
      boardEl?.classList.toggle('over', insideDesk(e))
    } else {
      const cur = picked()
      if (!cur) return
      const [x, y] = canvasPoint(e)
      cur.x = x - g.dx
      cur.y = y - g.dy
      fit(cur)
      draw()
    }
  }

  function finishGesture(e, cancel = false) {
    const g = gesture
    if (!g || (e && e.pointerId !== g.id)) return
    gesture = null
    g.img?.remove()
    g.node.classList.remove('active')
    boardEl?.classList.remove('over')
    if (g.node.hasPointerCapture?.(g.id)) g.node.releasePointerCapture(g.id)
    if (cancel) {
      state = normalizeState(g.before)
      sync()
      return
    }
    if (g.spec) {
      if (!g.moved) addItem(g.spec)
      else if (insideDesk(e)) addItem(g.spec, canvasPoint(e))
      else tell('Lepas di area buket.')
    } else if (g.moved) {
      record(g.before)
      sync()
      scheduleAutoSave()
    }
  }

  canvas.setAttribute('data-lenis-prevent-touch', '')
  canvas.style.touchAction = 'none'
  canvas.onpointerdown = e => startGesture(e, null)
  canvas.onpointermove = e => {
    canvas.style.cursor = gesture ? 'grabbing' : findItem(canvasPoint(e)) >= 0 ? 'grab' : 'default'
  }
  canvas.onkeydown = e => {
    if (gesture) return
    if (e.key === 'Enter' && list().length) {
      selected = (selected + 1) % list().length
      sync()
      return
    }
    const cur = picked()
    if (!cur) return
    if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault()
      $('trash')?.click()
      return
    }
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]
    if (dir) {
      e.preventDefault()
      change(() => {
        cur.x += dir[0] * 12
        cur.y += dir[1] * 12
        fit(cur)
      })
    }
  }

  window.addEventListener('pointermove', moveGesture)
  window.addEventListener('pointerup', e => finishGesture(e))
  window.addEventListener('pointercancel', e => finishGesture(e, true))
  window.addEventListener('blur', () => finishGesture(null, true))

  // -------------------------------------------------------------------------
  // Output Actions: Copy Share Link & Order Blueprint Ticket PNG (1100 × 1780)
  // -------------------------------------------------------------------------
  if (copyLinkBtn) {
    const defaultLabel = copyLinkBtn.textContent || 'Salin tautan'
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

      const code = makeDraftCode(state)
      const scale = computeScale(list())
      const summary = summarizeCategories()
      const { pc } = paperInfo()
      const { col: tieCol } = tieInfo()
      const dateStr = new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(new Date())

      // Warm editorial cream background (never uses dark backdrop preview)
      c.fillStyle = '#fff4ee'
      c.fillRect(0, 0, W, H)

      // Double gilded border + corner diamonds
      c.strokeStyle = '#ba883b'
      c.lineWidth = 3
      c.strokeRect(24, 24, W - 48, H - 48)
      c.strokeStyle = 'rgba(186, 136, 59, 0.52)'
      c.lineWidth = 1.2
      c.strokeRect(36, 36, W - 72, H - 72)
      for (const [dx, dy] of [[36, 36], [W - 36, 36], [36, H - 36], [W - 36, H - 36]]) {
        drawGoldDiamond(c, dx, dy, 6, '#ba883b')
      }

      // Header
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

      // Clean cream mat housing bouquet render (editing = false)
      drawRoundedRect(c, 74, 200, W - 148, 902, 22)
      c.fillStyle = '#fffaf4'
      c.fill()
      c.strokeStyle = 'rgba(186, 136, 59, 0.42)'
      c.lineWidth = 1.8
      c.stroke()

      const artCanvas = document.createElement('canvas')
      artCanvas.width = artCanvas.height = N
      paint(artCanvas.getContext('2d'), false)
      c.drawImage(artCanvas, 108, 210, 884, 884)

      // Bottom spec grid: Left Column (details) + Right Column (QR card)
      const lx = 74
      const maxW = 664
      let y = 1148

      // Scale & Container pill badge
      const badgeTxt = `${scale.level} · ${scale.count} isi · ${containerInfo().label}`
      c.font = '600 19px "DM Sans", system-ui, sans-serif'
      const badgeW = Math.min(maxW, c.measureText(badgeTxt).width + 34)
      drawRoundedRect(c, lx, y - 26, badgeW, 38, 19)
      c.fillStyle = '#702437'
      c.fill()
      c.textAlign = 'left'
      c.fillStyle = '#fff8ee'
      c.fillText(badgeTxt, lx + 17, y)
      y += 46

      // Swatch dot rows: Wadah/Kertas & Pita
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

      // Hairline divider
      y += 4
      c.strokeStyle = 'rgba(112, 36, 55, 0.16)'
      c.lineWidth = 1.4
      c.beginPath()
      c.moveTo(lx, y)
      c.lineTo(lx + maxW, y)
      c.stroke()
      y += 30

      // Categorized item summary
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
      writeCat('Bunga:', summary.bungaText, '#471c23', 2)
      writeCat('Snack:', summary.snackText, '#471c23', 2)
      writeCat('Aksesoris:', summary.aksesorisText, '#471c23', 2)

      if (state.snackNote.trim()) {
        c.font = 'italic 16.5px "Cormorant Garamond", Georgia, serif'
        c.fillStyle = '#7e525d'
        const snLines = wrapCanvasLines(c, `Catatan snack: ${state.snackNote.trim()}`, maxW, 2)
        snLines.forEach(ln => {
          c.fillText(ln, lx, y)
          y += 22
        })
        y += 4
      }

      if (summary.moneySheets > 0) {
        c.font = '600 16.5px "DM Sans", system-ui, sans-serif'
        c.fillStyle = '#8d2a42'
        const mLines = wrapCanvasLines(
          c,
          `Uang ilustrasi contoh (bukan uang asli): ${summary.moneySheets} lembar · ${formatRupiah(summary.moneyTotal)} (${summary.uangText})`,
          maxW,
          2
        )
        mLines.forEach(ln => {
          c.fillText(ln, lx, y)
          y += 22
        })
        y += 6
      }

      // Greeting Card Quote
      if (state.note.trim()) {
        y += 6
        c.font = 'italic 27px "Cormorant Garamond", "Fraunces", Georgia, serif'
        c.fillStyle = '#53172c'
        const noteLines = wrapCanvasLines(c, `“${state.note.trim().replace(/\s+/g, ' ')}”`, maxW - 12, 3)
        noteLines.forEach(ln => {
          if (y < 1630) {
            c.fillText(ln, lx + 4, y)
            y += 33
          }
        })
        y += 6
      }

      // Fulfillment / Surprise / Budget metadata pills
      const metaTags = [
        state.fulfillment === 'delivery' ? 'Kirim Kurir / Ojol' : 'Ambil di Toko',
        state.surpriseGift ? 'Kado Kejutan (tanpa nota)' : '',
        state.budgetHint && state.budgetHint !== 'Belum ditentukan' ? `Budget: ${state.budgetHint}` : ''
      ].filter(Boolean)
      const metaY = Math.min(Math.max(y + 18, 1618), 1672)
      c.font = '500 16px "DM Sans", system-ui, sans-serif'
      c.fillStyle = '#6c3b48'
      c.fillText(metaTags.join('   ·   '), lx, metaY)

      // Right Column: Scannable QR Card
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
        // Ultimate safety net: encode deterministic code so Blueprint PNG never throws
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

      // Footer note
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
      const expanded = []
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
          expanded.push({ shape, colorHex, denomId })
        }
        budget -= qty
      }

      // Arrange layers cleanly: band 0 outer spots -> band 1 center spots -> band 2 front accents
      const outerOrder = [3, 6, 0, 2, 7, 11, 1, 12, 15, 4, 5, 8, 9, 10, 13, 14]
      const centerOrder = [9, 4, 5, 13, 14, 1, 8, 10, 0, 2, 12, 15, 3, 6, 7, 11]
      const frontOrder = [13, 14, 1, 9, 4, 5, 12, 15, 0, 2, 8, 10, 3, 6, 7, 11]
      const usedSpots = new Set()

      const pickSpot = orderList => {
        for (const idx of orderList) {
          if (!usedSpots.has(idx)) {
            usedSpots.add(idx)
            return POSITIONS_16[idx]
          }
        }
        return POSITIONS_16[usedSpots.size % POSITIONS_16.length]
      }

      const sortedEntries = [
        ...expanded.filter(e => e.shape.band === 0),
        ...expanded.filter(e => e.shape.band === 1),
        ...expanded.filter(e => e.shape.band === 2)
      ]

      for (const entry of sortedEntries) {
        const orderList = entry.shape.band === 0 ? outerOrder : entry.shape.band === 2 ? frontOrder : centerOrder
        const [x, y] = pickSpot(orderList)
        const item = {
          shapeId: entry.shape.id,
          x,
          y,
          k: 1,
          a: Number(((x - 550) * 0.065).toFixed(1)),
          colorHex: entry.colorHex
        }
        if (entry.denomId) item.denomId = entry.denomId
        nextItems.push(item)
      }
    }

    const cleanNote = stripPresetUrls(preset.cardText).slice(0, 160)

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
      state.items.forEach(fit)
      activeTemplateId = templateKey
      activeHarmonyId = null
      selected = -1
    })
    refreshAllPreviews()
    tell('Racikan dari Asisten diterapkan ke Studio.', 2800)
    return true
  }

  function applyTemplate(templateId) {
    const factory = TEMPLATES[templateId]
    if (!factory) return false
    change(() => {
      state = normalizeState(factory())
      activeTemplateId = templateId
      activeHarmonyId = null
      selected = -1
    })
    const tplLabel = TEMPLATE_LIST.find(t => t.id === templateId)?.label || CONTAINERS.find(c => c.id === templateId)?.label || templateId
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
    refreshCategoryPreviews('bunga')
    syncTintSwatches()
    tell(`Harmoni ${h.name} diterapkan.`)
    return true
  }

  function loadEncoded(encodedStr) {
    const decoded = decodeStudioState(encodedStr)
    if (!decoded) return false
    skipAutoSaveLoad = true
    loadedFromUrl = true
    hasOpenedOnce = true
    record(clone())
    state = normalizeState(decoded)
    activeTemplateId = null
    activeHarmonyId = null
    selected = -1
    sync()
    scheduleAutoSave()
    tell('Racikan dari tautan dimuat.', 2600)
    return true
  }

  function getEncoded() {
    return encodeStudioState(state, { includeText: true })
  }

  initSprites()
    .then(() => {
      loaded = true
      refreshAllPreviews()
      sync()
    })
    .catch(() => {
      tell('Gagal memuat aset visual studio.')
    })

  function openPreset(i) {
    const idx = clamp(Number(i) || 0, 0, Math.max(0, PRESET_TO_STUDIO.length - 1))
    if (!hasOpenedOnce) {
      hasOpenedOnce = true
      activePreset = idx
      if (!skipAutoSaveLoad) {
        const saved = readSavedDraft()
        if (saved?.state) {
          state = saved.state
          activeTemplateId = saved.activeTemplateId
          activeHarmonyId = saved.activeHarmonyId
          previous = []
          future = []
          selected = -1
          switchTab(activeTabIdx)
          sync()
          return
        }
      }
      state = initialPreset(idx)
      activeTemplateId = null
      activeHarmonyId = null
      previous = []
      future = []
      selected = -1
      switchTab(0)
      sync()
      return
    }

    if (activePreset === -1 && loadedFromUrl) {
      activePreset = idx
      sync()
      return
    }
    if (activePreset >= 0 && activePreset !== idx) {
      drafts.set(activePreset, { state, previous, future, activeTemplateId, activeHarmonyId })
    }
    activePreset = idx
    const stored = drafts.get(idx)
    if (stored) {
      state = stored.state
      previous = stored.previous
      future = stored.future
      activeTemplateId = stored.activeTemplateId
      activeHarmonyId = stored.activeHarmonyId
    } else {
      state = initialPreset(idx)
      previous = []
      future = []
      activeTemplateId = null
      activeHarmonyId = null
    }
    selected = -1
    switchTab(0)
    sync()
  }

  openPreset.applyTemplate = applyTemplate
  openPreset.applyHarmony = applyHarmony
  openPreset.applyChatbotPreset = applyChatbotPreset
  openPreset.loadEncoded = loadEncoded
  openPreset.getEncoded = getEncoded

  return openPreset
}
