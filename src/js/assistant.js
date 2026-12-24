import { STORE } from '../data/store.js'

const QUICK_PROMPTS = [
  'Rekomendasi Wisuda',
  'Buket Budget < 100rb',
  'Tips Warna Toga Hitam',
  'Jam Buka & Lokasi'
]

const SESSION_HISTORY_KEY = 'sr_chat_history_v1'
const MAX_STORED_HISTORY = 12
const MAX_SEND_HISTORY = 6
const MAX_MSG_CHARS = 250
const REQUEST_TIMEOUT_MS = 18000
const DISCLAIMER_TEXT =
  'Estimasi & saran asisten tidak mengikat; harga final, promo, dan ketersediaan stok dikonfirmasi resmi via WhatsApp admin.'

function el(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function truncateText(str, maxLen) {
  return Array.from(String(str ?? '')).slice(0, maxLen).join('')
}

function flowerIconSvg() {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('width', '18')
  svg.setAttribute('height', '18')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('aria-hidden', 'true')

  const petals = [
    'M12 12c-1.8-3.8-1.8-7.2 0-8.5 1.8 1.3 1.8 4.7 0 8.5z',
    'M12 12c3.2-2.6 6.4-3.3 8.1-2-.6 2.1-3.8 3.2-8.1 2z',
    'M12 12c2.9 3.1 4.2 6.2 3.1 8-2.2-.3-4.1-3.3-3.1-8z',
    'M12 12c-1 4.7-2.9 7.7-5.1 8-1.1-1.8.2-4.9 5.1-8z',
    'M12 12c-4.3 1.2-7.5.1-8.1-2 1.7-1.3 4.9-.6 8.1 2z'
  ]
  petals.forEach(d => {
    const p = document.createElementNS(ns, 'path')
    p.setAttribute('d', d)
    p.setAttribute('fill', 'currentColor')
    p.setAttribute('opacity', '0.88')
    svg.appendChild(p)
  })
  const core = document.createElementNS(ns, 'circle')
  core.setAttribute('cx', '12')
  core.setAttribute('cy', '12')
  core.setAttribute('r', '2.1')
  core.setAttribute('fill', '#ba883b')
  svg.appendChild(core)
  return svg
}

function loadSessionHistory() {
  try {
    const raw = JSON.parse(sessionStorage.getItem(SESSION_HISTORY_KEY) || '[]')
    if (!Array.isArray(raw)) return []
    return raw
      .filter(
        item =>
          item &&
          (item.role === 'user' || item.role === 'assistant') &&
          typeof item.content === 'string' &&
          item.content.trim().length > 0
      )
      .slice(-MAX_STORED_HISTORY)
      .map(item => ({
        role: item.role,
        content: truncateText(item.content.trim(), MAX_MSG_CHARS)
      }))
  } catch {
    return []
  }
}

function saveSessionHistory(list) {
  try {
    sessionStorage.setItem(SESSION_HISTORY_KEY, JSON.stringify(list.slice(-MAX_STORED_HISTORY)))
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function initAssistant({ onApplyChatbotPreset, onGoTo } = {}) {
  if (typeof document === 'undefined') return null
  if (document.getElementById('florist-bot')) return document.getElementById('florist-bot')

  const root = el('div')
  root.id = 'florist-bot'

  // Collapsed floating pill button
  const toggleBtn = el('button', 'bot-toggle')
  toggleBtn.type = 'button'
  toggleBtn.setAttribute('aria-label', 'Konsultasi Buket')
  toggleBtn.setAttribute('aria-expanded', 'false')
  toggleBtn.setAttribute('aria-controls', 'bot-panel')
  toggleBtn.appendChild(flowerIconSvg())
  toggleBtn.appendChild(el('span', 'bot-toggle-label', 'Konsultasi Buket'))
  const dot = el('i', 'bot-online-dot')
  dot.setAttribute('aria-hidden', 'true')
  toggleBtn.appendChild(dot)

  // Expanded drawer panel
  const panel = el('div', 'bot-panel')
  panel.id = 'bot-panel'
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-label', 'Asisten Florist')
  panel.setAttribute('data-lenis-prevent', '')
  panel.hidden = true

  // Header
  const head = el('div', 'bot-head')
  const headInfo = el('div', 'bot-head-info')
  headInfo.appendChild(el('strong', '', 'Asisten Florist'))
  headInfo.appendChild(el('small', '', `Asisten AI · ${STORE.brandName}`))
  const closeBtn = el('button', 'bot-close', '×')
  closeBtn.type = 'button'
  closeBtn.setAttribute('aria-label', 'Tutup asisten florist')
  head.append(headInfo, closeBtn)

  // Message log
  const log = el('div', 'bot-log')
  log.setAttribute('data-lenis-prevent', '')
  log.setAttribute('aria-live', 'polite')

  // Quick prompt chips
  const chipsRow = el('div', 'bot-chips')
  const chipBtns = []
  QUICK_PROMPTS.forEach(label => {
    const chip = el('button', 'bot-chip', label)
    chip.type = 'button'
    chip.addEventListener('click', () => handleUserMessage(label))
    chipsRow.appendChild(chip)
    chipBtns.push(chip)
  })

  // Input form
  const form = el('form', 'bot-form')
  const input = el('input', 'bot-input')
  input.type = 'text'
  input.maxLength = MAX_MSG_CHARS
  input.placeholder = 'Tanya rekomendasi, budget, atau warna…'
  input.setAttribute('aria-label', 'Tulis pertanyaan untuk asisten florist')
  const sendBtn = el('button', 'bot-send', 'Kirim')
  sendBtn.type = 'submit'
  form.append(input, sendBtn)

  // Permanent disclaimer footer
  const disclaimer = el('p', 'bot-disclaimer', DISCLAIMER_TEXT)

  panel.append(head, log, chipsRow, form, disclaimer)
  root.append(panel, toggleBtn)
  document.body.appendChild(root)

  let isOpen = false
  let isBusy = false
  let history = loadSessionHistory()

  function scrollLogBottom() {
    requestAnimationFrame(() => {
      log.scrollTop = log.scrollHeight
    })
  }

  function setBusy(next) {
    isBusy = Boolean(next)
    input.disabled = isBusy
    sendBtn.disabled = isBusy
    chipBtns.forEach(b => {
      b.disabled = isBusy
    })
  }

  // Strictly textContent — zero innerHTML / zero Markdown rendering
  function appendMessage(role, text, { action = null, fallbackActions = null, isTyping = false } = {}) {
    const cls = `bot-msg ${role === 'user' ? 'is-user' : 'is-bot'}${isTyping ? ' is-typing' : ''}`
    const msg = el('div', cls)
    msg.appendChild(el('div', 'bot-msg-text', String(text ?? '')))

    const hasStudioAction =
      action &&
      action.type === 'LOAD_STUDIO_PRESET' &&
      action.preset &&
      typeof action.preset === 'object'

    if (hasStudioAction || (Array.isArray(fallbackActions) && fallbackActions.length)) {
      const actWrap = el('div', 'bot-actions')

      if (hasStudioAction) {
        const label =
          typeof action.buttonLabel === 'string' && action.buttonLabel.trim()
            ? action.buttonLabel.trim()
            : 'Terapkan ke Studio Buket'
        const btn = el('button', 'bot-act-btn is-studio', label)
        btn.type = 'button'
        btn.addEventListener('click', () => {
          onApplyChatbotPreset?.(action.preset)
          if (window.innerWidth <= 900) setOpen(false, false)
        })
        actWrap.appendChild(btn)
      }

      if (Array.isArray(fallbackActions)) {
        fallbackActions.forEach(act => {
          if (act.type === 'wa') {
            const link = el('a', 'bot-act-btn is-wa', act.label)
            link.href =
              typeof STORE.whatsappUrl === 'function' ? STORE.whatsappUrl(act.text || '') : '#'
            link.target = '_blank'
            link.rel = 'noopener'
            actWrap.appendChild(link)
            return
          }
          const btn = el('button', 'bot-act-btn', act.label)
          btn.type = 'button'
          btn.addEventListener('click', () => {
            onGoTo?.(act.target)
            if (window.innerWidth <= 900) setOpen(false, false)
          })
          actWrap.appendChild(btn)
        })
      }

      msg.appendChild(actWrap)
    }

    log.appendChild(msg)
    scrollLogBottom()
    return msg
  }

  function showGracefulError(userText, statusText) {
    const msg =
      statusText ||
      'Maaf, asisten sedang belum dapat merespons saat ini. Kamu tetap bisa merangkai buket langsung di Studio Buket 2D atau menghubungi admin WhatsApp kami.'
    appendMessage('bot', msg, {
      fallbackActions: [
        { label: 'Buka Studio Buket 2D ↗', type: 'goto', target: '#studio-stage' },
        {
          label: 'WhatsApp Admin ↗',
          type: 'wa',
          text: userText
            ? `Halo ${STORE.brandName}, saya ingin bertanya: ${userText}`
            : `Halo ${STORE.brandName}, saya ingin konsultasi pesanan buket.`
        }
      ]
    })
  }

  async function handleUserMessage(raw) {
    if (isBusy) return
    const cleaned = truncateText(String(raw || '').trim(), MAX_MSG_CHARS)
    if (!cleaned) return

    const historyToSend = history.slice(-MAX_SEND_HISTORY).map(item => ({
      role: item.role,
      content: truncateText(item.content, MAX_MSG_CHARS)
    }))

    appendMessage('user', cleaned)
    const typingEl = appendMessage('bot', 'Asisten sedang mengetik…', { isTyping: true })
    setBusy(true)

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: cleaned,
          history: historyToSend,
          branchName: STORE.address?.name || ''
        }),
        signal: controller.signal
      })

      let data = null
      try {
        data = await res.json()
      } catch {
        data = null
      }

      typingEl.remove()

      if (res.status === 429) {
        showGracefulError(
          cleaned,
          (typeof data?.reply === 'string' && data.reply.trim()) ||
            'Terlalu banyak pesan dalam 1 menit. Tunggu sebentar ya, atau langsung coba Studio Buket 2D / WhatsApp admin.'
        )
        return
      }

      if (!res.ok || !data || typeof data.reply !== 'string' || !data.reply.trim()) {
        showGracefulError(cleaned)
        return
      }

      const replyText = data.reply.trim()
      appendMessage('bot', replyText, { action: data.action || null })

      history.push({ role: 'user', content: cleaned })
      history.push({ role: 'assistant', content: truncateText(replyText, MAX_MSG_CHARS) })
      if (history.length > MAX_STORED_HISTORY) {
        history = history.slice(-MAX_STORED_HISTORY)
      }
      saveSessionHistory(history)
    } catch {
      typingEl.remove()
      showGracefulError(cleaned)
    } finally {
      clearTimeout(timer)
      setBusy(false)
      if (isOpen) {
        requestAnimationFrame(() => input.focus({ preventScroll: true }))
      }
    }
  }

  // Welcome message
  appendMessage(
    'bot',
    `Halo! Aku asisten AI ${STORE.brandName}. Tanyakan rekomendasi buket, kisaran budget, tips warna untuk outfit/toga, perawatan bunga, atau lokasi cabang Unsoed & UMP.`
  )

  // Restore session history bubbles for current browser tab session
  history.forEach(item => {
    appendMessage(item.role === 'user' ? 'user' : 'bot', item.content)
  })

  function syncVisibility() {
    const pastHero = window.scrollY > window.innerHeight * 0.55
    root.classList.toggle('is-visible', isOpen || pastHero)
  }

  function setOpen(next, restoreFocus = true) {
    isOpen = Boolean(next)
    panel.hidden = !isOpen
    root.classList.toggle('is-open', isOpen)
    toggleBtn.setAttribute('aria-expanded', String(isOpen))
    syncVisibility()
    if (isOpen) {
      requestAnimationFrame(() => {
        scrollLogBottom()
        if (!isBusy) input.focus({ preventScroll: true })
      })
    } else if (restoreFocus) {
      toggleBtn.focus({ preventScroll: true })
    }
  }

  toggleBtn.addEventListener('click', () => setOpen(!isOpen))
  closeBtn.addEventListener('click', () => setOpen(false))

  form.addEventListener('submit', e => {
    e.preventDefault()
    const val = input.value
    if (!val.trim() || isBusy) return
    input.value = ''
    handleUserMessage(val)
  })

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen) {
      setOpen(false)
    }
  })

  window.addEventListener('scroll', syncVisibility, { passive: true })
  window.addEventListener('resize', syncVisibility, { passive: true })
  syncVisibility()

  return {
    root,
    open: () => setOpen(true),
    close: () => setOpen(false)
  }
}
