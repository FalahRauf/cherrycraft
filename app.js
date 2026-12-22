import * as T from 'three'
const $=id=>document.getElementById(id), model=$('model'), pi=Math.PI
const presets=[
 ['Bright Aster',0,0,0,'sunny-0',80000],['Blue Hydrangea',0,1,1,'sunny-1',70000],
 ['Artifisial F',2,2,2,'sunny-2',135000],['Snack D',1,1,1,'sunny-3',55000],
 ['Snack C',1,3,3,'sunny-4',35000],['Artifisial G',2,4,1,'sunny-5',200000],['Snow Rose',0,5,4,'sunny-6',70000]]
const money=i=>'Rp'+presets[i][5].toLocaleString('id-ID')
const colors=['#f3eed0','#cfa06d','#fad7e2','#861b22','#edf1f4','#ffffff'],ribbons=['#e8ce38','#9ecae6','#d4324c','#dbb772','#82c23c','#eb8ab0']
const kinds=['Bunga segar','Buket camilan','Bunga artifisial'],papers=['Krem Holo','Kraft','Pink Ruffle','Marun Satin','Putih Emas','Putih Salju'],ties=['Kotak Kuning','Biru Muda','Kotak Merah','Emas Satin','Kotak Hijau','Pink Satin']
let index=2,kind=2,paper=2,tie=2,count=7,renderer,group
const scene=new T.Scene(), camera=new T.OrthographicCamera(-4,4,4,-4,.1,60)
camera.position.z=15
try{
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.02
 renderer.outputColorSpace=T.SRGBColorSpace
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 model.append(renderer.domElement)
}catch{model.innerHTML='<img alt="Contoh produk, tampilan 3D tidak tersedia">'}
import {loadPart} from './load.js'
import {flight} from './flight.js'
import {petalTouch} from './petal-touch.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const gltfLoader=new GLTFLoader(),bouquetCache=new Map(),bouquetPending=new Map()
const backLightDir=new T.Vector3(-.36,.64,.68).normalize()
function addBacklitTranslucency(mat,strength,tintHex){
 if(strength<=0)return
 const tint=new T.Color(tintHex)
 mat.customProgramCacheKey=()=>'sr-trans2-'+strength.toFixed(2)+'-'+tintHex
 mat.onBeforeCompile=shader=>{
  shader.uniforms.uSrBackDir={value:backLightDir}
  shader.uniforms.uSrTrans={value:strength}
  shader.uniforms.uSrTint={value:tint}
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>\nuniform vec3 uSrBackDir;\nuniform float uSrTrans;\nuniform vec3 uSrTint;')
   .replace('#include <opaque_fragment>','float srBack=pow(clamp(dot(-geometryNormal,normalize(uSrBackDir)),0.0,1.0),1.4);\nfloat srRim=pow(1.0-abs(dot(geometryNormal,geometryViewDir)),2.0);\noutgoingLight+=diffuseColor.rgb*uSrTint*(srBack*0.72+srRim*0.32)*uSrTrans;\n#include <opaque_fragment>')
 }
}
function upgradeMaterial(m,maxAniso){
 const n=(m.name||'').toLowerCase()
 const isSheer=m.transparent&&m.opacity<0.5
 const isFoil=/holo|maroon|mat_|matc_/.test(n)
 const isRibbon=/satin|gingham/.test(n)
 const isOrganza=/organza/.test(n)
 const isKraft=/kraft/.test(n)
 const isPaper=/wrap|paper|trim|newsprint/.test(n)
 const isFlower=/aster|hydrangea|gerbera|bloom|rose|peony|petal|snow/.test(n)
 const pm=new T.MeshPhysicalMaterial({
  name:m.name,color:m.color?.clone()||new T.Color(0xffffff),
  map:m.map||null,normalMap:m.normalMap||null,normalScale:m.normalScale?.clone()||new T.Vector2(1,1),
  roughnessMap:m.roughnessMap||null,metalnessMap:m.metalnessMap||null,
  roughness:m.roughness??.7,metalness:m.metalness??0,
  vertexColors:!!m.vertexColors,transparent:!!m.transparent,opacity:m.opacity??1,
  side:T.DoubleSide,depthWrite:!isSheer
 })
 for(const k of ['map','normalMap','roughnessMap','metalnessMap']){
  if(pm[k])pm[k].anisotropy=maxAniso
 }
 if(isFoil){
  // Crinkled glossy mylar/foil snack pouches, satin maroon wrap, and holographic foil!
  pm.clearcoat=.78;pm.clearcoatRoughness=.15;pm.roughness=Math.min(pm.roughness,.28)
  if(pm.normalScale)pm.normalScale.multiplyScalar(1.2)
 }else if(isOrganza){
  pm.sheen=.85;pm.sheenRoughness=.36;pm.sheenColor=new T.Color(0xf6f9ff)
  addBacklitTranslucency(pm,.22,0xfff6ec)
 }else if(isRibbon){
  const isGingham=/gingham/.test(n)
  pm.sheen=isGingham?.58:.75;pm.sheenRoughness=isGingham?.62:.28
  pm.sheenColor=pm.color.clone().lerp(new T.Color(0xffffff),.45)
  pm.clearcoat=isGingham?.04:.22;pm.clearcoatRoughness=.26
  pm.roughness=isGingham?.58:.32
 }else if(isFlower){
  // Velvety floral sheen + warm sunlit translucent petal glow (MengTo 3d-paper/cloth rules!)
  pm.sheen=.62;pm.sheenRoughness=.66;pm.sheenColor=new T.Color(0xffeef2)
  pm.roughness=Math.max(pm.roughness,.56)
  if(pm.normalScale)pm.normalScale.multiplyScalar(1.15)
  addBacklitTranslucency(pm,.18,0xffe8d2)
 }else if(isPaper){
  // Matte Korean bouquet paper / unbleached kraft fibre sheen + subtle backlight transmission
  pm.roughness=isKraft?.94:.88;pm.metalness=0
  pm.sheen=isKraft?.12:.28;pm.sheenRoughness=.82;pm.sheenColor=new T.Color(0xfff5e8)
  if(pm.normalScale)pm.normalScale.multiplyScalar(1.22)
  addBacklitTranslucency(pm,isKraft?.05:.11,0xfff0dc)
 }
 m.dispose?.()
 return {mat:pm,isSheer}
}
group=new T.Group();scene.add(group)
function loadBouquet(i){
 if(!renderer)return Promise.resolve(null)
 if(bouquetCache.has(i))return Promise.resolve(bouquetCache.get(i))
 if(bouquetPending.has(i))return bouquetPending.get(i)
 const url='assets/'+presets[i][4]+'.glb'
 const maxAniso=Math.min(16,renderer.capabilities.getMaxAnisotropy?.()||8)
 const task=gltfLoader.loadAsync(url).then(gltf=>{
  const root=gltf.scene
  root.traverse(o=>{
   if(!o.isMesh||!o.material)return
   let isSheer=false
   if(Array.isArray(o.material)){
    o.material=o.material.map(m=>{const u=upgradeMaterial(m,maxAniso);if(u.isSheer)isSheer=true;return u.mat})
   }else{
    const u=upgradeMaterial(o.material,maxAniso);isSheer=u.isSheer;o.material=u.mat
   }
   o.castShadow=!isSheer
   o.receiveShadow=!isSheer
  })
  root.visible=i===index
  group.add(root)
  bouquetCache.set(i,root)
  bouquetPending.delete(i)
  if(i===index){
   model.style.display='';panel.classList.remove('no-model')
   build();last='';queue()
  }
  return root
 }).catch(err=>{
  bouquetPending.delete(i)
  throw err
 })
 bouquetPending.set(i,task)
 return task
}
let requested=false
function preloadNeighbors(){
 const idle=window.requestIdleCallback||(fn=>setTimeout(fn,450))
 const n=order.length,cur=Math.max(0,order.indexOf(index))
 const nextIds=[order[(cur+1)%n],order[(cur-1+n)%n]]
 nextIds.forEach(i=>{
  if(i!==index&&!bouquetCache.has(i)&&!bouquetPending.has(i)){
   idle(()=>{if(requested)loadBouquet(i).catch(()=>{})})
  }
 })
}
function ensureModel(targetIndex=index){
 requested=true
 loadBouquet(targetIndex).then(()=>{
  preloadNeighbors()
 }).catch(()=>{
  if(targetIndex===index){
   model.style.display='none';panel.classList.add('no-model');$('actual').src='assets/'+presets[index][4]+'.jpg'
  }
 })
}
function build(){
 if(!renderer){model.firstChild.src='assets/'+presets[index][4]+'.jpg';return}
 for(const [i,root] of bouquetCache.entries())root.visible=i===index
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),panel=$('showcase'),track=$('track')
const clamp=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,t)=>a+(b-a)*t
const defaultOrder=[2,5,0,1,6,3,4],order=[...defaultOrder],themes=['#c7123d','#227aa9','#cc5472','#32799a','#7d443b','#ce446e','#835383']
const copy=['Aster merah muda dalam balutan warna lembut.','Hortensia biru dengan sentuhan bunga warna-warni dan pita biru muda.','Bunga artifisial merah muda dalam balutan bertingkat dengan pita kotak-kotak.','Aneka camilan bernuansa biru dalam balutan kertas kraft.','Camilan warna-warni dibalut kertas merah marun.','Rangkaian artifisial putih dan krem dengan aksen pita biru muda.','Mawar putih dengan aksen hijau dan pembungkus putih.']
const header=document.querySelector('header')
let openStudio
async function ensureStudio(){
 if(openStudio)return
 await loadPart('studio-kit')
 if(!openStudio){
  openStudio=window.roseStudio({presets,papers,ties,colors,ribbons})
  openStudio(index)
  $('studio').removeAttribute('aria-busy')
 }
}
const gradient=i=>'radial-gradient(ellipse at 75% 44%, '+['#f6d9ce','#d9e6ed','#f9efd6','#c4dce9','#f4dbbb','#ffdee0','#e4d9e9'][i]+'aa,#fff8ecf0 68%,#fff6e8ca),url(assets/fields.webp)'

