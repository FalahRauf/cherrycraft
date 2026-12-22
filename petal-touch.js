import { WebGLRenderer, Scene, Camera, Mesh, PlaneGeometry, ShaderMaterial, Texture, Vector2, LinearFilter } from 'three'
import {loadPart} from './load.js'

// Draw just the area under the finger. The original photo stays visible at rest.
export function petalTouch(cover, reduced) {
  const dawn = cover.querySelector('.dawn')
  const portrait = matchMedia('(max-width:760px) and (orientation:portrait)')
  const scene = new Scene(), camera = new Camera()
  const center = new Vector2(), target = new Vector2(), push = new Vector2()
  const origin = new Vector2(), size = new Vector2()
  const texture = new Texture()
  texture.generateMipmaps = false
  texture.minFilter = LinearFilter
  const uniforms = {
    photo: {value: texture}, origin: {value: origin}, size: {value: size},
    push: {value: push}, strength: {value: 0}, radius: {value: 0}
  }
  const material = new ShaderMaterial({
    uniforms, transparent: true, depthTest: false,
    vertexShader: `
      varying vec2 local;
      void main(){
        local = vec2(position.x, -position.y);
        gl_Position = vec4(position.xy,0.,1.);
      }`,
    fragmentShader: `
      varying vec2 local;
      uniform sampler2D photo;
      uniform vec2 origin, size, push;
      uniform float strength, radius;
      void main(){
        float r = length(local);
        float weight = 1. - smoothstep(.04, .96, r);
        vec2 shift = push + local * strength * radius * .25;
        vec2 uv = (origin + local * radius - shift * weight) / size;
        vec3 color = texture2D(photo, vec2(uv.x,1. - uv.y)).rgb;
        gl_FragColor = vec4(color, 1. - smoothstep(.83,1.,r));
      }`
  })
  const patch = new Mesh(new PlaneGeometry(2,2), material)
  patch.frustumCulled = false
  scene.add(patch)
  let renderer, image, pending, frame = 0, last = 0, radius, failed = false
  const active = () => !failed && !reduced.matches && !document.hidden &&
    cover.dataset.scene === '0' && !cover.classList.contains('entering') && scrollY < 4

  function rest() {
    cancelAnimationFrame(frame)
    frame = 0
    push.set(0,0)
    uniforms.strength.value = 0
    if (renderer) renderer.domElement.hidden = true
  }
  function render(now) {
    if (!active()) return rest()
    const dt = Math.min(50, Math.max(1, now - last))
    last = now
    center.lerp(target, 1 - Math.exp(-dt / 49))
    push.multiplyScalar(Math.exp(-dt / 148))
    uniforms.strength.value *= Math.exp(-dt / 180)
    if (uniforms.strength.value < .007 && push.length() < .15) return rest()
    origin.copy(center)
    const canvas = renderer.domElement
    canvas.hidden = false
    canvas.style.transform = 'translate3d(' + (center.x + offset.x - radius) + 'px,' +
      (center.y + offset.y - radius) + 'px,0)'
    renderer.render(scene, camera)
    frame = requestAnimationFrame(render)
  }
  const offset = new Vector2()
  function touch(event) {
    if (!active() || event.target.closest('a,button') || !event.isPrimary) return
    const mobile = portrait.matches
    const rect = dawn.getBoundingClientRect()
    const aspect = mobile ? 1024 / 576 : 1672 / 941
    const h = mobile ? rect.height * .64 : Math.max(rect.height, rect.width / aspect)
    size.set(h * aspect, h)
    offset.set((rect.width - size.x) * (mobile ? .75 : .46), (rect.height - h) * (mobile ? 1 : .48))
    const x = event.clientX - rect.left - offset.x, y = event.clientY - rect.top - offset.y
    // Ellipse fitted to the rose in source coordinates, independent of CSS cropping.
    if (Math.hypot((x/size.x - .642)/.246, (y/h - .44)/.375) > 1.03) return
    if (!image || texture.image !== image) pending = event
    if (!image) {
      const current = image = new Image()
      current.onload = () => {
        if (current !== image) return
        texture.image = current
        texture.needsUpdate = true
        const recent = pending
        pending = null
        if (recent && performance.now() - recent.timeStamp < 500) touch(recent)
      }
      if (location.protocol === 'file:') {
        loadPart('local-rose').then(() => {
          current.src = mobile ? window.localRose.narrow : window.localRose.wide
        }).catch(() => { failed = true })
      } else current.src = mobile ? 'assets/morning-small.webp' : 'assets/morning.webp'
      return
    }
    if (texture.image !== image) return
    if (!renderer) {
      try {
        renderer = new WebGLRenderer({alpha:true, powerPreference:'low-power'})
      } catch { failed = true; return }
      renderer.domElement.setAttribute('aria-hidden','true')
      dawn.append(renderer.domElement)
    }
    const reach = Math.round(Math.min(235, h * .245))
    if (radius !== reach) {
      radius = uniforms.radius.value = reach
      renderer.setPixelRatio(Math.min(1.5, devicePixelRatio))
      renderer.setSize(radius * 2, radius * 2)
    }
    if (!frame || Math.hypot(x-target.x,y-target.y) > radius) {
      center.set(x,y)
      push.set((x - .64*size.x)*.05, radius*.06)
    } else {
      push.x += (x-target.x)*.38
      push.y += (y-target.y)*.38
    }
    target.set(x,y)
    push.clampLength(0,radius*.16)
    uniforms.strength.value = event.type === 'pointerdown' ? 1 : .58
    if (!frame) {
      last = performance.now()
      frame = requestAnimationFrame(render)
    }
  }
  for (const type of ['pointermove','pointerdown']) cover.addEventListener(type,touch,{passive:true})
  portrait.addEventListener('change',()=>{rest();image=null;texture.dispose()})
  window.addEventListener('resize',rest)
  document.addEventListener('visibilitychange',rest)
  reduced.addEventListener('change',rest)
}
