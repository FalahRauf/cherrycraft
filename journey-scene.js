import * as T from 'three'

// ---------------------------------------------------------------------------
// Custom GLSL Shaders modeled after our REA decompilation of A Journey of Wonder:
// 1. inkReveal (UU): true blank-to-bloom FBM noise-warped watercolor soak shader
// 2. TurbulenceMaterial (_q): subtle organic watercolor paper wobble
// 3. Tickets (rY / tY): 3D vertex paper-flex curl + champagne gold-foil glint
// 4. Silk Ribbons (foresta): gentle 3D billowing ribbon wave + dovetail notch
// ---------------------------------------------------------------------------

const WC_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const WC_FRAG = `
precision highp float;
uniform sampler2D uMap;
uniform float uReveal;
uniform vec2 uOrigin;
uniform float uOpacity;
uniform float uTime;
uniform float uWobble;
uniform float uAspect;
uniform vec3 uTint;
uniform float uTintAmt;
varying vec2 vUv;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm4(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    v += amp * vnoise(p);
    p = p * 2.03 + vec2(17.1, 31.7);
    amp *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  // Subtle organic watercolor wobble (_q TurbulenceMaterial)
  if (uWobble > 0.0) {
    float wx = vnoise(uv * 11.0 + vec2(uTime * 0.22, 0.0)) - 0.5;
    float wy = vnoise(uv * 11.0 + vec2(13.7, uTime * 0.22)) - 0.5;
    uv += vec2(wx, wy) * uWobble;
  }

  vec4 tex = texture2D(uMap, uv);
  if (tex.a < 0.004) discard;

  // True blank-paper -> organic fractal watercolor ink-soak bloom (UU)
  float cov = 1.0;
  float edgeDark = 1.0;
  if (uReveal < 0.999) {
    if (uReveal <= 0.002) discard;
    vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.5);
    vec2 orig = vec2((uOrigin.x - 0.5) * uAspect, uOrigin.y - 0.5);

    // Coarse & fine FBM watercolor bleed noise + domain warp
    float nCoarse = fbm4(p * 3.4 + vec2(4.2, 1.8));
    float nFine = fbm4(p * 9.2 + vec2(19.3, 7.1));
    vec2 warp = (vec2(fbm4(p * 1.9 + vec2(1.3, 5.2)), fbm4(p * 1.9 + vec2(8.7, 2.4))) - 0.5) * 0.44;
    float dist = length(p + warp - orig);

    // Maximum radial reach from origin to farthest corner
    float maxR = length(vec2(uAspect * 0.65, 0.65)) + 0.34;
    float inv = 1.0 - uReveal;
    float eased = mix(uReveal, 1.0 - inv * inv * inv, 0.28);
    float front = mix(-0.34, maxR + 0.32, eased);

    // Centered fractal watercolor edge so uReveal=0 is 100% blank & blooms raggedly outward
    float inkEdge = dist + (nCoarse - 0.5) * 0.48 + (nFine - 0.5) * 0.16;
    float rawCov = smoothstep(front + 0.14, front - 0.18, inkEdge);
    // Secondary softer soak layer slightly trailing behind main pigment edge
    float soakCov = smoothstep(front + 0.06, front - 0.32, inkEdge + 0.08);
    cov = max(rawCov, soakCov * 0.72) * smoothstep(0.0, 0.06, uReveal);
    cov = mix(cov, 1.0, smoothstep(0.92, 1.0, uReveal));

    // Authentic wet watercolor drying-rim darkening right along active paint frontier (edgeBoost)
    float rim = smoothstep(0.22, 0.0, abs(front - inkEdge)) * (1.0 - smoothstep(0.82, 1.0, uReveal));
    edgeDark = 1.0 - rim * 0.18;
  }

  vec3 col = mix(tex.rgb, uTint, uTintAmt) * edgeDark;
  float a = tex.a * cov * uOpacity;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
}
`

const TICKET_VERT = `
uniform float uBend;
uniform float uTwist;
varying vec2 vUv;
varying float vCurve;
void main() {
  vUv = uv;
  vec3 pos = position;
  float u = uv.x - 0.5;
  float v = uv.y - 0.5;
  float bendZ = (u * u * 1.7 + v * v * 0.55) * uBend;
  float twistZ = u * v * uTwist;
  pos.z += bendZ + twistZ;
  vCurve = bendZ + twistZ;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`

const TICKET_FRAG = `
precision highp float;
uniform sampler2D uMap;
uniform float uOpacity;
uniform float uTime;
uniform float uSeed;
varying vec2 vUv;
varying float vCurve;
void main() {
  vec4 tex = texture2D(uMap, vUv);
  if (tex.a < 0.02) discard;
  float goldMask = smoothstep(0.14, 0.34, tex.r - tex.b) * smoothstep(0.35, 0.72, tex.g);
  float sweep = sin((vUv.x * 3.8 + vUv.y * 2.2) - uTime * 2.4 + uSeed * 6.28);
  float glint = pow(max(0.0, sweep), 6.0) * goldMask * 0.32;
  float shade = 1.0 + clamp(vCurve * 0.55, -0.07, 0.07);
  vec3 col = tex.rgb * shade + vec3(1.0, 0.92, 0.72) * glint;
  gl_FragColor = vec4(col, tex.a * uOpacity);
}
`

const RIBBON_VERT = `
uniform float uTime;
uniform float uPhase;
uniform float uAmp;
varying vec2 vUv;
varying float vWave;
void main() {
  vUv = uv;
  vec3 pos = position;
  float drop = 1.0 - uv.y;
  float w1 = sin(drop * 4.4 - uTime * 1.85 + uPhase) * drop * uAmp;
  float w2 = cos(drop * 2.7 - uTime * 1.2 + uPhase * 1.6) * drop * uAmp * 0.55;
  pos.x += w1;
  pos.z += w2;
  vWave = w1;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`

const RIBBON_FRAG = `
precision highp float;
uniform vec3 uColor;
uniform vec3 uHighlight;
uniform float uOpacity;
varying vec2 vUv;
varying float vWave;
void main() {
  float notchY = 0.14 * (1.0 - abs(vUv.x - 0.5) * 2.0);
  if (vUv.y < notchY) discard;
  float sheen = 0.5 + 0.5 * sin(vUv.x * 3.14159 + vWave * 5.0);
  vec3 col = mix(uColor * 0.84, mix(uColor, uHighlight, 0.42), pow(sheen, 1.4));
  float edge = smoothstep(0.0, 0.08, vUv.x) * smoothstep(0.0, 0.08, 1.0 - vUv.x);
  float topFade = smoothstep(1.0, 0.92, vUv.y);
  float alpha = (0.76 + 0.16 * sheen) * edge * (0.65 + 0.35 * topFade) * uOpacity;
  gl_FragColor = vec4(col, alpha);
}
`