const petals=Array.from({length:14},(_,i)=>{
 const petal=document.createElement('i')
 petal.style.width=(9+i*7%16)+'px'
 $('dust').append(petal)
 return petal
})
function decorate(t,sw,clock){
 const now=clock*.00035
 petals.forEach((el,i)=>{
 const a=i*2.4+now*.7
 const x=72+26*Math.sin(a+i*.8+t*1.2)+4*Math.cos(i*12)+Math.sin(sw)*12
 const y=((i*37+now*10+300+21*t+15*Math.sin(sw))%113)-8
 el.style.transform='translate3d('+x+'vw,'+y+'svh,0) rotate('+(i*33+Math.sin(a)*25+sw*35)+'deg) rotateY('+(35*Math.cos(a)+sw*90)+'deg)'
 })
}
function syncCopy(i=index){
 $('copy').textContent=kinds[presets[i][1]]+' · '+money(i)
}
function headline(dir=0,updateCopy=true){
 const [first,second]=presets[index][0].split(' ')
 if(panel.classList.contains('no-model'))$('actual').src='assets/'+presets[index][4]+'.jpg';const title=$('headline')
 title.setAttribute('aria-label',presets[index][0])
 title.replaceChildren()
 for(const [line,word] of [first,second].entries()){
 const span=document.createElement('span')
 for(const [j,ch] of [...word].entries()){
 const b=document.createElement('b');b.textContent=ch;span.append(b)
 }
 title.append(span)
 }
 if(updateCopy)syncCopy(index)
}
import {DialedMotion,textTransition,wipe,installSnap} from './dialed-motion.js'
import {gsap} from 'gsap'
const stage=new T.Scene(),pivot=new T.Group()
if(renderer){
 const pmrem=new T.PMREMGenerator(renderer)
 stage.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture
 stage.environmentIntensity=.38
 pmrem.dispose()
}
// Sculpted 3-point photography softbox rig with tight sub-millimeter soft shadows (MengTo 3D lighting rules!)
stage.add(new T.HemisphereLight(0xfff9f3,0xd2b8c3,.54))
const keyLight=new T.DirectionalLight(0xffeed9,2.35)
const shadowRes=innerWidth<800?768:1024
keyLight.castShadow=true
keyLight.shadow.mapSize.set(shadowRes,shadowRes)
keyLight.shadow.camera.near=.05
keyLight.shadow.camera.far=2.8
keyLight.shadow.camera.left=-.25
keyLight.shadow.camera.right=.25
keyLight.shadow.camera.top=.25
keyLight.shadow.camera.bottom=-.25
keyLight.shadow.bias=-.00022
keyLight.shadow.normalBias=.0032
keyLight.shadow.radius=2.6
stage.add(keyLight);stage.add(keyLight.target)
const keyOffset=new T.Vector3(.58,.86,-.82),worldCenter=new T.Vector3()
for(const [x,y,z,p,c] of [[-5.0,2.4,-4.2,.60,0xeaf2ff],[-2.4,4.8,5.4,1.45,0xffebd4]]){
 const light=new T.DirectionalLight(c,p);light.position.set(x,y,z);stage.add(light)
}
pivot.add(group)
const rig=new DialedMotion(track,panel,pivot,stage,dir=>step(-dir))
const snap=reduced.matches?null:installSnap(document.getElementById('snap'),rig.lenis)
let pending=false,slide=0,turn=null,last='',lastTime=0
// Crisp Retina rendering capped at 2x desktop / 1.75x mobile (MengTo 3d-retina-resolution)
const pixelRatio=()=>Math.min(innerWidth<800?1.75:2,devicePixelRatio||1)
function resizeView(){
 const {viewWidth:w,viewHeight:h}=rig.bounds
 renderer?.setPixelRatio(pixelRatio())
 renderer?.setSize(w,h,false)
 model.style.width=w+'px';model.style.height=h+'px'
 group.scale.setScalar(innerWidth<768?1.15:1.14)
 group.position.y=innerWidth<768?.14:.08
 last=''
}
resizeView()
addEventListener('resize',()=>{rig.measure();resizeView()})
function apply(i){
 index=i;[,kind,paper,tie]=presets[index];count=index===1?3:7
 slide=Math.max(0,order.indexOf(i));update()
}
function swap(i,dir=1){
 if(turn||i===index)return
 if($('original').open)$('original').close()
 if(requested)loadBouquet(i).catch(()=>{})
 const to=order.indexOf(i),n=order.length
 const nextSlide=to>=0?to:slide
 if(reduced.matches){panel.style.backgroundImage=gradient(i);apply(i);headline();renderThumbs(nextSlide);return}
 const flick=rig.drag.pendingSpin!==null
 // Determine visual slide direction between old center and new center (+1 = right-to-center, -1 = left-to-center)
 const thumbDir=to>=0&&((slide+1)%n===to)?1:to>=0&&((slide-1+n)%n===to)?-1:(dir>=0?1:-1)
 rig.onCarouselLock(true)
 rig.onCarouselTransition({index:((nextSlide%3)+3)%3,direction:dir})
 turn={i,flick,switched:false}
 animateThumbs(slide,nextSlide,thumbDir)
 const original=index
 index=i
 textTransition($('headline'),()=>headline(0,false))
 index=original
 gsap.to($('copy'),{opacity:0,y:-5,duration:.24,delay:.22,overwrite:true,onComplete:()=>{
  syncCopy(i)
  gsap.fromTo($('copy'),{opacity:0,y:7},{opacity:1,y:0,duration:.42,ease:'power2.out'})
 }})
 wipe($('wipe'),gradient,i,dir,()=>{
 if(!turn?.switched)apply(i)
 panel.style.backgroundImage=gradient(i)
 turn=null;rig.onCarouselLock(false)
 })
}
function step(dir){
 const n=order.length
 swap(order[(Math.max(slide,0)+dir+n)%n],dir)
}
function queue(){if(!pending){pending=true;requestAnimationFrame(draw)}}
function draw(now){
 pending=false
 const y=-track.getBoundingClientRect().top,h=innerHeight
 header.classList.toggle('light',y>h-32&&y<h*2-32)
 header.classList.toggle('inside',y>h-32)
 header.classList.toggle('plain',y>=h*2-32)
 if(y>1&&!requested)ensureModel()
 const intro=clamp(y/h)
 model.style.opacity=clamp((intro-.25)*2.5)
 const lift=(innerWidth < 768 ? .414 : .39)*(1-intro)
 const zoom=1-(innerWidth < 768 ? .245 : .135)*(1-intro)
 document.querySelector('.cover').style.setProperty('--out',intro)
 rig.tick((now-(lastTime||now-16))/1000)
 lastTime=now
 const parents=rig.canParent
 const spin=parents['transition-rotation'].rotation.y+parents['drag-rotation'].rotation.y
 if(turn&&!turn.switched&&(Math.abs(spin)>=pi||rig.globalUniforms.uTransition.value>.6)){
 turn.switched=true
 apply(turn.i)
 }
 const top=rig.renderPlane.material.uniforms.uPosition.value.y
 model.style.transform='translate3d(0,'+(y+top)+'px,0)'
 if(rig.isRendering){
 const p=rig.scrollTl.scrollTrigger.progress
 if(reduced.matches){
 const snap=p>=.25?1:0
 rig.scrollTl.progress(snap*.5);parents.mouse.position.y=0;parents.default.rotation.y=0
 }
 const key=[index,lift,rig.scrollTl.progress(),spin,parents.reveal.position.y,parents.reveal.rotation.z,parents.mouse.rotation.x,parents.default.rotation.y,parents.mouse.position.y,rig.minHeightViewOffset].map(v=>v.toFixed(5)).join('/')
 if(last!==key&&renderer&&requested&&bouquetCache.has(index)){
 // Keep the shadow-casting studio key light tightly centered on the bouquet at any scroll/reveal position.
 stage.updateMatrixWorld(true)
 pivot.getWorldPosition(worldCenter)
 keyLight.target.position.copy(worldCenter)
 keyLight.position.copy(worldCenter).add(keyOffset)
 keyLight.target.updateMatrixWorld()
 // Reframe the opening inside the camera so the canvas never crops the ribbon.
 const projection=rig.camera.projectionMatrix.elements
 const [sx,sy,offset]=[projection[0],projection[5],projection[9]]
 projection[0]*=zoom
 projection[5]*=zoom
 projection[9]=(offset-lift)*zoom-.16*(1-zoom)
 renderer.render(stage,rig.camera)
 projection[0]=sx
 projection[5]=sy
 projection[9]=offset
 last=key}
 if(!reduced.matches&&(!draw.clock||now-draw.clock>32)){decorate(Math.min(p*2,1),spin,now);draw.clock=now}
 }
 if((rig.isRendering&&y>0)||turn||rig.drag.spinning)queue()
}
addEventListener('scroll',queue,{passive:true})
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1)
addEventListener('keydown',e=>{if(!$('original').open&&e.target.tagName!=='INPUT'&&Math.abs(panel.getBoundingClientRect().top)<innerHeight*.52&&['ArrowLeft','ArrowRight'].includes(e.key))step(e.key==='ArrowRight'?1:-1)})
function makeThumbBtn(presetIdx,role){
 const b=document.createElement('button')
 b.innerHTML='<img loading="lazy" draggable="false" src="assets/thumb-'+presetIdx+'.webp" alt="'+presets[presetIdx][0]+'">'
 b.setAttribute('aria-label',presets[presetIdx][0])
 b.setAttribute('aria-pressed',role==='center'?'true':'false')
 if(role==='prev')b.onclick=()=>step(-1)
 else if(role==='next')b.onclick=()=>step(1)
 return b
}
function renderThumbs(centerSlide=slide){
 const host=$('thumbs'),n=order.length,c=((centerSlide%n)+n)%n
 const prevI=order[(c-1+n)%n],curI=order[c],nextI=order[(c+1)%n]
 const trackEl=document.createElement('div');trackEl.className='thumbs-track'
 trackEl.append(makeThumbBtn(prevI,'prev'),makeThumbBtn(curI,'center'),makeThumbBtn(nextI,'next'))
 host.replaceChildren(trackEl)
}
function animateThumbs(fromSlide,toSlide,dir){
 const host=$('thumbs'),n=order.length
 const f=((fromSlide%n)+n)%n,t=((toSlide%n)+n)%n
 const curBtn=host.querySelector('button')
 const stepPx=curBtn?(curBtn.offsetWidth+8):74
 const trackEl=document.createElement('div');trackEl.className='thumbs-track'
 if(dir>=0){
  // Right thumbnail slides smoothly into center; new next thumbnail glides in on the right!
  const items=[order[(f-1+n)%n],order[f],order[t],order[(t+1)%n]]
  items.forEach((id,k)=>trackEl.append(makeThumbBtn(id,k===2?'center':k===1?'prev':'next')))
  host.replaceChildren(trackEl)
  gsap.fromTo(trackEl,{x:0},{x:-stepPx,duration:.78,ease:'power3.inOut',onComplete:()=>renderThumbs(t)})
 }else{
  // Left thumbnail slides smoothly into center; old center glides to right; new prev enters on the left!
  const items=[order[(t-1+n)%n],order[t],order[f],order[(f+1)%n]]
  items.forEach((id,k)=>trackEl.append(makeThumbBtn(id,k===1?'center':k===0?'prev':'next')))
  host.replaceChildren(trackEl)
  gsap.fromTo(trackEl,{x:-stepPx},{x:0,duration:.78,ease:'power3.inOut',onComplete:()=>renderThumbs(t)})
 }
}
renderThumbs(0)
panel.style.backgroundImage=gradient(index)
decorate(0,0,0)
document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',ev=>{
 const target=document.querySelector(a.getAttribute('href'))
 if(target){ev.preventDefault();goTo(target)}
}))

