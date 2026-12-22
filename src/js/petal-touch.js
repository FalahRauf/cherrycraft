import * as T from 'three'
import {flower} from './wind-shape.js'
import light from './wind-light.js'
import {createButterflyRig} from './flight.js'

// One repeatable surface for all petals. The long grain follows the growth axis.
function cuticle(){
 const side=128, pixels=new Uint8Array(side*side*4)
 let seed=973
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const fibers=Array.from({length:side},random)
 for(let i=0;i<side*side;i++){
  const x=i%side,y=Math.floor(i/side),o=i*4
  pixels[o]=255*random()
  pixels[o+1]=255*fibers[(x+Math.round(1.6*Math.sin(y*.049087+x*.24))+side)%side]
  pixels[o+2]=255*random()
  pixels[o+3]=85
 }
 // Small beads of dew catch warm highlights on the sunlit folds.
 for(let i=0;i<39;i++){
  const a=4+random()*120,b=4+random()*120,r=.65+random()**4*2.65
  for(let y=Math.floor(b-r);y<=b+r;y++)for(let x=Math.floor(a-r);x<=a+r;x++){
   const u=(x-a)/r,v=(y-b)/r,d=u*u+v*v
   if(d>1)continue
   const glint=Math.exp(-13*((u+.36)**2+(v-.41)**2))
   pixels[4*(y*side+x)+3]=Math.min(255,85+195*glint-55*d+48*Math.max(0,u-v))
  }
 }
 const map=new T.DataTexture(pixels,side,side)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter
 map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}

