import {loadPart} from './load.js'
import { createJourneyScene } from './journey-scene.js'

const questions = [
  ['Sepucuk surat', 'Kepada siapa buket ini akan sampai?', ['Sahabat', 'Pasangan', 'Keluarga']],
  ['Di jalan menuju kebun', 'Apa yang ingin kamu rayakan?', ['Wisuda', 'Ulang tahun', 'Hari biasa yang istimewa']],
  ['Di meja perangkai', 'Apa yang kita selipkan di dalamnya?', ['Bunga segar', 'Buket camilan', 'Bunga artifisial']],
  ['Sentuhan terakhir', 'Warna apa yang mengingatkanmu padanya?', ['Merah muda', 'Biru', 'Krem hangat']]
]

// Each profile lists recipient, occasion, contents and palette in order of the catalogue.
const profiles = [[0,1,0,0],[2,0,0,1],[1,1,2,0],[0,0,1,1],[1,1,1,0],[2,0,2,2],[1,2,0,2]]
function rank(answers) {
  const weights = [1, 2, 10, 4]
  const scores = profiles.map(row => row.reduce((s, k, j) => s + (answers[j] === k ? weights[j] : 0), 0))
  return scores.map((_, i) => i).sort((a, b) => scores[b] - scores[a]).slice(0, 3)
}

// ---------------------------------------------------------------------------
// 33-frame procedural watercolor ink-mask sprite (ported directly from go/_o
// in consent-vSfNvCFp.js so HTML headings & buttons organically ink-reveal!)
// ---------------------------------------------------------------------------
const INK_CACHE = new Map()
function getInkSprite(sweep = false, ghost = 0) {
  const key = `${sweep}-${ghost}`
  if (INK_CACHE.has(key)) return INK_CACHE.get(key)
  const W = 128, H = 72, FRAMES = 32
  const cfg = sweep
    ? { start: -0.2, range: 1.65, softness: 0.2, grain: 0.03, coarse: [3, 2, 0.4], fine: [6, 4, 0.1] }
    : { start: -0.35, range: 1.9, softness: 0.2, grain: 0.0, coarse: [8, 5, 0.5], fine: [24, 14, 0.15] }

  const makeGrid = (gx, gy) => {
    const vals = Array.from({ length: (gx + 1) * (gy + 1) }, () => Math.random())
    const sm = t => t * t * (3 - 2 * t)
    return (u, v) => {
      const x = u * gx, y = v * gy
      const ix = Math.min(Math.floor(x), gx - 1), iy = Math.min(Math.floor(y), gy - 1)
      const fx = sm(x - ix), fy = sm(y - iy)
      const g = (a, b) => vals[b * (gx + 1) + a]
      const t0 = g(ix, iy) + (g(ix + 1, iy) - g(ix, iy)) * fx
      const t1 = g(ix, iy + 1) + (g(ix + 1, iy + 1) - g(ix, iy + 1)) * fx
      return t0 + (t1 - t0) * fy
    }
  }
  const cN = makeGrid(cfg.coarse[0], cfg.coarse[1])
  const fN = makeGrid(cfg.fine[0], cfg.fine[1])
  const diag = Math.hypot(8 / 9, 0.5)
  const field = new Float32Array(W * H)
  const grain = Float32Array.from({ length: W * H }, () => Math.random() - 0.5)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = x / (W - 1), v = y / (H - 1)
      const n = (cN(u, v) - 0.5) * cfg.coarse[2] + (fN(u, v) - 0.5) * cfg.fine[2]
      field[y * W + x] = sweep ? u - (v - 0.5) * 0.12 + n : Math.hypot((u - 0.5) * (16 / 9), v - 0.5) / diag + n
    }
  }
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H * (FRAMES + 1)
  const ctx = canvas.getContext('2d')
  const img = ctx.createImageData(W, canvas.height)
  for (let f = 0; f <= FRAMES; f++) {
    const p = f / FRAMES
    const cut = cfg.start + p * cfg.range
    const gMin = ghost * Math.min(1, p * 5)
    const gr = cfg.grain * Math.min(1, (1 - p) * 4)
    const d = sweep ? 1 : p
    const base = f * W * H
    for (let i = 0; i < field.length; i++) {
      const a = Math.min(1, Math.max(gMin, (cut - field[i] - grain[i] * gr) / cfg.softness)) * d
      img.data[(base + i) * 4 + 3] = Math.round(a * 255)
    }
  }
  ctx.putImageData(img, 0, 0)
  const res = { url: `url(${canvas.toDataURL()})`, frames: FRAMES }
  INK_CACHE.set(key, res)
  return res
}

