import * as T from 'three'
const $=id=>document.getElementById(id), model=$('model'), pi=Math.PI
const presets=[
 ['Bright Aster',0,2,2,'sunny-0',80000],['Blue Hydrangea',0,1,1,'sunny-1',70000],
 ['Artifisial F',2,0,2,'sunny-2',135000],['Snack D',1,2,1,'sunny-3',55000],
 ['Snack C',1,0,0,'sunny-4',35000],['Artifisial G',2,5,1,'sunny-5',200000],['Snow Rose',0,5,4,'sunny-6',70000]]
const money=i=>'Rp'+presets[i][5].toLocaleString('id-ID')
const colors=['#ffabc2','#adcdf8','#ffedcd','#c4b3e7','#bbd7ba','#fffafa'],ribbons=['#c51546','#263a80','#ec87be','#834da9','#296657']
const kinds=['Bunga segar','Buket camilan','Bunga artifisial'],papers=['Merah muda','Biru muda','Krem','Lavender','Sage','Putih'],ties=['Merah ceri','Navy','Pink','Ungu','Hijau']
let index=0,kind=0,paper=2,tie=2,count=7,renderer,group
const scene=new T.Scene(), camera=new T.OrthographicCamera(-4,4,4,-4,.1,60)
camera.position.z=15
try{
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.06
 renderer.outputColorSpace=T.SRGBColorSpace
 model.append(renderer.domElement)
}catch{model.innerHTML='<img alt="Contoh produk, tampilan 3D tidak tersedia">'}
import {loadPart} from './load.js'
import {flight} from './flight.js'
import {petalTouch} from './petal-touch.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const gltfLoader=new GLTFLoader(),bouquetCache=new Map(),bouquetPending=new Map()
group=new T.Group();scene.add(group)
function loadBouquet(i){
 if(!renderer)return Promise.resolve(null)
 if(bouquetCache.has(i))return Promise.resolve(bouquetCache.get(i))
 if(bouquetPending.has(i))return bouquetPending.get(i)
 const url='assets/'+presets[i][4]+'.glb'
 const task=gltfLoader.loadAsync(url).then(gltf=>{
  const root=gltf.scene
  root.traverse(o=>{
   if(!o.isMesh||!o.material)return
   const mats=Array.isArray(o.material)?o.material:[o.material]
   for(const m of mats){
    m.side=T.DoubleSide
    if(m.transparent&&m.opacity<0.5)m.depthWrite=false
   }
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
 order.forEach(i=>{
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
const order=[0,3,2],themes=['#c7123d','#227aa9','#cc5472','#32799a','#7d443b','#ce446e','#835383']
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
function headline(dir=0){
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
 $('copy').textContent=kinds[presets[index][1]]+'   /   '+money(index)
 $('thumbs').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',index===order[i]))
}
import {DialedMotion,textTransition,wipe,installSnap} from './dialed-motion.js'
import {gsap} from 'gsap'
const stage=new T.Scene(),pivot=new T.Group()
if(renderer){
 const pmrem=new T.PMREMGenerator(renderer)
 stage.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture
 stage.environmentIntensity=.52
 pmrem.dispose()
}
stage.add(new T.HemisphereLight(0xfffdf8,0xebd8e0,.95))
for(const [x,y,z,p,c] of [[4.5,6.5,-6.5,1.35,0xfffaf2],[-5.5,3.2,-4.5,.68,0xf6f8ff],[-2.5,5.0,6.5,1.15,0xfff6ec]]){
 const light=new T.DirectionalLight(c,p);light.position.set(x,y,z);stage.add(light)
}
pivot.add(group)
const rig=new DialedMotion(track,panel,pivot,stage,step)
const snap=reduced.matches?null:installSnap(document.getElementById('snap'),rig.lenis)
let pending=false,slide=0,turn=null,last='',lastTime=0
const pixelRatio=()=>Math.min(innerWidth<800?1.15:1.4,devicePixelRatio)
function resizeView(){
 const {viewWidth:w,viewHeight:h}=rig.bounds
 renderer?.setSize(Math.round(w*pixelRatio()),Math.round(h*pixelRatio()),false)
 model.style.width=w+'px';model.style.height=h+'px'
 last=''
}
resizeView()
addEventListener('resize',()=>{rig.measure();resizeView()})
function apply(i){
 index=i;[,kind,paper,tie]=presets[index];count=index===1?3:7
 slide=order.indexOf(i);update()
}
function swap(i,dir=1){
 if(turn||i===index)return
 if($('original').open)$('original').close()
 if(requested)loadBouquet(i).catch(()=>{})
 const to=order.indexOf(i)
 if(reduced.matches){panel.style.backgroundImage=gradient(i);apply(i);headline();return}
 const flick=rig.drag.pendingSpin!==null
 rig.onCarouselLock(true)
 rig.onCarouselTransition({index:to,direction:dir})
 turn={i,flick,switched:false}
 const original=index
 index=i
 textTransition($('headline'),()=>headline())
 index=original
 wipe($('wipe'),gradient,i,dir,()=>{
 if(!turn?.switched)apply(i)
 panel.style.backgroundImage=gradient(i)
 turn=null;rig.onCarouselLock(false)
 })
}
function step(dir){swap(order[(Math.max(slide,0)+dir+3)%3],dir)}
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
function thumbnails(){
 $('thumbs').replaceChildren()
 order.forEach(i=>{
 const b=document.createElement('button');b.innerHTML='<img loading="lazy" draggable="false" src="assets/thumb-'+i+'.webp" alt="'+presets[i][0]+'">'
 b.onclick=()=>swap(i)
 $('thumbs').append(b)
})
}
thumbnails()
panel.style.backgroundImage=gradient(0)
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
 order.splice(0,3,...ids); thumbnails();apply(ids[0]);headline();panel.style.backgroundImage=gradient(index); $('resultLabel').textContent='Pilihan untuk '+moment.toLowerCase();goTo(panel)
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
 panel.style.backgroundImage=gradient(selected);apply(selected);headline();goTo($('studio'))
}
document.querySelectorAll('#toko details').forEach(d=>d.ontoggle=()=>rig.lenis.resize())


const nearby=new IntersectionObserver(rows=>rows.forEach(row=>{if(row.isIntersecting){row.target.classList.add('near');nearby.unobserve(row.target)}}),{rootMargin:'450px'})
document.querySelectorAll('#studio .desk,#toko .address').forEach(el=>nearby.observe(el))