function update(){
 $('title').textContent=presets[index][0]
 if(requested)ensureModel(index);build();openStudio?.(index);last='';queue()
}
presets.forEach(([name,,,,photo],i)=>{
 const button=document.createElement('button')
 button.innerHTML='<div class="print"><img loading="lazy" alt="Buket '+kinds[presets[i][1]]+'" src="assets/'+photo+'.jpg"></div><b>'+name+'</b><span>'+money(i)+'　↗</span>'
 button.dataset.kind=presets[i][1]
 button.onclick=()=>openProduct(i);$('gallery').append(button)
})
headline();update()


function goTo(target){
 if(rig.lenis.isLocked)return
 if(target===$('studio'))ensureStudio()
 if(target===panel)ensureModel()
 rig.lenis.scrollTo(target,{immediate:reduced.matches,duration:1.15,lock:true,force:true,userData:{navigation:true}})
}

const cover=document.querySelector('.cover')
flight(cover,reduced)
petalTouch(cover,reduced)
const menu=$('menu')
function closeMenu(){menu.setAttribute('aria-expanded','false');header.classList.remove('expanded')}
menu.onclick=()=>{const expanded=header.classList.toggle('expanded');menu.setAttribute('aria-expanded',String(expanded))}
header.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()})
addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()})
new IntersectionObserver(([entry])=>{if(entry.isIntersecting)ensureStudio()},{rootMargin:'100px'}).observe($('studio'))
// Warm-preload the first bouquet during idle time after opening paint so scrolling into #showcase is instant!
;(window.requestIdleCallback||(fn=>setTimeout(fn,900)))(()=>{if(!requested)ensureModel(index)})

