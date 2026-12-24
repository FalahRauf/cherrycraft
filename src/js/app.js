import {initBranchMap} from './branch-map.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import {loadPart} from './load.js'
import {petalTouch} from './petal-touch.js'
import {journey} from './journey.js'
import {wipe,installSnap} from './motion.js'
import {attachTypeGarden} from './type-garden.js'
import {createPetalBurst} from './petal-burst.js'
import {initAssistant} from './assistant.js'
import {STORE} from '../data/store.js'

gsap.registerPlugin(ScrollTrigger)

const $=id=>document.getElementById(id), model=$('model'), panel=$('showcase'), tour=$('showcase-tour'), track=$('track'), header=$('site-header')
const pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t
const reduced=matchMedia('(prefers-reduced-motion: reduce)')

// 1. CATALOG DATA (sourced from src/data/store.js)
const presets=STORE.presets
const defaultOrder=STORE.defaultOrder
let rankedOrder=[...defaultOrder]
const order=[...rankedOrder]
const filterState={category:'all',budget:'all',sameDay:false}
const WISHLIST_KEY='sr_wishlist_v2'
const kinds=STORE.kinds
const copy=STORE.descriptions
const shortDesc=STORE.shortDescriptions
const money=i=>'± Rp'+presets[i][5].toLocaleString('id-ID')
const gradient=i=>'radial-gradient(ellipse at 50% 45%, '+['#f7d9d0','#d8e6ef','#fae6df','#e4edf4','#e5ece4'][i]+'cc,#fff8eef2 68%,#fff5e6d8),url(assets/fields.webp)'

// Sync brand-agnostic store links & details from STORE
function syncStoreMeta(){
 const headerWa=$('header-wa')
 if(headerWa)headerWa.href=STORE.whatsappUrl()
 const moneyLink=document.querySelector('#aturan-stage .mon-link')
 if(moneyLink)moneyLink.href=STORE.whatsappUrl('Halo '+STORE.brandName+', boleh tanya biaya rangkai buket uang dan pilihan bunganya?')
 const tokoWa=$('toko-wa')
 if(tokoWa)tokoWa.href=STORE.whatsappUrl()
 const tokoWaDesc=$('toko-wa-desc')
 if(tokoWaDesc)tokoWaDesc.textContent=STORE.whatsappDisplay+' · Cabang '+STORE.address.name+' · Konfirmasi nomor via Instagram'
 const tokoMaps=$('toko-maps')
 if(tokoMaps)tokoMaps.href=STORE.mapsUrl
 const tokoAddress=$('toko-address')
 if(tokoAddress){
  const a=STORE.address
  tokoAddress.textContent=[a.name+' · '+a.street+', '+a.area,a.plusCode,a.landmark,a.deliveryNote].filter(Boolean).join(' · ')
 }
 const tokoCatalog=$('toko-catalog')
 if(tokoCatalog)tokoCatalog.href=STORE.catalogUrl
}
initBranchMap(STORE,syncStoreMeta)
syncStoreMeta()

// Curated botanical typography palettes tuned to page sections & each bouquet
const TG_STUDIO={rose:'#c43a5c',stem:'#59744d',line:'#ffe7ee',vein:'#fff9f2'}
const TG_ATURAN={rose:'#f27289',stem:'#cbb589',line:'#fff3dc',vein:'#601a2d'}
const TG_KONTAK=[
 {rose:'#ff8095',stem:'#d6be92',line:'#fff4de',vein:'#66182c'},
 {rose:'#ffc9d2',stem:'#9ad0b3',line:'#fff8f0',vein:'#345d69'},
 {rose:'#781d34',stem:'#3d5e3a',line:'#ffedd6',vein:'#eba65c'}
]
const TG_BOUQUET=[
 {rose:'#d43f7d',stem:'#617a46',line:'#ffe3ef',vein:'#fff7ee'}, // 0 Aster Merah Muda
 {rose:'#4c82bd',stem:'#6f7349',line:'#e6f3ff',vein:'#fff7ee'}, // 1 Hortensia Biru
 {rose:'#cf4267',stem:'#58744d',line:'#ffe4ec',vein:'#fff7ee'}, // 2 Rosé Artifisial
 {rose:'#d49a6c',stem:'#5f849c',line:'#fff7ec',vein:'#fff8f0'}, // 3 Krem Emas
 {rose:'#dfa89a',stem:'#578246',line:'#ffffff',vein:'#fff8f0'}  // 4 Mawar Putih
]
const BURST_PALETTES=[
 ['#d43f7d','#f4a8c5','#f2d16b','#fff4e4'], // 0 Aster Merah Muda
 ['#4c82bd','#9bc4e6','#ef9b7e','#fff6ea'], // 1 Hortensia Biru
 ['#cf4267','#f2a6bc','#e0b86f','#fff2f6'], // 2 Rosé Artifisial
 ['#d49a6c','#8fb5cd','#f6e2be','#fffaf0'], // 3 Krem Emas
 ['#9cb68e','#e8dfd3','#d9b673','#ffffff']  // 4 Mawar Putih
]
let rowGardens=[],studioGarden=null,monGarden=null,monRowGardens=[],kontakGardens=[],tgSwapCall=null

// 2. CASA MOMO ROLLING SPLIT-CHARACTER NAVBAR DECORATOR + INTRO CURTAIN
function applyRollingText(el){
 const txt=el.textContent.trim()
 if(!txt)return
 el.setAttribute('aria-label',txt)
 const wrap=document.createElement('span');wrap.className='roll-wrap';wrap.setAttribute('aria-hidden','true')
 ;[...txt].forEach((ch,idx)=>{
  const c=document.createElement('span');c.className='roll-ch';c.style.setProperty('--ci',idx)
  c.innerHTML=`<span class="r-ph">${ch}</span><span class="r-a">${ch}</span><span class="r-b">${ch}</span>`
  wrap.append(c)
 })
 el.replaceChildren(wrap)
}
document.querySelectorAll('[data-roll]').forEach(applyRollingText)
document.querySelectorAll('[data-roll-btn] > span').forEach(applyRollingText)

import {openRose} from './split.js'
openRose(reduced,()=>{})

// 3. LENIS SMOOTH SCROLL + HERO AUTO-SCROLL SNAP (#snap)
const lenis=new Lenis({infinite:false,lerp:.1,smoothWheel:!reduced.matches,touchMultiplier:2,syncTouch:!reduced.matches})
lenis.on('scroll',()=>ScrollTrigger.update())
gsap.ticker.add(t=>lenis.raf(t*1000))
gsap.ticker.lagSmoothing(500,33)
const snap=reduced.matches?null:installSnap($('snap'),lenis)

// 4. THREE.JS PHOTOREALISTIC PBR ENGINE (Lazy GPU context + VRAM-safe + self-healing recovery)
let renderer=null,rendererLost=false,index=order[0],displayedIndex=index,slide=0,photoOpen=false,compareOpen=false
const stage=new T.Scene()
const camera=new T.PerspectiveCamera(28,1,.1,60)
camera.position.set(0,0.08,16.8)
camera.lookAt(0,0,0)
const petalBurst=createPetalBurst($('petal-burst'),reduced)
const showcaseBg=$('showcase-bg'),stageHalo=$('stage-halo'),rowsHost=$('bouquet-rows'),railHost=$('bouquet-rail')
const projVec=new T.Vector3()
const swapState={spinBoost:0,scaleMul:1,liftY:0,tiltZ:0}
let swapTl=null
let rowEls=[],stageAnchorEls=[]
let baseScale=.62,visibleW=14,visibleH=8
let lastTargetX=0,lastTargetY=0,prevTargetX=null,smoothVx=0

function initModelRenderer(){
 if(renderer&&!rendererLost)return true
 if(renderer){
  try{renderer.domElement.remove();renderer.dispose()}catch{}
  renderer=null
 }
 try{
  renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'default'})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.02
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  rendererLost=false
  model.replaceChildren(renderer.domElement)
  renderer.domElement.addEventListener('webglcontextlost',e=>{
   e.preventDefault()
   rendererLost=true
   needsRender=false
   renderer.domElement.style.display='none'
   panel.classList.add('no-model')
  },false)
  renderer.domElement.addEventListener('webglcontextrestored',()=>{
   rendererLost=false
   stage.environment=null
   prepareSoftbox()
   renderer.domElement.style.display=''
   panel.classList.remove('no-model')
   model.style.display=''
   resizeView()
   needsRender=true
  },false)
  resizeView()
  return true
 }catch{
  renderer=null
  model.replaceChildren()
  model.style.display='none'
  panel.classList.add('no-model')
  return false
 }
}

