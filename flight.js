import * as T from 'three'

// Builds the Baku enamel butterfly rig to run inside petal-touch's single Hero WebGL context
// (eliminates the second Hero WebGL context and prevents Chrome's white broken-canvas box on GPU reset).
export function createButterflyRig(cover,reduced){
 const oldCanvas=document.getElementById('wings')
 if(oldCanvas)oldCanvas.style.display='none'

 const {groups,palette}=BAKU_WINGS,colors=palette.map(c=>new T.Color('#'+c))
 const root=new T.Group()
 const moth=new T.Group()
 root.add(moth)

 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:1})
 const shapes=groups.map(([side,pos,col,idx])=>{
  const pBuf=bytes(pos),pInt=new Int16Array(pBuf.buffer,pBuf.byteOffset,pBuf.byteLength>>1)
  const cBuf=bytes(col),xyz=new Float32Array(pInt.length),rgb=new Float32Array(cBuf.length*3)
  for(let i=0;i<pInt.length;i++)xyz[i]=pInt[i]/10000
  for(let i=0;i<cBuf.length;i++){
   const c=colors[cBuf[i]]||colors[0]
   rgb[i*3]=c.r;rgb[i*3+1]=c.g;rgb[i*3+2]=c.b
  }
  const iBuf=bytes(idx)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(xyz,3))
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  g.setIndex(new T.BufferAttribute(new Uint16Array(iBuf.buffer,iBuf.byteOffset,iBuf.byteLength>>1),1))
  const wing=new T.Mesh(g,mat)
  moth.add(wing)
  return {wing,side}
 })

 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
 const hash=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)}
 const start=performance.now()
 let launch=-9000,fly=1,angle=.6,flapClock=0
 let screenX=-9999,screenY=-9999,hitRadius=60

 function disturb(e){
  if(reduced.matches||cover.dataset.scene!=='0')return
  const now=performance.now()
  if(now-launch<4200||now-start<3400)return
  if(Math.hypot(e.clientX-screenX,e.clientY-screenY)<hitRadius)launch=now
 }
 for(const event of ['pointermove','pointerdown'])cover.addEventListener(event,disturb,{passive:true})

 // Occasional slow open-and-close "basking" pulse while perched on the rose.
 function bask(t){
  const slot=Math.floor(t/3.3),local=t-slot*3.3,delay=hash(slot)*1.4
  const p=(local-delay)/1.15
  if(p<=0||p>=1)return 0
  return Math.sin(Math.PI*p)**2*(.65+.35*hash(slot+9))
 }

 function update(now,dt,perch,view){
  const {w,h,cx,cy,size,portrait,rect}=view
  const t=reduced.matches?4:(now-start)/1000
  const fade=reduced.matches?1:smooth((t-1.15)/.55)
  root.visible=fade>.01
  if(!root.visible)return
  mat.opacity=fade
  const needTrans=fade<.995
  if(mat.transparent!==needTrans){mat.transparent=needTrans;mat.needsUpdate=true}

  const u=Math.min(1,t/3.1),approach=(1-smooth(u))**2
  const phase=reduced.matches?1:clamp((now-launch)/2800)
  const lift=Math.sin(Math.PI*phase)**2
  const target=reduced.matches?0:Math.max(lift>.02?1:0,approach>.01?1:0)
  fly+=(target-fly)*(1-Math.exp(-dt*(target>fly?9:3.2)))

  // Fast power downstroke, softer upstroke (~8.5 beats/s when airborne), strictly clamped so wings never self-intersect.
  flapClock+=dt*(5.5+3*fly)
  const s=Math.sin(flapClock*Math.PI*2)
  const beat=Math.sign(s)*Math.abs(s)**.62
  const flying=.62+.52*beat
  const resting=.66+.035*Math.sin(t*1.9)-.58*bask(t)
  const want=clamp(resting+(flying-resting)*fly,.08,1.22)
  angle+=(want-angle)*(1-Math.exp(-dt*(fly>.5?38:10)))
  for(const {wing,side} of shapes)wing.rotation.y=-side*angle

  const wingsPx=portrait&&w<=760?80:clamp(w*.095,86,175)
  const sc=(wingsPx/3.21)/Math.max(1,size)
  root.scale.setScalar(sc)
  hitRadius=wingsPx*.62

  // Graceful loop over the rose area (avoids colliding with the SUNNY wordmark at top-left).
  const loopX=lift*(.09+.06*Math.cos(phase*Math.PI*2))
  const loopY=lift*(.07+.045*Math.sin(phase*Math.PI*3))
  const dxWorld=(-approach*.22+loopX)*(w/Math.max(1,size))
  const dyWorld=-(approach*.48-loopY)*(h/Math.max(1,size))
  const bob=.065*fly*Math.sin(flapClock*Math.PI*2+Math.PI)*sc

  root.position.set(perch.x+dxWorld,perch.y+dyWorld+bob,1.85)
  moth.rotation.set(
   -.43+.05*Math.cos(t*2)-.1*fly*beat*.3,
   .26+.16*Math.sin(t*1.7)-.22*lift*Math.sin(phase*Math.PI*2),
   -.72+.06*Math.sin(t*1.4)+approach*1.8-lift*.42*Math.sin(phase*Math.PI*2.5)
  )

  if(rect){
   screenX=rect.left+cx+size*root.position.x
   screenY=rect.top+cy-size*root.position.y
  }
 }

 return {root,update,getScreenPos:()=>({x:screenX,y:screenY,r:hitRadius})}
}

// Backwards-compatible no-op export (butterfly is now mounted inside petalTouch's single WebGL context).
export function flight(){
 const oldCanvas=document.getElementById('wings')
 if(oldCanvas)oldCanvas.style.display='none'
}
