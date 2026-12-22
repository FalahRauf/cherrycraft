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
 model.append(renderer.domElement)
}catch{model.innerHTML='<img alt="Contoh produk, tampilan 3D tidak tersedia">'}
scene.add(new T.HemisphereLight(0xfffaff,0xffd8e0,1.56))
for(const [x,y,z,p] of [[-5,8,6,2],[4,3,-4,2.1]]){
 const light=new T.DirectionalLight(0xfff8ef,p);light.position.set(x,y,z);scene.add(light)
}
import {loadPart} from './load.js'
import {flight} from './flight.js'
import {petalTouch} from './petal-touch.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const meshes=[],loaded=new Set()
group=new T.Group();scene.add(group)
async function addKit(blue){
 const name=blue?'fabric':'model'
 if(!renderer||loaded.has(name))return
 await loadPart(name)
 if(loaded.has(name))return
 loaded.add(name)
 const {parts,occlusion}=window[name+'Kit']
const ao=atob(occlusion)
let offset=0
const created=parts.map(([name,hex,n,data],idx)=>{
 const src=new Int16Array(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer),verts=[],indices=[],shades=[]
 for(let i=0;i<n;i+=3){
 verts.push(src[i]/7000,src[i+2]/7000,-src[i+1]/7000)
 const q=Math.max(.25,1-ao.charCodeAt(offset++)*.018)
 shades.push(q,q,q)
 }
 for(let i=n;i<src.length;i+=4)indices.push(src[i],src[i+1],src[i+2],src[i],src[i+2],src[i+3])
 const geo=new T.BufferGeometry()
 geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(shades,3));geo.computeVertexNormals()
 const tag=name.split('_')[1],shiny=['silk','pink'].includes(tag)
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:shiny?.27:.87})
 if(['rose','wine','blush','ivory','moss','leaf'].includes(tag)){
 mat.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n diffuseColor.rgb*=0.83+0.34*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);')
 }
 }
 return {obj:new T.Mesh(geo,mat),slot:/^[fb]\d/.test(name)?Number(name[1]):-1,tag,hex,blue}
})
meshes.push(...created);created.forEach(m=>group.add(m.obj))
 window[name+'Kit']=null
 build();last='';queue()
}
let requested=false
function ensureModel(){
 requested=true
 addKit(index===1).catch(()=>{model.style.display='none';panel.classList.add('no-model');$('actual').src='assets/'+presets[index][4]+'.jpg'})
}
const snacks=[[0,1.38,1.59],[-1.4,1.12,1.13],[1.4,1.12,1.13],[-.73,2.08,.8],[.73,2.08,.8],[-.62,.54,1.92],[.62,.54,1.92]].map(([x,y,z],i)=>{
 const g=new T.Group();group.add(g);g.position.set(x,y,z);g.rotation.z=-x*.28
 const tex=document.createElement('canvas');tex.width=256;tex.height=416
 const c=tex.getContext('2d')
 c.fillStyle=['#9f2846','#663423','#ce5d72','#7b4134'][i%4];c.fillRect(0,0,256,416)
 c.fillStyle='#ffc58a';for(const h of [0,379]){c.fillRect(0,h,256,37);for(let j=0;j<256;j+=6){c.fillStyle='#7e382769';c.fillRect(j,h,2,37)}c.fillStyle='#ffc58a'}
 c.fillStyle='#fff5d5';c.textAlign='center';c.font='italic bold 55px Georgia';c.fillText(i%2?'Choco':'Berry',128,137)
 c.font='18px Arial';c.fillText('C O O K I E S',128,170)
 c.fillStyle='#f3ba78';c.beginPath();c.arc(128,265,68,0,7);c.fill()
 for(let j=0;j<14;j++){c.fillStyle='#55261b';c.beginPath();c.arc(128+Math.cos(j*2.4)*14*Math.sqrt(j),265+Math.sin(j*2.4)*14*Math.sqrt(j),6,0,7);c.fill()}
 const map=new T.CanvasTexture(tex);map.colorSpace=T.SRGBColorSpace
 g.add(new T.Mesh(new RoundedBoxGeometry(1.06,1.8,.31,5,.14),new T.MeshStandardMaterial({map,roughness:.41})))
 return g
})
function build(){
 if(!renderer){model.firstChild.src='assets/'+presets[index][4]+'.jpg';return}
 const map={wrap:colors[paper],silk:ribbons[tie],pink:colors[paper]}
 if(index===5||index===6)Object.assign(map,{wine:'#ffedca',blush:'#fffcef',rose:'#f3e2ba',fold:'#fffaf0'})
 if(paper===1)Object.assign(map,{wine:'#394674',rose:'#50628f',blush:'#748abd',fold:'#f3f6ff'})
 if(paper===3)Object.assign(map,{wine:'#814589',rose:'#b768ae',blush:'#de9add'})
 if(paper===4)Object.assign(map,{wine:'#de8456',rose:'#f5a670',blush:'#ffe9bc'})
 const isSnack=i=>kind===1
 const useBlue=index===1&&kind!==1
 for(const {obj,slot,hex,tag,blue} of meshes){
 if(blue!==useBlue){obj.visible=false;continue}
 obj.material.color.set(blue&&paper===5&&['wrap','fold','pink'].includes(tag)?'#'+hex:map[tag]||'#'+hex)
 obj.visible=slot<0||slot<count&&!isSnack(slot)
 if(kind===1&&['wine','blush','rose','ivory','card'].includes(tag))obj.visible=false
 }
 snacks.forEach((snack,i)=>snack.visible=i<count&&isSnack(i))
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
const back=new T.PlaneGeometry(1,1,64,28)
const pos=back.attributes.position
for(let i=0;i<pos.count;i++){
 const u=pos.getX(i)*2,v=pos.getY(i)+.5,a=u*1.02
 const l=v*(4.04+.12*Math.sin(u*17))
 pos.setXYZ(i,Math.sin(a)*l,-1.02+Math.cos(a)*l,-.59-v*(1.79+.11*Math.cos(23*u)-.51*u*u))
}
back.computeVertexNormals()
const backing=new T.Mesh(back,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.82}))
group.add(backing)
const seal=document.createElement('canvas');seal.width=seal.height=512
const stamp=seal.getContext('2d')
stamp.fillStyle='#fff9ef';stamp.fillRect(0,0,512,512)
stamp.strokeStyle=stamp.fillStyle='#9c153e';stamp.lineWidth=6;stamp.beginPath();stamp.arc(256,256,232,0,pi*2);stamp.stroke()
stamp.textAlign='center';stamp.font='104px Georgia';stamp.fillText('✿',256,173)
stamp.font='italic bold 46px Georgia';stamp.fillText('SunnyRose Florist',256,285)
stamp.font='29px Arial';stamp.fillText('P U R W O K E R T O',256,366)
const logo=new T.CanvasTexture(seal);logo.colorSpace=T.SRGBColorSpace
const label=new T.Mesh(new T.CircleGeometry(.64,64),new T.MeshBasicMaterial({map:logo}))
label.rotation.set(.42,pi,0,'YXZ');label.position.set(0,1,-1.75);group.add(label)
const tieBack=new T.Mesh(new T.CylinderGeometry(.48,.42,.26,48),new T.MeshStandardMaterial({roughness:.35}))
tieBack.position.set(0,-1.04,-.29);group.add(tieBack)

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
scene.children.filter(o=>o.isLight).forEach(l=>{const twin=l.clone();twin.position.applyAxisAngle(new T.Vector3(0,1,0),pi);stage.add(twin)})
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
 const key=[lift,rig.scrollTl.progress(),spin,parents.reveal.position.y,parents.reveal.rotation.z,parents.mouse.rotation.x,parents.default.rotation.y,parents.mouse.position.y,rig.minHeightViewOffset].map(v=>v.toFixed(5)).join('/')
 if(last!==key&&renderer&&requested&&loaded.has(index===1?'fabric':'model')){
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
 backing.material.color.set(colors[paper]);tieBack.material.color.set(ribbons[tie])
 if(requested)ensureModel();build();openStudio?.(index);last='';queue()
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
