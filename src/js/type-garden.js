// Procedural botanical lettering engine adapted from Type Garden (Akshat Agarwal)
// Renders weaving stems, thorns, leaves, tendrils, and spring-blooming spiral roses
// directly behind (layer 0) and in front of (layer 1) real DOM display typography.

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

function hash(n) {
  const x = Math.sin(n) * 43758.5453;
  return x - Math.floor(x);
}
function spr(t, k = 7, w = 16) {
  if (t <= 0) return 0;
  return 1 - Math.exp(-t * k) * Math.cos(t * w);
}
function eo(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 - Math.pow(1 - t, 3);
}
function rng(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function bez(a, b, c, d, n) {
  const P = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    P.push([
      u*u*u*a[0] + 3*u*u*t*b[0] + 3*u*t*t*c[0] + t*t*t*d[0],
      u*u*u*a[1] + 3*u*u*t*b[1] + 3*u*t*t*c[1] + t*t*t*d[1]
    ]);
  }
  return P;
}
function at(P, u) {
  const n = P.length;
  const i = Math.min(n - 2, Math.max(1, Math.round(u * (n - 1))));
  return [P[i], Math.atan2(P[i + 1][1] - P[i - 1][1], P[i + 1][0] - P[i - 1][0])];
}
function jit(id, f, amp) {
  if (!amp) return [0, 0, 0];
  return [
    (hash(id * 1.37 + f * 7.13) * 2 - 1) * amp,
    (hash(id * 2.71 + f * 3.11) * 2 - 1) * amp,
    (hash(id * 5.3 + f * 1.7) * 2 - 1) * 0.032
  ];
}
function drawSmoothPath(ctx, p, closed) {
  const n = p.length;
  if (n < 2) return;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (closed) {
    const s = mid(p[n - 1], p[0]);
    ctx.moveTo(s[0], s[1]);
    for (let i = 0; i < n; i++) {
      const q = mid(p[i], p[(i + 1) % n]);
      ctx.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]);
    }
    ctx.closePath();
  } else {
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < n - 1; i++) {
      const q = mid(p[i], p[i + 1]);
      ctx.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]);
    }
    ctx.lineTo(p[n - 1][0], p[n - 1][1]);
  }
}
function makeBackend(ctx) {
  return {
    fill(p, col) {
      ctx.beginPath();
      drawSmoothPath(ctx, p, true);
      ctx.fillStyle = col;
      ctx.fill();
    },
    stroke(p, col, w) {
      ctx.beginPath();
      drawSmoothPath(ctx, p, false);
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  };
}
function vine(base, dir, len, amp, waves, ph, bend, n = 36) {
  const P = [[base[0], base[1]]];
  const step = len / n;
  let x = base[0], y = base[1];
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    const a = dir + bend * u + amp * Math.sin(u * Math.PI * waves + ph) * Math.min(1, u * 3);
    x += Math.cos(a) * step;
    y += Math.sin(a) * step;
    P.push([x, y]);
  }
  return P;
}
function curl(P, sign, rad) {
  const n = P.length, e = P[n - 1];
  const a = Math.atan2(e[1] - P[n - 2][1], e[0] - P[n - 2][0]);
  const c = [e[0] - Math.sin(a) * sign * rad, e[1] + Math.cos(a) * sign * rad];
  const a0 = Math.atan2(e[1] - c[1], e[0] - c[0]);
  for (let i = 1; i <= 14; i++) {
    const u = i / 14;
    const t = a0 + sign * u * Math.PI * 1.6;
    const rr = rad * (1 - 0.5 * u);
    P.push([c[0] + Math.cos(t) * rr, c[1] + Math.sin(t) * rr]);
  }
  return P;
}
function weave(r, startLayer) {
  const cuts = [];
  const nc = 1 + Math.floor(r() * 3);
  for (let i = 0; i < nc; i++) cuts.push(0.15 + r() * 0.7);
  cuts.sort((a, b) => a - b);
  const segs = [];
  let u0 = 0, layer = startLayer;
  for (const c of cuts) {
    if (c <= u0) continue;
    segs.push({ u0, u1: c, layer });
    if (r() < 0.3) u0 = Math.min(0.98, c + 0.02 + r() * 0.03);
    else u0 = c;
    layer = 1 - layer;
  }
  segs.push({ u0, u1: 1, layer });
  return segs;
}
function layerAt(segs, u) {
  for (const s of segs) if (u >= s.u0 && u <= s.u1) return s.layer;
  return segs[segs.length - 1].layer;
}

