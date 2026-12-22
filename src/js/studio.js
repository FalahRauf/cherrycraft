import assets from './pieces.js'
import {STORE} from '../data/store.js'
const $=id=>document.getElementById(id)
const canvas=$('art'),ctx=canvas.getContext('2d'),N=canvas.width
const names=['Aster Pink','Hortensia','Gerbera','Mawar Merah','Mawar Putih','Pompon','Snack Biru','Snack Mix']
const diam=[214,274,224,214,222,208,236,236]

// Separated Paper Types (Jenis Kertas) & Curated Store Colors per Type
const PAPER_TYPES=[
 {id:'matte',name:'Cellophane Matte',mode:'matte',src:5,colors:[
  {name:'Blush Pink',hex:'#f5cad8'},{name:'Putih Salju',hex:'#f7f6f2'},{name:'Krem Hangat',hex:'#efe1c4'},
  {name:'Lilac Lembut',hex:'#dfd0ee'},{name:'Sage Lembut',hex:'#cddbc9'},{name:'Dusty Rose',hex:'#d699ab'},{name:'Hitam Elegan',hex:'#3a3538'}
 ]},
 {id:'kraft',name:'Kraft',mode:'kraft',src:1,colors:[
  {name:'Kraft Natural',hex:'#c99c6b'},{name:'Kraft Krem',hex:'#e0c49a'},{name:'Kraft Cokelat',hex:'#9c6f46'}
 ]},
 {id:'gold',name:'List Emas',mode:'gold',src:4,colors:[
  {name:'Putih Emas',hex:'#f4f3ef'},{name:'Blush Emas',hex:'#f2cbd6'},{name:'Hitam Emas',hex:'#332f33'},
  {name:'Marun Emas',hex:'#8c2233'},{name:'Navy Emas',hex:'#2a3c5c'}
 ]},
 {id:'satin',name:'Satin / Holo',mode:'satin',src:3,colors:[
  {name:'Marun Satin',hex:'#94212e'},{name:'Krem Holo',hex:'#efe8c8',holo:true},{name:'Rose Gold',hex:'#d9979e'},
  {name:'Biru Es',hex:'#9dc6e0'},{name:'Champagne',hex:'#dfc396'}
 ]}
]

// Separated Ribbon Styles (Model), Materials (Bahan), and Store Colors (Warna Toko)
const TIE_STYLES=[
 {id:'classic',name:'Klasik',key:'tie_classic'},
 {id:'double',name:'Ganda',key:'tie_double'},
 {id:'minimal',name:'Minimalis',key:'tie_minimal'}
]
const TIE_MATS=[
 {id:'satin',name:'Satin'},
 {id:'gingham',name:'Gingham'},
 {id:'organza',name:'Organza'}
]
const TIE_COLORS=[
 {name:'Merah Marun',hex:'#b82942'},{name:'Pink Blush',hex:'#eb8eb1'},{name:'Biru Muda',hex:'#8fc2e3'},
 {name:'Kuning Mentega',hex:'#e6cb45'},{name:'Hijau Sage',hex:'#7eb84c'},{name:'Champagne',hex:'#dbb56b'},
 {name:'Putih Gading',hex:'#f4efe6'},{name:'Hitam',hex:'#2f2a2d'}
]

const imgs={},hit=[],drafts=new Map(),tintCache=new Map()
const ready=Promise.all(Object.entries(assets).map(async([key,src])=>{
 const im=new Image();imgs[key]=im;im.src=src;await im.decode()
 if(key.startsWith('piece')){
  const tile=document.createElement('canvas');tile.width=tile.height=64
  const c=tile.getContext('2d');c.drawImage(im,0,0,64,64)
  hit[Number(key.slice(5))]=c.getImageData(0,0,64,64).data
 }
}))

function hexRgb(hex){
 const v=parseInt(hex.slice(1),16)
 return [(v>>16)&255,(v>>8)&255,v&255]
}