function animateInkMask(el, { gsap, reduced, sweep = true, ghost = 0.18, duration = 1.05, delay = 0 } = {}) {
  if (!el || reduced.matches) return
  const sprite = getInkSprite(sweep, ghost)
  el.style.maskImage = sprite.url
  el.style.webkitMaskImage = sprite.url
  el.style.maskSize = `100% ${(sprite.frames + 1) * 100}%`
  el.style.webkitMaskSize = `100% ${(sprite.frames + 1) * 100}%`
  el.style.maskRepeat = 'no-repeat'
  el.style.webkitMaskRepeat = 'no-repeat'
  const proxy = { p: 0 }
  gsap.fromTo(el, { opacity: 0.25, scale: sweep ? 1.04 : 1.0 }, { opacity: 1, scale: 1, duration, delay, ease: 'power2.out', clearProps: 'transform,opacity' })
  gsap.to(proxy, {
    p: 1,
    duration,
    delay,
    ease: 'power2.out',
    onUpdate() {
      const step = Math.round(proxy.p * sprite.frames)
      const pct = (step / sprite.frames) * 100
      const pos = `0 ${pct}%`
      el.style.maskPosition = pos
      el.style.webkitMaskPosition = pos
    },
    onComplete() {
      el.style.maskImage = ''
      el.style.webkitMaskImage = ''
      el.style.maskSize = ''
      el.style.webkitMaskSize = ''
      el.style.maskPosition = ''
      el.style.webkitMaskPosition = ''
    }
  })
}