function prepareSoftbox(){
 if(!renderer||rendererLost||stage.environment)return
 try{
  const pmrem=new T.PMREMGenerator(renderer)
  const room=new RoomEnvironment()
  stage.environment=pmrem.fromScene(room,.04).texture
  room.dispose?.()
  stage.environmentIntensity=.38
  pmrem.dispose()
 }catch{
  stage.environment=null
 }
}

// 3-point softbox lighting rig tightly fitted to bouquet bounds
stage.add(new T.HemisphereLight(0xfff9f3,0xd2b8c3,.54))
const keyLight=new T.DirectionalLight(0xffeed9,2.35)
const shadowRes=innerWidth<800?512:768
keyLight.castShadow=true
keyLight.shadow.mapSize.set(shadowRes,shadowRes)
keyLight.shadow.camera.near=1.5
keyLight.shadow.camera.far=24
keyLight.shadow.camera.left=-4.6
keyLight.shadow.camera.right=4.6
keyLight.shadow.camera.top=4.8
keyLight.shadow.camera.bottom=-4.8
keyLight.shadow.bias=-.00025
keyLight.shadow.normalBias=.045
keyLight.shadow.radius=2.6
stage.add(keyLight);stage.add(keyLight.target)
const keyOffset=new T.Vector3(6.2,8.4,7.8),worldCenter=new T.Vector3()
for(const [x,y,z,p,c] of [[-7.5,3.2,5.8,.62,0xeaf2ff],[-2.8,5.6,-6.8,1.45,0xffebd4]]){
 const light=new T.DirectionalLight(c,p);light.position.set(x,y,z);stage.add(light)
}

const bouquetRig=new T.Group(), bouquetSpin=new T.Group(), bouquetGroup=new T.Group()
bouquetRig.add(bouquetSpin); bouquetSpin.add(bouquetGroup); stage.add(bouquetRig)

const gltfLoader=new GLTFLoader(),bouquetCache=new Map(),bouquetPending=new Map()
const backLightDir=new T.Vector3(-.36,.64,.68).normalize()
function addBacklitTranslucency(mat,strength,tintHex){
 if(strength<=0)return
 const tint=new T.Color(tintHex)
 mat.customProgramCacheKey=()=>'sr-trans3-'+strength.toFixed(2)+'-'+tintHex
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
 for(const k of ['map','normalMap','roughnessMap','metalnessMap'])if(pm[k])pm[k].anisotropy=maxAniso
 if(isFoil){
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
  pm.sheen=.62;pm.sheenRoughness=.66;pm.sheenColor=new T.Color(0xffeef2)
  pm.roughness=Math.max(pm.roughness,.56)
  if(pm.normalScale)pm.normalScale.multiplyScalar(1.15)
  addBacklitTranslucency(pm,.18,0xffe8d2)
 }else if(isPaper){
  pm.roughness=isKraft?.94:.88;pm.metalness=0
  pm.sheen=isKraft?.12:.28;pm.sheenRoughness=.82;pm.sheenColor=new T.Color(0xfff5e8)
  if(pm.normalScale)pm.normalScale.multiplyScalar(1.22)
  addBacklitTranslucency(pm,isKraft?.05:.11,0xfff0dc)
 }
 m.dispose?.()
 return {mat:pm,isSheer}
}

let requested=false,needsRender=true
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
   if(Array.isArray(o.material))o.material=o.material.map(m=>{const u=upgradeMaterial(m,maxAniso);if(u.isSheer)isSheer=true;return u.mat})
   else{const u=upgradeMaterial(o.material,maxAniso);isSheer=u.isSheer;o.material=u.mat}
   o.castShadow=!isSheer;o.receiveShadow=!isSheer
  })
  root.visible=i===displayedIndex
  bouquetGroup.add(root)
  bouquetCache.set(i,root)
  bouquetPending.delete(i)
  if(i===displayedIndex){model.style.display='';panel.classList.remove('no-model');syncVisibleModel();needsRender=true}
  return root
 }).catch(err=>{bouquetPending.delete(i);throw err})
 bouquetPending.set(i,task)
 return task
}
function preloadNeighbors(){
 const idle=window.requestIdleCallback||(fn=>setTimeout(fn,350))
 const n=order.length
 if(n<=1)return
 const cur=Math.max(0,order.indexOf(index))
 const nextIds=[order[(cur+1)%n],order[(cur-1+n)%n],order[(cur+2)%n]]
 nextIds.forEach(i=>{
  if(i!==index&&!bouquetCache.has(i)&&!bouquetPending.has(i)){
   idle(()=>{if(requested)loadBouquet(i).catch(()=>{})})
  }
 })
}
function ensureModel(targetIndex=index,attempt=0){
 requested=true
 if(!initModelRenderer())return
 prepareSoftbox()
 loadBouquet(targetIndex).then(()=>preloadNeighbors()).catch(()=>{
  if(attempt<2){
   setTimeout(()=>{if(requested)ensureModel(targetIndex,attempt+1)},700*(attempt+1))
   return
  }
  if(targetIndex===index&&!bouquetCache.has(targetIndex)){
   model.style.display='none';panel.classList.add('no-model')
  }
 })
}
function syncVisibleModel(){
 if(!renderer||rendererLost)return
 for(const [i,root] of bouquetCache.entries())root.visible=i===displayedIndex
 needsRender=true
}

function projectBouquetScreen(){
 const w=innerWidth,h=innerHeight
 try{
  stage.updateMatrixWorld(true)
  bouquetRig.getWorldPosition(projVec)
  projVec.project(camera)
  return {x:(projVec.x*.5+.5)*w,y:(-.5*projVec.y+.5)*h}
 }catch{
  return {x:lastTargetX||w*.32,y:lastTargetY||h*.5}
 }
}

function pulseStageHalo(targetIdx){
 if(!stageHalo)return
 const accent=TG_BOUQUET[targetIdx]?.rose||'#cf4267'
 stageHalo.style.setProperty('--halo-accent',accent)
 if(reduced.matches)return
 const rings=stageHalo.querySelectorAll('.sh-ring')
 gsap.killTweensOf(rings)
 rings.forEach((ring,k)=>{
  gsap.fromTo(ring,
   {scale:.55,opacity:.68},
   {scale:k===0?1.52:1.24,opacity:0,duration:k===0?.78:.92,delay:k*.08,ease:'power2.out'}
  )
 })
}

function triggerBouquetSwap(nextIdx,dir=1,immediate=false){
 swapTl?.kill()
 swapTl=null
 if(immediate||reduced.matches){
  swapState.scaleMul=1
  swapState.liftY=0
  swapState.tiltZ=0
  displayedIndex=nextIdx
  syncVisibleModel()
  needsRender=true
  return
 }
 const {x,y}=projectBouquetScreen()
 const pal=BURST_PALETTES[nextIdx]||BURST_PALETTES[0]
 const d=dir>=0?1:-1
 petalBurst.burst({x,y,palette:pal,dir:d,intensity:1})
 pulseStageHalo(nextIdx)
 const startSpin=swapState.spinBoost
 swapTl=gsap.timeline({onUpdate:()=>{needsRender=true}})
  .to(swapState,{
   spinBoost:startSpin+d*pi*.92,
   scaleMul:.70,
   liftY:.24,
   tiltZ:-d*.16,
   duration:.24,
   ease:'power2.in'
  },0)
  .add(()=>{
   displayedIndex=nextIdx
   syncVisibleModel()
   const midPt=projectBouquetScreen()
   petalBurst.burst({x:midPt.x,y:midPt.y,palette:pal,dir:d,intensity:.48})
  },.24)
  .to(swapState,{
   spinBoost:startSpin+d*pi*2.0,
   liftY:0,
   tiltZ:0,
   duration:.52,
   ease:'power3.out'
  },.24)
  .to(swapState,{
   scaleMul:1,
   duration:.52,
   ease:'back.out(1.45)'
  },.24)
}

// 5. RESPONSIVE VIEWPORT & SCULPTURAL 3D SCALE
const pixelRatio=()=>Math.min(innerWidth<800?1.5:1.75,devicePixelRatio||1)
function resizeView(){
 const w=innerWidth,h=innerHeight
 renderer?.setPixelRatio(pixelRatio())
 renderer?.setSize(w,h,false)
 petalBurst.resize(w,h)
 camera.aspect=w/h
 const isMob=w<=900, isMid=w>900&&w<=1080
 camera.fov=isMob?32:(isMid?29:28)
 camera.updateProjectionMatrix()
 visibleH=2*Math.tan((camera.fov*pi)/360)*camera.position.z
 visibleW=visibleH*camera.aspect
 baseScale=isMob?.39:(isMid?.54:.62)
 bouquetGroup.scale.setScalar(baseScale*swapState.scaleMul)
 needsRender=true
}
resizeView()
addEventListener('resize',()=>{resizeView();ScrollTrigger.refresh()})