function strokeRange(B, P, a, b, col, w) {
  const n = P.length - 1, ia = a * n, ib = b * n;
  const lerpPt = t => {
    const i = Math.min(n - 1, Math.floor(t)), f = t - i;
    return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f];
  };
  const pts = [lerpPt(ia)];
  for (let i = Math.floor(ia) + 1; i < ib; i++) pts.push(P[i]);
  pts.push(lerpPt(ib));
  if (pts.length >= 2) B.stroke(pts, col, w);
}

function drawThorn(B, P, u, s, S, C) {
  const [p, a] = at(P, u), d = a + s * 2.3, L = S * 0.042;
  B.stroke([p, [p[0] + Math.cos(d) * L, p[1] + Math.sin(d) * L]], C.stem, Math.max(1, S * 0.02));
}

function drawLeaf(B, bx, by, a, L, bend, C) {
  if (L < 0.8) return;
  const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
  const ax = u => {
    const b = Math.sin(Math.PI * u) * bend * 0.15 * L;
    return [bx + ca * u * L + px * b, by + sa * u * L + py * b];
  };
  const hw = u => L * 0.18 * Math.sin(Math.PI * Math.pow(u, 0.8));
  const N = 10, s1 = [], s2 = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, c = ax(u), w = hw(u);
    s1.push([c[0] + px * w, c[1] + py * w]);
    s2.push([c[0] - px * w, c[1] - py * w]);
  }
  const tip = ax(1), base = ax(0);
  B.fill([base, ...s1.slice(1, N), tip, tip, ...s2.slice(1, N).reverse(), base], C.stem);
  if (L > 7) {
    const v = [];
    for (let i = 0; i <= 7; i++) v.push(ax(0.08 + 0.72 * i / 7));
    B.stroke(v, C.vein, Math.max(0.75, L * 0.028));
  }
}