// High-speed luminance-preserving 3D shader tinting for Paper Types & Ribbon Styles/Materials!
function getTintedPaper(layerKind,typeIdx,colorIdx){
 const pt=PAPER_TYPES[typeIdx],pc=pt.colors[colorIdx]||pt.colors[0]
 if(pc.holo)return imgs[layerKind+'0']
 const cacheKey=`p:${layerKind}:${typeIdx}:${colorIdx}`
 if(tintCache.has(cacheKey))return tintCache.get(cacheKey)
 const srcImg=imgs[layerKind+pt.src]
 if(!srcImg)return null
 const w=srcImg.naturalWidth||576,h=srcImg.naturalHeight||576
 const cv=document.createElement('canvas');cv.width=w;cv.height=h
 const c=cv.getContext('2d')
 c.drawImage(srcImg,0,0,w,h)
 const id=c.getImageData(0,0,w,h),d=id.data
 const [tr,tg,tb]=hexRgb(pc.hex)
 const mode=pt.mode
 // Neutral reference luminance for each source asset so 3D folds & shadows stay crisp
 for(let i=0;i<d.length;i+=4){
  const a=d[i+3];if(a<4)continue
  const r=d[i],g=d[i+1],b=d[i+2]
  if(mode==='gold'){
   // Preserve metallic gold border trim & ice-blue/gold highlights; tint paper body!
   const isGold=(r-b>24&&g-b>12&&r>115)
   if(isGold)continue
   const lum=(r*.299+g*.587+b*.114)/236
   const s=Math.min(1.12,Math.max(.18,lum))
   const hi=Math.max(0,lum-.92)*42
   d[i]=Math.min(255,tr*s+hi);d[i+1]=Math.min(255,tg*s+hi);d[i+2]=Math.min(255,tb*s+hi)
  }else if(mode==='kraft'){
   // Natural kraft fiber modulation around base kraft luminance (~185)
   const lum=(r*.32+g*.54+b*.14)/182
   const s=Math.min(1.22,Math.max(.26,lum))
   d[i]=Math.min(255,tr*s);d[i+1]=Math.min(255,tg*s);d[i+2]=Math.min(255,tb*s)
  }else if(mode==='satin'){
   // High-contrast satin specular preservation from glossy maroon asset
   const lum=(r*.45+g*.35+b*.20)/126
   const base=Math.min(1.18,Math.pow(Math.max(.08,lum),.85))
   const spec=Math.pow(Math.max(0,(r-140)/115),2.1)*135
   d[i]=Math.min(255,tr*base+spec);d[i+1]=Math.min(255,tg*base+spec);d[i+2]=Math.min(255,tb*base+spec)
  }else{
   // Matte cellophane Korean paper: preserve soft 3D shadow gradient
   const lum=(r*.299+g*.587+b*.114)/232
   const s=Math.min(1.08,Math.max(.22,lum))
   const hi=Math.max(0,lum-.94)*28
   d[i]=Math.min(255,tr*s+hi);d[i+1]=Math.min(255,tg*s+hi);d[i+2]=Math.min(255,tb*s+hi)
  }
 }
 c.putImageData(id,0,0)
 if(tintCache.size>48)tintCache.clear()
 tintCache.set(cacheKey,cv)
 return cv
}