// 6. DRIFTING PETALS DECORATION
const petals=Array.from({length:12},(_,i)=>{
 const p=document.createElement('i');p.style.width=(8+i*7%14)+'px';$('dust').append(p);return p
})
function decorate(t,sw,clock){
 const now=clock*.00032
 petals.forEach((el,i)=>{
  const a=i*2.4+now*.7
  const x=18+36*Math.sin(a+i*.8+t*1.4)+18*t+4*Math.cos(i*12)+Math.sin(sw)*8
  const y=((i*37+now*10+300+24*t+14*Math.sin(sw))%113)-8
  el.style.transform=`translate3d(${x}vw,${y}svh,0) rotate(${i*33+Math.sin(a)*25+sw*35}deg) rotateY(${35*Math.cos(a)+sw*90}deg)`
 })
}

// 7. VERTICAL 5-ROW ALTERNATING ZIG-ZAG RENDERER, SIDE RAIL, FILTERS, WISHLIST & PHOTO FRAME
function syncActiveRowUI(activeSlot=slide,animateBloom=true){
 const stepEl=$('sc-step')
 if(!order.length){
  if(stepEl)stepEl.textContent='00 / 00'
  return
 }
 const stepStr=String(activeSlot+1).padStart(2,'0')
 if(stepEl)stepEl.textContent=stepStr+' / '+String(order.length).padStart(2,'0')
 rowEls.forEach((el,k)=>el.classList.toggle('is-active',k===activeSlot))
 railHost?.querySelectorAll('button').forEach((b,k)=>b.setAttribute('aria-current',k===activeSlot?'true':'false'))
 rowGardens.forEach((g,k)=>{
  if(!g)return
  if(k===activeSlot){
   if(animateBloom){
    tgSwapCall?.kill()
    const presetIdx=order[activeSlot]
    tgSwapCall=gsap.delayedCall(.18,()=>{
     if(slide===activeSlot)g.sprout({palette:TG_BOUQUET[presetIdx],seed:101+presetIdx*37+activeSlot*13})
    })
   }else{
    g.sprout({palette:TG_BOUQUET[order[activeSlot]],seed:101+order[activeSlot]*37+activeSlot*13})
   }
  }else{
   g.wither()
  }
 })
}

function renderBouquetRows(){
 rowGardens.forEach(g=>g?.wither?.())
 rowGardens=[]
 rowEls=[]
 stageAnchorEls=[]
 rowsHost.replaceChildren()
 railHost?.replaceChildren()
 if(!order.length){
  syncActiveRowUI(0,false)
  return
 }
 order.forEach((presetIdx,slot)=>{
  const side=slot%2===0?'left':'right'
  const numStr=String(slot+1).padStart(2,'0')
  const totalStr=String(order.length).padStart(2,'0')
  const article=document.createElement('article')
  article.className='sc-row sc-row--'+side+(slot===slide?' is-active':'')
  article.dataset.slot=String(slot)
  article.dataset.preset=String(presetIdx)

  // Open 3D docking zone
  const stageZone=document.createElement('div')
  stageZone.className='sc-row-stage'
  stageZone.dataset.slot=String(slot)
  const anchor=document.createElement('div')
  anchor.className='sc-anchor'
  const wm=document.createElement('span')
  wm.className='sc-anchor-num'
  wm.setAttribute('aria-hidden','true')
  wm.textContent=numStr
  const fbImg=document.createElement('img')
  fbImg.className='sc-fallback-img'
  fbImg.loading='lazy'
  fbImg.src='assets/'+presets[presetIdx][4]+'.jpg'
  fbImg.alt='Foto '+presets[presetIdx][0]
  anchor.append(wm,fbImg)
  const hint=document.createElement('span')
  hint.className='sc-stage-hint'
  hint.textContent='↔ Geser untuk putar 3D'
  stageZone.append(anchor,hint)

  // Editorial Explanation & Price Card
  const card=document.createElement('div')
  card.className='sc-row-card'
  const kicker=document.createElement('div')
  kicker.className='sc-card-kicker'
  const kNum=document.createElement('span');kNum.className='sc-card-num';kNum.textContent=numStr+' / '+totalStr
  const kKind=document.createElement('span');kKind.className='sc-card-kind';kKind.textContent=kinds[presets[presetIdx][1]]
  kicker.append(kNum,kKind)

  const titleSlot=document.createElement('div')
  titleSlot.className='tg-headline-slot'
  const h3=document.createElement('h3')
  h3.className='sc-row-title'
  h3.textContent=presets[presetIdx][0]
  titleSlot.append(h3)

  const priceCard=document.createElement('div')
  priceCard.className='sc-price-card'
  const priceMain=document.createElement('div')
  priceMain.className='sc-price-main'
  const pLabel=document.createElement('span');pLabel.className='sc-price-label';pLabel.textContent='Estimasi Harga'
  const pVal=document.createElement('strong');pVal.className='sc-price-val';pVal.textContent=money(presetIdx)
  priceMain.append(pLabel,pVal)
  const pills=document.createElement('div');pills.className='sc-spec-pills'
  const pill1=document.createElement('span');pill1.className='sc-spec-pill';pill1.textContent=kinds[presets[presetIdx][1]]
  const pill2=document.createElement('span');pill2.className='sc-spec-pill sc-spec-pill--soft';pill2.textContent=shortDesc[presetIdx]
  pills.append(pill1,pill2)
  priceCard.append(priceMain,pills)

  const descP=document.createElement('p')
  descP.className='sc-row-desc'
  descP.textContent=copy[presetIdx]

  const ctaRow=document.createElement('div')
  ctaRow.className='sc-cta-row'
  const buildLink=document.createElement('a')
  buildLink.href='#studio'
  buildLink.className='sc-cta-main'
  buildLink.dataset.preset=String(presetIdx)
  buildLink.textContent='Rangkai versi ini ↗'
  buildLink.onclick=ev=>{
   ev.preventDefault()
   ensureStudio(presetIdx,true).then(api=>{
    api?.(presetIdx,{explicit:true})
    goTo($('studio-stage'))
   }).catch(()=>{})
  }
  const photoBtn=document.createElement('button')
  photoBtn.type='button'
  photoBtn.className='sc-cta-ghost sc-photo-btn'
  photoBtn.dataset.preset=String(presetIdx)
  photoBtn.textContent='Foto referensi ↗'
  photoBtn.onclick=()=>setPhotoOpen(true,presetIdx)

  const favBtnEl=document.createElement('button')
  favBtnEl.type='button'
  favBtnEl.className='sc-fav-btn'
  favBtnEl.dataset.preset=String(presetIdx)
  const isFav=favs.includes(presetIdx)
  favBtnEl.setAttribute('aria-pressed',String(isFav))
  favBtnEl.setAttribute('aria-label',isFav?'Hapus '+presets[presetIdx][0]+' dari favorit':'Simpan '+presets[presetIdx][0]+' ke favorit')
  favBtnEl.textContent=isFav?'♥':'♡'
  favBtnEl.onclick=()=>toggleFav(presetIdx)

  ctaRow.append(buildLink,photoBtn,favBtnEl)
  card.append(kicker,titleSlot,priceCard,descP,ctaRow)
  article.append(stageZone,card)
  rowsHost.append(article)
  rowEls.push(article)
  stageAnchorEls.push(stageZone)

  rowGardens.push(attachTypeGarden({
   host:titleSlot,textEl:h3,palette:TG_BOUQUET[presetIdx],mode:'manual',
   density:.56,reach:.66,allowDown:false,seed:101+presetIdx*37+slot*13,reduced
  }))

  // Side step rail jump dot (Desktop >= 1200px)
  if(railHost){
   const dot=document.createElement('button')
   dot.type='button'
   dot.className='sc-rail-dot'
   dot.dataset.slot=String(slot)
   dot.setAttribute('aria-label',numStr+' · '+presets[presetIdx][0])
   dot.setAttribute('aria-current',slot===slide?'true':'false')
   dot.title=numStr+' · '+presets[presetIdx][0]
   const sp=document.createElement('span');sp.textContent=numStr
   const bar=document.createElement('i');bar.setAttribute('aria-hidden','true')
   dot.append(sp,bar)
   dot.onclick=()=>{
    lenis.scrollTo(article,{offset:-(innerHeight*.12),duration:.95,force:true,userData:{navigation:true}})
   }
   railHost.append(dot)
  }
 })
 syncActiveRowUI(slide,false)
 syncFavButtons()
}

