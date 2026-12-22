import * as T from 'three'
export function flight(cover,reduced){
 const canvas=document.getElementById('wings')
 let renderer
 try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})}catch{return}
 renderer.setSize(222,222,false)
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
 const start=performance.now()
 let id=0,last=0,visible=true,launch=-6000
 function disturb(e){
  if(!visible||reduced.matches||performance.now()-launch<4600||performance.now()-start<3200)return
  const box=canvas.getBoundingClientRect()
  if(Math.hypot(e.clientX-box.left-box.width/2,e.clientY-box.top-box.height/2)<box.width*.58)launch=performance.now()
 }
 for(const event of ['pointermove','pointerdown'])cover.addEventListener(event,disturb,{passive:true})
 function frame(now){
  id=0
  if(!visible||cover.dataset.scene!=='0'||document.hidden)return
  if(!reduced.matches)id=requestAnimationFrame(frame)
  if(now-last<40&&!reduced.matches)return
  last=now
  const t=reduced.matches?4:(now-start)/1000
  const u=Math.min(1,t/3.1),approach=(1-u)**2
  const phase=reduced.matches?1:Math.min(1,(now-launch)/2600)
  const lift=Math.sin(Math.PI*phase)**2
  const angle=.61+.14*Math.sin(t*3.4)+.47*Math.sin(t*29)*Math.max(lift,1-u)
  for(const {wing,side} of shapes)wing.rotation.y=-side*angle
  moth.rotation.set(-.43+.05*Math.cos(t*2),.26+.17*Math.sin(t*1.7),-.72+.08*Math.sin(t*1.4)+approach*2+lift*Math.sin(phase*6))
  canvas.style.transform='translate3d('+(-approach*23-lift*(13+6*Math.cos(phase*6)))+'vw,'+(approach*51-lift*12)+'svh,0)'
  renderer.render(scene,cam)
 }
 const wake=()=>{if(!id)id=requestAnimationFrame(frame)}
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;wake()}).observe(cover)
 new MutationObserver(wake).observe(cover,{attributes:true,attributeFilter:['data-scene']})
 document.addEventListener('visibilitychange',wake)
 reduced.addEventListener('change',wake)
 wake()
}
