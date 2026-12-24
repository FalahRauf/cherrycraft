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
// Per-bouquet atmospheric color universes (0..4 matching STORE.catalog)
const UNIVERSES=[
 {
  theme:'dark',titleUp:'ASTER',titleEm:'merah muda.',watermark:'Aster',
  bg:'radial-gradient(ellipse 68% 74% at 66% 48%, #a62b50 0%, #6d1530 46%, #340817 94%)',
  ribbon:['#ff8fb0','#f4c06c','#fff0f5'],
  petals:['#ffd2e0','#e85b86','#781433'],
  halo:'#ff7fa6',
  tg:{rose:'#ff8ea9',stem:'#a5c48c',line:'#fff4e8',vein:'#5c1229'},
  burst:['#ff8fb0','#ffd2e0','#f4c06c','#fff4e4']
 },
 {
  theme:'dark',titleUp:'HORTENSIA',titleEm:'biru.',watermark:'Hortensia',
  bg:'radial-gradient(ellipse 68% 74% at 66% 48%, #5274ab 0%, #2f4775 48%, #182545 94%)',
  ribbon:['#a9cdf7','#dcc4ff','#f3f8ff'],
  petals:['#e4f1ff','#8db6eb','#2a4170'],
  halo:'#9ec4f6',
  tg:{rose:'#a8cdf8',stem:'#a3c9b4',line:'#f4f9ff',vein:'#22355c'},
  burst:['#7aaef0','#c5dcfa','#dcc4ff','#f3f8ff']
 },
 {
  theme:'light',titleUp:'ROSÉ',titleEm:'artifisial.',watermark:'Rosé',
  bg:'radial-gradient(ellipse 68% 74% at 66% 48%, #efbac8 0%, #f9dde3 44%, #fff8ef 92%)',
  ribbon:['#c93e65','#f2a8be','#fff0f4'],
  petals:['#fff5f8','#f2a3b8','#b53a5d'],
  halo:'#d44c72',
  tg:{rose:'#cf4267',stem:'#58744d',line:'#ffe4ec',vein:'#fff7ee'},
  burst:['#cf4267','#f2a6bc','#e0b86f','#fff2f6']
 },
 {
  theme:'light',titleUp:'KREM',titleEm:'emas.',watermark:'Krem Emas',
  bg:'radial-gradient(ellipse 68% 74% at 66% 48%, #f1d399 0%, #faebd0 45%, #fff9ee 92%)',
  ribbon:['#c7913c','#f0cf88','#fff6df'],
  petals:['#fffaf0','#ecc982','#a87228'],
  halo:'#c7913c',
  tg:{rose:'#c78848',stem:'#5f849c',line:'#fff7ec',vein:'#fff8f0'},
  burst:['#d49a6c','#f0cf88','#8fb5cd','#fffaf0']
 },
 {
  theme:'light',titleUp:'MAWAR',titleEm:'putih.',watermark:'Mawar Putih',
  bg:'radial-gradient(ellipse 68% 74% at 66% 48%, #d6e4d2 0%, #edf2e9 46%, #fdfbf5 92%)',
  ribbon:['#688a5d','#bfd3b6','#ffffff'],
  petals:['#ffffff','#dce8d5','#6c8a62'],
  halo:'#6c8d60',
  tg:{rose:'#d49a8d',stem:'#578246',line:'#ffffff',vein:'#fff8f0'},
  burst:['#9cb68e','#e8dfd3','#d9b673','#ffffff']
 }
]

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
let showcaseGarden=null,studioGarden=null,monGarden=null,monRowGardens=[],kontakGardens=[],tgSwapCall=null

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

// 3. LENIS SMOOTH SCROLL + HERO HORIZON DOME REFERENCES
const lenis=new Lenis({infinite:false,lerp:.1,smoothWheel:!reduced.matches,touchMultiplier:2,syncTouch:!reduced.matches})
lenis.on('scroll',()=>ScrollTrigger.update())
gsap.ticker.add(t=>lenis.raf(t*1000))
gsap.ticker.lagSmoothing(500,33)
const openingEl=document.querySelector('.opening'),openingCover=openingEl?.querySelector('.cover'),heroHorizon=$('hero-horizon')
let horizonP=0