// Inline Animated Framed Photo Stage (centered viewport dialog from any row!)
const photoStage=$('photo-stage'), photoFrame=photoStage.querySelector('.photo-frame'), photoImg=$('photo-img')
function updatePhotoFrame(i=index,animateSwap=false){
 const name=presets[i][0], src='assets/'+presets[i][4]+'.jpg'
 $('photo-title').textContent=name
 $('photo-price').textContent=kinds[presets[i][1]]+' · Estimasi '+money(i)
 $('photo-wa').href=STORE.whatsappUrl('Halo '+STORE.brandName+', saya tertarik dengan '+name+' ('+kinds[presets[i][1]]+', estimasi contoh '+money(i)+'). Boleh cek ketersediaan dan total biayanya?')
 if(animateSwap&&!reduced.matches){
  gsap.to(photoImg,{opacity:0,scale:1.06,duration:.2,onComplete:()=>{
   photoImg.src=src;photoImg.alt='Foto referensi '+name
   gsap.fromTo(photoImg,{opacity:0,scale:1.1},{opacity:1,scale:1,duration:.45,ease:'power3.out'})
  }})
 }else{
  photoImg.src=src;photoImg.alt='Foto referensi '+name
 }
}
function setPhotoOpen(open,targetIdx=index){
 if(open&&!order.length)return
 if(open&&compareOpen)setCompareOpen(false)
 if(open){
  updatePhotoFrame(targetIdx,photoOpen)
  if(photoOpen)return
  photoOpen=true
  panel.classList.add('photo-open')
  photoStage.setAttribute('aria-hidden','false')
  photoStage.classList.add('open')
  if(!reduced.matches){
   gsap.fromTo(photoFrame,
    {opacity:0,scale:.88,rotateY:-12,y:18,clipPath:'inset(10% 12% 10% 12% round 28px)'},
    {opacity:1,scale:1,rotateY:0,y:0,clipPath:'inset(0% 0% 0% 0% round 20px)',duration:.62,ease:'expo.out',clearProps:'clipPath'}
   )
   gsap.fromTo(photoImg,{scale:1.1},{scale:1,duration:.78,ease:'power3.out'})
   gsap.fromTo(photoStage.querySelectorAll('.pf-corner'),{scale:.4,opacity:0},{scale:1,opacity:.88,duration:.4,stagger:.04,delay:.14,ease:'back.out(1.8)'})
  }
 }else{
  if(!photoOpen)return
  photoOpen=false
  panel.classList.remove('photo-open')
  photoStage.setAttribute('aria-hidden','true')
  if(reduced.matches){photoStage.classList.remove('open');return}
  gsap.to(photoFrame,{
   opacity:0,scale:.92,rotateY:8,y:14,duration:.32,ease:'power3.in',
   onComplete:()=>{if(!photoOpen)photoStage.classList.remove('open')}
  })
 }
}
$('photo-back').onclick=()=>setPhotoOpen(false)
photoStage.addEventListener('click',e=>{if(e.target===photoStage)setPhotoOpen(false)})

// 7B. WISHLIST & BANDINGKAN 2 BUKET (localStorage: sr_wishlist_v2)
function loadFavs(){
 try{
  const raw=JSON.parse(localStorage.getItem(WISHLIST_KEY)||'[]')
  if(!Array.isArray(raw))return []
  return [...new Set(raw.filter(n=>Number.isInteger(n)&&n>=0&&n<STORE.catalog.length))].slice(0,2)
 }catch{return []}
}
let favs=loadFavs()
function saveFavs(){
 try{localStorage.setItem(WISHLIST_KEY,JSON.stringify(favs))}catch{}
}
const compareBtn=$('sc-compare-btn'),compareDrawer=$('compare-drawer'),cmpGrid=$('cmp-grid')
function syncFavButtons(){
 rowsHost.querySelectorAll('.sc-fav-btn[data-preset]').forEach(btn=>{
  const pid=Number(btn.dataset.preset)
  const activeFav=favs.includes(pid)
  btn.setAttribute('aria-pressed',String(activeFav))
  btn.textContent=activeFav?'♥':'♡'
  btn.setAttribute('aria-label',activeFav?'Hapus '+presets[pid][0]+' dari favorit':'Simpan '+presets[pid][0]+' ke favorit')
 })
 compareBtn.hidden=favs.length===0
 compareBtn.textContent='Bandingkan ('+favs.length+'/2)'
}
function renderCompareDrawer(){
 cmpGrid.replaceChildren()
 if(!favs.length){
  const empty=document.createElement('div')
  empty.className='cmp-empty'
  empty.textContent='Pilih hingga 2 buket dengan tombol ♡ untuk membandingkan detailnya berdampingan.'
  cmpGrid.append(empty)
  return
 }
 favs.forEach(i=>{
  const card=document.createElement('article')
  card.className='cmp-card'
  const remove=document.createElement('button')
  remove.type='button';remove.className='cmp-remove';remove.textContent='×'
  remove.setAttribute('aria-label','Hapus '+presets[i][0]+' dari perbandingan')
  remove.onclick=()=>{
   favs=favs.filter(x=>x!==i);saveFavs();syncFavButtons();renderCompareDrawer()
  }
  const img=document.createElement('img')
  img.src='assets/'+presets[i][4]+'.jpg'
  img.alt='Foto '+presets[i][0]
  img.loading='lazy'
  const badge=document.createElement('span');badge.className='cmp-badge';badge.textContent=kinds[presets[i][1]]
  const title=document.createElement('h4');title.textContent=presets[i][0]
  const price=document.createElement('span');price.className='cmp-price';price.textContent=money(i)
  const sd=document.createElement('p');sd.style.fontWeight='500';sd.textContent=shortDesc[i]
  const desc=document.createElement('p');desc.textContent=copy[i]
  const actions=document.createElement('div');actions.className='cmp-actions'
  const buildBtn=document.createElement('button')
  buildBtn.type='button';buildBtn.textContent='Rangkai ↗'
  buildBtn.onclick=()=>{
   setCompareOpen(false)
   ensureStudio(i,true).then(api=>{
    api?.(i,{explicit:true})
    goTo($('studio-stage'))
   }).catch(()=>{})
  }
  const wa=document.createElement('a')
  wa.className='is-primary';wa.target='_blank';wa.rel='noopener';wa.textContent='Tanya WA ↗'
  wa.href=STORE.whatsappUrl('Halo '+STORE.brandName+', saya ingin membandingkan dan menanyakan ketersediaan '+presets[i][0]+' ('+kinds[presets[i][1]]+', '+money(i)+').')
  actions.append(buildBtn,wa)
  card.append(remove,img,badge,title,price,sd,desc,actions)
  cmpGrid.append(card)
 })
}
function setCompareOpen(open){
 if(compareOpen===open)return
 if(open&&photoOpen)setPhotoOpen(false)
 compareOpen=open
 compareDrawer.classList.toggle('open',open)
 compareDrawer.setAttribute('aria-hidden',String(!open))
 if(open)renderCompareDrawer()
}
function toggleFav(i=index){
 if(!STORE.catalog[i])return
 let replaced=false
 if(favs.includes(i)){
  favs=favs.filter(x=>x!==i)
 }else{
  if(favs.length>=2){favs.shift();replaced=true}
  favs.push(i)
 }
 saveFavs();syncFavButtons()
 if(replaced)compareBtn.title='Maksimal 2 favorit — pilihan terlama diganti.'
 else compareBtn.title='Bandingkan buket favorit'
 if(compareOpen)renderCompareDrawer()
}
compareBtn.onclick=()=>setCompareOpen(!compareOpen)
$('cmp-close').onclick=()=>setCompareOpen(false)
compareDrawer.addEventListener('click',e=>{if(e.target===compareDrawer)setCompareOpen(false)})