function drawRose(B, cx, cy, R, rot, e, a, tl, C) {
  const cr = Math.cos(rot), sr = Math.sin(rot);
  const tm = tl ? Math.hypot(tl[0], tl[1]) : 0;
  const ux = tm ? tl[0] / tm : 0, uy = tm ? tl[1] / tm : 0, sq = -0.28 * tm;
  const T = (x, y, z = 0) => {
    let dx = x * cr - y * sr, dy = x * sr + y * cr;
    if (tm) {
      const k = (dx * ux + dy * uy) * sq;
      dx += k * ux + tl[0] * R * z;
      dy += k * uy + tl[1] * R * z;
    }
    return [cx + dx, cy + dy];
  };
  const P = [
    [0, -0.36, 0.56, 0.54, 0, 0, 0],
    [-0.5, -0.06, 0.6, 0.6, -0.35, 0, 0],
    [0.52, -0.06, 0.6, 0.6, 0.35, 0, 0],
    [-0.42, 0.3, 0.62, 0.48, 0.2, 0.12, 1],
    [0.47, 0.3, 0.62, 0.48, -0.2, 0.12, 1],
    [0.05, 0.42, 0.56, 0.38, 0, 0.14, 0]
  ];
  const ax0 = 0, ay0 = 0.5, lw = Math.max(0.8, R * 0.046), st = 75;
  P.forEach((q, i) => {
    const s = spr((a - i * st) / 1000, 8, 14);
    if (s <= 0.001) return;
    const open = (1 - Math.min(1, s)) * (q[0] < 0 ? 0.5 : -0.5);
    const ang = q[4] + open, ca = Math.cos(ang), sa = Math.sin(ang);
    const pt = th => {
      const rr = 1 + 0.08 * Math.sin(3 * th + e.ph1 + i) + 0.04 * Math.sin(5 * th + e.ph2);
      const lx = Math.cos(th) * q[2] * rr, ly = Math.sin(th) * q[3] * rr;
      const px = q[0] + lx * ca - ly * sa, py = q[1] + lx * sa + ly * ca;
      return T((ax0 + (px - ax0) * s) * R, (ay0 + (py - ay0) * s) * R, q[5]);
    };
    const pts = [];
    for (let k = 0; k < 22; k++) pts.push(pt((k / 22) * Math.PI * 2));
    B.fill(pts, C.rose);
    if (q[6] && R >= 10 && s > 0.4) {
      const arc = [];
      for (let k = 0; k <= 12; k++) arc.push(pt(Math.PI * (1.18 + 0.64 * k / 12)));
      strokeRange(B, arc, 0, Math.min(1, (s - 0.4) / 0.5), C.line, lw * 0.8);
    }
  });
  const fr = eo((a - P.length * st - 60) / 480);
  if (fr > 0 && R > 3) {
    const sp = [], scl = [];
    const turns = R < 18 ? Math.min(e.turns, 1.3) : R < 30 ? e.turns * 0.8 : e.turns;
    for (let i = 0; i <= 56; i++) {
      const u = i / 56;
      const th = e.ph1 + u * turns * Math.PI * 2;
      const rr = R * (0.08 + 0.57 * u);
      sp.push(T(Math.cos(th) * rr * 1.05, Math.sin(th) * rr * 0.72 - 0.12 * R, 0.34 - 0.24 * u));
    }
    strokeRange(B, sp, 0, fr, C.line, lw);
    if (R >= 12) {
      for (let i = 0; i <= 30; i++) {
        const u = i / 30;
        scl.push(T((-0.72 + 1.5 * u) * R, 0.36 * R + 0.16 * R * Math.abs(Math.sin(u * Math.PI * 3)), 0.18));
      }
      strokeRange(B, scl, 0, fr, C.line, lw);
    }
  }
}