const photos=[...$('gallery').children]
const filters=[...document.querySelectorAll('.filters button')]
filters.forEach((button,k)=>button.onclick=()=>{
 filters.forEach(b=>b.setAttribute('aria-pressed',b===button))
 photos.forEach(b=>b.hidden=k!==0&&Number(b.dataset.kind)!==k-1)
 if(!reduced.matches)gsap.fromTo(photos.filter(b=>!b.hidden),{opacity:0,y:24},{opacity:1,y:0,duration:.45,stagger:.055,overwrite:true})
 rig.lenis.resize()
})
if(!reduced.matches){
 const enter=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
 if(isIntersecting){
 gsap.fromTo(target,{clipPath:'inset(0 0 100% 0)',y:35},{clipPath:'inset(0 0 0% 0)',y:0,ease:'power3.out',duration:.95})
 enter.unobserve(target)
 }
 }),{threshold:.08})
 document.querySelectorAll('#gallery .print,.tray h2,#koleksi h2').forEach(el=>enter.observe(el))
 if(matchMedia('(pointer:fine)').matches){
 photos.forEach(b=>b.onpointermove=e=>{
 const r=b.getBoundingClientRect()
 b.style.setProperty('--mx',e.clientX-r.left+'px')
 b.style.setProperty('--my',e.clientY-r.top+'px')
 })
 }
}