// 4. THREE.JS PHOTOREALISTIC PBR ENGINE (Lazy GPU context + VRAM-safe + self-healing recovery)
let renderer=null,rendererLost=false,index=order[0],displayedIndex=index,slide=0,photoOpen=false,compareOpen=false
const stage=new T.Scene()
const camera=new T.PerspectiveCamera(28,1,.1,60)
camera.position.set(0,0.08,16.8)
camera.lookAt(0,0,0)
const petalBurst=createPetalBurst($('petal-burst'),reduced)
const showcaseBg=$('showcase-bg'),wipeLayer=$('wipe'),stageHalo=$('stage-halo')
const watermarkEl=$('sc-watermark'),visualSlot=$('sc-visual-slot')
const editorialEl=panel.querySelector('.sc-editorial'),resultLabelEl=$('resultLabel')
const titleEl=$('sc-title'),titleUpEl=titleEl?.querySelector('.sc-title-up'),titleEmEl=titleEl?.querySelector('.sc-title-em')
const priceEl=$('sc-price'),specEl=$('sc-spec'),descEl=$('sc-desc')
const buildLink=$('sc-build'),photoBtn=$('sc-photo-btn'),favBtn=$('sc-fav-btn'),fallbackImg=$('sc-fallback-img')
const stepEl=$('sc-step'),totalEl=$('sc-total'),pillsHost=$('sc-pills'),prevBtn=$('sc-prev'),nextBtn=$('sc-next')
const filterToggle=$('sc-filter-toggle'),filterPanel=$('catalog-filters'),filterReset=$('cf-reset'),filterClose=$('cf-close')
const rbBackSvg=$('sc-ribbon-back'),rbFrontSvg=$('sc-ribbon-front')
const projVec=new T.Vector3()
const swapState={spinBoost:0,scaleMul:1,liftY:0,tiltZ:0,offsetX:0}
let swapTl=null,ribbonTl=null,quizMoment='',filterOpen=false,petalSurge=0,petalPhase=0
let baseScale=.68,visibleW=14,visibleH=8,panelW=1440,panelH=900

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
 try{
  stage.updateMatrixWorld(true)
  bouquetRig.getWorldPosition(projVec)
  projVec.project(camera)
  return {x:(projVec.x*.5+.5)*panelW,y:(-.5*projVec.y+.5)*panelH}
 }catch{
  return {x:panelW*.68,y:panelH*.48}
 }
}