export function petalTouch(cover,reduced){
 const dawn=cover.querySelector('.dawn')
 const oldWings=document.getElementById('wings')
 if(oldWings)oldWings.style.display='none'
 if(!dawn || navigator.connection?.saveData)return
 let renderer,canvas,contextLost=false
 const scene=new T.Scene()
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,20)
 camera.position.z=5
 const positions=[],attrs=[],indices=[],ao=atob(light),anchors=[]
 flower().forEach(({p,f,U,V,type},id)=>{
  const start=positions.length/3
  anchors[id]=start+Math.round(.9*V)*(U+1)+Math.round(U*(id===32?.27:.4))
  p.forEach(([x,y,z],k)=>{
   positions.push(x,y,z)
   attrs.push(k%(U+1)/U,Math.floor(k/(U+1))/V,id,ao.charCodeAt(start+k))
  })
  for(const face of f)for(const a of face)indices.push(start+a)
 })
 const geo=new T.BufferGeometry()
 geo.setIndex(indices)
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('info',new T.Float32BufferAttribute(attrs,4))
 geo.computeVertexNormals()
 const time={value:0},gust={value:new T.Vector2()},at={value:new T.Vector2()}
 const mat=new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{time,gust,at,surface:{value:cuticle()}},
  vertexShader:`
   uniform float time;
   uniform vec2 gust,at;
   attribute vec4 info;
   varying vec4 extra;
   varying float key;
   varying vec3 N,P;
   void main(){
    extra=info;
    extra.w=floor(info.w/16.)/15.;
    key=mod(info.w,16.)/15.;
    float s=info.x,t=info.y,id=info.z;
    vec3 p=position;
    float freeEdge=pow(t,2.5);
    float randomPhase=id*1.71;
    float wave=time*2.35-3.25*p.x+1.2*p.y+.38*sin(randomPhase)+.27*sin(time*.93+randomPhase);
    float breeze=.52*sin(wave)+.27*sin(wave*1.69)+.21*cos(wave*2.27+s*3.);
    float lever=mix(.19,1.,id/39.);
    float nearTouch=exp(-1.7*dot(p.xy-at,p.xy-at));
    float force=length(gust);
    float drift=.041*breeze+(.025+.051*nearTouch)*force*sin(wave);
    float flex=freeEdge*lever;
    vec2 flow=vec2(drift,.4*drift)+gust*(.027+nearTouch*.081);
    if(id>44.5)flex=0.;
    else if(id>38.5){
      float roll=sin(time*1.79+randomPhase)+.46*sin(wave)+gust.x;
      p.z+=.115*roll*(s-.5)*t;
      flow.x+=.037*roll;
      if(id<39.5)flex=0.;
    }
    p.xy+=flow*flex;
    p.z+=flex*(.046*breeze+.071*force*nearTouch*sin(wave+1.4));
    vec3 norm=normal;
    norm.xy-=flex*(.09*breeze+.11*force)*normal.z;
    N=normalMatrix*norm;
    P=p;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }
  `,
  fragmentShader:`
   uniform sampler2D surface;
   varying float key;
   varying vec4 extra;
   varying vec3 N,P;
   void main(){
    vec3 n=normalize(N);
    if(n.z<0.) n=-n;
    float s=extra.x,t=extra.y,id=extra.z,ao=extra.w;
    vec3 sun=normalize(vec3(-.82,.66,.24));
    vec2 uv=vec2(s+.037*t*sin(s*12.+id),t);
    vec3 noise=texture2D(surface,uv*vec2(2.65,1.1)+id*.217).rgb-.5;
    float fleck=texture2D(surface,uv*.32+id*.37).r-.5;
    n=normalize(n+vec3(noise.r+noise.g*.6,noise.b,0.)*.155);
    float cosine=dot(sun,n);
    float shine=max(0.,cosine);
    float rim=1.-abs(n.z);
    float spec=pow(max(0.,dot(n,normalize(sun+vec3(0.,0.,1.)))),22.);
    vec3 color;
    if(id>44.5)color=vec3(.285,.028,.024)*(.6+.58*ao);
    else if(id<38.5){
     float q=id/38.;
     float edge=smoothstep(.93,1.,t);
     float thin=smoothstep(.43,1.,t);
     float blush=clamp(.93*q+.065*sin(2.7*id)+.055*fleck,0.,1.);
     vec3 dye=mix(vec3(.71,.036,.053),vec3(1.,.407,.309),blush*blush);
     dye.g+=.039*thin+.076*edge;
     dye.b+=.022*thin+.048*edge;
     float through=max(-cosine,0.)*thin;
     vec3 bounce=vec3(.24,.084,.075)+ao*vec3(.54,.5,.47);
     vec3 direct=vec3(1.15,1.02,.84)*key*(.27+.87*shine+.44*through);
     color=dye*(bounce+direct)*(.69+.31*thin);
     color+=vec3(1.,.46,.27)*(.095*through+.035*rim)*ao;
     color+=vec3(1.,.87,.7)*(key*(.29*spec+.073*rim*rim)+.063*edge*ao);
     color*=1.+.147*noise.r+.076*noise.g+.081*fleck;
     float bead=texture2D(surface,vec2(s*1.85,t*.8)+id*.413).a-.33333;
     color+=vec3(1.,.84,.73)*bead*(.6*key+.23*ao)*thin;
    }else{
     float ribs=pow(max(0.,cos(84.*t-19.*abs(s-.5)+.42*fleck)),15.);
     float vein=exp(-abs(s-.5)*150.)+.38*ribs;
     color=vec3(.078,.107,.018)*(.18+.48*ao+key*(.4+shine))*(1.+.58*fleck+.34*noise.r);
     color+=vec3(.13,.11,.025)*vein*(.22+key)+vec3(.19,.18,.12)*key*spec;
     if(!gl_FrontFacing)color*=1.13;
    }
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }
  `
 })
 const rose=new T.Mesh(geo,mat)
 scene.add(rose)
 const butterfly=createButterflyRig(cover,reduced)
 scene.add(butterfly.root)
 const phone=matchMedia('(max-width:760px) and (orientation:portrait)')
 const anchor=new T.Vector3(),perch=new T.Vector3()
 const style=document.createElement('style')
 style.textContent=`
 .cover[data-scene="0"] .dawn.wind{background:#fff1df}
 .cover[data-scene="0"] .dawn.wind:before{content:'';position:absolute;inset:-5%;background:url(assets/morning.webp) 40% center/cover;filter:blur(30px);opacity:.44}
 @media(max-width:760px) and (orientation:portrait){.cover[data-scene="0"] .dawn.wind:before{background-image:url(assets/morning-small.webp);background-position:70% center}}
 .cover:not([data-scene="0"]) .wind canvas{display:none}`
 document.head.append(style)
 let size=200,cx=0,cy=0,viewW=1,viewH=1,isPortrait=false,phoneRatio=1.5,slowFrames=0,retryTimer=0
 function mountRenderer(){
  if(renderer&&!contextLost)return true
  if(canvas){canvas.remove();canvas=null}
  if(renderer){try{renderer.dispose()}catch{} renderer=null}
  try{
   renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'default'})
  }catch{
   dawn.classList.remove('wind')
   return false
  }
  contextLost=false
  canvas=renderer.domElement
  canvas.setAttribute('aria-hidden','true')
  canvas.style.cssText='position:absolute;pointer-events:none;left:0;top:0;width:100%;height:100%'
  canvas.addEventListener('webglcontextlost',e=>{
   e.preventDefault()
   contextLost=true
   if(frame){cancelAnimationFrame(frame);frame=0}
   canvas.style.display='none'
   dawn.classList.remove('wind')
   clearTimeout(retryTimer)
   retryTimer=setTimeout(()=>{if(contextLost&&visible&&!document.hidden){if(mountRenderer()){fit();wake()}}},2600)
  },false)
  canvas.addEventListener('webglcontextrestored',()=>{
   clearTimeout(retryTimer)
   contextLost=false
   canvas.style.display=''
   fit();wake()
  },false)
  dawn.append(canvas)
  return true
 }
 function fit(){
  const w=dawn.clientWidth,h=dawn.clientHeight
  if(!w||!h||!renderer||!canvas)return
  viewW=w;viewH=h;isPortrait=h>w
  size=isPortrait?Math.min(w*.409,h*(h<660?.198:.224)):Math.min(w*.195,h*.334)
  cx=w*(isPortrait?.553:.529);cy=h*(isPortrait?.507:.524)
  anchor.fromBufferAttribute(geo.attributes.position,anchors[phone.matches?32:30])
  camera.left=-cx/size
  camera.right=(w-cx)/size
  camera.top=cy/size
  camera.bottom=(cy-h)/size
  camera.updateProjectionMatrix()
  canvas.style.cssText='position:absolute;pointer-events:none;left:0;top:0;width:'+w+'px;height:'+h+'px'
  renderer.setPixelRatio(Math.min(devicePixelRatio,phone.matches?phoneRatio:1.25,Math.sqrt(1250000/(w*h))))
  renderer.setSize(w,h,false)
 }
 let frame=0,prev=0,visible=true,clock=0,lastMove=0,rectCache=null,rectAt=0
 const velocity=new T.Vector2(),wind=new T.Vector2(),target=new T.Vector2(),point=new T.Vector2()
 function tick(now){
  frame=0
  if(!visible||document.hidden||contextLost||!renderer||cover.dataset.scene!=='0')return
  if(!reduced.matches)frame=requestAnimationFrame(tick)
  const elapsed=prev?now-prev:16
  if(phone.matches && phoneRatio>1 && !reduced.matches && prev && elapsed<1000){
   slowFrames=Math.max(0,slowFrames+Math.min(elapsed-48,110))
   if(slowFrames>=480){phoneRatio=1;fit()}
  }
  const dt=Math.min(.05,elapsed/1000);prev=now
  if(now-lastMove>85)target.set(0,0)
  velocity.addScaledVector(target,dt*65).addScaledVector(wind,-dt*65).multiplyScalar(Math.exp(-10*dt))
  wind.addScaledVector(velocity,dt)
  if(reduced.matches){clock=0;wind.set(0,0)}else clock+=dt
  at.value.lerp(point,1-Math.exp(-7*dt))
  gust.value.copy(wind)
  time.value=clock
  const sway=Math.sin(clock*1.44)*.047+.023*Math.sin(clock*2.17)+wind.x*.12
  rose.rotation.set(-.52+.03*Math.cos(clock*1.28)-.1*wind.y,-.35+sway*.85,-.35-sway*.62)
  rose.position.set(sway-.04,-.04+.022*Math.sin(clock*1.66)+wind.y*.085,0)
  rose.updateMatrixWorld()
  perch.copy(anchor).applyMatrix4(rose.matrixWorld)
  if(!rectCache||now-rectAt>400){rectCache=dawn.getBoundingClientRect();rectAt=now}
  butterfly.update(now,dt,perch,{w:viewW,h:viewH,cx,cy,size,portrait:isPortrait,rect:rectCache})
  try{renderer.render(scene,camera)}catch{return}
  dawn.classList.add('wind')
 }
 function wake(){
  if(!visible||document.hidden||cover.dataset.scene!=='0')return
  if(!renderer||contextLost){if(!mountRenderer())return;fit()}
  if(!frame){prev=0;frame=requestAnimationFrame(tick)}
 }
 function brush(e){
  if(!visible||reduced.matches||cover.dataset.scene!=='0')return
  const rect=dawn.getBoundingClientRect()
  const x=(e.clientX-rect.left-cx)/size,y=(cy-e.clientY+rect.top)/size
  if(x*x+y*y>1.68)return
  const now=performance.now(),delta=now-lastMove
  if(delta<115&&delta>0)target.set((x-point.x)*480/delta,(y-point.y)*480/delta).clampLength(0,1)
  else target.set(.48,.15)
  point.set(x,y);lastMove=now
 }
 for(const e of ['pointermove','pointerdown'])cover.addEventListener(e,brush,{passive:true})
 const resize=new ResizeObserver(()=>{rectCache=null;fit();wake()})
 resize.observe(dawn)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()}).observe(cover)
 new MutationObserver(wake).observe(cover,{attributes:true,attributeFilter:['data-scene']})
 reduced.addEventListener('change',wake)
 document.addEventListener('visibilitychange',wake)
 addEventListener('focus',()=>{if((!renderer||contextLost)&&visible)wake()})
 if(mountRenderer()){fit();wake()}
 else{retryTimer=setTimeout(()=>{if(visible)wake()},2000)}
}