// 7C. DYNAMIC FILTER CEPAT (#catalog-filters)
const cfCatHost=$('cf-categories'),cfBudgetHost=$('cf-budgets'),cfSameDay=$('cf-sameday'),cfNote=$('cf-note')
function matchesFilter(i){
 const item=STORE.catalog[i]
 if(!item)return false
 if(filterState.category!=='all'&&item.category!==filterState.category)return false
 if(filterState.budget!=='all'){
  const range=STORE.budgetRanges.find(r=>r.id===filterState.budget)
  if(range&&(item.priceIdr<range.min||item.priceIdr>range.max))return false
 }
 if(filterState.sameDay&&!item.sameDay)return false
 return true
}
function syncFilterControls(){
 cfCatHost.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cat===filterState.category)))
 cfBudgetHost.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.budget===filterState.budget)))
 if(cfSameDay)cfSameDay.setAttribute('aria-pressed',String(filterState.sameDay))
}
function updateEmptyStateCopy(){
 const cat=STORE.categories.find(c=>c.id===filterState.category)
 const hasCatItems=filterState.category==='all'||STORE.catalog.some(it=>it.category===filterState.category)
 const titleEl=$('sc-empty-title'),descEl=$('sc-empty-desc'),ctaEl=$('sc-empty-studio')
 if(!hasCatItems&&cat){
  titleEl.textContent=cat.label+' via Studio Custom'
  descEl.textContent='Kategori '+cat.label+' belum memiliki foto tetap di katalog acuan. Kamu tetap bisa menyusun ilustrasinya langsung di Studio Buket lalu konfirmasi ke admin.'
  ctaEl.textContent='Rangkai '+cat.label+' ↗'
 }else{
  titleEl.textContent='Belum ada buket yang cocok'
  descEl.textContent='Kombinasi filter kategori, budget, atau Same-Day ini belum ditemukan di katalog acuan. Coba reset filter atau rangkai versi custom di Studio Buket.'
  ctaEl.textContent='Rangkai di Studio ↗'
 }
}
function applyFilters(partial={},{scroll=false}={}){
 if(partial.category!==undefined){
  filterState.category=STORE.categories.some(c=>c.id===partial.category)?partial.category:'all'
 }
 if(partial.budget!==undefined){
  filterState.budget=STORE.budgetRanges.some(r=>r.id===partial.budget)?partial.budget:'all'
 }
 if(partial.sameDay!==undefined){
  filterState.sameDay=STORE.features.showSameDayFilter?Boolean(partial.sameDay):false
 }
 syncFilterControls()
 const nextOrder=rankedOrder.filter(matchesFilter)
 order.splice(0,order.length,...nextOrder)
 slide=0
 if(photoOpen)setPhotoOpen(false)
 if(compareOpen)setCompareOpen(false)
 if(!order.length){
  panel.classList.add('is-empty')
  $('sc-empty').hidden=false
  updateEmptyStateCopy()
  tgSwapCall?.kill()
  renderBouquetRows()
 }else{
  panel.classList.remove('is-empty')
  $('sc-empty').hidden=true
  index=order[0]
  if(showcaseBg)showcaseBg.style.backgroundImage=gradient(index)
  renderBouquetRows()
  ensureModel(index);triggerBouquetSwap(index,1,true)
 }
 ScrollTrigger.refresh()
 if(scroll)goTo(tour)
}
function initCatalogFilters(){
 STORE.categories.forEach(cat=>{
  const b=document.createElement('button')
  b.type='button';b.className='cf-pill';b.dataset.cat=cat.id;b.textContent=cat.label
  b.setAttribute('aria-pressed',String(cat.id===filterState.category))
  b.onclick=()=>applyFilters({category:cat.id})
  cfCatHost.append(b)
 })
 STORE.budgetRanges.forEach(br=>{
  const b=document.createElement('button')
  b.type='button';b.className='cf-pill';b.dataset.budget=br.id;b.textContent=br.label
  b.setAttribute('aria-pressed',String(br.id===filterState.budget))
  b.onclick=()=>applyFilters({budget:br.id})
  cfBudgetHost.append(b)
 })
 if(STORE.features.showSameDayFilter&&cfSameDay){
  cfSameDay.hidden=false
  cfSameDay.onclick=()=>applyFilters({sameDay:!filterState.sameDay})
  if(!STORE.features.sameDayConfirmed&&cfNote){
   cfNote.hidden=false
   cfNote.textContent='Status Same-Day menunggu konfirmasi pemilik'
  }
 }
 $('sc-empty-reset').onclick=()=>applyFilters({category:'all',budget:'all',sameDay:false})
 $('sc-empty-studio').addEventListener('click',ev=>{
  ev.preventDefault()
  const cat=STORE.categories.find(c=>c.id===filterState.category)
  const tpl=cat?.studioTemplate||'bunga'
  ensureStudio().then(api=>{
   api?.applyTemplate?.(tpl)
   goTo($('studio-stage'))
  }).catch(()=>{})
 })
}
initCatalogFilters()

// 8. ROW ACTIVATION & LAZY STUDIO LOADER
let openStudio=null,studioPromise=null
function ensureStudio(targetIdx=index,explicit=false){
 if(openStudio)return Promise.resolve(openStudio)
 if(studioPromise)return studioPromise
 studioPromise=loadPart('studio-kit').then(()=>{
  if(!openStudio){
   openStudio=window.roseStudio({presets})
   openStudio(targetIdx,{explicit})
   $('studio').removeAttribute('aria-busy')
  }
  return openStudio
 }).catch(err=>{
  studioPromise=null
  throw err
 })
 return studioPromise
}

function activateRow(nextSlot,dir=1,animate=true){
 const n=order.length
 if(!n)return
 const target=clamp(nextSlot,0,n-1)
 const nextIdx=order[target]
 if(target===slide&&nextIdx===index)return
 slide=target
 index=nextIdx
 ensureModel(index)
 syncActiveRowUI(slide,animate)
 if(!animate||reduced.matches||n===1){
  triggerBouquetSwap(index,dir,true)
  if(showcaseBg)showcaseBg.style.backgroundImage=gradient(index)
  return
 }
 triggerBouquetSwap(index,dir,false)
 wipe($('wipe'),gradient,index,dir,()=>{if(showcaseBg)showcaseBg.style.backgroundImage=gradient(index)})
}

addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA')return
 if(e.key==='Escape'&&compareOpen)setCompareOpen(false)
 else if(e.key==='Escape'&&photoOpen)setPhotoOpen(false)
})

// 9. HORIZONTAL 3D DRAG ROTATION ON .sc-row-stage (smooth inspection only)
const drag={id:null,claimed:false,startX:0,startY:0,lastX:0,rot:0,target:0}
const mouse={x:0,y:0,cx:0,cy:0}
addEventListener('mousemove',e=>{mouse.x=e.clientX/innerWidth*2-1;mouse.y=1-e.clientY/innerHeight*2},{passive:true})
panel.addEventListener('pointerdown',e=>{
 if(photoOpen||compareOpen||!order.length||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0)||!e.target.closest('.sc-row-stage'))return
 drag.id=e.pointerId;drag.claimed=false;drag.startX=drag.lastX=e.clientX;drag.startY=e.clientY
})
addEventListener('pointermove',e=>{
 if(e.pointerId!==drag.id)return
 const dx=e.clientX-drag.startX,dy=e.clientY-drag.startY
 if(!drag.claimed){
  if(Math.max(Math.abs(dx),Math.abs(dy))<10)return
  if(Math.abs(dy)>Math.abs(dx)){drag.id=null;return}
  drag.claimed=true;panel.classList.add('dragging')
 }
 const stepDx=e.clientX-drag.lastX
 drag.lastX=e.clientX
 drag.target+=stepDx*.011
 needsRender=true
})
function endDrag(e){
 if(drag.id===null||(e&&e.pointerId!==drag.id))return
 drag.id=null;drag.claimed=false;panel.classList.remove('dragging')
}
addEventListener('pointerup',endDrag)
addEventListener('pointercancel',endDrag)