const HALO_FRAG = `
precision highp float;
uniform vec3 uColor;
uniform float uOpacity;
uniform float uTime;
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float pulse = 0.94 + 0.06 * sin(uTime * 1.6);
  float glow = exp(-d * d * 3.1) * 0.55 + (1.0 - smoothstep(0.62, 0.72, d)) * 0.25;
  float ring = smoothstep(0.64, 0.67, d) * (1.0 - smoothstep(0.67, 0.70, d)) * 0.45;
  vec3 col = mix(uColor, vec3(0.84, 0.69, 0.38), ring * 1.6);
  float a = clamp(glow * pulse + ring, 0.0, 1.0) * uOpacity;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
}
`

// ---------------------------------------------------------------------------
// 12-Frame Hand-Painted Watercolor Swallow Flipbook (4x3 RGBA sprite sheet!)
// Uses exact ~13 fps painterly flipbook stepping (matching consent-vSfNvCFp Eq)
// with natural flap-flap-glide rhythm along a graceful curved 3D sky arc.
// ---------------------------------------------------------------------------
function createFlipbookSwallow(tex) {
  const COLS = 4, ROWS = 3, TOTAL = 12
  const t = tex.clone()
  t.needsUpdate = true
  t.wrapS = T.ClampToEdgeWrapping
  t.wrapT = T.ClampToEdgeWrapping
  t.repeat.set(1 / COLS, 1 / ROWS)

  const mat = new T.MeshBasicMaterial({
    map: t,
    transparent: true,
    opacity: 0,
    side: T.DoubleSide,
    depthWrite: false
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(1.18, 1.18), mat)
  mesh.visible = false

  const flight = { active: false, t: 0, dur: 7.4, dir: 1, y0: 1.5, y1: 1.85, arc: 0.65, frame: 0, acc: 0 }

  function setFrame(idx) {
    const f = ((idx % TOTAL) + TOTAL) % TOTAL
    const col = f % COLS
    const row = Math.floor(f / COLS)
    t.offset.set(col / COLS, 1 - (row + 1) / ROWS)
  }
  setFrame(2)

  function launch(fromLeft) {
    flight.active = true
    flight.t = 0
    flight.acc = 0
    flight.frame = 0
    flight.dur = 7.2 + Math.random() * 1.4
    flight.dir = fromLeft ? 1 : -1
    flight.y0 = 1.15 + Math.random() * 0.55
    flight.y1 = 1.35 + Math.random() * 0.65
    flight.arc = 0.50 + Math.random() * 0.30
    mesh.scale.set(flight.dir * 1.05, 1.05, 1)
    mesh.visible = true
    setFrame(0)
  }

  function stop() {
    flight.active = false
    mat.opacity = 0
    mesh.visible = false
  }

  function update(dt) {
    if (!flight.active) return
    flight.t += dt
    const u = flight.t / flight.dur
    if (u >= 1) {
      stop()
      return
    }
    const spanX = 9.4
    const x = (u - 0.5) * 2 * spanX * flight.dir
    const y = flight.y0 + (flight.y1 - flight.y0) * u + Math.sin(u * Math.PI) * flight.arc
    const z = -9.4 + Math.sin(u * Math.PI) * 1.2
    mesh.position.set(x, y, z)

    // Subtle flight pitch tangent along the curved sky path
    const slope = ((flight.y1 - flight.y0) + Math.cos(u * Math.PI) * Math.PI * flight.arc) / (spanX * 2)
    mesh.rotation.z = slope * 0.75 * flight.dir

    // Natural swallow flight rhythm: ~2.1s graceful flapping (~14 fps) -> ~0.9s soaring glide on frame 2 -> repeat!
    const cycle = flight.t % 3.0
    if (cycle < 2.15) {
      flight.acc += dt * 14.0
      const f = Math.floor(flight.acc) % TOTAL
      if (f !== flight.frame) {
        flight.frame = f
        setFrame(f)
      }
    } else if (flight.frame !== 2) {
      // Smoothly finish current wingbeat to soaring glide pose (frame 2: graceful V-up!)
      flight.acc += dt * 14.0
      const f = Math.floor(flight.acc) % TOTAL
      flight.frame = f
      setFrame(f)
    }

    const op = u < 0.12 ? u / 0.12 : (u > 0.86 ? (1 - u) / 0.14 : 1)
    mat.opacity = op * 0.94
  }

  return { root: mesh, launch, stop, update }
}

export function createJourneyScene({ canvas, cover, gsap, reduced }) {
  let renderer
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    renderer.setClearColor(0xf8f3ea, 1)
    renderer.outputColorSpace = T.SRGBColorSpace
  } catch {
    return null
  }

  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(40, 16 / 9, 0.1, 80)
  camera.position.set(0, 0, 0)
  scene.add(camera)

  const hemi = new T.HemisphereLight(0xfffaf0, 0xf2e4cf, 1.55)
  scene.add(hemi)
  const dirLight = new T.DirectionalLight(0xfff5e2, 1.15)
  dirLight.position.set(4, 7, 6)
  scene.add(dirLight)

  const loader = new T.TextureLoader()
  const texMap = {}
  const texNames = [
    'hills', 'cottage', 'fg-left', 'fg-right', 'bird-flight',
    'vista-wisuda', 'vista-ultah', 'vista-spontan', 'window-frame',
    'atelier-bg', 'atelier-left', 'atelier-right',
    'trees-left', 'trees-right',
    'item-bunga', 'item-camilan', 'item-artifisial',
    'ticket', 'star'
  ]
  const loadPromises = texNames.map(name => new Promise(resolve => {
    loader.load(window.roseArt[name], tex => {
      tex.colorSpace = T.SRGBColorSpace
      tex.minFilter = T.LinearMipmapLinearFilter
      tex.magFilter = T.LinearFilter
      tex.generateMipmaps = true
      texMap[name] = tex
      resolve(tex)
    }, undefined, () => resolve(null))
  }))

  const wcMaterials = []
  function makeWatercolorMat(tex, opts = {}) {
    const mat = new T.ShaderMaterial({
      vertexShader: WC_VERT,
      fragmentShader: WC_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uMap: { value: tex },
        uReveal: { value: opts.reveal ?? 1.0 },
        uOrigin: { value: new T.Vector2(...(opts.origin ?? [0.5, 0.5])) },
        uOpacity: { value: opts.opacity ?? 1.0 },
        uTime: { value: 0 },
        uWobble: { value: opts.wobble ?? 0.0014 },
        uAspect: { value: opts.aspect ?? 16 / 9 },
        uTint: { value: new T.Color(opts.tint ?? 0xffffff) },
        uTintAmt: { value: opts.tintAmt ?? 0.0 }
      }
    })
    wcMaterials.push(mat)
    return mat
  }

  function coverSizeAt(dist, pad = 1.18, mediaAspect = 16 / 9) {
    const fovRad = (camera.fov * Math.PI) / 180
    const visH = 2 * dist * Math.tan(fovRad / 2)
    const visW = visH * camera.aspect
    let w, h
    if (visW / visH > mediaAspect) {
      w = visW * pad
      h = w / mediaAspect
    } else {
      h = visH * pad
      w = h * mediaAspect
    }
    return { w, h, visW, visH }
  }

  // Scene groups
  const gardenGroup = new T.Group()
  const cabinGroup = new T.Group()
  const carouselGroup = new T.Group()
  const pendantGroup = new T.Group()
  const ticketsGroup = new T.Group()
  ticketsGroup.visible = false
  camera.add(ticketsGroup)

  cabinGroup.visible = false
  carouselGroup.visible = false
  pendantGroup.visible = false
  scene.add(gardenGroup, cabinGroup, carouselGroup, pendantGroup)

  const state = {
    activeScene: 0,
    camBase: { x: 0, y: 0, z: 0 },
    camDolly: 0,
    hoverPulse: 0,
    pointerTarget: { x: 0, y: 0 },
    pointer: { x: 0, y: 0 },
    cabinX: 0,
    carouselAngle: 0,
    ribbonIdx: 0,
    ready: false,
    disposed: false
  }

  const refs = {
    gardenLayers: [],
    swallow: null,
    birdTimer: null,
    stars: [],
    cabinVistas: [],
    cabinFrame: null,
    cabinStars: [],
    carouselSpinner: null,
    carouselItems: [],
    carouselLayers: [],
    carouselHalo: null,
    pendantLayers: [],
    pendantRig: null,
    pendantRibbons: [],
    pendantHalo: null,
    pendantCandles: [],
    pendantFireflies: [],
    tickets: []
  }

  function makeStarField(count, zMin, zMax, spreadX, spreadY, parent) {
    const list = []
    for (let i = 0; i < count; i++) {
      const mat = new T.SpriteMaterial({
        map: texMap.star,
        transparent: true,
        opacity: 0.4 + Math.random() * 0.45,
        depthWrite: false
      })
      const sp = new T.Sprite(mat)
      const z = zMin + Math.random() * (zMax - zMin)
      const sc = (0.14 + Math.random() * 0.24) * (Math.abs(z) / 5.5)
      sp.scale.set(sc, sc, 1)
      sp.position.set((Math.random() - 0.5) * spreadX, (Math.random() - 0.35) * spreadY, z)
      sp.userData = {
        baseY: sp.position.y,
        phase: Math.random() * Math.PI * 2,
        speed: 0.9 + Math.random() * 1.4,
        baseOp: mat.opacity
      }
      parent.add(sp)
      list.push(sp)
    }
    return list
  }

  function buildScenes() {
    // 1. GARDEN SCENE (Intro & Chapter 1 · Penerima)
    // Properly separated 3D Z planes (-18 -> -11.5 -> -6.2 -> -5.8) so camera zoom (0 -> -3.35)
    // creates genuine smooth multiplane perspective parallax WITHOUT ever clipping foreground layers!
    const layerDefs = [
      { key: 'hills', z: -18.0, pad: 1.38, origin: [0.46, 0.45], wobble: 0.0007, sway: 0 },
      { key: 'cottage', z: -11.5, pad: 1.28, origin: [0.64, 0.40], wobble: 0.0011, sway: 0.0025 },
      { key: 'fg-left', z: -6.2, pad: 1.15, origin: [0.16, 0.22], wobble: 0.0015, sway: 0.012 },
      { key: 'fg-right', z: -5.8, pad: 1.15, origin: [0.86, 0.82], wobble: 0.0015, sway: 0.011 }
    ]
    for (const def of layerDefs) {
      const mat = makeWatercolorMat(texMap[def.key], {
        reveal: reduced.matches ? 1.0 : 0.0,
        origin: def.origin,
        wobble: reduced.matches ? 0 : def.wobble
      })
      const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), mat)
      mesh.position.z = def.z
      mesh.renderOrder = Math.round(25 + def.z)
      gardenGroup.add(mesh)
      refs.gardenLayers.push({ mesh, mat, def })
    }

    // 12-frame hand-painted watercolor swallow flipbook (100% transparent, real wingbeats!)
    if (texMap['bird-flight']) {
      refs.swallow = createFlipbookSwallow(texMap['bird-flight'])
      refs.swallow.root.renderOrder = 18
      gardenGroup.add(refs.swallow.root)
    }

    refs.stars = makeStarField(20, -15.0, -7.2, 18, 8.5, gardenGroup)

    // 2. CABIN WINDOW SCENE (Chapter 2 · Momen)
    const vistaKeys = ['vista-wisuda', 'vista-ultah', 'vista-spontan']
    for (let i = 0; i < 3; i++) {
      const mat = makeWatercolorMat(texMap[vistaKeys[i]], { reveal: 1, wobble: reduced.matches ? 0 : 0.0012 })
      const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), mat)
      mesh.position.set(0, 0, -6.8)
      mesh.renderOrder = 2
      cabinGroup.add(mesh)
      refs.cabinVistas.push({ mesh, mat, index: i })
    }
    const wfMat = makeWatercolorMat(texMap['window-frame'], { reveal: 1, wobble: 0 })
    const wfMesh = new T.Mesh(new T.PlaneGeometry(1, 1), wfMat)
    wfMesh.position.set(0, 0, -2.35)
    wfMesh.renderOrder = 10
    cabinGroup.add(wfMesh)
    refs.cabinFrame = { mesh: wfMesh, mat: wfMat }
    refs.cabinStars = makeStarField(16, -6.2, -4.0, 9, 4.5, cabinGroup)

    // 3. ATELIER CAROUSEL SCENE (Chapter 3 · Isi Buket)
    const cLayers = [
      { key: 'atelier-bg', z: -12.5, pad: 1.26, wobble: 0.0005, sway: 0 },
      { key: 'atelier-left', z: -3.2, pad: 1.15, wobble: 0.001, sway: 0.004 },
      { key: 'atelier-right', z: -3.1, pad: 1.15, wobble: 0.001, sway: 0.004 }
    ]
    for (const def of cLayers) {
      const mat = makeWatercolorMat(texMap[def.key], { reveal: 1, wobble: reduced.matches ? 0 : def.wobble })
      const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), mat)
      mesh.position.z = def.z
      mesh.renderOrder = def.key === 'atelier-bg' ? 1 : 9
      carouselGroup.add(mesh)
      refs.carouselLayers.push({ mesh, mat, def })
    }

    const haloMat = new T.ShaderMaterial({
      vertexShader: WC_VERT,
      fragmentShader: HALO_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uColor: { value: new T.Color(0xf7d8b0) },
        uOpacity: { value: 0.82 },
        uTime: { value: 0 }
      }
    })
    const haloMesh = new T.Mesh(new T.PlaneGeometry(3.4, 3.4), haloMat)
    haloMesh.position.set(0, 0.35, -8.5)
    haloMesh.renderOrder = 2
    carouselGroup.add(haloMesh)
    refs.carouselHalo = { mesh: haloMesh, mat: haloMat }

    // Sculpted 3D watercolor boutique carousel with luminous warm ivory canopy
    const spinner = new T.Group()
    spinner.position.set(0, 0.04, -5.8)
    carouselGroup.add(spinner)
    refs.carouselSpinner = spinner

    const goldMat = new T.MeshStandardMaterial({ color: 0xd4b273, emissive: 0x423216, emissiveIntensity: 0.25, roughness: 0.36, metalness: 0.42, transparent: true, opacity: 0.92 })
    const ivoryMat = new T.MeshStandardMaterial({ color: 0xfbf4e8, emissive: 0xfff5e4, emissiveIntensity: 0.42, roughness: 0.78, metalness: 0.04, side: T.DoubleSide, transparent: true, opacity: 0.94 })

    const baseMain = new T.Mesh(new T.CylinderGeometry(1.36, 1.48, 0.13, 48), ivoryMat)
    baseMain.position.y = -0.88
    const baseRimTop = new T.Mesh(new T.TorusGeometry(1.37, 0.02, 12, 64), goldMat)
    baseRimTop.rotation.x = Math.PI / 2
    baseRimTop.position.y = -0.81
    const baseRimBot = new T.Mesh(new T.TorusGeometry(1.48, 0.024, 12, 64), goldMat)
    baseRimBot.rotation.x = Math.PI / 2
    baseRimBot.position.y = -0.94

    const canopy = new T.Mesh(new T.ConeGeometry(1.4, 0.38, 36, 1, true), ivoryMat)
    canopy.position.y = 0.96
    const canopyRim = new T.Mesh(new T.TorusGeometry(1.39, 0.022, 12, 64), goldMat)
    canopyRim.rotation.x = Math.PI / 2
    canopyRim.position.y = 0.77
    const spire = new T.Mesh(new T.ConeGeometry(0.05, 0.22, 16), goldMat)
    spire.position.y = 1.24
    const centerPost = new T.Mesh(new T.CylinderGeometry(0.028, 0.04, 1.68, 16), goldMat)
    centerPost.position.y = -0.02
    spinner.add(baseMain, baseRimTop, baseRimBot, canopy, canopyRim, spire, centerPost)

    const itemKeys = ['item-bunga', 'item-camilan', 'item-artifisial']
    const rodRadius = 0.84
    const itemRadius = 1.08
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3
      const rod = new T.Mesh(new T.CylinderGeometry(0.011, 0.011, 1.58, 10), goldMat)
      rod.position.set(Math.sin(ang) * rodRadius, -0.02, Math.cos(ang) * rodRadius)
      spinner.add(rod)

      const imat = makeWatercolorMat(texMap[itemKeys[i]], { reveal: 1, wobble: 0.0008, aspect: 1 })
      const imesh = new T.Mesh(new T.CircleGeometry(.57, 64), imat)
      imesh.position.set(Math.sin(ang) * itemRadius, 0.01, Math.cos(ang) * itemRadius)
      imesh.renderOrder = 8
      spinner.add(imesh)
      refs.carouselItems.push({ mesh: imesh, mat: imat, angle: ang, index: i })
    }
    makeStarField(18, -10.5, -4.2, 13, 6.8, carouselGroup)

    // 4. HANGING SILK RIBBON CHANDELIER SCENE (Chapter 4 · Warna)
    const pLayers = [
      { key: 'atelier-bg', z: -13.0, pad: 1.28, wobble: 0.0005, opacity: 1.0 },
      { key: 'trees-left', z: -6.8, pad: 1.24, wobble: 0.001, opacity: 0.55 },
      { key: 'trees-right', z: -6.8, pad: 1.24, wobble: 0.001, opacity: 0.55 },
      { key: 'trees-left', z: -2.85, pad: 1.18, wobble: 0.0015, opacity: 0.92 },
      { key: 'trees-right', z: -2.85, pad: 1.18, wobble: 0.0015, opacity: 0.92 }
    ]
    for (const def of pLayers) {
      const mat = makeWatercolorMat(texMap[def.key], { reveal: 1, opacity: def.opacity, wobble: reduced.matches ? 0 : def.wobble })
      const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), mat)
      mesh.position.z = def.z
      mesh.renderOrder = def.z < -10 ? 1 : (def.z < -5 ? 3 : 10)
      pendantGroup.add(mesh)
      refs.pendantLayers.push({ mesh, mat, def })
    }

    const pHaloMat = new T.ShaderMaterial({
      vertexShader: WC_VERT,
      fragmentShader: HALO_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uColor: { value: new T.Color(0xf2cad4) },
        uOpacity: { value: 0.85 },
        uTime: { value: 0 }
      }
    })
    const pHaloMesh = new T.Mesh(new T.PlaneGeometry(3.8, 3.8), pHaloMat)
    pHaloMesh.position.set(0, 0.08, -7.8)
    pHaloMesh.renderOrder = 2
    pendantGroup.add(pHaloMesh)
    refs.pendantHalo = { mesh: pHaloMesh, mat: pHaloMat }

    const pRig = new T.Group()
    pRig.position.set(0, 2.22, -4.5)
    pendantGroup.add(pRig)
    refs.pendantRig = pRig

    const cord = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 1.85, 10), goldMat)
    cord.position.y = -0.925
    const hub = new T.Mesh(new T.SphereGeometry(0.045, 16, 12), goldMat)
    hub.position.y = -1.82
    pRig.add(cord, hub)

    const hoopOuter = new T.Mesh(new T.TorusGeometry(0.68, 0.015, 12, 56), goldMat)
    hoopOuter.rotation.x = Math.PI / 2
    hoopOuter.position.y = -2.18
    const hoopInner = new T.Mesh(new T.TorusGeometry(0.38, 0.011, 10, 40), goldMat)
    hoopInner.rotation.x = Math.PI / 2
    hoopInner.position.y = -2.02
    pRig.add(hoopOuter, hoopInner)

    const upVec = new T.Vector3(0, 1, 0)
    const hubPt = new T.Vector3(0, -1.82, 0)
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4
      const rimPt = new T.Vector3(Math.sin(a) * 0.68, -2.18, Math.cos(a) * 0.68)
      const dir = rimPt.clone().sub(hubPt)
      const len = dir.length()
      const arm = new T.Mesh(new T.CylinderGeometry(0.007, 0.007, len, 8), goldMat)
      arm.position.copy(hubPt).addScaledVector(dir, 0.5)
      arm.quaternion.setFromUnitVectors(upVec, dir.normalize())
      pRig.add(arm)
    }

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6 + 0.25
      const cm = new T.SpriteMaterial({ map: texMap.star, color: 0xffdf99, transparent: true, opacity: 0.92, depthWrite: false })
      const cs = new T.Sprite(cm)
      cs.position.set(Math.sin(a) * 0.68, -2.08, Math.cos(a) * 0.68)
      cs.scale.set(0.3, 0.3, 1)
      cs.userData = { phase: i * 1.1 }
      pRig.add(cs)
      refs.pendantCandles.push(cs)
    }

    const emblemMat = makeWatercolorMat(texMap['item-bunga'], { reveal: 1, wobble: 0.001, aspect: 1 })
    const emblem = new T.Mesh(new T.CircleGeometry(.23, 48), emblemMat)
    emblem.position.set(0, -2.12, 0.14)
    emblem.renderOrder = 7
    pRig.add(emblem)

    const ribConfigs = [
      { x: -0.52, z: 0.12, w: 0.15, h: 0.92, phase: 0.0, rotY: 0.2 },
      { x: -0.26, z: 0.24, w: 0.18, h: 1.12, phase: 1.3, rotY: 0.08 },
      { x: 0.0, z: 0.30, w: 0.20, h: 1.24, phase: 2.5, rotY: 0.0 },
      { x: 0.26, z: 0.24, w: 0.18, h: 1.10, phase: 3.7, rotY: -0.08 },
      { x: 0.52, z: 0.12, w: 0.15, h: 0.90, phase: 4.9, rotY: -0.2 }
    ]
    for (const rc of ribConfigs) {
      const rmat = new T.ShaderMaterial({
        vertexShader: RIBBON_VERT,
        fragmentShader: RIBBON_FRAG,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uPhase: { value: rc.phase },
          uAmp: { value: reduced.matches ? 0.0 : 0.068 },
          uColor: { value: new T.Color(0xd88999) },
          uHighlight: { value: new T.Color(0xfff1f4) },
          uOpacity: { value: 1.0 }
        }
      })
      const rgeo = new T.PlaneGeometry(rc.w, rc.h, 4, 24)
      rgeo.translate(0, -rc.h / 2, 0)
      const rmesh = new T.Mesh(rgeo, rmat)
      rmesh.position.set(rc.x, -2.18, rc.z)
      rmesh.rotation.y = rc.rotY
      rmesh.renderOrder = 6
      pRig.add(rmesh)
      refs.pendantRibbons.push({ mesh: rmesh, mat: rmat })
    }
    refs.pendantFireflies = makeStarField(26, -8.5, -2.4, 11, 6.2, pendantGroup)

    // 5. 3D FLUTTERING WATERCOLOR TICKET SWARM (biglietti — 9 curved flexing tickets!)
    const ticketSlots = [
      { x: -0.45, y: 0.38, rot: 0.32, fromX: -1.48, fromY: 0.56 },
      { x: 0.45, y: 0.36, rot: -0.28, fromX: 1.48, fromY: 0.52 },
      { x: -0.46, y: -0.36, rot: -0.24, fromX: -1.45, fromY: -0.50 },
      { x: 0.45, y: -0.37, rot: 0.30, fromX: 1.46, fromY: -0.54 },
      { x: -0.04, y: 0.44, rot: -0.14, fromX: 0.22, fromY: 1.40 },
      { x: 0.05, y: -0.42, rot: 0.16, fromX: -0.22, fromY: -1.38 },
      { x: -0.40, y: 0.03, rot: 0.19, fromX: -1.52, fromY: 0.10 },
      { x: 0.40, y: -0.03, rot: -0.21, fromX: 1.52, fromY: -0.10 },
      { x: 0.0, y: 0.0, rot: -0.07, fromX: 0.12, fromY: 1.34 }
    ]
    for (let i = 0; i < ticketSlots.length; i++) {
      const mat = new T.ShaderMaterial({
        vertexShader: TICKET_VERT,
        fragmentShader: TICKET_FRAG,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        uniforms: {
          uMap: { value: texMap.ticket },
          uBend: { value: 0 },
          uTwist: { value: 0 },
          uOpacity: { value: 1 },
          uTime: { value: 0 },
          uSeed: { value: i / ticketSlots.length }
        }
      })
      const mesh = new T.Mesh(new T.PlaneGeometry(1, 1, 14, 10), mat)
      mesh.position.z = -1.65 + i * 0.026
      mesh.renderOrder = 40 + i
      ticketsGroup.add(mesh)
      refs.tickets.push({ mesh, mat, slot: ticketSlots[i] })
    }
  }

  function resize() {
    const w = Math.max(1, cover.clientWidth)
    const h = Math.max(1, cover.clientHeight)
    renderer.setPixelRatio(Math.min(w<800 ? 1.15 : 1.35, devicePixelRatio || 1))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()

    for (const { mesh, mat, def } of refs.gardenLayers) {
      const sz = coverSizeAt(Math.abs(def.z), def.pad, 16 / 9)
      mesh.scale.set(sz.w, sz.h, 1)
      mat.uniforms.uAspect.value = 16 / 9
      // Keep the cottage and flowers in frame on a portrait screen.
      const shift = ({cottage:-.074, "fg-left":.185, "fg-right":-.13})[def.key] || 0
      mesh.position.x = sz.w * shift * Math.max(0, Math.min(1,(1.18-camera.aspect)/.72))
    }

    const vistaSz = coverSizeAt(6.8, 1.12, 16 / 9)
    const stepX = vistaSz.w * 0.96
    refs.cabinVistas.forEach(({ mesh, index }) => {
      mesh.scale.set(vistaSz.w, vistaSz.h, 1)
      mesh.position.x = (index - 1) * stepX
    })
    refs.cabinStepX = stepX
    if (refs.cabinFrame) {
      const wfPad = camera.aspect < 0.85 ? 1.08 : 1.14
      const wfSz = coverSizeAt(2.35, wfPad, 16 / 9)
      refs.cabinFrame.mesh.scale.set(wfSz.w, wfSz.h, 1)
    }

    for (const { mesh, def } of refs.carouselLayers) {
      const sz = coverSizeAt(Math.abs(def.z), def.pad, 16 / 9)
      mesh.scale.set(sz.w, sz.h, 1)
    }
    if (refs.carouselSpinner) {
      const mobScale = camera.aspect < 0.85 ? 0.62 : 0.84
      refs.carouselSpinner.scale.setScalar(mobScale)
    }

    for (const { mesh, def } of refs.pendantLayers) {
      const sz = coverSizeAt(Math.abs(def.z), def.pad, 16 / 9)
      mesh.scale.set(sz.w, sz.h, 1)
    }
    if (refs.pendantRig) {
      const isMob = camera.aspect < 0.85
      refs.pendantRig.scale.setScalar(isMob ? 0.68 : 0.88)
      refs.pendantRig.position.y = isMob ? 1.85 : 2.22
    }

    const tVis = coverSizeAt(1.5, 1.0, 16 / 9)
    const tw = Math.max(tVis.visW * 0.62, tVis.visH * 0.72)
    const th = tw * (480 / 768)
    refs.ticketBounds = { visW: tVis.visW, visH: tVis.visH, tw, th }
    for (const { mesh } of refs.tickets) {
      mesh.scale.set(tw, th, 1)
    }
  }

  function scheduleBird(delayMs) {
    clearTimeout(refs.birdTimer)
    if (reduced.matches || state.disposed) return
    refs.birdTimer = setTimeout(() => {
      if (state.activeScene === 0 && refs.swallow) {
        refs.swallow.launch(Math.random() > 0.4)
      }
      scheduleBird(10500 + Math.random() * 5500)
    }, delayMs)
  }

  // -------------------------------------------------------------------------
  // Public Scene Choreography API
  // -------------------------------------------------------------------------
  function playIntroReveal() {
    state.activeScene = 0
    gardenGroup.visible = true
    cabinGroup.visible = false
    carouselGroup.visible = false
    pendantGroup.visible = false
    gsap.killTweensOf(state.camBase)
    state.camBase.x = 0
    state.camBase.y = 0

    if (reduced.matches) {
      state.camBase.z = 0
      refs.gardenLayers.forEach(({ mat }) => { mat.uniforms.uReveal.value = 1; mat.uniforms.uOpacity.value = 1 })
      return Promise.resolve()
    }

    state.camBase.z = 0.9
    refs.gardenLayers.forEach(({ mesh, mat }) => {

      mat.uniforms.uReveal.value = 0
      mat.uniforms.uOpacity.value = 1
    })
    const tl = gsap.timeline()
    tl.to(state.camBase, { z: 0, duration: 2.8, ease: 'power2.out' }, 0)
    // Lush back-to-front watercolor painting sequence (hills -> boutique cottage -> tulips & cherry blossoms!)
    const delays = [0.05, 0.70, 1.32, 1.45]
    const durs = [1.85, 1.85, 1.65, 1.65]
    refs.gardenLayers.forEach(({ mat }, idx) => {
      tl.to(mat.uniforms.uReveal, { value: 1, duration: durs[idx], ease: 'power1.inOut' }, delays[idx])
    })
    scheduleBird(2900)
    return new Promise(res => tl.eventCallback('onComplete', res))
  }

  // Smooth, clip-free true 3D multiplane camera zoom (z: 0 -> -3.35, staying 2.45+ units clear of foreground!)
  function zoomToRecipient() {
    state.activeScene = 1
    clearTimeout(refs.birdTimer)
    refs.swallow?.stop()
    const fgL = refs.gardenLayers[2]
    const fgR = refs.gardenLayers[3]
    if (reduced.matches) {
      state.camBase.x = -0.22
      state.camBase.y = -0.14
      state.camBase.z = -3.35
      if (fgL) fgL.mat.uniforms.uOpacity.value = 0.52
      if (fgR) fgR.mat.uniforms.uOpacity.value = 0.52
      return Promise.resolve()
    }
    const tl = gsap.timeline()
    tl.to(state.camBase, { x: -0.22, y: -0.14, z: -3.35, duration: 2.15, ease: 'power1.inOut' }, 0)
    if (fgL) tl.to(fgL.mat.uniforms.uOpacity, { value: 0.52, duration: 1.6, ease: 'power1.inOut' }, 0.35)
    if (fgR) tl.to(fgR.mat.uniforms.uOpacity, { value: 0.52, duration: 1.6, ease: 'power1.inOut' }, 0.35)
    return new Promise(res => tl.eventCallback('onComplete', res))
  }

  function zoomBackToIntro() {
    state.activeScene = 0
    gardenGroup.visible = true
    cabinGroup.visible = false
    carouselGroup.visible = false
    pendantGroup.visible = false
    const fgL = refs.gardenLayers[2]
    const fgR = refs.gardenLayers[3]
    if (reduced.matches) {
      state.camBase.x = 0; state.camBase.y = 0; state.camBase.z = 0
      if (fgL) fgL.mat.uniforms.uOpacity.value = 1
      if (fgR) fgR.mat.uniforms.uOpacity.value = 1
      return Promise.resolve()
    }
    const tl = gsap.timeline()
    tl.to(state.camBase, { x: 0, y: 0, z: 0, duration: 1.65, ease: 'power1.inOut' }, 0)
    if (fgL) tl.to(fgL.mat.uniforms.uOpacity, { value: 1, duration: 1.15, ease: 'power1.out' }, 0.15)
    if (fgR) tl.to(fgR.mat.uniforms.uOpacity, { value: 1, duration: 1.15, ease: 'power1.out' }, 0.15)
    scheduleBird(2600)
    return new Promise(res => tl.eventCallback('onComplete', res))
  }

  function activateScene(step, slideIdx = 0) {
    state.activeScene = step
    gardenGroup.visible = step <= 1
    cabinGroup.visible = step === 2
    carouselGroup.visible = step === 3
    pendantGroup.visible = step === 4
    gsap.killTweensOf(state.camBase)
    state.camDolly = 0
    state.hoverPulse = 0
    if (step !== 0) refs.swallow?.stop()

    if (step === 0) {
      state.camBase.x = 0; state.camBase.y = 0; state.camBase.z = 0
      refs.gardenLayers.forEach(({ mat }) => { mat.uniforms.uOpacity.value = 1; mat.uniforms.uReveal.value = 1 })
      scheduleBird(2400)
    } else if (step === 1) {
      state.camBase.x = -0.22; state.camBase.y = -0.14; state.camBase.z = -3.35
      refs.gardenLayers.forEach(({ mat }) => { mat.uniforms.uReveal.value = 1 })
      if (refs.gardenLayers[2]) refs.gardenLayers[2].mat.uniforms.uOpacity.value = 0.52
      if (refs.gardenLayers[3]) refs.gardenLayers[3].mat.uniforms.uOpacity.value = 0.52
    } else if (step === 2) {
      state.camBase.x = 0; state.camBase.y = 0; state.camBase.z = 0
      state.cabinX = -(slideIdx - 1) * (refs.cabinStepX || 5)
      refs.cabinVistas.forEach(({ mesh, index }) => {
        mesh.position.x = (index - 1) * (refs.cabinStepX || 5) + state.cabinX
      })
    } else if (step === 3) {
      state.camBase.x = 0; state.camBase.y = 0; state.camBase.z = 0
      state.carouselAngle = -(slideIdx * Math.PI * 2) / 3
      if (refs.carouselSpinner) refs.carouselSpinner.rotation.y = state.carouselAngle
    } else if (step === 4) {
      state.camBase.x = 0; state.camBase.y = 0; state.camBase.z = 0
      if (refs.pendantRig) {
        refs.pendantRig.position.y = camera.aspect < 0.85 ? 1.85 : 2.22
        refs.pendantRig.visible = true
      }
      refs.pendantRibbons.forEach(({ mat }) => { mat.uniforms.uOpacity.value = 1 })
      if (refs.pendantHalo) refs.pendantHalo.mat.uniforms.uOpacity.value = 0.85
      setRibbonPalette(slideIdx, true)
    }
  }

  async function playTicketTransition(onCovered, dir = 1) {
    if (reduced.matches || !refs.tickets.length) {
      onCovered()
      return
    }
    const { visW, visH } = refs.ticketBounds || { visW: 2.2, visH: 1.3 }
    ticketsGroup.visible = true

    const coverTl = gsap.timeline()
    refs.tickets.forEach(({ mesh, mat, slot }, i) => {
      const fx = slot.fromX * visW * dir
      const fy = slot.fromY * visH
      const tx = slot.x * visW * 0.72
      const ty = slot.y * visH * 0.72
      mesh.position.set(fx, fy, -1.65 + i * 0.026)
      mesh.rotation.set(0.18 * (i % 2 ? 1 : -1), 0.25 * dir, slot.rot + 0.55 * dir)
      mat.uniforms.uBend.value = 0.38
      mat.uniforms.uTwist.value = 0.28 * (i % 2 ? 1 : -1)
      mat.uniforms.uOpacity.value = 1

      const t0 = i * 0.055
      coverTl.to(mesh.position, { x: tx, y: ty, duration: 0.52, ease: 'power3.out' }, t0)
      coverTl.to(mesh.rotation, { x: 0, y: 0, z: slot.rot, duration: 0.56, ease: 'power2.out' }, t0)
      coverTl.to(mat.uniforms.uBend, { value: 0.02, duration: 0.54, ease: 'power2.out' }, t0)
      coverTl.to(mat.uniforms.uTwist, { value: 0.0, duration: 0.52, ease: 'power2.out' }, t0)
    })

    await new Promise(res => coverTl.eventCallback('onComplete', res))
    onCovered()
    await new Promise(res => setTimeout(res, 110))

    const uncoverTl = gsap.timeline({
      onComplete: () => { ticketsGroup.visible = false }
    })
    refs.tickets.forEach(({ mesh, mat, slot }, i) => {
      const delay = (refs.tickets.length - 1 - i) * 0.038 + Math.max(0, (0.45 - slot.y) * 0.14)
      const driftX = (slot.x * 0.5 + (i % 2 ? 0.16 : -0.16)) * visW
      uncoverTl.to(mesh.position, {
        y: -visH * 1.48,
        x: mesh.position.x + driftX * 0.45,
        duration: 0.72,
        ease: 'power2.in'
      }, delay)
      uncoverTl.to(mesh.rotation, {
        z: slot.rot + (i % 2 ? 0.45 : -0.45),
        x: 0.24,
        duration: 0.72,
        ease: 'power1.in'
      }, delay)
      uncoverTl.to(mat.uniforms.uBend, { value: 0.34, duration: 0.55, ease: 'power1.in' }, delay)
      uncoverTl.to(mat.uniforms.uOpacity, { value: 0, duration: 0.24, ease: 'power1.in' }, delay + 0.52)
    })

    await new Promise(res => uncoverTl.eventCallback('onComplete', res))
  }

  function setCabinSlide(idx, dir = 1) {
    const stepX = refs.cabinStepX || 5
    const targetX = -(idx - 1) * stepX
    if (reduced.matches) {
      state.cabinX = targetX
      refs.cabinVistas.forEach(({ mesh, index }) => { mesh.position.x = (index - 1) * stepX + state.cabinX })
      return Promise.resolve()
    }
    const tl = gsap.timeline()
    tl.to(state, {
      cabinX: targetX,
      duration: 1.15,
      ease: 'power1.inOut',
      onUpdate: () => {
        refs.cabinVistas.forEach(({ mesh, index }) => { mesh.position.x = (index - 1) * stepX + state.cabinX })
      }
    }, 0)
    tl.to(state, { camDolly: 0.18, duration: 0.52, ease: 'power1.inOut' }, 0)
      .to(state, { camDolly: 0, duration: 0.62, ease: 'power1.inOut' }, 0.52)
    if (refs.cabinFrame) {
      tl.to(refs.cabinFrame.mesh.position, { x: -dir * 0.08, duration: 0.5, ease: 'power1.inOut' }, 0)
        .to(refs.cabinFrame.mesh.position, { x: 0, duration: 0.65, ease: 'power2.out' }, 0.5)
    }
    return new Promise(res => tl.eventCallback('onComplete', res))
  }

  function setCarouselSlide(idx, dir = 1) {
    const delta = -dir * ((Math.PI * 2) / 3)
    const targetAng = state.carouselAngle + delta
    if (reduced.matches) {
      state.carouselAngle = -(idx * Math.PI * 2) / 3
      if (refs.carouselSpinner) refs.carouselSpinner.rotation.y = state.carouselAngle
      return Promise.resolve()
    }
    const tl = gsap.timeline()
    tl.to(state, {
      carouselAngle: targetAng,
      duration: 1.25,
      ease: 'back.out(1.12)',
      onUpdate: () => {
        if (refs.carouselSpinner) refs.carouselSpinner.rotation.y = state.carouselAngle
      }
    }, 0)
    tl.to(state, { camDolly: 0.24, duration: 0.48, ease: 'power2.out' }, 0)
      .to(state, { camDolly: 0, duration: 0.78, ease: 'power2.inOut' }, 0.48)
    return new Promise(res => tl.eventCallback('onComplete', res))
  }

  const ribbonThemes = [
    { main: 0xd88999, hi: 0xfff0f3, halo: 0xf4cdd6 },
    { main: 0x7b95b5, hi: 0xedf4fc, halo: 0xcbdcf0 },
    { main: 0xdcc18f, hi: 0xfff7e6, halo: 0xf5e5c2 }
  ]
  function setRibbonPalette(idx, instant = false) {
    state.ribbonIdx = idx
    const th = ribbonThemes[idx] || ribbonThemes[0]
    const cMain = new T.Color(th.main)
    const cHi = new T.Color(th.hi)
    const cHalo = new T.Color(th.halo)
    const dur = (instant || reduced.matches) ? 0 : 0.7
    refs.pendantRibbons.forEach(({ mat }) => {
      if (dur === 0) {
        mat.uniforms.uColor.value.copy(cMain)
        mat.uniforms.uHighlight.value.copy(cHi)
      } else {
        gsap.to(mat.uniforms.uColor.value, { r: cMain.r, g: cMain.g, b: cMain.b, duration: dur, ease: 'power2.inOut' })
        gsap.to(mat.uniforms.uHighlight.value, { r: cHi.r, g: cHi.g, b: cHi.b, duration: dur, ease: 'power2.inOut' })
      }
    })
    if (refs.pendantHalo) {
      if (dur === 0) refs.pendantHalo.mat.uniforms.uColor.value.copy(cHalo)
      else gsap.to(refs.pendantHalo.mat.uniforms.uColor.value, { r: cHalo.r, g: cHalo.g, b: cHalo.b, duration: dur, ease: 'power2.inOut' })
    }
    if (!instant && !reduced.matches && refs.pendantRig) {
      gsap.fromTo(refs.pendantRig.rotation, { z: 0.08 }, { z: 0, duration: 0.9, ease: 'elastic.out(1, 0.5)' })
      gsap.to(state, { camDolly: 0.16, duration: 0.35, ease: 'power2.out', onComplete: () => gsap.to(state, { camDolly: 0, duration: 0.55, ease: 'power2.inOut' }) })
    }
  }

  function setHoverPulse(active) {
    if (reduced.matches) return
    gsap.to(state, { hoverPulse: active ? 0.12 : 0, duration: 0.45, ease: 'sine.inOut', overwrite: true })
  }

  function playFinalFlight() {
    if (reduced.matches) return Promise.resolve()
    const tl = gsap.timeline()
    if (refs.pendantRig) {
      tl.to(refs.pendantRig.position, { y: 3.6, duration: 0.72, ease: 'power2.in' }, 0)
    }
    refs.pendantRibbons.forEach(({ mat }) => {
      tl.to(mat.uniforms.uOpacity, { value: 0, duration: 0.55, ease: 'power2.in' }, 0)
    })
    if (refs.pendantHalo) {
      tl.to(refs.pendantHalo.mat.uniforms.uOpacity, { value: 0, duration: 0.65, ease: 'power2.in' }, 0.05)
    }
    tl.to(state.camBase, { z: -2.4, duration: 1.25, ease: 'sine.inOut' }, 0.12)
    return new Promise(res => tl.eventCallback('onComplete', res))
  }

  if (!reduced.matches && matchMedia('(pointer:fine)').matches) {
    cover.addEventListener('pointermove', e => {
      const r = cover.getBoundingClientRect()
      state.pointerTarget.x = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2
      state.pointerTarget.y = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2
    }, { passive: true })
  }

  const clock = new T.Clock()
  let lastDraw=0
  function tick() {
    if (state.disposed) return
    requestAnimationFrame(tick)
    const rect = cover.getBoundingClientRect()
    if (rect.bottom <= 0 || document.hidden || (cover.dataset.scene==='0' && !cover.classList.contains('entering'))) return
    if (performance.now()-lastDraw < (innerWidth<800?32:22)) return
    lastDraw=performance.now()

    const dt = Math.min(clock.getDelta(), 0.05)
    const t = clock.elapsedTime

    const ease = 1 - Math.exp(-dt * 4.5)
    state.pointer.x += (state.pointerTarget.x - state.pointer.x) * ease
    state.pointer.y += (state.pointerTarget.y - state.pointer.y) * ease

    const pAmp = state.activeScene === 2 ? 0.14 : 0.24
    camera.position.x = state.camBase.x + state.pointer.x * pAmp
    camera.position.y = state.camBase.y - state.pointer.y * pAmp * 0.5
    camera.position.z = state.camBase.z - state.camDolly - state.hoverPulse
    camera.rotation.y = -state.pointer.x * 0.018
    camera.rotation.x = -state.pointer.y * 0.012

    for (const m of wcMaterials) m.uniforms.uTime.value = t

    if (gardenGroup.visible && !reduced.matches) {
      refs.gardenLayers.forEach(({ mesh, def }, idx) => {
        if (def.sway) mesh.rotation.z = Math.sin(t * (0.78 + idx * 0.12) + idx * 1.4) * def.sway
      })
      refs.swallow?.update(dt)
      for (const sp of refs.stars) {
        const u = sp.userData
        sp.position.y = u.baseY + Math.sin(t * 0.65 + u.phase) * 0.08
        sp.material.opacity = u.baseOp * (0.55 + 0.45 * Math.sin(t * u.speed + u.phase))
      }
    }

    if (cabinGroup.visible && !reduced.matches) {
      for (const sp of refs.cabinStars) {
        const u = sp.userData
        sp.material.opacity = u.baseOp * (0.5 + 0.5 * Math.sin(t * u.speed + u.phase))
      }
    }

    if (carouselGroup.visible) {
      if (refs.carouselHalo) refs.carouselHalo.mat.uniforms.uTime.value = t
      for (const item of refs.carouselItems) {
        item.mesh.quaternion.copy(refs.carouselSpinner.quaternion).invert()
        const worldAng = item.angle + state.carouselAngle
        const frontness = (Math.cos(worldAng) + 1) * 0.5
        item.mesh.position.y = 0.01 + (reduced.matches ? 0 : Math.sin(t * 1.6 + item.index * 2.1) * 0.05)
        item.mat.uniforms.uOpacity.value = 0.45 + frontness * 0.55
      }
    }

    if (pendantGroup.visible) {
      if (refs.pendantHalo) refs.pendantHalo.mat.uniforms.uTime.value = t
      if (refs.pendantRig && !reduced.matches) {
        refs.pendantRig.rotation.z = Math.sin(t * 0.85) * 0.028
        refs.pendantRig.rotation.y = Math.sin(t * 0.45) * 0.24
      }
      for (const { mat } of refs.pendantRibbons) mat.uniforms.uTime.value = t
      for (const cs of refs.pendantCandles) {
        const p = 0.82 + 0.18 * Math.sin(t * 3.4 + cs.userData.phase)
        cs.scale.set(0.3 * p, 0.3 * p, 1)
      }
      for (const sp of refs.pendantFireflies) {
        const u = sp.userData
        sp.position.y = u.baseY + Math.sin(t * 0.7 + u.phase) * 0.12
        sp.material.opacity = u.baseOp * (0.45 + 0.55 * Math.sin(t * u.speed * 1.2 + u.phase))
      }
    }

    if (ticketsGroup.visible) {
      for (const { mat } of refs.tickets) mat.uniforms.uTime.value = t
    }

    renderer.render(scene, camera)
  }

  const readyPromise = Promise.all(loadPromises).then(() => {
    buildScenes()
    resize()
    state.ready = true
    addEventListener('resize', resize)
    tick()
  })

  return {
    ready: readyPromise,
    playIntroReveal,
    zoomToRecipient,
    zoomBackToIntro,
    activateScene,
    playTicketTransition,
    setCabinSlide,
    setCarouselSlide,
    setRibbonPalette,
    setHoverPulse,
    playFinalFlight
  }
}