// Measure individual visible characters inside a DOM heading cleanly via Range
function measureLetters(targetEl, hostRect) {
  const letters = [];
  const walker = document.createTreeWalker(targetEl, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let node;
  while ((node = walker.nextNode())) {
    const txt = node.nodeValue || '';
    const parent = node.parentElement;
    if (!parent || parent.closest('.oldHeadline')) continue;
    const cs = getComputedStyle(parent);
    const fs = parseFloat(cs.fontSize) || 64;
    for (let i = 0; i < txt.length; i++) {
      const ch = txt[i];
      if (/\s/.test(ch)) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const r = range.getBoundingClientRect();
      if (!r || r.width < 1 || r.height < 1) continue;
      letters.push({
        ch,
        x: r.left - hostRect.left + r.width * 0.5,
        y: r.top - hostRect.top + r.height * 0.78,
        w: r.width,
        S: fs
      });
    }
  }
  return letters;
}

// Shared pointer tracker + single RAF loop across all active SunnyRose gardens
const pointer = { x: null, y: null };
addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
addEventListener('pointerleave', () => { pointer.x = null; pointer.y = null; });
addEventListener('pointerup', e => { if (e.pointerType && e.pointerType !== 'mouse') { pointer.x = null; pointer.y = null; } }, { passive: true });

const activeGardens = new Set();
let rafId = 0;
function tickAll(now) {
  let anyRunning = false;
  for (const g of activeGardens) {
    if (g.step(now)) anyRunning = true;
  }
  if (anyRunning) rafId = requestAnimationFrame(tickAll);
  else rafId = 0;
}
function ensureLoop() {
  if (!rafId && activeGardens.size) rafId = requestAnimationFrame(tickAll);
}

/**
 * Attach a living Type Garden behind & in front of any display heading.
 * @param {object} cfg
 *  - host: container element with position:relative (canvases sit at z-index:0 and z-index:3)
 *  - textEl: the heading element whose letters are measured (defaults to host)
 *  - hoverTarget: optional larger hover trigger (e.g. a full Kontak band!)
 *  - palette: { rose, stem, line, vein }
 *  - mode: 'scroll' | 'hover' | 'both' | 'manual'
 *  - density: 0.4..1.2 (default 0.75)
 *  - seed: integer
 *  - reduced: MediaQueryList
 */
export function attachTypeGarden(cfg) {
  const host = cfg.host;
  const textEl = cfg.textEl || host;
  const hoverEl = cfg.hoverTarget || host;
  if (!host || !textEl) return null;

  host.classList.add('tg-host');
  const cvBack = document.createElement('canvas');
  const cvFront = document.createElement('canvas');
  cvBack.className = 'tg-canvas tg-back';
  cvFront.className = 'tg-canvas tg-front';
  cvBack.setAttribute('aria-hidden', 'true');
  cvFront.setAttribute('aria-hidden', 'true');
  host.prepend(cvBack);
  host.append(cvFront);

  const ctxB = cvBack.getContext('2d');
  const ctxF = cvFront.getContext('2d');
  const backB = makeBackend(ctxB);
  const frontB = makeBackend(ctxF);

  let palette = { ...cfg.palette };
  let density = cfg.density ?? 0.72;
  let baseSeed = cfg.seed ?? 17;
  const reachScale = cfg.reach ?? 0.78;
  const allowDown = cfg.allowDown ?? true;
  let padX = 70, padY = 82, cw = 1, ch = 1, dpr = 1;
  let letters = [], visible = false, bloomed = false, hovered = false;
  let deadAt = null, bornAt = 0, nextId = 1, extraSproutAt = 0;
  const fa = Object.create(null);

  function wordParams(ws, dens) {
    const r = rng(ws * 7 + 13);
    return {
      roseP: 0.28 + r() * 0.24,
      leafy: (0.48 + r() * 0.52) * dens,
      dens,
      lean: (r() - 0.5) * 0.5,
      big: 0.72 + r() * 0.34,
      curvy: 0.78 + r() * 0.5,
      bridgeP: Math.min(0.76, (0.32 + r() * 0.28) * dens),
      w: 0.5
    };
  }

  function growBranch(r, E, nid, p, o) {
    const tip = o.tip || (r() < p.roseP ? 'rose' : r() < 0.44 ? 'fan' : r() < 0.62 ? 'leaf' : 'curl');
    let P = o.pts || vine(o.base, o.dir, o.len, (0.32 + r() * 0.38) * p.curvy, 1 + r() * 1.4, r() * 6.28, (r() - 0.5) * 1.05, 34);
    if (tip === 'curl') P = curl(P, r() < 0.5 ? -1 : 1, 0.048 + r() * 0.045);
    const segs = weave(r, o.layer0 != null ? o.layer0 : (r() < 0.58 ? 0 : 1));
    const dur = Math.max(280, (o.len || 0.65) * 540);
    const thorns = [];
    const nt = Math.floor(r() * 1.9);
    for (let i = 0; i < nt; i++) thorns.push({ u: 0.2 + r() * 0.58, s: r() < 0.5 ? -1 : 1 });
    E.push({ t: 'stem', id: nid(), pts: P, segs, d0: o.d0, dur, w: o.depth ? 0.8 : 0.94, thorns });

    const nl = Math.floor(r() * 2.1 * p.leafy);
    let sd = r() < 0.5 ? -1 : 1;
    for (let i = 0; i < nl; i++) {
      const u = 0.28 + r() * 0.56, [q, a] = at(P, u);
      sd = -sd;
      const leafOver = q[1] > -0.78 && q[1] < 0.08 && Math.abs(q[0]) < p.w * 0.52;
      E.push({
        t: 'leaf', id: nid(), x: q[0], y: q[1],
        a: a + sd * (0.55 + r() * 0.45),
        L: (0.12 + r() * 0.15) * (o.depth ? 0.78 : 1),
        bend: (r() - 0.5) * 1.1,
        layer: leafOver ? 0 : layerAt(segs, u),
        d0: o.d0 + dur * u
      });
    }
    const [tp, ta] = at(P, 1), td = o.d0 + dur * 0.78, tl = layerAt(segs, 1);
    if (tip === 'rose') {
      const R = (0.105 + r() * 0.115) * p.big * (o.depth ? 0.74 : 1);
      // Editorial legibility: roses over the glyph body always tuck cleanly behind (layer 0)!
      const over = tp[1] > -0.82 && tp[1] < 0.1 && Math.abs(tp[0]) < p.w * 0.65;
      const layer = over ? 0 : (r() < 0.36 ? 1 : 0);
      E.push({ t: 'rose', id: nid(), x: tp[0], y: tp[1], R, rot: (r() - 0.5) * 0.9, ph1: r() * 6.28, ph2: r() * 6.28, turns: 1.65 + r() * 0.85, layer, d0: td });
      if (!over && r() < 0.14) {
        const oo = ta + (r() < 0.5 ? 1 : -1) * 1.28;
        E.push({ t: 'rose', id: nid(), x: tp[0] + Math.cos(oo) * R * 1.35, y: tp[1] + Math.sin(oo) * R * 1.35, R: R * (0.56 + r() * 0.24), rot: (r() - 0.5) * 1.0, ph1: r() * 6.28, ph2: r() * 6.28, turns: 1.6 + r() * 0.7, layer: 0, d0: td + 110 });
      }
    } else if (tip === 'fan') {
      const spread = 0.58 + r() * 0.28;
      for (let j = 0; j < 2; j++) {
        E.push({ t: 'leaf', id: nid(), x: tp[0], y: tp[1], a: ta + (j - 0.5) * spread, L: 0.15 + r() * 0.14, bend: (j - 0.5) * 0.74, layer: tl, d0: td + j * 55 });
      }
    } else if (tip === 'leaf') {
      E.push({ t: 'leaf', id: nid(), x: tp[0], y: tp[1], a: ta + (r() - 0.5) * 0.3, L: 0.13 + r() * 0.13, bend: (r() - 0.5), layer: tl, d0: td });
    }
    if (!o.depth && r() < 0.2) {
      const u = 0.38 + r() * 0.32, [q, a] = at(P, u);
      growBranch(r, E, nid, p, {
        base: q,
        dir: a + (r() < 0.5 ? -1 : 1) * (0.7 + r() * 0.4),
        len: (o.len || 0.65) * (0.3 + r() * 0.18),
        d0: o.d0 + dur * u,
        depth: 1,
        layer0: layerAt(segs, u)
      });
    }
  }

  function buildGeometry(seedOverride) {
    const hr = host.getBoundingClientRect();
    if (hr.width < 10 || hr.height < 10) return false;
    const measured = measureLetters(textEl, hr);
    if (!measured.length) return false;

    const avgS = measured.reduce((s, l) => s + l.S, 0) / measured.length;
    padX = Math.round(Math.min(130, Math.max(42, avgS * 0.85)));
    padY = Math.round(Math.min(140, Math.max(48, avgS * 0.95)));
    cw = Math.round(hr.width + padX * 2);
    ch = Math.round(hr.height + padY * 2);
    dpr = Math.min(2, window.devicePixelRatio || 1);

    for (const c of [cvBack, cvFront]) {
      c.width = Math.round(cw * dpr);
      c.height = Math.round(ch * dpr);
      c.style.width = cw + 'px';
      c.style.height = ch + 'px';
      c.style.left = -padX + 'px';
      c.style.top = -padY + 'px';
    }

    const seed = seedOverride != null ? seedOverride : baseSeed;
    const isNarrow = window.innerWidth < 900;
    const effDensity = density * (isNarrow ? 0.76 : 1);
    const effReach = reachScale * (isNarrow ? 0.78 : 1);
    const p = wordParams(seed, effDensity);
    const total = measured.length;
    const staggerMs = Math.min(68, 460 / Math.max(1, total));
    const built = [];

    // Tasteful editorial cadence: anchor key letters so typography breathes with floral accents
    const stride = cfg.stride ?? (total > 8 || (isNarrow && avgS < 54) ? 2 : 1);

    measured.forEach((m, idx) => {
      const id = nextId++;
      const l = {
        id, ch: m.ch,
        x: m.x + padX,
        y: m.y + padY,
        S: m.S,
        w: m.w / m.S,
        offset: idx * staggerMs,
        els: [],
        lean: [0, 0]
      };
      if (idx % stride === 0 || idx === 0 || idx === total - 1) {
        const r = rng((seed ^ Math.imul(idx + 1, 2654435761)) + id * 17);
        let k0 = 0;
        const nid = () => id * 100 + (k0++);
        const lp = { ...p, w: l.w };
        const inX = () => (r() - 0.5) * l.w * 0.62;
        const nUp = 1 + (r() < 0.24 * effDensity ? 1 : 0);
        for (let i = 0; i < nUp; i++) {
          growBranch(r, l.els, nid, lp, {
            base: [inX(), -r() * 0.3],
            dir: -Math.PI / 2 + lp.lean * 0.55 + (r() - 0.5) * 0.72,
            len: (0.42 + r() * 0.36) * effReach,
            d0: 30 + i * 110,
            tip: (idx === 0 || idx === total - 1) && i === 0 ? 'rose' : null
          });
        }
        if (allowDown && r() < 0.26 * effDensity) {
          growBranch(r, l.els, nid, lp, {
            base: [inX(), -0.1 - r() * 0.24],
            dir: Math.PI / 2 + (r() - 0.5) * 0.78,
            len: (0.24 + r() * 0.22) * effReach,
            d0: 130
          });
        }
        const prev = built[built.length - 1];
        if (prev && Math.abs(prev.y - l.y) < m.S * 0.4 && r() < lp.bridgeP) {
          const px = (prev.x - l.x) / l.S;
          const a = [inX(), -0.08 - r() * 0.46];
          const b = [px + (r() - 0.5) * 0.18, -0.08 - r() * 0.46];
          const bulge = (r() < 0.62 ? -1 : 1) * (0.28 + r() * 0.28) * effReach;
          const dx = b[0] - a[0];
          let P = bez(a, [a[0] + dx * 0.15, a[1] + bulge], [b[0] - dx * 0.15, b[1] + bulge * 0.9], b, 34);
          if (r() < 0.4) P = P.slice(0, Math.floor(P.length * (0.72 + r() * 0.2)));
          growBranch(r, l.els, nid, lp, { pts: P, len: Math.abs(dx) + Math.abs(bulge), d0: 85, tip: r() < 0.48 ? 'curl' : r() < 0.5 ? 'leaf' : 'rose' });
        }
        if (idx === 0) {
          growBranch(r, l.els, nid, lp, { base: [-l.w * 0.34, -0.22 - r() * 0.34], dir: Math.PI + (r() - 0.5) * 0.95, len: (0.34 + r() * 0.24) * effReach, d0: 110, tip: 'curl' });
        }
        if (idx === total - 1) {
          growBranch(r, l.els, nid, lp, { base: [l.w * 0.34, -0.22 - r() * 0.34], dir: (r() - 0.5) * 0.95, len: (0.34 + r() * 0.24) * effReach, d0: 110, tip: 'rose' });
        }
      }
      built.push(l);
    });
    letters = built;
    return true;
  }

  function sprout(opts = {}) {
    if (opts.palette) palette = { ...opts.palette };
    if (opts.seed != null) baseSeed = opts.seed;
    if (opts.density != null) density = opts.density;
    deadAt = null;
    bloomed = true;
    bornAt = performance.now() - (cfg.reduced?.matches ? 4000 : 0);
    const hr = host.getBoundingClientRect();
    if (hr.width > 0 && hr.bottom > -100 && hr.top < window.innerHeight + 100) visible = true;
    if (!buildGeometry(baseSeed)) {
      // Retry next frame if fonts or layout weren't settled yet
      requestAnimationFrame(() => {
        if (!bloomed) return;
        const r2 = host.getBoundingClientRect();
        if (r2.width > 0 && r2.bottom > -100 && r2.top < window.innerHeight + 100) visible = true;
        if (buildGeometry(baseSeed)) { activeGardens.add(api); ensureLoop(); }
      });
      return;
    }
    activeGardens.add(api);
    ensureLoop();
  }

  function wither() {
    if (!bloomed || deadAt != null) return;
    if (cfg.reduced?.matches) {
      bloomed = false;
      ctxB.clearRect(0, 0, cvBack.width, cvBack.height);
      ctxF.clearRect(0, 0, cvFront.width, cvFront.height);
      activeGardens.delete(api);
      return;
    }
    deadAt = performance.now();
    activeGardens.add(api);
    ensureLoop();
  }

  function step(now) {
    if (!visible && !hovered && deadAt == null) return false;
    if (!letters.length) return false;

    const hr = host.getBoundingClientRect();
    const ox = hr.left - padX, oy = hr.top - padY;
    const isReduced = !!cfg.reduced?.matches;
    const f = isReduced ? 0 : Math.floor(now / 135);
    const kk = deadAt != null ? 1 - eo((now - deadAt) / 360) : 1;

    ctxB.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctxF.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctxB.clearRect(0, 0, cw, ch);
    ctxF.clearRect(0, 0, cw, ch);

    if (kk <= 0.002) {
      bloomed = false;
      deadAt = null;
      activeGardens.delete(api);
      return false;
    }

    const px = pointer.x != null ? pointer.x - ox : null;
    const py = pointer.y != null ? pointer.y - oy : null;
    const hoverBoost = hovered ? 1.07 : 1;
    const ph = now * 0.0014;

    const wpt = (l, x, y) => {
      const S = l.S;
      const t = (now - (bornAt + l.offset)) / 1000;
      const hh = Math.max(0, (l.y - y) / S);
      // Fresh spring wiggle during bloom
      if (!isReduced && t > 0 && t < 2.4) {
        const dmp = Math.exp(-t * 3.1), dir = (l.id % 2 ? 1 : -1);
        x += S * 0.055 * hh * dmp * Math.sin(t * 10.5) * dir;
        y += S * 0.025 * hh * dmp * Math.sin(t * 10.5 + 1.1);
      }
      // Gentle living botanical breeze sway
      if (!isReduced) {
        x += Math.sin(ph + l.x * 0.012 + hh * 1.1) * S * 0.016 * hh * hoverBoost;
        y += Math.cos(ph * 0.8 + l.x * 0.009) * S * 0.006 * hh;
      }
      // Subtle lean toward nearby pointer
      if (l.lean) {
        const lf = hh * hh * 0.5 + hh * 0.5;
        x += l.lean[0] * S * 0.095 * lf;
        y += l.lean[1] * S * 0.045 * lf;
      }
      return [x, y];
    };

    for (const l of letters) {
      if (!l.els.length) continue;
      let tx = 0, ty = 0;
      if (px != null) {
        const dx = px - l.x, dy = py - (l.y - l.S * 0.55);
        const d = Math.hypot(dx, dy), reach = Math.max(220, l.S * 3.2);
        if (d < reach && d > 1) {
          const w = 1 - d / reach, s = w * w * (3 - 2 * w);
          tx = (dx / d) * s; ty = (dy / d) * s;
        }
      }
      l.lean[0] += (tx - l.lean[0]) * 0.08;
      l.lean[1] += (ty - l.lean[1]) * 0.08;
    }

    const renderLayer = (layer, B) => {
      for (const l of letters) {
        if (!l.els.length) continue;
        const S = l.S;
        const age = now - (bornAt + l.offset);
        if (age < 0) continue;
        const amp = isReduced ? 0 : Math.max(0.45, S * 0.0065);
        for (const e of l.els) {
          if (e.t === 'stem') {
            const fr = eo((age - e.d0) / e.dur) * kk;
            if (fr <= 0) continue;
            const j = jit(e.id, f, amp);
            const P = e.pts.map(pt => wpt(l, l.x + pt[0] * S + j[0], l.y + pt[1] * S + j[1]));
            for (const sg of e.segs) {
              if (sg.layer !== layer) continue;
              const b = Math.min(sg.u1, fr);
              if (b <= sg.u0) continue;
              strokeRange(B, P, sg.u0, b, palette.stem, Math.max(1.2, S * 0.021 * (e.w || 1)));
            }
            for (const th of e.thorns) {
              if (fr > th.u && layerAt(e.segs, th.u) === layer) drawThorn(B, P, th.u, th.s, S, palette);
            }
          } else if (e.layer === layer) {
            const j = jit(e.id, f, amp);
            const p = wpt(l, l.x + e.x * S + j[0], l.y + e.y * S + j[1]);
            if (e.t === 'leaf') {
              const sc = spr((age - e.d0) / 1000, 7, 15) * kk * hoverBoost;
              if (sc <= 0) continue;
              drawLeaf(B, p[0], p[1], e.a + j[2], e.L * S * sc, e.bend, palette);
            } else if (e.t === 'rose') {
              const a = age - e.d0;
              if (a < 0) continue;
              let wx = 0, wy = 0;
              if (px != null) {
                const dx = px - p[0], dy = py - p[1], d = Math.hypot(dx, dy), reach = 260;
                if (d < reach && d > 0.5) {
                  const w = 1 - d / reach, s = w * w * (3 - 2 * w) * Math.min(1, d / 36);
                  wx = (dx / d) * s; wy = (dy / d) * s;
                }
              }
              const tl = fa[e.id] || (fa[e.id] = [0, 0]);
              tl[0] += (wx - tl[0]) * 0.1;
              tl[1] += (wy - tl[1]) * 0.1;
              drawRose(B, p[0], p[1], e.R * S * kk * hoverBoost, e.rot + j[2] + tl[0] * 0.22, e, a, tl, palette);
            }
          }
        }
      }
    };

    renderLayer(0, backB);
    renderLayer(1, frontB);
    return !isReduced || deadAt != null;
  }

  // Hover & scroll triggers
  const mode = cfg.mode || 'both';
  const isTouch = matchMedia('(pointer: coarse)').matches;

  const onEnter = () => {
    hovered = true;
    const now = performance.now();
    if (mode === 'hover') {
      sprout({ seed: baseSeed + Math.floor(now / 1200) % 7 });
    } else if (mode === 'both' && (!bloomed || now - extraSproutAt > 1800)) {
      extraSproutAt = now;
      if (!bloomed) sprout();
      else { activeGardens.add(api); ensureLoop(); }
    } else if (bloomed) {
      activeGardens.add(api);
      ensureLoop();
    }
  };
  const onLeave = () => {
    hovered = false;
    if (mode === 'hover' && !isTouch) wither();
  };
  hoverEl.addEventListener('pointerenter', onEnter);
  hoverEl.addEventListener('pointerleave', onLeave);

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      if ((mode === 'scroll' || mode === 'both' || (mode === 'hover' && isTouch)) && !bloomed) {
        sprout();
      } else if (bloomed) {
        activeGardens.add(api);
        ensureLoop();
      }
    } else if (deadAt == null) {
      activeGardens.delete(api);
    }
  }, { rootMargin: '80px 0px', threshold: 0.08 });
  io.observe(host);

  let resizeTimer = 0;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (bloomed) buildGeometry(baseSeed); }, 140);
  };
  addEventListener('resize', onResize);

  const api = {
    sprout,
    wither,
    setPalette(p) { palette = { ...p }; },
    step,
    refresh() { if (bloomed) buildGeometry(baseSeed); },
    destroy() {
      activeGardens.delete(api);
      io.disconnect();
      hoverEl.removeEventListener('pointerenter', onEnter);
      hoverEl.removeEventListener('pointerleave', onLeave);
      removeEventListener('resize', onResize);
      cvBack.remove();
      cvFront.remove();
    }
  };
  return api;
}