import {journey} from './journey.js'
journey({cover,reduced,gsap,finish(ids,moment){
 if(turn)return
 const rest=defaultOrder.filter(id=>!ids.includes(id))
 order.splice(0,order.length,...ids,...rest);slide=0;apply(order[0]);renderThumbs(0);headline();panel.style.backgroundImage=gradient(index); $('resultLabel').textContent='Pilihan untuk '+moment.toLowerCase();goTo(panel)
}})

let selected=0
function openProduct(i){
 selected=i
 const dialog=$('original'),image=dialog.querySelector('img'),name=presets[i][0]
 image.src='assets/'+presets[i][4]+'.jpg'
 image.alt=name+' dari katalog SunnyRose Florist'
 dialog.querySelector('strong').textContent=name
 $('cost').textContent=money(i)
 $('summary').textContent=copy[i]+' Harga belum termasuk ongkir. Konfirmasi stok dan harga akhir dengan admin.'
 $('ask').href='https://wa.me/6282313344190?text='+encodeURIComponent('Halo SunnyRose Florist, saya tertarik dengan '+name+' ('+kinds[presets[i][1]]+', harga katalog '+money(i)+'). Boleh cek ketersediaan dan total biayanya?')
 dialog.showModal()
}
$('photo').onclick=()=>openProduct(index)
$('closeProduct').onclick=()=>$('original').close()
$('original').onclick=e=>{if(e.target===$('original'))$('original').close()}
$('design').onclick=()=>{
 if(turn)return
 $('original').close()
 const idxInOrder=order.indexOf(selected)
 if(idxInOrder>=0)slide=idxInOrder
 panel.style.backgroundImage=gradient(selected);apply(selected);renderThumbs(slide);headline();goTo($('studio'))
}
document.querySelectorAll('#toko details').forEach(d=>d.ontoggle=()=>rig.lenis.resize())


const nearby=new IntersectionObserver(rows=>rows.forEach(row=>{if(row.isIntersecting){row.target.classList.add('near');nearby.unobserve(row.target)}}),{rootMargin:'450px'})
document.querySelectorAll('#studio .desk,#toko .address').forEach(el=>nearby.observe(el))
