import assets from './pieces.js'
const $=id=>document.getElementById(id)
const canvas=$('art'),ctx=canvas.getContext('2d'),N=canvas.width
const names=['Aster Pink','Hortensia','Gerbera','Mawar Merah','Mawar Putih','Pompon','Snack Biru','Snack Mix']
const diam=[214,274,224,214,222,208,236,236]
const imgs={},hit=[],drafts=new Map()
const ready=Promise.all(Object.entries(assets).map(async([key,src])=>{
 const im=new Image();imgs[key]=im;im.src=src;await im.decode()
 if(key.startsWith('piece')){
 const tile=document.createElement('canvas');tile.width=tile.height=64
 const c=tile.getContext('2d');c.drawImage(im,0,0,64,64)
 hit[Number(key.slice(5))]=c.getImageData(0,0,64,64).data
 }
}))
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
export function createStudio({presets,papers,ties,colors,ribbons}){
 let state,previous=[],future=[],selected=-1,active=-1,gesture,loaded=false,notice
 const initial=i=>{
 const [name,kind,paper,tie]=presets[i]
 const types=[
  [0,0,0,0,0,0,0,0],
  [1,1,1,2,2,4],
  [3,0,4,3,0,4,3],
  [6,6,6,6,6,6,6],
  [6,6,7,6,7,7,6],
  [4,4,4,4,5,4,5,4],
  [4,4,4,5,5,5,5]
 ][i]
 const customPos=i===1
  ? [[385,375],[715,370],[550,435],[495,380],[360,265],[605,215]]
  : positions
 return {paper,tie,items:types.map((type,j)=>{
 const [x,y]=customPos[j]||positions[j]
 return {type,x,y,a:(x-550)*.068,k:i===1&&j<3?1.14:i===0?1.08:1}
 })}
 }
 const list=()=>state.items
 const picked=()=>list()[selected]
 const tell=text=>{clearTimeout(notice);$('status').textContent=text;notice=setTimeout(()=>$('status').textContent='',1800)}
 const clone=()=>structuredClone(state)
 function record(before){
 previous.push(before);if(previous.length>45)previous.shift();future=[]
 }
 function change(fn){record(clone());fn();sync()}
 function rewind(from,to){
 if(!from.length)return
 to.push(clone());state=from.pop();selected=-1;sync()
 }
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
 const layer=name=>c.drawImage(imgs[name],0,0,N,N)
 layer('back'+state.paper)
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
 layer('front'+state.paper)
 if(list().some(o=>o.type<6))layer('trim')
 layer('tie'+state.tie)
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
 function message(){
 const note=$('note').value
 $('length').textContent=note.length+'/160'
 const lines=['Halo SunnyRose Florist! Boleh cek harga dan ketersediaan rancangan custom ini?','Inspirasi: '+presets[active][0],'Isi utama ('+list().length+'): '+details(),'Kertas: '+papers[state.paper],'Pita: '+ties[state.tie],note?'Ucapan: '+note:'']
 $('wa').setAttribute('aria-disabled',!list().length)
 if(list().length)$('wa').href='https://wa.me/6282313344190?text='+encodeURIComponent(lines.join('\n'))
 else $('wa').removeAttribute('href')
 }
 $('note').oninput=message
 function sync(){
 const total=list().length,cur=picked()
 $('count').textContent=total+' / 12 isi'
 $('undo').disabled=!previous.length;$('redo').disabled=!future.length
 $('clear').disabled=!total;$('save').disabled=!total||!loaded
 hint.textContent=cur?names[cur.type]:total?'Pilih objek untuk mengedit':'Tambahkan isi pertamamu'
 for(const id of Object.keys(icons).slice(2))$(id).hidden=!cur
 $('minus').disabled=cur?.k<=.65;$('plus').disabled=cur?.k>=1.38;$('up').disabled=selected===total-1
 for(const key of ['paper','tie']){
 const names=key==='paper'?papers:ties
 $(key+'Name').textContent=names[state[key]]
 Array.from($(key+'Colors').children).forEach((b,i)=>b.setAttribute('aria-pressed',state[key]===i))
 }
 draw();message()
 }
 for(const [key,label,labels,palette] of [['paper','Kertas',papers,colors],['tie','Pita',ties,ribbons]]){
 const row=document.createElement('div');row.className='row';row.innerHTML=label+' · <span id="'+key+'Name"></span><div id="'+key+'Colors" class="choices"></div>'
 $('swatches').append(row)
 labels.forEach((s,i)=>{
 const b=document.createElement('button');b.className='dot';b.title=s;b.setAttribute('aria-label',label+' '+s);b.style.setProperty('--c',palette[i])
 b.onclick=()=>{if(state[key]!==i)change(()=>state[key]=i)}
 $(key+'Colors').append(b)
 })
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
 if(list().length>=12){tell('Maksimal 12 isi. Hapus satu dulu.');return}
 const spot=positions.find(([x,y])=>list().every(o=>Math.hypot(o.x-x,o.y-y)>88))||positions[list().length]
 const [x,y]=where||spot
 const o={type,x,y,k:1,a:(x-550)*.07};fit(o)
 change(()=>{list().push(o);selected=list().length-1})
 }
 function point(e){
 const r=canvas.getBoundingClientRect()
 return [(e.clientX-r.left)*N/r.width,(e.clientY-r.top)*N/r.height]
 }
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
 if(type===undefined){
 selected=find([x,y]);sync()
 if(!picked())return
 }
 gesture={type,id:e.pointerId,startX:e.clientX,startY:e.clientY,dx:x-picked()?.x,dy:y-picked()?.y,before:clone(),node:e.currentTarget}
 gesture.node.setPointerCapture(e.pointerId)
 }
 canvas.onpointerdown=e=>start(e)
 canvas.onpointermove=e=>{canvas.style.cursor=gesture?'grabbing':find(point(e))>=0?'grab':'default'}
 function inside(e){
 const box=canvas.closest('.desk').getBoundingClientRect()
 return e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom
 }
 function move(e){
 const g=gesture
 if(!g||e.pointerId!==g.id)return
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
 }else{
 const o=picked();o.x=x-g.dx;o.y=y-g.dy;fit(o);draw()
 }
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
 else tell('Lepas di area buket untuk menambahkan.')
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
 c.font='56px F';c.fillText('SunnyRose Florist',550,95)
 const art=document.createElement('canvas');art.width=art.height=N;paint(art.getContext('2d'),false);c.drawImage(art,55,97,990,990)
 c.font='30px D';c.fillText('Kertas '+papers[state.paper]+'   •   Pita '+ties[state.tie],550,1115)
 function lines(text,y,step){
 let line=''
 for(const ch of text){if(ch==='\n'||c.measureText(line+ch).width>955){c.fillText(line,550,y);y+=step;line=''}if(ch!=='\n')line+=ch}
 c.fillText(line,550,y)
 }
 c.font='25px D';lines(details(),1170,35)
 c.font='italic 34px F';lines($('note').value.replace(/\s+/g,' '),1310,44)
 const a=document.createElement('a');a.download='SunnyRose-rancanganku.png';a.href=cv.toDataURL();a.click()
 tell('Lampirkan PNG saat mengirim pesan ke toko.')
 }
 ready.then(()=>{loaded=true;sync()})
 return i=>{
 if(active>=0)drafts.set(active,{state,previous,future})
 active=i;const d=drafts.get(i);state=d?.state||initial(i);previous=d?.previous||[];future=d?.future||[]
 selected=-1;tab(0)
 }
}