function getTintedRibbon(styleIdx,matIdx,colorIdx){
 const cacheKey=`t:${styleIdx}:${matIdx}:${colorIdx}`
 if(tintCache.has(cacheKey))return tintCache.get(cacheKey)
 const st=TIE_STYLES[styleIdx]||TIE_STYLES[0]
 const col=TIE_COLORS[colorIdx]||TIE_COLORS[0]
 const mat=TIE_MATS[matIdx]?.id||'satin'
 const srcImg=imgs[st.key]
 if(!srcImg)return null
 const w=srcImg.naturalWidth||576,h=srcImg.naturalHeight||576
 const cv=document.createElement('canvas');cv.width=w;cv.height=h
 const c=cv.getContext('2d')
 c.drawImage(srcImg,0,0,w,h)
 const id=c.getImageData(0,0,w,h),d=id.data
 const [tr,tg,tb]=hexRgb(col.hex)
 for(let y=0;y<h;y++){
  for(let x=0;x<w;x++){
   const i=(y*w+x)*4,a=d[i+3]
   if(a<4)continue
   const lum=(d[i]*.299+d[i+1]*.587+d[i+2]*.114)/225
   if(mat==='gingham'){
    // Crisp woven gingham check (2-tone weave in chosen store color + cream white)
    const gx=((x>>3)&1),gy=((y>>3)&1)
    const mix=gx&&gy?1.0:(gx||gy?.46:.05)
    const cr=250*(1-mix)+tr*mix,cg=248*(1-mix)+tg*mix,cb=246*(1-mix)+tb*mix
    const s=Math.min(1.08,Math.max(.34,lum))
    d[i]=Math.min(255,cr*s);d[i+1]=Math.min(255,cg*s);d[i+2]=Math.min(255,cb*s)
   }else if(mat==='organza'){
    // Sheer gossamer weave with delicate luminous edges and translucency
    const weave=((x+y)&1)?1.05:.95
    const s=Math.min(1.16,Math.max(.48,lum*weave))
    const edgeGlow=Math.max(0,lum-.85)*85
    const lr=tr*.72+255*.28,lg=tg*.72+255*.28,lb=tb*.72+255*.28
    d[i]=Math.min(255,lr*s+edgeGlow);d[i+1]=Math.min(255,lg*s+edgeGlow);d[i+2]=Math.min(255,lb*s+edgeGlow)
    d[i+3]=Math.round(a*(lum>.92?.84:.68))
   }else{
    // Satin: silky specular sheen on ribbon curves
    const s=Math.min(1.14,Math.max(.26,Math.pow(lum,.92)))
    const spec=Math.pow(Math.max(0,lum-.78)/.28,2.2)*96
    d[i]=Math.min(255,tr*s+spec);d[i+1]=Math.min(255,tg*s+spec);d[i+2]=Math.min(255,tb*s+spec)
   }
  }
 }
 c.putImageData(id,0,0)
 if(tintCache.size>48)tintCache.clear()
 tintCache.set(cacheKey,cv)
 return cv
}

const icons={
 undo:'M9 4 3 10l6 6M3 10h12a5 5 0 0 1 0 10h-3',
 redo:'m15 4 6 6-6 6m6-6H9a5 5 0 0 0 0 10h3',
 minus:'M5 12h14',plus:'M5 12h14M12 5v14',
 rotate:'M20 6v6h-6M20 12a8 8 0 1 0-2 6',
 up:'M4 11 12 5l8 6-8 6zM4 16l8 6 8-6',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'
}
const limits=(x,a,b)=>Math.min(b,Math.max(a,x))
const positions=[[360,245],[580,218],[775,265],[245,389],[841,418],[435,420],[654,435],[533,327],[345,510],[728,523],[540,502],[288,295]]

// Mapping each of the 7 real SunnyRose presets -> [paperType, paperColor, tieStyle, tieMat, tieColor]
const PRESET_STYLE=[
 [3,1,0,1,3], // 0 Bright Aster: Satin/Holo Krem Holo + Klasik Gingham Kuning
 [1,0,1,0,2], // 1 Blue Hydrangea: Kraft Natural + Ganda Satin Biru Muda
 [0,0,1,1,0], // 2 Artifisial F: Cellophane Blush Pink + Ganda Gingham Merah
 [1,0,1,0,2], // 3 Snack D: Kraft Natural + Ganda Satin Biru Muda
 [3,0,1,0,5], // 4 Snack C: Satin Marun + Ganda Satin Champagne
 [2,0,1,0,2], // 5 Artifisial G: List Emas Putih Emas + Ganda Satin Biru Muda
 [0,1,0,1,4], // 6 Snow Rose: Cellophane Putih Salju + Klasik Gingham Hijau Sage
]