// 10. DOM-ANCHORED ZIG-ZAG 3D FLIGHT LOOP
// Single lazy WebGL bouquet docks on LEFT of Row 1 -> glides diagonally RIGHT of Row 2 ->
// LEFT of Row 3 -> RIGHT of Row 4 -> LEFT of Row 5, bursting with swirling petals on swap!
let lastTime=0,lastRenderKey=''
function frame(now){
 requestAnimationFrame(frame)
 const dt=Math.min(.05,(now-(lastTime||now-16))/1000);lastTime=now
 const h=innerHeight,w=innerWidth,isMob=w<=900
 const y=-track.getBoundingClientRect().top

 // Header theme states (floating over hero -> inside light -> dark over Monument Sebelum Memesan & Kontak)
 const aturanEl=$('aturan-stage'), tokoEl=$('toko')
 const aturanRect=aturanEl.getBoundingClientRect()
 const tokoRect=tokoEl.getBoundingClientRect()
 const onDark=(!aturanEl.classList.contains('is-closed')&&aturanRect.top<44&&aturanRect.bottom>88)||(!tokoEl.classList.contains('is-closed')&&tokoRect.top<44&&tokoRect.bottom>88)
 header.classList.toggle('inside',y>h*.55)
 header.classList.toggle('on-dark',onDark)
 header.classList.toggle('light',y>h-40&&!onDark)

 // Opening cover parallax fade
 const intro=clamp(y/h)
 document.querySelector('.cover').style.setProperty('--out',intro)
 if(y>10&&!requested)ensureModel(index)

 // Tour visibility window
 const tourRect=tour.getBoundingClientRect()
 const inTourWindow=tourRect.top<h*1.15&&tourRect.bottom>-h*.2
 if(!inTourWindow)return
 if(!order.length||!stageAnchorEls.length){
  model.style.opacity='0'
  if(stageHalo)stageHalo.style.opacity='0'
  return
 }

 // Measure real DOM anchor centers for every visible row
 const focusY=isMob?h*.34:h*.50
 const anchors=stageAnchorEls.map((el,k)=>{
  const r=el.getBoundingClientRect()
  const mobBias=isMob?(k%2===0?-w*.08:w*.08):0
  return {x:r.left+r.width*.5+mobBias,y:r.top+r.height*.5}
 })
 const lastIdx=anchors.length-1
 let targetX=anchors[0].x,targetY=anchors[0].y,floatSlot=0,enterScale=1

 if(anchors.length===1||anchors[0].y>=focusY){
  const enterRaw=clamp(1-(anchors[0].y-focusY)/Math.max(1,h*.72))
  const enterEase=1-Math.pow(1-enterRaw,3)
  targetX=reduced.matches?anchors[0].x:lerp(anchors[0].x-w*.16,anchors[0].x,enterEase)
  targetY=anchors[0].y
  enterScale=reduced.matches?1:lerp(.82,1,enterEase)
  floatSlot=0
 }else if(anchors[lastIdx].y<=focusY){
  targetX=anchors[lastIdx].x
  targetY=anchors[lastIdx].y
  floatSlot=lastIdx
 }else{
  for(let k=0;k<lastIdx;k++){
   const a=anchors[k],b=anchors[k+1]
   if(a.y<=focusY&&focusY<=b.y){
    const t=clamp((focusY-a.y)/Math.max(1,b.y-a.y))
    const s=t*t*(3-2*t)
    targetX=lerp(a.x,b.x,s)
    targetY=lerp(a.y,b.y,s)
    floatSlot=k+t
    break
   }
  }
 }

 // Trigger Whirl-Bloom + Petal Burst swap when crossing midpoint between rows
 const desiredSlot=clamp(Math.round(floatSlot),0,order.length-1)
 if(desiredSlot!==slide){
  activateRow(desiredSlot,desiredSlot>slide?1:-1,true)
 }

 // Horizontal flight velocity banking (leans gently into diagonal glide!)
 const rawVx=prevTargetX===null?0:(targetX-prevTargetX)/Math.max(.008,dt)
 prevTargetX=targetX
 smoothVx=lerp(smoothVx,rawVx,1-Math.exp(-8*dt))
 lastTargetX=targetX
 lastTargetY=targetY

 // Smoothly damp mouse & horizontal drag spin
 mouse.cx=lerp(mouse.cx,mouse.x,1-Math.exp(-5*dt))
 mouse.cy=lerp(mouse.cy,mouse.y,1-Math.exp(-5*dt))
 drag.rot=lerp(drag.rot,drag.target,1-Math.exp(-9*dt))
 if(!drag.claimed)drag.target=lerp(drag.target,0,1-Math.exp(-2.8*dt))

 // Weightless floating bob + continuous scroll turn + banking + Whirl-Bloom swap
 const animateFloat=!reduced.matches&&!photoOpen&&!compareOpen
 const bobY=animateFloat?Math.sin(now*.00155)*.11:0
 const bobX=animateFloat?Math.cos(now*.0011)*.035:0
 const curScale=baseScale*enterScale*swapState.scaleMul
 bouquetGroup.scale.setScalar(curScale)

 const posX=(targetX/w-.5)*visibleW+bobX
 const posY=(.5-targetY/h)*visibleH+bobY+swapState.liftY

 const scrollSpin=reduced.matches?0:floatSlot*pi*2
 const bankZ=reduced.matches?0:clamp((-smoothVx/Math.max(400,w))*.24,-.18,.18)
 const rotY=scrollSpin+swapState.spinBoost+drag.rot+mouse.cx*.20
 const rotX=.08+Math.sin(floatSlot*pi)*.07-mouse.cy*.08
 const rotZ=bankZ+swapState.tiltZ

 bouquetRig.position.set(posX,posY,0)
 bouquetRig.rotation.set(rotX,0,rotZ)
 bouquetSpin.rotation.y=rotY

 // Smooth fade at extreme top/bottom exits of #showcase-tour
 const topFade=clamp((targetY+h*.35)/(h*.38))
 const botFade=clamp((h*1.35-targetY)/(h*.38))
 const edgeAlpha=Math.min(topFade,botFade)
 model.style.opacity=String(edgeAlpha*(photoOpen?.1:1))

 // Live-track floating halo floor shadow directly beneath the bouquet
 if(stageHalo){
  const haloY=targetY+(isMob?98:152)
  const haloScale=enterScale*swapState.scaleMul*(1-bobY*.35)
  stageHalo.style.transform=`translate3d(${targetX.toFixed(1)}px,${haloY.toFixed(1)}px,0) translate(-50%,-50%) scale(${haloScale.toFixed(3)})`
  stageHalo.style.opacity=String(edgeAlpha*(photoOpen?.1:1))
 }

 const renderKey=[displayedIndex,posX,posY,rotX,rotY,rotZ,curScale,w,h].map(v=>v.toFixed(4)).join('/')
 if(order.length&&(needsRender||renderKey!==lastRenderKey)&&renderer&&!rendererLost&&requested&&bouquetCache.has(displayedIndex)){
  stage.updateMatrixWorld(true)
  bouquetRig.getWorldPosition(worldCenter)
  keyLight.target.position.copy(worldCenter)
  keyLight.position.copy(worldCenter).add(keyOffset)
  keyLight.target.updateMatrixWorld()
  try{
   renderer.render(stage,camera)
   lastRenderKey=renderKey;needsRender=false
  }catch{
   needsRender=false
  }
 }

 if(!reduced.matches&&(!frame.clock||now-frame.clock>32)){
  decorate(order.length>1?floatSlot/(order.length-1):0,scrollSpin+drag.rot,now);frame.clock=now
 }
}
requestAnimationFrame(frame)

