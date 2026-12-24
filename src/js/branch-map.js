// Web Mercator at zoom 15. CSS perspective leaves WebGL free for the flowers.
function project({lng,lat}){
  const size=256*2**15
  return [size*(lng+180)/360,size*(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2]
}
const ease=t=>t*t*(3-2*t)
const key='jasmine.branch'

export function initBranchMap(store,sync){
  try{store.branchIndex=localStorage.getItem(key)==='1'?1:0}catch{}
  const dialog=document.createElement('dialog')
  dialog.id='branch-map'
  dialog.setAttribute('aria-label','Pilih cabang '+store.brandName)
  dialog.setAttribute('data-lenis-prevent','')
  dialog.innerHTML=`
    <div class="ground" aria-hidden="true"></div>
    <div class="map-top">${store.brandName}<button class="view-toggle"></button>
      <button aria-label="Tutup peta" autofocus>×</button></div>
    <div class="map-sheet">
      <div><small role="status"></small>
      <h2></h2><p></p></div>
      <div class="map-tabs" role="group" aria-label="Cabang">
      ${store.branches.map(b=>'<button>'+b.name+'</button>').join('')}</div>
      <a target="_blank" rel="noopener">Google Maps ↗</a>
    </div>
    <a class="map-credit" href="https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9" target="_blank" rel="noopener">Esri World Imagery · Maxar, Earthstar Geographics &amp; GIS Community</a>`
  document.body.append(dialog)
  const find=q=>dialog.querySelector(q)
  const tabs=[...dialog.querySelectorAll('.map-tabs button')]
  const ground=find('.ground')
  const [a,b]=store.branches.map(project)
  const middle=a.map((v,i)=>(v+b[i])/2)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let frame, camera=store.branchIndex, loaded=0, failed=0
  const toggle=find('.view-toggle')
  let street=true
  const views=store.branches.map(branch=>{
    const view=document.createElement('iframe')
    view.title='Street View '+branch.name
    view.className='street-frame'
    view.referrerPolicy='strict-origin-when-cross-origin'
    view.allowFullscreen=true
    view.setAttribute('aria-hidden','true')
    dialog.insertBefore(view,find('.map-sheet'))
    return view
  })
  function showView(){
    views.forEach((view,i)=>{
      const visible=street&&!frame&&i===store.branchIndex
      view.inert=!visible
      view.setAttribute('aria-hidden',String(!visible))
    })
    toggle.textContent=street?'Satelit':'Street View'
    toggle.disabled=!!frame
    status()
  }
  toggle.onclick=()=>{street=!street;showView()}
  function status(){
    if(street&&!frame){
      find('small').textContent='Street View · Geser untuk melihat'
      return
    }
    find('small').textContent=failed?'Citra satelit tidak lengkap':
      !loaded?'Memuat satelit…':frame?'Menuju '+store.address.name:'Cabang terpilih'
  }
  function loadTiles(){
    if(ground.childElementCount && !failed)return
    ground.replaceChildren()
    failed=loaded=0
    function addTile(col,row,factor){
      const tile=new Image()
      tile.alt=''
      tile.style.left=col*256/factor-middle[0]+'px'
      tile.style.top=row*256/factor-middle[1]+'px'
      tile.style.width=tile.style.height=257/factor+'px'
      tile.onload=()=>{if(tile.isConnected){loaded++;status()}}
      tile.onerror=()=>{
        tile.hidden=true
        if(tile.isConnected&&factor===1){failed++;status()}
      }
      ground.append(tile)
      const zoom=15+Math.log2(factor)
      tile.src='https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/'+zoom+'/'+row+'/'+col
    }
    const origin=middle.map(v=>Math.floor(v/256))
    // Load from the centre outwards.
    for(let r=0;r<=3;r++)for(let x=-r;x<=r;x++)for(let y=-r;y<=r;y++){
      if(Math.max(Math.abs(x),Math.abs(y))!==r)continue
      const col=origin[0]+x,row=origin[1]+y
      addTile(col,row,1)
    }
    // Sharpen the landing zones with zoom 17 imagery over the continuous base.
    for(const point of [a,b]){
      const [cx,cy]=point.map(v=>Math.round(v/64))
      for(let x=-2;x<2;x++)for(let y=-2;y<2;y++)addTile(cx+x,cy+y,4)
    }
  }
  function draw(position,lift=0){
    camera=position
    const [x,y]=a.map((v,i)=>(b[i]-v)*(.5-position))
    const size=Math.max(dialog.clientWidth,dialog.clientHeight)
    const scale=size/1024*(2.8-1.72*lift)
    ground.style.transform=`perspective(${size*1.65}px) rotateX(${32-26*lift}deg) rotateZ(${20*position-10}deg) scale(${scale}) translate(${x}px,${y}px)`
  }
  function settle(){
    cancelAnimationFrame(frame)
    frame=0
    draw(store.branchIndex)
    showView()
  }
  function select(i){
    if(!views[i].hasAttribute('src'))views[i].src=store.branches[i].streetView
    const from=camera
    street=true
    store.branchIndex=i
    try{localStorage.setItem(key,String(i))}catch{}
    sync()
    document.querySelectorAll('a[href^="https://wa.me/"]').forEach(a=>{
      const text=new URL(a.href).searchParams.get('text')||''
      a.href=store.whatsappUrl(text.replace(/\nCabang pilihan: .*$/,''))
    })
    tabs.forEach((tab,n)=>tab.setAttribute('aria-pressed',String(i===n)))
    find('h2').textContent=store.address.name
    find('p').textContent=store.address.street+' · '+store.address.area
    find('.map-sheet a').href=store.mapsUrl
    if(reduced.matches||from===i)return settle()
    cancelAnimationFrame(frame)
    const start=performance.now()
    function fly(now){
      const t=Math.min(1,(now-start)/2650)
      if(t>=1)return settle()
      const travel=ease(Math.max(0,Math.min(1,(t-.18)/.64)))
      draw(from+(i-from)*travel,ease(Math.min(1,t/.4,(1-t)/.4)))
      frame=requestAnimationFrame(fly)
    }
    frame=requestAnimationFrame(fly)
    showView()
  }
  tabs.forEach((tab,i)=>tab.onclick=()=>select(i))
  find('.map-top button[aria-label]').onclick=()=>dialog.close()
  dialog.onclose=()=>{
    cancelAnimationFrame(frame)
    frame=0
    camera=store.branchIndex
    views.forEach(view=>view.removeAttribute('src'))
  }
  window.addEventListener('resize',()=>{if(dialog.open)settle()})
  reduced.addEventListener('change',()=>{if(dialog.open)settle()})
  document.addEventListener('click',e=>{
    if(!e.target.closest('.branch-open,#toko-maps'))return
    e.preventDefault()
    dialog.showModal()
    select(store.branchIndex)
    loadTiles()
  })
}