export function journey({ cover, gsap, reduced, finish }) {
  const $ = id => document.getElementById(id)
  const story = $('story')
  const audio = $('audio')
  const back = $('back')
  const canvas = $('journey-canvas')
  const veil = $('veil')

  let chapter = 0
  let answers = []
  let activeSlide = 0
  let busy = false
  let ctx, timer, note = 0
  let touchStartX = 0

  // Subtle floating petals layered lightly over the 3D scene
  const air = $('air')
  for (let i = 0; i < 12; i++) {
    const p = document.createElement('span')
    p.style.cssText = 'left:' + ((i * 29 + 7) % 96) + '%;top:' + ((i * 23) % 100) + '%;animation-delay:-' + (i * 1.17) + 's'
    air.append(p)
  }

  // Web Audio gentle piano/celesta tones
  const melody = [293.66, 440, 587.33, 659.25, 493.88, 440, 369.99, 329.63]
  function tone(f, dur = 2.6, vol = 0.036) {
    if (!ctx || audio.getAttribute('aria-pressed') !== 'true') return
    const o = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime
    o.type = 'sine'
    o.frequency.value = f
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(vol, t + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(gain).connect(ctx.destination)
    o.start(t)
    o.stop(t + dur + 0.08)
  }
  audio.onclick = () => {
    const on = audio.getAttribute('aria-pressed') !== 'true'
    audio.setAttribute('aria-pressed', on)
    audio.querySelector('span').textContent = on ? 'Suara aktif' : 'Suara'
    if (on) {
      ctx ??= new AudioContext()
      ctx.resume()
      const play = () => tone(melody[note++ % melody.length])
      play()
      timer = setInterval(play, 1500)
    } else {
      clearInterval(timer)
      ctx.suspend()
    }
  }

  // Initialize Three.js 3D Watercolor Engine
  let scene3d=null
  async function enterGarden(){
    if(busy)return
    busy=true
    const btn=$('start-btn')
    btn.textContent='Membuka kebun…'
    try{
      if(!scene3d && !navigator.connection?.saveData && !reduced.matches){
        await loadPart('watercolor')
        scene3d=createJourneyScene({ canvas, cover, gsap, reduced })
        await scene3d?.ready
      }
    }catch{scene3d=null}
    if(!btn.isConnected)return
    cover.classList.toggle('flat',!scene3d)
    scene3d?.activateScene(0,0)
    cover.classList.add('entering')
    busy=false
    await goFromIntroToFirst()
    cover.classList.remove('entering')
  }

  function blurTextSwap(el, newText, dir, settleDur = 0.65) {
    if (!el || reduced.matches) {
      if (el) el.textContent = newText
      return Promise.resolve()
    }
    const shift = 24
    return new Promise(resolve => {
      gsap.to(el, {
        opacity: 0,
        x: -dir * shift,
        scale: 0.94,
        filter: 'blur(6px)',
        duration: 0.45,
        ease: 'power2.in',
        overwrite: true,
        onComplete() {
          el.textContent = newText
          gsap.fromTo(
            el,
            { opacity: 0, x: dir * shift, scale: 0.94, filter: 'blur(6px)' },
            {
              opacity: 1,
              x: 0,
              scale: 1,
              filter: 'blur(0px)',
              duration: settleDur,
              ease: 'power3.out',
              clearProps: 'filter,transform',
              onComplete: resolve
            }
          )
        }
      })
    })
  }

  function bindSwipe(el, onStep) {
    el.addEventListener('pointerdown', e => { touchStartX = e.clientX })
    el.addEventListener('pointerup', e => {
      const dx = e.clientX - touchStartX
      if (Math.abs(dx) > 46) onStep(dx < 0 ? 1 : -1)
    })
  }

  function renderDOM(step) {
    chapter = step
    cover.dataset.scene = step
    cover.scrollLeft = 0
    cover.scrollTop = 0
    if (cover.parentElement) {
      cover.parentElement.scrollLeft = 0
      cover.parentElement.scrollTop = 0
    }
    back.hidden = !step
    const q = questions[step - 1]

    if (step === 0) {
      story.innerHTML = $('intro').innerHTML
      cover.classList.remove('entering')
      story.querySelector('.look').onclick=()=>document.querySelector('header nav a[href="#koleksi"]').click()
      $('start-btn').onclick = () => {
        if (busy) return
        tone(523.25)
        enterGarden()
      }
      return
    }

    if (step === 1) {
      story.innerHTML =
        '<div class="prompt"><div class="halo"></div><small>1 / 4</small><h2 tabindex="-1">' + q[1] + '</h2></div>' +
        '<div class="open-stage"></div>' +
        '<div class="answers">' +
          '<div class="halo"></div>' +
          q[2].map((name, i) => '<button data-i="' + i + '" aria-pressed="' + (answers[0] === i) + '">' + name + '</button>').join('') +
        '</div>'
      story.querySelectorAll('.answers button').forEach((b, i) => {
        b.onclick = () => {
          if (busy) return
          tone(523.25 * 2 ** (i / 4), 0.85, 0.032)
          answers[0] = i
          story.querySelectorAll('.answers button').forEach((el, k) => el.setAttribute('aria-pressed', k === i))
          transitionWithTickets(2, 1)
        }
      })
      return
    }

    // Chapters 2, 3, 4 — Pure luxury Brunello-style editorial HUD framing the 3D WebGL stage
    activeSlide = answers[step - 1] ?? 0
    const confirmLabel = step === 4 ? 'Lihat buket' : 'Konfirmasi'
    story.innerHTML =
      '<div class="prompt"><div class="halo"></div><small>' + step + ' / 4</small><h2 tabindex="-1">' + q[1] + '</h2></div>' +
      '<div class="open-stage" id="swipe-zone" aria-label="Area geser pilihan"></div>' +
      '<div class="carousel-hud">' +
        '<div class="halo"></div>' +
        '<div class="choice-row">' +
          '<button class="nav-arrow prev" aria-label="Sebelumnya">‹</button>' +
          '<div class="choice-label" id="slide-title" aria-live="polite">' + q[2][activeSlide] + '</div>' +
          '<button class="nav-arrow next" aria-label="Berikutnya">›</button>' +
        '</div>' +
        '<button class="pill primary confirm" id="confirm-btn">' + confirmLabel + '</button>' +
      '</div>'

    const labelEl = $('slide-title')
    const prevBtn = story.querySelector('.nav-arrow.prev')
    const nextBtn = story.querySelector('.nav-arrow.next')

    // Subtle arrow hover dolly pulse (hoverPulse: 0.025 from GiftFinderPage!)
    const onHoverIn = () => { if (!busy && chapter === 4) scene3d?.setHoverPulse(true) }
    const onHoverOut = () => { if (chapter === 4) scene3d?.setHoverPulse(false) }
    prevBtn.addEventListener('pointerenter', onHoverIn)
    prevBtn.addEventListener('pointerleave', onHoverOut)
    nextBtn.addEventListener('pointerenter', onHoverIn)
    nextBtn.addEventListener('pointerleave', onHoverOut)

    const moveSlide = async dir => {
      if (busy) return
      busy = true
      activeSlide = (activeSlide + dir + 3) % 3
      tone(440 + activeSlide * 85, 0.55, 0.024)
      const textSettle = step === 3 ? 1.15 : 0.65
      const tasks = [blurTextSwap(labelEl, q[2][activeSlide], dir, textSettle)]
      if (step === 2) tasks.push(scene3d?.setCabinSlide(activeSlide, dir))
      else if (step === 3) tasks.push(scene3d?.setCarouselSlide(activeSlide, dir))
      else if (step === 4) scene3d?.setRibbonPalette(activeSlide)
      await Promise.all(tasks)
      busy = false
    }

    prevBtn.onclick = () => moveSlide(-1)
    nextBtn.onclick = () => moveSlide(1)
    bindSwipe($('swipe-zone'), moveSlide)

    $('confirm-btn').onclick = async () => {
      if (busy) return
      answers[step - 1] = activeSlide
      if (step < 4) {
        tone(659.25, 0.8, 0.03)
        transitionWithTickets(step + 1, 1)
      } else {
        busy = true
        tone(587.33, 1.3, 0.036)
        tone(880, 1.4, 0.028)
        scene3d?.setHoverPulse(false)
        if (!reduced.matches) {
          gsap.to(story, { opacity: 0, duration: 0.32, ease: 'power2.in' })
          await scene3d?.playFinalFlight()
        }
        finish(rank(answers), questions[1][2][answers[1]])
        setTimeout(() => {
          gsap.set(story, { opacity: 1 })
          busy = false
        }, 650)
      }
    }
  }

  function revealUI(step, delay = 0) {
    if (step) story.querySelector('h2')?.focus({ preventScroll: true })
    if (reduced.matches) return
    story.querySelectorAll('.halo').forEach(h => gsap.fromTo(h, { opacity: 0 }, { opacity: 1, duration: 0.85, delay, ease: 'power2.out' }))
    if (step === 0) {
      return // the cover has its own CSS entrance

    } else {
      animateInkMask(story.querySelector('.prompt h2'), { gsap, reduced, sweep: true, ghost: 0.18, duration: 1.05, delay })
      const small = story.querySelector('.prompt small')
      if (small) gsap.fromTo(small, { opacity: 0 }, { opacity: 1, duration: 0.65, delay, ease: 'power2.out' })
      const bottom = story.querySelector('.answers, .carousel-hud')
      if (bottom) {
        const items = [...bottom.children].filter(el => !el.classList.contains('halo'))
        items.forEach((el, idx) => animateInkMask(el, { gsap, reduced, sweep: false, ghost: 0.12, duration: 0.85, delay: delay + 0.2 + idx * 0.08 }))
      }
    }
  }

  async function goFromIntroToFirst() {
    busy = true
    if (scrollY > 0) scrollTo({ top: 0, behavior: 'instant' })
    if (!reduced.matches) {
      await new Promise(res => gsap.to(story, { opacity: 0, duration: 0.45, ease: 'power2.in', onComplete: res }))
    }
    const camDone = scene3d ? scene3d.zoomToRecipient() : Promise.resolve()
    // Start revealing Chapter 1 UI smoothly near the end of the 2.05s camera flight (matching headStart!)
    if (!reduced.matches) {
      setTimeout(() => {
        renderDOM(1)
        gsap.set(story, { opacity: 1 })
        revealUI(1, 0)
      }, 1450)
      await camDone
    } else {
      renderDOM(1)
      gsap.set(story, { opacity: 1 })
    }
    busy = false
  }

  async function goBackToIntro() {
    busy = true
    if (!reduced.matches) {
      await new Promise(res => gsap.to(story, { opacity: 0, duration: 0.35, ease: 'power2.in', onComplete: res }))
    }
    await (scene3d ? scene3d.zoomBackToIntro() : Promise.resolve())
    renderDOM(0)
    gsap.set(story, { opacity: 1 })
    revealUI(0, 0.05)
    busy = false
  }

  async function transitionWithTickets(nextStep, dir = 1) {
    busy = true
    if (scrollY > 0) scrollTo({ top: 0, behavior: 'instant' })
    if (!reduced.matches) {
      gsap.to(story, { opacity: 0, duration: 0.35, ease: 'power2.in' })
    }
    const nextSlide = answers[nextStep - 1] ?? 0
    await (scene3d
      ? scene3d.playTicketTransition(() => {
          scene3d.activateScene(nextStep, nextSlide)
          renderDOM(nextStep)
          gsap.set(story, { opacity: 0 })
        }, dir)
      : Promise.resolve(renderDOM(nextStep)))

    gsap.set(story, { opacity: 1 })
    revealUI(nextStep, 0)
    busy = false
  }

  // Keyboard navigation on carousel chapters (2, 3, 4)
  addEventListener('keydown', e => {
    if (busy || !chapter || chapter === 1) return
    if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return
    if (Math.abs(cover.getBoundingClientRect().top) > innerHeight * 0.5) return
    if (e.key === 'ArrowRight') story.querySelector('.nav-arrow.next')?.click()
    if (e.key === 'ArrowLeft') story.querySelector('.nav-arrow.prev')?.click()
  })

  back.onclick = () => {
    if (busy) return
    if (chapter === 1) goBackToIntro()
    else if (chapter > 1) transitionWithTickets(chapter - 1, -1)
  }

  document.querySelectorAll('a[href="#awal"]').forEach(el =>
    el.addEventListener('click', () => {
      answers = []
      busy = false
      scene3d?.activateScene(0, 0)
      renderDOM(0)
      gsap.set(story, { opacity: 1 })
      revealUI(0, 0.05)
    })
  )

  renderDOM(0)
  veil?.classList.add('veil-ready')
}