function pulseStageHalo(targetIdx){
 if(!stageHalo)return
 const accent=UNIVERSES[targetIdx]?.halo||'#cf4267'
 stageHalo.style.setProperty('--halo-accent',accent)
 if(reduced.matches)return
 const rings=stageHalo.querySelectorAll('.sh-ring')
 gsap.killTweensOf(rings)
 rings.forEach((ring,k)=>{
  gsap.fromTo(ring,
   {scale:.55,opacity:.68},
   {scale:k===0?1.58:1.28,opacity:0,duration:k===0?.82:.96,delay:k*.08,ease:'power2.out'}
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
  swapState.offsetX=0
  displayedIndex=nextIdx
  syncVisibleModel()
  needsRender=true
  return
 }
 const {x,y}=projectBouquetScreen()
 const pal=UNIVERSES[nextIdx]?.burst||UNIVERSES[0].burst
 const d=dir>=0?1:-1
 petalBurst.burst({x,y,palette:pal,dir:d,intensity:1})
 pulseStageHalo(nextIdx)
 const startSpin=swapState.spinBoost
 swapTl=gsap.timeline({onUpdate:()=>{needsRender=true}})
  .to(swapState,{
   spinBoost:startSpin+d*pi*.92,
   offsetX:-d*.65,
   scaleMul:.68,
   liftY:.22,
   tiltZ:-d*.15,
   duration:.24,
   ease:'power2.in'
  },0)
  .add(()=>{
   displayedIndex=nextIdx
   syncVisibleModel()
   swapState.offsetX=d*.72
   const midPt=projectBouquetScreen()
   petalBurst.burst({x:midPt.x,y:midPt.y,palette:pal,dir:d,intensity:.52})
  },.24)
  .to(swapState,{
   spinBoost:startSpin+d*pi*2.0,
   offsetX:0,
   liftY:0,
   tiltZ:0,
   duration:.58,
   ease:'power3.out'
  },.24)
  .to(swapState,{
   scaleMul:1,
   duration:.58,
   ease:'back.out(1.42)'
  },.24)
}

const RIBBON_PATHS={
 back:{
  fwd:'M -120 710 C 260 540, 620 220, 1020 320 C 1220 370, 1360 250, 1560 110',
  rev:'M 1560 710 C 1180 540, 820 220, 420 320 C 220 370, 80 250, -120 110'
 },
 front:{
  fwd:'M -80 560 C 280 760, 740 720, 1040 460 C 1210 310, 1340 420, 1540 240',
  rev:'M 1540 560 C 1160 760, 700 720, 400 460 C 230 310, 100 420, -80 240'
 }
}
function setGradStops(id,colors){
 const stops=document.querySelectorAll('#'+id+' stop')
 if(!stops.length)return
 if(id==='sc-rb-grad-back'){
  stops[0]?.setAttribute('stop-color',colors[0])
  stops[1]?.setAttribute('stop-color',colors[0])
  stops[2]?.setAttribute('stop-color',colors[1])
  stops[3]?.setAttribute('stop-color',colors[2])
 }else{
  stops[0]?.setAttribute('stop-color',colors[2])
  stops[1]?.setAttribute('stop-color',colors[1])
  stops[2]?.setAttribute('stop-color',colors[0])
  stops[3]?.setAttribute('stop-color',colors[1])
  stops[4]?.setAttribute('stop-color',colors[2])
 }
}
function sweepRibbon(nextIdx,dir=1){
 ribbonTl?.kill()
 ribbonTl=null
 if(!rbBackSvg||!rbFrontSvg)return
 const paths=[...rbBackSvg.querySelectorAll('path'),...rbFrontSvg.querySelectorAll('path')]
 if(reduced.matches){
  paths.forEach(p=>gsap.set(p,{opacity:0}))
  return
 }
 const colors=UNIVERSES[nextIdx]?.ribbon||UNIVERSES[2].ribbon
 setGradStops('sc-rb-grad-back',colors)
 setGradStops('sc-rb-grad-front',colors)
 const key=dir>=0?'fwd':'rev'
 const backPath=rbBackSvg.querySelector('.sc-rb-path')
 const frontPath=rbFrontSvg.querySelector('.sc-rb-path')
 const frontSheen=rbFrontSvg.querySelector('.sc-rb-sheen')
 backPath?.setAttribute('d',RIBBON_PATHS.back[key])
 frontPath?.setAttribute('d',RIBBON_PATHS.front[key])
 frontSheen?.setAttribute('d',RIBBON_PATHS.front[key])
 const tl=gsap.timeline({onComplete:()=>{paths.forEach(p=>gsap.set(p,{opacity:0}))}})
 paths.forEach((p,k)=>{
  const len=p.getTotalLength?.()||1800
  gsap.set(p,{strokeDasharray:len,strokeDashoffset:len,opacity:0})
  const delay=k===0?0:.05
  tl.to(p,{strokeDashoffset:-len,duration:.92,ease:'power2.inOut'},delay)
   .to(p,{opacity:1,duration:.24,ease:'power2.out'},delay)
   .to(p,{opacity:0,duration:.28,ease:'power2.in'},delay+.64)
 })
 ribbonTl=tl
}

// 5. RESPONSIVE VIEWPORT & SCULPTURAL 3D SCALE
const pixelRatio=()=>Math.min(innerWidth<800?1.5:1.75,devicePixelRatio||1)
function resizeView(){
 panelW=Math.max(1,panel?.clientWidth||innerWidth)
 panelH=Math.max(1,panel?.clientHeight||innerHeight)
 renderer?.setPixelRatio(pixelRatio())
 renderer?.setSize(panelW,panelH,false)
 petalBurst.resize(panelW,panelH)
 camera.aspect=panelW/panelH
 const isMob=innerWidth<=900,isMid=innerWidth>900&&innerWidth<=1080
 camera.fov=isMob?32:(isMid?29:28)
 camera.updateProjectionMatrix()
 visibleH=2*Math.tan((camera.fov*pi)/360)*camera.position.z
 visibleW=visibleH*camera.aspect
 baseScale=isMob?.44:(isMid?.58:.68)
 bouquetGroup.scale.setScalar(baseScale*swapState.scaleMul)
 needsRender=true
}
resizeView()
addEventListener('resize',()=>{resizeView();ScrollTrigger.refresh()})

// 6. MULTI-DEPTH DRIFTING PETALS DECORATION (14 petals: 4 foreground blurred + 10 midground)
const petals=Array.from({length:14},(_,i)=>{
 const p=document.createElement('i')
 const fore=i<4
 if(fore)p.className='is-fore'
 p.style.width=(fore?(20+i*4):(9+(i*7)%13))+'px'
 $('dust').append(p)
 return p
})
function decorate(surge,sw){
 const now=petalPhase
 petals.forEach((el,i)=>{
  const fore=i<4
  const speed=fore?1.25:.72
  const a=i*2.15+now*speed
  const baseX=fore?((i*29+14)%94):(8+((i*17)%84))
  const x=baseX+Math.sin(a+i*.7)*(fore?7:5)+surge*(fore?22:11)
  const y=((i*23+now*(fore?18:10)+300+Math.sin(sw)*4)%116)-8
  const rot=i*37+Math.sin(a)*28+surge*38+sw*14
  const ry=38*Math.cos(a*.9)+surge*60
  el.style.transform=`translate3d(${x.toFixed(2)}vw,${y.toFixed(2)}svh,0) rotate(${rot.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`
 })
}

// 7. SINGLE-VIEWPORT FLORAL UNIVERSE SWITCHER, PILLS, FILTERS, WISHLIST & PHOTO FRAME
let gardenSeq=0
function applyUniverseVisuals(presetIdx,dir=1,immediate=false){
 const u=UNIVERSES[presetIdx]||UNIVERSES[2]
 const item=STORE.catalog[presetIdx]
 panel.dataset.theme=u.theme
 panel.style.setProperty('--petal-hi',u.petals[0])
 panel.style.setProperty('--petal-mid',u.petals[1])
 panel.style.setProperty('--petal-deep',u.petals[2])
 if(stageHalo)stageHalo.style.setProperty('--halo-accent',u.halo)

 // Radial background crossfade
 if(immediate||reduced.matches){
  gsap.killTweensOf(wipeLayer)
  if(showcaseBg)showcaseBg.style.backgroundImage=u.bg
  if(wipeLayer)gsap.set(wipeLayer,{opacity:0,clearProps:'transform,backgroundImage'})
 }else if(wipeLayer){
  gsap.killTweensOf(wipeLayer)
  wipeLayer.style.backgroundImage=u.bg
  gsap.fromTo(wipeLayer,
   {opacity:0,scale:1.035},
   {
    opacity:1,scale:1,duration:.72,ease:'power2.inOut',
    onComplete:()=>{
     if(showcaseBg)showcaseBg.style.backgroundImage=u.bg
     gsap.set(wipeLayer,{opacity:0,clearProps:'transform,backgroundImage'})
    }
   }
  )
 }

 // Giant background watermark
 if(watermarkEl){
  watermarkEl.textContent=u.watermark
  gsap.killTweensOf(watermarkEl)
  if(!immediate&&!reduced.matches){
   gsap.fromTo(watermarkEl,
    {'--wm-sx':(dir*56)+'px',opacity:0},
    {'--wm-sx':'0px',opacity:1,duration:.64,ease:'power3.out'}
   )
  }else{
   gsap.set(watermarkEl,{'--wm-sx':'0px',opacity:1})
  }
 }

 // Editorial text content
 const kindLabel=kinds[presets[presetIdx][1]]||'Pilihan'
 if(resultLabelEl){
  resultLabelEl.textContent=quizMoment
   ?'REKOMENDASI '+quizMoment.toUpperCase()+' · '+kindLabel.toUpperCase()
   :kindLabel.toUpperCase()+' · PILIHAN'
 }
 if(titleUpEl)titleUpEl.textContent=u.titleUp
 if(titleEmEl)titleEmEl.textContent=u.titleEm
 if(priceEl)priceEl.textContent=money(presetIdx)
 if(specEl)specEl.textContent=shortDesc[presetIdx]||item?.shortDesc||''
 if(descEl)descEl.textContent=copy[presetIdx]||item?.desc||''
 if(fallbackImg){
  fallbackImg.src='assets/'+presets[presetIdx][4]+'.jpg'
  fallbackImg.alt='Foto '+presets[presetIdx][0]
 }
 if(!immediate&&!reduced.matches&&editorialEl){
  const kids=[...editorialEl.children]
  gsap.killTweensOf(kids)
  gsap.fromTo(kids,{y:16,opacity:0},{y:0,opacity:1,duration:.48,stagger:.045,ease:'power3.out'})
 }else if(editorialEl){
  gsap.set([...editorialEl.children],{clearProps:'opacity,transform'})
 }

 // Type Garden bloom on the active headline
 tgSwapCall?.kill()
 if(showcaseGarden){
  showcaseGarden.wither()
  const seed=121+presetIdx*37+(++gardenSeq)*11
  if(immediate||reduced.matches){
   requestAnimationFrame(()=>{
    showcaseGarden?.refresh()
    if(!reduced.matches)showcaseGarden?.sprout({palette:u.tg,seed})
   })
  }else{
   tgSwapCall=gsap.delayedCall(.2,()=>{
    if(index!==presetIdx)return
    showcaseGarden?.refresh()
    showcaseGarden?.sprout({palette:u.tg,seed})
   })
  }
 }

 if(!immediate&&!reduced.matches)petalSurge=dir*1.0
 syncFavButtons()
}

function renderPills(){
 if(!pillsHost)return
 pillsHost.replaceChildren()
 order.forEach((presetIdx,slot)=>{
  const btn=document.createElement('button')
  btn.type='button'
  btn.className='sc-pill'
  btn.setAttribute('role','tab')
  btn.setAttribute('aria-selected',String(slot===slide))
  btn.setAttribute('aria-label',String(slot+1).padStart(2,'0')+' · '+presets[presetIdx][0])
  btn.title=presets[presetIdx][0]
  const bar=document.createElement('i')
  bar.setAttribute('aria-hidden','true')
  btn.append(bar)
  btn.onclick=()=>{
   if(slot===slide)return
   goSlide(slot,slot>slide?1:-1,false)
  }
  pillsHost.append(btn)
 })
}

function syncSwitcherUI(){
 const total=order.length
 if(stepEl)stepEl.textContent=total?String(slide+1).padStart(2,'0'):'00'
 if(totalEl)totalEl.textContent='/ '+String(total).padStart(2,'0')
 const disableNav=total<=1
 if(prevBtn)prevBtn.disabled=disableNav
 if(nextBtn)nextBtn.disabled=disableNav
 pillsHost?.querySelectorAll('.sc-pill').forEach((b,k)=>{
  b.setAttribute('aria-selected',String(k===slide))
 })
}

function goSlide(targetSlot,dir=1,immediate=false){
 const n=order.length
 if(!n)return
 const wrapped=((targetSlot%n)+n)%n
 const nextIdx=order[wrapped]
 if(!immediate&&wrapped===slide&&nextIdx===index)return
 slide=wrapped
 index=nextIdx
 ensureModel(index)
 syncSwitcherUI()
 triggerBouquetSwap(index,dir,immediate)
 sweepRibbon(index,dir)
 applyUniverseVisuals(index,dir,immediate)
 if(photoOpen)updatePhotoFrame(index,true)
}

if(prevBtn)prevBtn.onclick=()=>goSlide(slide-1,-1,false)
if(nextBtn)nextBtn.onclick=()=>goSlide(slide+1,1,false)
if(buildLink)buildLink.onclick=ev=>{
 ev.preventDefault()
 if(!order.length)return
 ensureStudio(index,true).then(api=>{
  api?.(index,{explicit:true})
  goTo($('studio-stage'))
 }).catch(()=>{})
}
if(photoBtn)photoBtn.onclick=()=>setPhotoOpen(true,index)
if(favBtn)favBtn.onclick=()=>toggleFav(index)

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
 if(favBtn&&order.length){
  const activeFav=favs.includes(index)
  favBtn.setAttribute('aria-pressed',String(activeFav))
  favBtn.textContent=activeFav?'♥':'♡'
  favBtn.setAttribute('aria-label',activeFav?'Hapus '+presets[index][0]+' dari favorit':'Simpan '+presets[index][0]+' ke favorit')
 }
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

// 7C. DYNAMIC FILTER CEPAT POPOVER (#catalog-filters)
const cfCatHost=$('cf-categories'),cfBudgetHost=$('cf-budgets'),cfSameDay=$('cf-sameday'),cfNote=$('cf-note')
function setFilterOpen(open){
 filterOpen=Boolean(open)
 if(filterPanel)filterPanel.hidden=!filterOpen
 if(filterToggle)filterToggle.setAttribute('aria-expanded',String(filterOpen))
}
if(filterToggle)filterToggle.onclick=()=>setFilterOpen(!filterOpen)
if(filterClose)filterClose.onclick=()=>setFilterOpen(false)
document.addEventListener('pointerdown',e=>{
 if(!filterOpen)return
 if(filterPanel?.contains(e.target)||filterToggle?.contains(e.target))return
 setFilterOpen(false)
})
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
function activeFilterCount(){
 let n=0
 if(filterState.category!=='all')n++
 if(filterState.budget!=='all')n++
 if(filterState.sameDay)n++
 return n
}
function syncFilterControls(){
 cfCatHost.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cat===filterState.category)))
 cfBudgetHost.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.budget===filterState.budget)))
 if(cfSameDay)cfSameDay.setAttribute('aria-pressed',String(filterState.sameDay))
 const count=activeFilterCount()
 if(filterToggle){
  filterToggle.textContent=count?'Filter · '+count:'Filter'
  filterToggle.classList.toggle('is-filtered',count>0)
 }
 if(filterReset)filterReset.hidden=count===0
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
 quizMoment=''
 syncFilterControls()
 const nextOrder=rankedOrder.filter(matchesFilter)
 order.splice(0,order.length,...nextOrder)
 slide=0
 if(photoOpen)setPhotoOpen(false)
 if(compareOpen)setCompareOpen(false)
 if(!order.length){
  panel.classList.add('is-empty')
  $('sc-empty').hidden=false
  tgSwapCall?.kill()
  showcaseGarden?.wither()
  renderPills()
  syncSwitcherUI()
 }else{
  panel.classList.remove('is-empty')
  $('sc-empty').hidden=true
  index=order[0]
  renderPills()
  syncSwitcherUI()
  applyUniverseVisuals(index,1,true)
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
   cfNote.textContent='Status Same-Day menunggu konfirmasi pemilik'
  }
 }
 if(filterReset)filterReset.onclick=()=>applyFilters({category:'all',budget:'all',sameDay:false})
 $('sc-empty-reset').onclick=()=>applyFilters({category:'all',budget:'all',sameDay:false})
 $('sc-empty-studio').addEventListener('click',ev=>{
  ev.preventDefault()
  setFilterOpen(false)
  const cat=STORE.categories.find(c=>c.id===filterState.category)
  const tpl=cat?.studioTemplate||'bunga'
  ensureStudio().then(api=>{
   api?.applyTemplate?.(tpl)
   goTo($('studio-stage'))
  }).catch(()=>{})
 })
}
initCatalogFilters()