// 11. MONUMENT.TV/TEAM/-EXACT TRANSITIONS:
// (A) #studio ("Susun sendiri.") -> #aturan-stage ("Sebelum Memesan"):
//     8-point vertical diamond splits open from exact center over Studio Buket,
//     then SNAPS cleanly full-screen once scrolled past ~30%!
// (B) #aturan-stage ("Sebelum Memesan") -> #toko ("Kontak" 3 stacked bands):
//     3 bands rise up together from bottom edge (makin lama makin naik),
//     then SNAP cleanly full-screen once raised past ~30%!
function initMonumentTransitions(){
 const sec=$('aturan-stage'), toko=$('toko')
 if(!sec||!toko)return
 const title=sec.querySelector('.mon-title')
 const tTop=sec.querySelector('.mt-top'), tBot=sec.querySelector('.mt-bot')
 const rows=[...sec.querySelectorAll('.mon-row')]
 const monInner=sec.querySelector('.mon-inner')

 const monTitleWrap=sec.querySelector('.mon-title-wrap')
 if(monTitleWrap){
  monGarden=attachTypeGarden({host:monTitleWrap,textEl:title,palette:TG_ATURAN,mode:'manual',density:.76,reach:.92,seed:73,reduced})
 }
 // Exclusive animated accordion for Sebelum Memesan (01..05) + click-triggered Type Garden bloom!
 monRowGardens=rows.map((row,idx)=>{
  const label=row.querySelector('.mon-label')
  return label?attachTypeGarden({
   host:label,textEl:label,palette:TG_ATURAN,mode:'manual',
   density:.6,reach:.56,allowDown:false,stride:2,seed:311+idx*43,reduced
  }):null
 })
 let activeRow=rows.findIndex(r=>r.hasAttribute('open'))
 let rowClickSeq=0
 rows.forEach((r,i)=>{
  if(i===activeRow){r.open=true;r.classList.add('is-open')}
  else{r.open=false;r.classList.remove('is-open')}
 })
 function collapseRow(idx,animate=true){
  const row=rows[idx]
  if(!row)return
  const body=row.querySelector('.mon-body')
  row.classList.remove('is-open')
  monRowGardens[idx]?.wither()
  if(!body||!animate||reduced.matches){
   if(body)gsap.set(body,{clearProps:'all'})
   row.open=false
   return
  }
  gsap.killTweensOf(body)
  gsap.fromTo(body,{height:body.offsetHeight,opacity:1,y:0},{
   height:0,opacity:0,y:-6,paddingBottom:0,duration:.36,ease:'power3.inOut',
   onComplete:()=>{row.open=false;gsap.set(body,{clearProps:'all'})}
  })
 }
 function expandRow(idx,animate=true){
  const row=rows[idx]
  if(!row)return
  const body=row.querySelector('.mon-body')
  row.open=true
  row.classList.add('is-open')
  rowClickSeq++
  monRowGardens[idx]?.sprout({seed:311+idx*43+rowClickSeq*19})
  if(!body||!animate||reduced.matches){
   if(body)gsap.set(body,{clearProps:'all'})
   return
  }
  gsap.killTweensOf(body)
  gsap.set(body,{height:'auto',opacity:1,y:0,clearProps:'paddingBottom'})
  const targetH=body.offsetHeight
  const padB=innerWidth<=900?18:24
  gsap.fromTo(body,{height:0,opacity:0,y:-8,paddingBottom:0},{
   height:targetH,opacity:1,y:0,paddingBottom:padB,duration:.48,ease:'power3.out',
   onComplete:()=>gsap.set(body,{clearProps:'height,opacity,transform,paddingBottom'})
  })
 }
 rows.forEach((row,idx)=>{
  const summary=row.querySelector('summary')
  if(!summary)return
  summary.addEventListener('click',ev=>{
   ev.preventDefault()
   if(activeRow===idx){
    collapseRow(idx,true)
    activeRow=-1
    return
   }
   if(activeRow>=0)collapseRow(activeRow,true)
   activeRow=idx
   expandRow(idx,true)
  })
 })

 kontakGardens=[...toko.querySelectorAll('.k-band')].map((band,idx)=>{
  const h2=band.querySelector('h2')
  return h2?attachTypeGarden({host:h2,textEl:h2,hoverTarget:band,palette:TG_KONTAK[idx]||TG_KONTAK[0],mode:'hover',density:.82,reach:.72,allowDown:false,seed:211+idx*41,reduced}):null
 })

 if(reduced.matches){
  sec.classList.remove('is-closed');toko.classList.remove('is-closed')
  monGarden?.sprout()
  if(activeRow>=0)monRowGardens[activeRow]?.sprout()
  return
 }

 // ---- (A) Vertical Center-Split Diamond over Studio Buket ----
 const aturanTl=gsap.timeline({paused:true})
 // Monument's exact staggered 8-point vertical center-splitting polygon!
 aturanTl
  .fromTo(sec,{'--scrim':0},{'--scrim':.65,duration:2,ease:'power3.inOut'},0)
  .fromTo(sec,{'--x3':'50%','--y3':'55%'},{'--x3':'0%','--y3':'70%',duration:2,ease:'power3.inOut'},0)
  .fromTo(sec,{'--x6':'50%','--y6':'70%'},{'--x6':'100%','--y6':'66%',duration:1.95,ease:'power3.inOut'},.05)
  .fromTo(sec,{'--x2':'50%','--y2':'35%'},{'--x2':'0%','--y2':'30%',duration:1.9,ease:'power3.inOut'},.10)
  .fromTo(sec,{'--x7':'50%','--y7':'25%'},{'--x7':'100%','--y7':'33%',duration:1.9,ease:'power3.inOut'},.10)
  .fromTo(sec,{'--x4':'50%'},{'--x4':'0%',duration:1.85,ease:'power3.inOut'},.15)
  .fromTo(sec,{'--x8':'50%'},{'--x8':'100%',duration:1.8,ease:'power3.inOut'},.20)
  .fromTo(sec,{'--x5':'50%'},{'--x5':'100%',duration:1.75,ease:'power3.inOut'},.25)
  .fromTo(sec,{'--x1':'50%'},{'--x1':'0%',duration:1.65,ease:'power3.inOut'},.35)
  .fromTo(title,{scale:.84},{scale:1,duration:2,ease:'power2.inOut'},0)
  .fromTo(tTop,{yPercent:70},{yPercent:0,duration:1.1,ease:'power3.out'},.35)
  .fromTo(tBot,{yPercent:-70},{yPercent:0,duration:1.1,ease:'power3.out'},.35)
  .fromTo(rows,{y:26,opacity:0},{y:0,opacity:1,duration:.8,stagger:.08,ease:'power2.out'},.75)

 let monBloomed=false
 const aturanST=ScrollTrigger.create({
  trigger:sec,
  // On mobile (#studio is static above), start opening immediately as #aturan-stage enters viewport (zero blank gap!)
  start:()=>innerWidth<=900?'top 88%':'top top',
  end:()=>innerWidth<=900?'top top':'+='+Math.round(innerHeight*1.0),
  scrub:true,
  invalidateOnRefresh:true,
  onUpdate:self=>{
   aturanTl.progress(self.progress)
   sec.classList.toggle('is-closed',self.progress<.04)
   if(self.progress>=.92&&!monBloomed){
    monBloomed=true
    monGarden?.sprout()
    if(activeRow>=0)gsap.delayedCall(.24,()=>{if(monBloomed&&activeRow>=0)monRowGardens[activeRow]?.sprout()})
   }
   else if(self.progress<.22&&monBloomed){
    monBloomed=false
    monGarden?.wither()
    monRowGardens.forEach(g=>g?.wither())
   }
  }
 })

 // ---- (B) 3 Stacked Rising Bands for Kontak over Sebelum Memesan ----
 const kontakTl=gsap.timeline({paused:true})
 // Exact Monument rising 3-band formula: all 3 colored strips peek up together from bottom & expand upward!
 kontakTl
  .fromTo(toko,{'--kscrim':0},{'--kscrim':.55,duration:2,ease:'power2.inOut'},0)
  .fromTo(toko,{'--ky':'100%'},{'--ky':'0%',duration:2,ease:'power2.inOut'},0)
  .fromTo(toko,{'--kb0':'300%'},{'--kb0':'0%',duration:2,ease:'power2.inOut'},0)
  .fromTo(toko,{'--kb1':'200%'},{'--kb1':'0%',duration:2,ease:'power2.inOut'},0)
  .fromTo(toko,{'--kb2':'100%'},{'--kb2':'0%',duration:2,ease:'power2.inOut'},0)
  .fromTo(monInner,{scale:1,opacity:1},{scale:.9,opacity:.35,duration:2,ease:'power2.inOut'},0)

 let kontakTouchBloomed=false
 const isCoarse=matchMedia('(pointer: coarse)').matches
 const kontakST=ScrollTrigger.create({
  trigger:toko,
  start:'top top',
  end:()=>'+='+Math.round(innerHeight*.95),
  scrub:true,
  invalidateOnRefresh:true,
  onUpdate:self=>{
   kontakTl.progress(self.progress)
   toko.classList.toggle('is-closed',self.progress<.04)
   if(isCoarse){
    if(self.progress>=.88&&!kontakTouchBloomed){kontakTouchBloomed=true;kontakGardens.forEach(g=>g?.sprout())}
    else if(self.progress<.2&&kontakTouchBloomed){kontakTouchBloomed=false;kontakGardens.forEach(g=>g?.wither())}
   }
  }
 })

 // Lenis-native auto-snap for BOTH Monument transitions (never fights Lenis!)
 // Once scrolled past ~28% open, smoothly completes ALL THE WAY open to 100%!
 let snapTimer=0,autoSnapping=false
 const cancelSnap=()=>{clearTimeout(snapTimer);autoSnapping=false}
 addEventListener('wheel',cancelSnap,{passive:true})
 addEventListener('touchstart',cancelSnap,{passive:true})
 function scheduleMonumentSnap(){
  if(autoSnapping||lenis.isLocked)return
  clearTimeout(snapTimer)
  snapTimer=setTimeout(()=>{
   if(autoSnapping||lenis.isLocked)return
   for(const [st,threshold] of [[aturanST,.28],[kontakST,.26]]){
    const p=st.progress
    if(p>.03&&p<.97){
     const targetY=p>=threshold?st.end:st.start
     autoSnapping=true
     lenis.scrollTo(targetY,{
      duration:.68,force:true,
      easing:t=>1-Math.pow(1-t,3),
      onComplete:()=>{setTimeout(()=>{autoSnapping=false},100)}
     })
     return
    }
   }
  },160)
 }
 lenis.on('scroll',scheduleMonumentSnap)
 addEventListener('scroll',scheduleMonumentSnap,{passive:true})

 const observer=new IntersectionObserver(entries=>{
  entries.forEach(en=>en.target.classList.toggle('is-active',en.isIntersecting))
 },{rootMargin:'-32% 0px -32% 0px'})
 rows.forEach(r=>observer.observe(r))
}
initMonumentTransitions()

