import * as T from 'three'
// Baku enamel butterfly: smooth 60fps wingbeats, natural basking pulses while perched,
// and a fluttering take-off loop when the visitor's pointer brushes past.
export function flight(cover,reduced){
 const canvas=document.getElementById('wings')
 let renderer
 try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})}catch{return}
 renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1))
 renderer.setSize(222,222,false)
 let lost=false
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true},false)
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;wake()},false)
 const {groups,palette}=BAKU_WINGS,colors=palette.map(c=>new T.Color('#'+c))
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.1,20)
 cam.position.z=5.25
 const moth=new T.Group();scene.add(moth)
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const shapes=groups.map(([side,pos,idx])=>{
  const data=bytes(pos),xyz=[],rgb=[]
  for(let i=0;i<data.length;i+=4){
   xyz.push(...[0,1,2].map(k=>(data[i+k]-128)/110))
   rgb.push(...colors[data[i+3]].toArray())
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(idx).buffer),1))
  const wing=new T.Mesh(g,mat)
  moth.add(wing);return {wing,side}
 })
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
 const hash=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)}
 const start=performance.now()
 let id=0,prev=0,visible=true,launch=-9000,fly=1,angle=.6,flapClock=0
 function disturb(e){
  if(!visible||reduced.matches)return
  const now=performance.now()
  if(now-launch<4200||now-start<3400)return
  const box=canvas.getBoundingClientRect()
  if(Math.hypot(e.clientX-box.left-box.width/2,e.clientY-box.top-box.height/2)<box.width*.62)launch=now
 }
 for(const event of ['pointermove','pointerdown'])cover.addEventListener(event,disturb,{passive:true})
 // Occasional slow open-and-close "basking" pulse while resting on the rose.
 function bask(t){
  const slot=Math.floor(t/3.3),local=t-slot*3.3,delay=hash(slot)*1.4
  const p=(local-delay)/1.15
  if(p<=0||p>=1)return 0
  return Math.sin(Math.PI*p)**2*(.65+.35*hash(slot+9))
 }
 function frame(now){
  id=0
  if(!visible||lost||cover.dataset.scene!=='0'||document.hidden)return
  if(!reduced.matches)id=requestAnimationFrame(frame)
  const dt=Math.min(.05,prev?(now-prev)/1000:.016);prev=now
  const t=reduced.matches?4:(now-start)/1000
  const u=Math.min(1,t/3.1),approach=(1-smooth(u))**2
  const phase=reduced.matches?1:clamp((now-launch)/2800)
  const lift=Math.sin(Math.PI*phase)**2
  // Flying weight eases in/out so wingbeats never snap between states.
  const target=reduced.matches?0:Math.max(lift>.02?1:0,approach>.01?1:0)
  fly+=(target-fly)*(1-Math.exp(-dt*(target>fly?9:3.2)))
  // Fast power downstroke, softer upstroke (~8 beats/s when airborne).
  flapClock+=dt*(5.5+3*fly)
  const s=Math.sin(flapClock*Math.PI*2)
  const beat=Math.sign(s)*Math.abs(s)**.62
  const flying=.56+.62*beat
  const resting=.66+.035*Math.sin(t*1.9)-.62*bask(t)
  const want=resting+(flying-resting)*fly
  angle+=(want-angle)*(1-Math.exp(-dt*(fly>.5?38:10)))
  for(const {wing,side} of shapes)wing.rotation.y=-side*angle
  const bob=.07*fly*Math.sin(flapClock*Math.PI*2+Math.PI)
  moth.position.y=bob
  moth.rotation.set(
   -.43+.05*Math.cos(t*2)-.12*fly*beat*.3,
   .26+.17*Math.sin(t*1.7)+.18*lift*Math.sin(phase*Math.PI*2),
   -.72+.06*Math.sin(t*1.4)+approach*2+lift*.55*Math.sin(phase*Math.PI*2.5)
  )
  // Approach glides in from the lower left; the take-off traces a lazy looping arc.
  const loopX=lift*(15+7*Math.cos(phase*Math.PI*2)),loopY=lift*(13+5*Math.sin(phase*Math.PI*3))
  canvas.style.transform='translate3d('+(-approach*23-loopX).toFixed(3)+'vw,'+(approach*51-loopY).toFixed(3)+'svh,0)'
  try{renderer.render(scene,cam)}catch{}
 }
 const wake=()=>{if(!id){prev=0;id=requestAnimationFrame(frame)}}
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;wake()}).observe(cover)
 new MutationObserver(wake).observe(cover,{attributes:true,attributeFilter:['data-scene']})
 document.addEventListener('visibilitychange',wake)
 reduced.addEventListener('change',wake)
 wake()
}