export function createStudio({presets}){
 let state,previous=[],future=[],selected=-1,active=-1,gesture,loaded=false,notice
 const initial=i=>{
  const [paperType,paperColor,tieStyle,tieMat,tieColor]=PRESET_STYLE[i]||[0,0,1,0,1]
  const types=[
   [0,0,0,0,0,0,0,0],
   [1,1,1,2,2,4],
   [3,0,4,3,0,4,3],
   [6,6,6,6,6,6,6],
   [6,6,7,6,7,7,6],
   [4,4,4,4,5,4,5,4],
   [4,4,4,5,5,5,5]
  ][i]||[3,0,4,3,0,4,3]
  const customPos=i===1
   ? [[385,375],[715,370],[550,435],[495,380],[360,265],[605,215]]
   : positions
  return {paperType,paperColor,tieStyle,tieMat,tieColor,items:types.map((type,j)=>{
   const [x,y]=customPos[j]||positions[j]
   return {type,x,y,a:(x-550)*.068,k:i===1&&j<3?1.14:i===0?1.08:1}
  })}
 }
 const list=()=>state.items
 const picked=()=>list()[selected]
 const tell=text=>{clearTimeout(notice);$('status').textContent=text;notice=setTimeout(()=>$('status').textContent='',1800)}
 const clone=()=>structuredClone(state)
 function record(before){previous.push(before);if(previous.length>45)previous.shift();future=[]}
 function change(fn){record(clone());fn();sync()}
 function rewind(from,to){if(!from.length)return;to.push(clone());state=from.pop();selected=-1;sync()}
 function button(target,id,label,fn){
  const b=document.createElement('button');b.id=id;b.title=label;b.setAttribute('aria-label',label)
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>'
  b.onclick=fn;$(target).append(b)
 }
 button('history','undo','Urungkan',()=>rewind(previous,future))
 button('history','redo','Ulangi',()=>rewind(future,previous))
 const hint=document.createElement('span');$('tools').append(hint)
 const modify=fn=>()=>{if(picked())change(()=>fn(picked()))}
 button('tools','minus','Perkecil',modify(o=>{o.k=Math.max(.65,o.k-.12);fit(o)}))
 button('tools','plus','Perbesar',modify(o=>{o.k=Math.min(1.38,o.k+.12);fit(o)}))
 button('tools','rotate','Putar 15°',modify(o=>o.a=(o.a+15)%360))
 button('tools','up','Bawa ke depan',modify(o=>{list().splice(selected,1);list().push(o);selected=list().length-1}))
 button('tools','trash','Hapus objek',modify(()=>{list().splice(selected,1);selected=-1}))

 function paint(c,editing){
  if(!loaded)return
  c.clearRect(0,0,N,N)
  const backImg=getTintedPaper('back',state.paperType,state.paperColor)
  if(backImg)c.drawImage(backImg,0,0,N,N)
  for(const o of list()){
   c.save();c.strokeStyle=o.type>=6?'#b49268':'#45613f';c.lineWidth=7;c.lineCap='round'
   c.beginPath();c.moveTo(550,680);c.lineTo(o.x,o.y);c.stroke();c.restore()
  }
  for(const o of list()){
   const w=diam[o.type]*o.k
   c.save();c.translate(o.x,o.y);c.rotate(o.a*Math.PI/180)
   c.shadowColor='#3e11203d';c.shadowOffsetY=10;c.shadowBlur=14
   c.drawImage(imgs['piece'+o.type],-w/2,-w/2,w,w);c.restore()
  }
  const frontImg=getTintedPaper('front',state.paperType,state.paperColor)
  if(frontImg)c.drawImage(frontImg,0,0,N,N)
  if(list().some(o=>o.type<6)&&imgs.trim)c.drawImage(imgs.trim,0,0,N,N)
  const tieImg=getTintedRibbon(state.tieStyle,state.tieMat,state.tieColor)
  if(tieImg)c.drawImage(tieImg,0,0,N,N)
  if(editing&&picked()){
   const o=picked(),r=diam[o.type]*o.k*.51
   c.save();c.beginPath();c.arc(o.x,o.y,r,0,Math.PI*2);c.strokeStyle='#fff';c.lineWidth=7;c.stroke()
   c.strokeStyle='#ad1b49';c.lineWidth=4;c.setLineDash([13,8]);c.stroke();c.restore()
  }
 }
 function draw(){paint(ctx,true)}
 function details(){
  return names.map((s,i)=>[s,list().filter(o=>o.type===i).length]).filter(e=>e[1]).map(([s,n])=>n+' × '+s).join(', ')
 }
 function paperLabel(){
  const pt=PAPER_TYPES[state.paperType],pc=pt.colors[state.paperColor]||pt.colors[0]
  return `${pt.name} · ${pc.name}`
 }
 function tieLabel(){
  return `${TIE_STYLES[state.tieStyle].name} · ${TIE_MATS[state.tieMat].name} · ${TIE_COLORS[state.tieColor].name}`
 }
 function message(){
  const note=$('note').value
  $('length').textContent=note.length+'/160'
  const lines=[
   'Halo '+STORE.brandName+'! Boleh cek stok & harga rancangan custom ini?',
   'Inspirasi: '+presets[active][0],
   'Isi ('+list().length+'): '+details(),
   'Kertas: '+paperLabel(),
   'Pita: '+tieLabel(),
   note?'Ucapan: '+note:''
  ].filter(Boolean)
  $('wa').setAttribute('aria-disabled',!list().length)
  if(list().length)$('wa').href=STORE.whatsappUrl(lines.join('\n'))
  else $('wa').removeAttribute('href')
 }
 $('note').oninput=message

 // Build structured Kertas & Pita panel (separate Type -> Color, and Model + Bahan -> Color)
 const swHost=$('swatches')
 swHost.innerHTML=`
  <div class="sw-group">
   <div class="sw-head"><b>Kertas</b><span id="paperSummary"></span></div>
   <div id="paperTypes" class="sw-pills" role="group" aria-label="Jenis kertas"></div>
   <div class="sw-sublabel">Warna tersedia</div>
   <div id="paperColors" class="sw-colors" role="group" aria-label="Warna kertas"></div>
  </div>
  <div class="sw-group">
   <div class="sw-head"><b>Pita</b><span id="tieSummary"></span></div>
   <div id="tieStyles" class="sw-pills" role="group" aria-label="Model pita"></div>
   <div class="sw-sublabel">Bahan pita</div>
   <div id="tieMats" class="sw-pills" role="group" aria-label="Bahan pita"></div>
   <div class="sw-sublabel">Warna pita</div>
   <div id="tieColors" class="sw-colors" role="group" aria-label="Warna pita"></div>
  </div>`

 PAPER_TYPES.forEach((pt,i)=>{
  const b=document.createElement('button');b.type='button';b.textContent=pt.name
  b.onclick=()=>{
   if(state.paperType===i)return
   change(()=>{state.paperType=i;state.paperColor=Math.min(state.paperColor,PAPER_TYPES[i].colors.length-1)})
  }
  $('paperTypes').append(b)
 })
 TIE_STYLES.forEach((ts,i)=>{
  const b=document.createElement('button');b.type='button';b.textContent=ts.name
  b.onclick=()=>{if(state.tieStyle!==i)change(()=>state.tieStyle=i)}
  $('tieStyles').append(b)
 })
 TIE_MATS.forEach((tm,i)=>{
  const b=document.createElement('button');b.type='button';b.textContent=tm.name
  b.onclick=()=>{if(state.tieMat!==i)change(()=>state.tieMat=i)}
  $('tieMats').append(b)
 })
 TIE_COLORS.forEach((tc,i)=>{
  const b=document.createElement('button');b.type='button';b.className='dot';b.title=tc.name
  b.setAttribute('aria-label','Warna pita '+tc.name);b.style.setProperty('--c',tc.hex)
  b.onclick=()=>{if(state.tieColor!==i)change(()=>state.tieColor=i)}
  $('tieColors').append(b)
 })

 let lastRenderedPaperType=-1
 function renderPaperColorSwatches(){
  const host=$('paperColors'),pt=PAPER_TYPES[state.paperType]
  if(lastRenderedPaperType!==state.paperType){
   lastRenderedPaperType=state.paperType
   host.replaceChildren()
   pt.colors.forEach((pc,i)=>{
    const b=document.createElement('button');b.type='button';b.className='dot';b.title=pc.name
    b.setAttribute('aria-label','Warna kertas '+pc.name);b.style.setProperty('--c',pc.hex)
    b.onclick=()=>{if(state.paperColor!==i)change(()=>state.paperColor=i)}
    host.append(b)
   })
  }
  Array.from(host.children).forEach((b,i)=>b.setAttribute('aria-pressed',state.paperColor===i))
 }

 function sync(){
  const total=list().length,cur=picked()
  $('count').textContent=total+' / 12 isi'
  $('undo').disabled=!previous.length;$('redo').disabled=!future.length
  $('clear').disabled=!total;$('save').disabled=!total||!loaded
  hint.textContent=cur?names[cur.type]:total?'Ketuk isi untuk ubah':'Pilih isi buket'
  for(const id of Object.keys(icons).slice(2))$(id).hidden=!cur
  $('minus').disabled=cur?.k<=.65;$('plus').disabled=cur?.k>=1.38;$('up').disabled=selected===total-1

  $('paperSummary').textContent=paperLabel()
  $('tieSummary').textContent=tieLabel()
  Array.from($('paperTypes').children).forEach((b,i)=>b.setAttribute('aria-pressed',state.paperType===i))
  renderPaperColorSwatches()
  Array.from($('tieStyles').children).forEach((b,i)=>b.setAttribute('aria-pressed',state.tieStyle===i))
  Array.from($('tieMats').children).forEach((b,i)=>b.setAttribute('aria-pressed',state.tieMat===i))
  Array.from($('tieColors').children).forEach((b,i)=>b.setAttribute('aria-pressed',state.tieColor===i))

  draw();message()
 }

 function tab(i){
  document.querySelectorAll('.tabs button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  document.querySelectorAll('.page').forEach((p,j)=>p.hidden=i!==j)
  selected=-1;draw();if(state)sync()
 }
 document.querySelectorAll('.tabs button').forEach((b,i)=>b.onclick=()=>tab(i))
 function fit(o){
  const r=diam[o.type]*o.k*.5
  o.y=limits(o.y,r+10,536)
  const width=Math.min(525-r,246+o.y*.36)
  o.x=limits(o.x,550-width,550+width)
 }
 function add(type,where){
  if(list().length>=12){tell('Maksimal 12 isi.');return}
  const spot=positions.find(([x,y])=>list().every(o=>Math.hypot(o.x-x,o.y-y)>88))||positions[list().length]
  const [x,y]=where||spot
  const o={type,x,y,k:1,a:(x-550)*.07};fit(o)
  change(()=>{list().push(o);selected=list().length-1})
 }
 function point(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*N/r.width,(e.clientY-r.top)*N/r.height]}
 function find([x,y]){
  for(let j=list().length-1;j>=0;j--){
   const o=list()[j],a=-o.a*Math.PI/180,w=diam[o.type]*o.k,dx=x-o.x,dy=y-o.y
   const X=Math.floor(64*(.5+(dx*Math.cos(a)-dy*Math.sin(a))/w)),Y=Math.floor(64*(.5+(dx*Math.sin(a)+dy*Math.cos(a))/w))
   if(X>=0&&X<64&&Y>=0&&Y<64&&hit[o.type]?.[(Y*64+X)*4+3]>20)return j
  }
  return -1
 }
 function start(e,type){
  if(!loaded||!e.isPrimary||e.button!==0||gesture)return
  const [x,y]=point(e)
  if(type===undefined){selected=find([x,y]);sync();if(!picked())return}
  gesture={type,id:e.pointerId,startX:e.clientX,startY:e.clientY,dx:x-picked()?.x,dy:y-picked()?.y,before:clone(),node:e.currentTarget}
  gesture.node.setPointerCapture(e.pointerId)
 }
 canvas.onpointerdown=e=>start(e)
 canvas.onpointermove=e=>{canvas.style.cursor=gesture?'grabbing':find(point(e))>=0?'grab':'default'}
 function inside(e){const box=canvas.closest('.desk').getBoundingClientRect();return e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom}
 function move(e){
  const g=gesture;if(!g||e.pointerId!==g.id)return
  if(!g.moved&&Math.hypot(e.clientX-g.startX,e.clientY-g.startY)<5)return
  g.moved=true
  const [x,y]=point(e)
  if(g.type!==undefined){
   if(!g.img){
    g.img=document.createElement('img');g.img.id='floatPiece';g.img.src=assets['piece'+g.type];g.img.style.width=Math.max(52,diam[g.type]*canvas.clientWidth/N)+'px'
    document.body.append(g.img);g.node.classList.add('active')
   }
   g.img.style.left=e.clientX+'px';g.img.style.top=e.clientY+'px'
   $('board').classList.toggle('over',inside(e))
  }else{const o=picked();o.x=x-g.dx;o.y=y-g.dy;fit(o);draw()}
 }
 function finish(e,cancel=false){
  const g=gesture;if(!g||e&&e.pointerId!==g.id)return
  gesture=null;g.img?.remove();g.node.classList.remove('active');$('board').classList.remove('over')
  if(g.node.hasPointerCapture(g.id))g.node.releasePointerCapture(g.id)
  if(cancel){state=g.before;sync();return}
  if(g.type!==undefined){
   const [x,y]=point(e)
   if(!g.moved)add(g.type)
   else if(inside(e))add(g.type,[x,y])
   else tell('Lepas di area buket.')
  }else if(g.moved){record(g.before);sync()}
 }
 window.addEventListener('pointermove',move)
 window.addEventListener('pointerup',e=>finish(e))
 window.addEventListener('pointercancel',e=>finish(e,true))
 window.addEventListener('blur',()=>finish(null,true))
 names.forEach((s,i)=>{
  const b=document.createElement('button');b.innerHTML='<img draggable="false" src="'+assets['piece'+i]+'" alt=""><span>'+s+'</span><b aria-hidden="true">+</b>'
  b.setAttribute('aria-label','Tambah '+s);b.onpointerdown=e=>start(e,i)
  b.onclick=e=>{if(e.detail===0)add(i)}
  b.setAttribute('data-lenis-prevent-touch','');$('pieces').append(b)
 })
 canvas.setAttribute('data-lenis-prevent-touch','')
 canvas.onkeydown=e=>{
  if(gesture)return
  if(e.key==='Enter'&&list().length){selected=(selected+1)%list().length;sync()}
  if(!picked())return
  if(['Backspace','Delete'].includes(e.key)){e.preventDefault();$('trash').click()}
  const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key]
  if(dir){e.preventDefault();change(()=>{picked().x+=dir[0]*12;picked().y+=dir[1]*12;fit(picked())})}
 }
 $('clear').onclick=()=>change(()=>{state.items=[];selected=-1})
 $('reset').onclick=()=>change(()=>{state=initial(active);selected=-1})
 $('save').onclick=()=>{
  const cv=document.createElement('canvas');cv.width=N;cv.height=1610
  const c=cv.getContext('2d');c.fillStyle='#fff4ee';c.fillRect(0,0,N,cv.height);c.textAlign='center';c.fillStyle='#53172c'
  c.font='56px F';c.fillText(STORE.brandName,550,95)
  const art=document.createElement('canvas');art.width=art.height=N;paint(art.getContext('2d'),false);c.drawImage(art,55,97,990,990)
  c.font='28px D';c.fillText('Kertas: '+paperLabel()+'   •   Pita: '+tieLabel(),550,1115)
  function lines(text,y,step){
   let line=''
   for(const ch of text){if(ch==='\n'||c.measureText(line+ch).width>955){c.fillText(line,550,y);y+=step;line=''}if(ch!=='\n')line+=ch}
   c.fillText(line,550,y)
  }
  c.font='25px D';lines(details(),1170,35)
  c.font='italic 34px F';lines($('note').value.replace(/\s+/g,' '),1310,44)
  const a=document.createElement('a');a.download=STORE.shortName+'-rancanganku.png';a.href=cv.toDataURL();a.click()
  tell('PNG tersimpan. Lampirkan saat chat admin.')
 }
 ready.then(()=>{loaded=true;sync()})
 return i=>{
  if(active>=0)drafts.set(active,{state,previous,future})
  active=i;const d=drafts.get(i);state=d?.state||initial(i);previous=d?.previous||[];future=d?.future||[]
  selected=-1;tab(0)
 }
}