// 12. NAVIGATION, HERO INTERACTIONS (Codex petal-touch + flight + journey preserved intact!)
function goTo(target){
 if(!target||lenis.isLocked)return
 if(target===$('studio')||target===$('studio-stage')){ensureStudio();target=$('studio-stage')}
 if(target===tour||target===panel)ensureModel(index)
 let dest=target
 // Jump straight to the fully-open settled frame for Monument reveal sections!
 if(target===$('aturan-stage')&&!reduced.matches){
  const off=innerWidth<=900?2:Math.round(innerHeight*1.02)
  dest=target.getBoundingClientRect().top+window.scrollY+off
 }else if(target===$('toko')&&!reduced.matches){
  dest=target.getBoundingClientRect().top+window.scrollY+Math.round(innerHeight*.97)
 }
 lenis.scrollTo(dest,{immediate:reduced.matches,duration:1.1,lock:true,force:true,userData:{navigation:true}})
}
document.querySelectorAll('a[href^="#"]').forEach(a=>{
 if(a.matches('.sc-cta-main, #sc-empty-studio'))return
 a.addEventListener('click',ev=>{
  const target=document.querySelector(a.getAttribute('href'))
  if(target){ev.preventDefault();goTo(target)}
 })
})
// Capture hero `.look` ("Lihat pilihan") cleanly since #koleksi was replaced by Pilihan Buket
document.addEventListener('click',e=>{
 const lk=e.target.closest('.look')
 if(lk){e.preventDefault();e.stopImmediatePropagation();goTo(tour)}
},true)

const menu=$('menu')
function closeMenu(){menu.setAttribute('aria-expanded','false');header.classList.remove('expanded')}
menu.onclick=()=>{const expanded=header.classList.toggle('expanded');menu.setAttribute('aria-expanded',String(expanded))}
header.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()})
addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()})

const cover=document.querySelector('.cover')
petalTouch(cover,reduced)
journey({cover,reduced,gsap,finish(ids,moment){
 const rest=defaultOrder.filter(id=>!ids.includes(id))
 rankedOrder=[...ids,...rest]
 filterState.category='all'
 filterState.budget='all'
 filterState.sameDay=false
 syncFilterControls()
 order.splice(0,order.length,...rankedOrder)
 panel.classList.remove('is-empty')
 $('sc-empty').hidden=true
 slide=0;index=order[0]
 if(showcaseBg)showcaseBg.style.backgroundImage=gradient(index)
 $('resultLabel').innerHTML='PILIHAN UNTUK '+moment.toUpperCase()+' · <span id="sc-step">01 / '+String(order.length).padStart(2,'0')+'</span>'
 renderBouquetRows()
 ensureModel(index);triggerBouquetSwap(index,1,true)
 ScrollTrigger.refresh()
 goTo(tour)
}})

// 12B. CARE TIPS SUB-TABS, PAYMENT METHODS & REAL-TIME WIB STATUS
function initCareTips(){
 const tabsHost=$('care-tabs'),bodyHost=$('care-body')
 if(!tabsHost||!bodyHost)return
 const keys=Object.keys(STORE.careTips||{})
 if(!keys.length)return
 let activeKey=keys.includes('segar')?'segar':keys[0]
 function render(){
  tabsHost.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.key===activeKey)))
  const tip=STORE.careTips[activeKey]
  bodyHost.replaceChildren()
  if(!tip)return
  if(tip.summary){const p=document.createElement('p');p.textContent=tip.summary;bodyHost.append(p)}
  if(Array.isArray(tip.bullets)&&tip.bullets.length){
   const ul=document.createElement('ul')
   tip.bullets.forEach(txt=>{const li=document.createElement('li');li.textContent=txt;ul.append(li)})
   bodyHost.append(ul)
  }
 }
 keys.forEach(k=>{
  const b=document.createElement('button')
  b.type='button';b.className='care-tab';b.dataset.key=k;b.textContent=STORE.careTips[k].label||k
  b.onclick=()=>{if(activeKey===k)return;activeKey=k;render()}
  tabsHost.append(b)
 })
 render()
}
function initPaymentMethods(){
 const list=$('pay-list')
 if(!list||!Array.isArray(STORE.paymentMethods))return
 list.replaceChildren()
 STORE.paymentMethods.forEach(m=>{
  const li=document.createElement('li')
  const st=document.createElement('strong');st.textContent=m.label
  const sp=document.createElement('span');sp.textContent=m.detail
  li.append(st,sp);list.append(li)
 })
}
function updateWibStatus(){
 const el=$('wib-status'),h=STORE.hours
 if(!el||!h)return
 if(!h.verified){el.textContent='Tanyakan jam buka ke admin';return}
 const pad=n=>String(n).padStart(2,'0')
 let curMin=0
 try{
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:h.tz,hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date())
  const rawH=Number(parts.find(p=>p.type==='hour')?.value??0)
  const hr=rawH===24?0:rawH
  const mn=Number(parts.find(p=>p.type==='minute')?.value??0)
  curMin=hr*60+mn
 }catch{
  const d=new Date()
  curMin=(d.getUTCHours()*60+d.getUTCMinutes()+420)%1440
 }
 const openMin=h.openHour*60+h.openMin,closeMin=h.closeHour*60+h.closeMin
 const isOpen=curMin>=openMin&&curMin<closeMin
 const openStr=pad(h.openHour)+':'+pad(h.openMin)
 const closeStr=pad(h.closeHour)+':'+pad(h.closeMin)
 const est=h.verified?'':' (estimasi)'
 el.classList.toggle('is-open',isOpen)
 el.classList.toggle('is-closed',!isOpen)
 el.dataset.open=String(isOpen)
 el.textContent=isOpen
  ?'Buka sekarang · '+openStr+'–'+closeStr+' WIB'+est
  :'Tutup sekarang · buka '+openStr+' WIB'+est
}
initCareTips()
initPaymentMethods()
updateWibStatus()
setInterval(updateWibStatus,60000)

// Initial state + lazy studio + idle bouquet warm-preload
if(showcaseBg)showcaseBg.style.backgroundImage=gradient(index)
renderBouquetRows()
decorate(0,0,0)

// Deep-link hydration (?racik=...)
const racikParam=new URLSearchParams(location.search).get('racik')
if(racikParam){
 ensureStudio().then(api=>{
  if(api?.loadEncoded?.(racikParam)){
   setTimeout(()=>goTo($('studio-stage')),450)
  }
 }).catch(()=>{})
}

// AI Florist Assistant (proxied via /api/chat)
if(STORE.features.enableAssistant){
 initAssistant({
  onApplyChatbotPreset:preset=>{
   ensureStudio()
    .then(api=>{
     api?.applyChatbotPreset?.(preset)
     goTo($('studio-stage'))
    })
    .catch(()=>{})
  },
  onGoTo:sel=>{const t=document.querySelector(sel);if(t)goTo(t)}
 })
}

// 13. TYPE GARDEN BOTANICAL TYPOGRAPHY WIRING (Studio)
const studioH2=document.querySelector('#studio .tray h2')
if(studioH2){
 studioGarden=attachTypeGarden({host:studioH2,textEl:studioH2,palette:TG_STUDIO,mode:'both',density:.64,reach:.76,allowDown:false,seed:42,reduced})
}

document.fonts?.ready.then(()=>{
 ;[...rowGardens,studioGarden,monGarden,...monRowGardens,...kontakGardens].forEach(g=>g?.refresh())
})

new IntersectionObserver(([entry])=>{if(entry.isIntersecting)ensureStudio()},{rootMargin:'160px'}).observe($('studio'))
// Lazily allocate the bouquet WebGL context only once the user scrolls into Contoh Buket (keeps initial Hero load to 1 WebGL context!).
new IntersectionObserver(([entry])=>{
 if(entry.isIntersecting&&(!requested||!renderer||rendererLost))ensureModel(index)
},{rootMargin:'0px 0px -10px 0px'}).observe(tour)
addEventListener('focus',()=>{
 if(requested&&(!renderer||rendererLost)){
  const r=tour.getBoundingClientRect()
  if(r.top<innerHeight*1.2&&r.bottom>-innerHeight*.2)ensureModel(index)
 }
})
