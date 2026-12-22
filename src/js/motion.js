import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const HEADLINE_ENTER_DURATION = 0.72
const HEADLINE_EXIT_DURATION = 0.42
const HEADLINE_ENTER_EASE = 'power3.out'
const HEADLINE_EXIT_EASE = 'power3.in'

function animateCharsIn(timeline, lines, startAt) {
  lines.forEach((chars, lineIdx) => {
    timeline.fromTo(
      chars,
      { yPercent: 125, opacity: 0, force3D: true },
      {
        yPercent: 0,
        opacity: 1,
        duration: HEADLINE_ENTER_DURATION,
        stagger: 0.018,
        ease: HEADLINE_ENTER_EASE,
        force3D: true
      },
      startAt + lineIdx * 0.06
    )
  })
}

function animateCharsOut(timeline, lines, startAt) {
  lines.forEach((chars, lineIdx) => {
    timeline.to(
      chars,
      {
        yPercent: -125,
        opacity: 0,
        duration: HEADLINE_EXIT_DURATION,
        stagger: { each: 0.014, from: 'start' },
        ease: HEADLINE_EXIT_EASE,
        force3D: true
      },
      startAt + lineIdx * 0.05
    )
  })
}

function calcExitDuration(lines) {
  if (!lines.length) return 0
  let maxEnd = 0
  lines.forEach((chars, lineIdx) => {
    const end = lineIdx * 0.05 + Math.max(0, chars.length - 1) * 0.014
    if (end > maxEnd) maxEnd = end
  })
  return maxEnd + HEADLINE_EXIT_DURATION + 0.02
}

/**
 * Animates a display headline swap by cloning the outgoing text, sliding its
 * characters upward, updating the live DOM via `updateWords`, and sliding the
 * new characters into view.
 */
export function textTransition(titleEl, updateWords) {
  if (!titleEl) {
    updateWords?.()
    return
  }
  titleEl.parentElement?.querySelectorAll('.oldHeadline').forEach(el => el.remove())

  const clone = titleEl.cloneNode(true)
  clone.removeAttribute('id')
  clone.setAttribute('aria-hidden', 'true')
  clone.className = 'dial-heading oldHeadline'
  titleEl.before(clone)

  const oldLines = [...clone.children].map(line => [...line.children])
  updateWords()
  const newLines = [...titleEl.children].map(line => [...line.children])

  const tl = gsap.timeline({ onComplete: () => clone.remove() })
  animateCharsOut(tl, oldLines, 0)
  animateCharsIn(tl, newLines, calcExitDuration(oldLines))
}

/**
 * Runs a directional horizontal clip-path wipe transition across the showcase
 * backdrop before applying the settled gradient.
 */
export function wipe(layerEl, getGradient, nextIndex, direction, onDone) {
  if (!layerEl) {
    onDone?.(nextIndex)
    return
  }
  const startClip = direction === 1 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)'
  gsap.set(layerEl, {
    backgroundImage: getGradient(nextIndex),
    clipPath: startClip,
    pointerEvents: 'none'
  })
  gsap.to(layerEl, {
    clipPath: 'inset(0% 0% 0% 0%)',
    duration: 2,
    ease: 'expo.inOut',
    overwrite: true,
    onComplete: () => {
      onDone?.(nextIndex)
      gsap.set(layerEl, { clearProps: 'clipPath,backgroundImage' })
    }
  })
}

function makeCubicBezier(x1, y1, x2, y2) {
  const sampleX = t => ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t
  const sampleY = t => ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t
  const slopeX = t => 3 * (1 - 3 * x2 + 3 * x1) * t * t + 2 * (3 * x2 - 6 * x1) * t + 3 * x1

  return x => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let t = x
    for (let i = 0; i < 8; i++) {
      const dx = slopeX(t)
      if (dx === 0) break
      t -= (sampleX(t) - x) / dx
    }
    return sampleY(t)
  }
}

/**
 * Installs a ScrollTrigger snap between the opening hero and the next sibling
 * section using the provided Lenis instance, skipping during programmatic nav.
 */
export function installSnap(triggerEl, lenis) {
  const params = new URLSearchParams(window.location.search)
  const bezierParts = (params.get('bezier') || '0.65,0.39,0.19,1').split(',').map(Number)
  const duration = Number(params.get('duration') || 1.5)
  const easing = makeCubicBezier(bezierParts[0], bezierParts[1], bezierParts[2], bezierParts[3])

  return ScrollTrigger.create({
    trigger: triggerEl,
    start: 'top+=1% top',
    end: 'bottom-=10% top',
    invalidateOnRefresh: true,
    onEnter: () => {
      if (lenis.userData?.navigation) return
      const nextEl = triggerEl.nextElementSibling
      if (!nextEl) return
      lenis.scrollTo(nextEl, { duration, lock: true, easing })
    },
    onEnterBack: () => {
      if (lenis.userData?.navigation) return
      lenis.scrollTo(0, { duration, lock: true, easing })
    }
  })
}