// 8. LAZY STUDIO LOADER & KEYBOARD SWITCHING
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

addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA')return
 if(e.key==='Escape'){
  if(compareOpen)setCompareOpen(false)
  else if(photoOpen)setPhotoOpen(false)
  else if(filterOpen)setFilterOpen(false)
  return
 }
 if(!order.length||order.length<=1||photoOpen||compareOpen||filterOpen)return
 const tr=tour.getBoundingClientRect()
 if(tr.top<innerHeight*.65&&tr.bottom>innerHeight*.35){
  if(e.key==='ArrowRight'){e.preventDefault();goSlide(slide+1,1,false)}
  else if(e.key==='ArrowLeft'){e.preventDefault();goSlide(slide-1,-1,false)}
 }
})

// 9. HORIZONTAL 3D DRAG ROTATION & SWIPE-TO-SWITCH ON #showcase
const drag={id:null,claimed:false,startX:0,startY:0,lastX:0,lastT:0,vx:0,rot:0,target:0}
const mouse={x:0,y:0,cx:0,cy:0}
addEventListener('mousemove',e=>{mouse.x=e.clientX/innerWidth*2-1;mouse.y=1-e.clientY/innerHeight*2},{passive:true})
panel.addEventListener('pointerdown',e=>{
 if(photoOpen||compareOpen||filterOpen||!order.length||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return
 if(e.target.closest('button,a,input,select,#catalog-filters,#sc-empty,#photo-stage,#compare-drawer'))return
 drag.id=e.pointerId;drag.claimed=false
 drag.startX=drag.lastX=e.clientX;drag.startY=e.clientY
 drag.lastT=performance.now();drag.vx=0
})
addEventListener('pointermove',e=>{
 if(e.pointerId!==drag.id)return
 const dx=e.clientX-drag.startX,dy=e.clientY-drag.startY
 if(!drag.claimed){
  if(Math.max(Math.abs(dx),Math.abs(dy))<10)return
  if(Math.abs(dy)>Math.abs(dx)){drag.id=null;return}
  drag.claimed=true;panel.classList.add('dragging')
 }
 const now=performance.now()
 const stepDx=e.clientX-drag.lastX
 const dtMs=Math.max(8,now-drag.lastT)
 drag.vx=stepDx/dtMs
 drag.lastX=e.clientX
 drag.lastT=now
 drag.target+=stepDx*.012
 needsRender=true
})
function endDrag(e){
 if(drag.id===null||(e&&e.pointerId!==drag.id))return
 const wasClaimed=drag.claimed
 const totalDx=(e?e.clientX:drag.lastX)-drag.startX
 const vx=drag.vx
 drag.id=null;drag.claimed=false;panel.classList.remove('dragging')
 if(wasClaimed&&order.length>1&&(Math.abs(totalDx)>58||Math.abs(vx)>.38)){
  const dir=totalDx<0?1:-1
  goSlide(slide+dir,dir,false)
 }
}
addEventListener('pointerup',endDrag)
addEventListener('pointercancel',endDrag)

// 10. SINGLE-VIEWPORT 3D BOUQUET PROJECTION, AMBIENT DEPTH & THEME SYNC LOOP
let lastTime=0,lastRenderKey=''
function frame(now){
 requestAnimationFrame(frame)
 const dt=Math.min(.05,(now-(lastTime||now-16))/1000);lastTime=now
 const h=innerHeight,w=innerWidth,isMob=w<=900
 const y=-track.getBoundingClientRect().top

 // Header theme states (floating over hero -> dark over dark floral universes, Monument & Kontak -> light otherwise)
 const aturanEl=$('aturan-stage'), tokoEl=$('toko')
 const tourRect=tour.getBoundingClientRect()
 const aturanRect=aturanEl.getBoundingClientRect()
 const tokoRect=tokoEl.getBoundingClientRect()
 const onDarkUniverse=!panel.classList.contains('is-empty')&&panel.dataset.theme==='dark'&&tourRect.top<44&&tourRect.bottom>88
 const onDark=onDarkUniverse||(!aturanEl.classList.contains('is-closed')&&aturanRect.top<44&&aturanRect.bottom>88)||(!tokoEl.classList.contains('is-closed')&&tokoRect.top<44&&tokoRect.bottom>88)
 header.classList.toggle('inside',y>h*.42)
 header.classList.toggle('on-dark',onDark)
 header.classList.toggle('light',y>h*.72&&!onDark)

 // Botanical Sunrise Horizon Dome (scroll-scrubbed 3D perspective un-tilt)
 if(heroHorizon&&openingEl&&openingCover?.dataset.scene==='0'&&!reduced.matches){
  const or=openingEl.getBoundingClientRect()
  if(or.bottom>-60){
   const rawP=clamp((-or.top)/Math.max(1,or.height*.84))
   horizonP=lerp(horizonP,rawP,1-Math.exp(-10*dt))
   const rx=lerp(74,14,horizonP)
   const sy=lerp(1,1.14,horizonP)
   const roseOp=lerp(.08,.68,Math.pow(horizonP,.85))
   const goldOp=lerp(.12,.56,Math.pow(horizonP,.9))
   heroHorizon.style.setProperty('--hh-rx',rx.toFixed(2)+'deg')
   heroHorizon.style.setProperty('--hh-sy',sy.toFixed(4))
   heroHorizon.style.setProperty('--hh-rose',roseOp.toFixed(3))
   heroHorizon.style.setProperty('--hh-gold',goldOp.toFixed(3))
  }
 }
 if(y>h*.45&&!requested)ensureModel(index)

 // Tour visibility window
 const inTourWindow=tourRect.top<h*1.15&&tourRect.bottom>-h*.2
 if(!inTourWindow)return
 if(!order.length||!visualSlot){
  model.style.opacity='0'
  if(stageHalo)stageHalo.style.opacity='0'
  return
 }

 // Project single bouquet directly onto #sc-visual-slot inside #showcase
 const panelRect=panel.getBoundingClientRect()
 const slotRect=visualSlot.getBoundingClientRect()
 const targetX=(slotRect.left-panelRect.left)+slotRect.width*.5
 const targetY=(slotRect.top-panelRect.top)+slotRect.height*.5

 // Smoothly damp mouse & horizontal drag spin
 mouse.cx=lerp(mouse.cx,mouse.x,1-Math.exp(-5*dt))
 mouse.cy=lerp(mouse.cy,mouse.y,1-Math.exp(-5*dt))
 drag.rot=lerp(drag.rot,drag.target,1-Math.exp(-9*dt))
 if(!drag.claimed)drag.target=lerp(drag.target,0,1-Math.exp(-2.8*dt))

 // Gentle floating bob + lateral swap glide + idle sway + 2π spin boost
 const animateFloat=!reduced.matches&&!photoOpen&&!compareOpen
 const bobY=animateFloat?Math.sin(now*.00145)*.10:0
 const bobX=animateFloat?Math.cos(now*.00105)*.035:0
 const idleSway=animateFloat?Math.sin(now*.00072)*.10:0
 const curScale=baseScale*swapState.scaleMul
 bouquetGroup.scale.setScalar(curScale)

 const posX=(targetX/Math.max(1,panelW)-.5)*visibleW+bobX+swapState.offsetX
 const posY=(.5-targetY/Math.max(1,panelH))*visibleH+bobY+swapState.liftY

 const rotY=idleSway+swapState.spinBoost+drag.rot+mouse.cx*.26
 const rotX=.08-mouse.cy*.08
 const rotZ=swapState.tiltZ

 bouquetRig.position.set(posX,posY,0)
 bouquetRig.rotation.set(rotX,0,rotZ)
 bouquetSpin.rotation.y=rotY

 // Keep halo shadow directly under the single bouquet
 model.style.opacity=photoOpen?'.1':'1'
 if(stageHalo){
  const haloY=targetY+(isMob?92:162)
  const haloScale=swapState.scaleMul*(1-bobY*.35)
  stageHalo.style.transform=`translate3d(${targetX.toFixed(1)}px,${haloY.toFixed(1)}px,0) translate(-50%,-50%) scale(${haloScale.toFixed(3)})`
  stageHalo.style.opacity=photoOpen?'.1':'1'
 }

 // Subtle watermark mouse parallax
 if(watermarkEl&&!reduced.matches){
  watermarkEl.style.setProperty('--wm-px',(mouse.cx*-18).toFixed(1)+'px')
  watermarkEl.style.setProperty('--wm-py',(mouse.cy*10).toFixed(1)+'px')
 }

 const renderKey=[displayedIndex,posX,posY,rotX,rotY,rotZ,curScale,panelW,panelH].map(v=>v.toFixed(4)).join('/')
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

 if(!reduced.matches){
  petalPhase+=dt*(.28+Math.abs(petalSurge)*.95)
  petalSurge*=Math.exp(-3.2*dt)
  if(!frame.clock||now-frame.clock>28){
   decorate(petalSurge,drag.rot+idleSway);frame.clock=now
  }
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
 quizMoment=moment||''
 syncFilterControls()
 order.splice(0,order.length,...rankedOrder)
 panel.classList.remove('is-empty')
 $('sc-empty').hidden=true
 slide=0;index=order[0]
 renderPills()
 syncSwitcherUI()
 applyUniverseVisuals(index,1,true)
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

// 13. TYPE GARDEN BOTANICAL TYPOGRAPHY WIRING (Showcase + Studio)
if(titleEl?.parentElement){
 showcaseGarden=attachTypeGarden({
  host:titleEl.parentElement,textEl:titleEl,palette:UNIVERSES[index]?.tg||UNIVERSES[2].tg,
  mode:'manual',density:.56,reach:.64,allowDown:false,seed:121+index*37,reduced
 })
}
const studioH2=document.querySelector('#studio .tray h2')
if(studioH2){
 studioGarden=attachTypeGarden({host:studioH2,textEl:studioH2,palette:TG_STUDIO,mode:'both',density:.64,reach:.76,allowDown:false,seed:42,reduced})
}

// Initial state + lazy studio + idle bouquet warm-preload
renderPills()
syncSwitcherUI()
syncFilterControls()
applyUniverseVisuals(index,1,true)
decorate(0,0)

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

document.fonts?.ready.then(()=>{
 ;[showcaseGarden,studioGarden,monGarden,...monRowGardens,...kontakGardens].forEach(g=>g?.refresh())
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
