import * as T from 'three'
import {flower} from './wind-shape.js'
import light from './wind-light.js'

export function petalTouch(cover,reduced){
 const dawn=cover.querySelector('.dawn')
 if(!dawn || navigator.connection?.saveData)return
 let renderer
 try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}catch{return}
 const canvas=renderer.domElement, scene=new T.Scene()
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,20)
 camera.position.z=5
 const positions=[],attrs=[],indices=[],ao=atob(light)
 flower().forEach(({p,f,U,V,type},id)=>{
  const start=positions.length/3
  p.forEach(([x,y,z],k)=>{
   positions.push(x,y,z)
   attrs.push(k%(U+1)/U,Math.floor(k/(U+1))/V,id,ao.charCodeAt(start+k)/255)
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
  side:T.DoubleSide,uniforms:{time,gust,at},
  vertexShader:`
   uniform float time;
   uniform vec2 gust,at;
   attribute vec4 info;
   varying vec4 extra;
   varying vec3 N,P;
   void main(){
    extra=info;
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
    if(id>38.5){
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
   varying vec4 extra;
   varying vec3 N,P;
   float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   void main(){
    vec3 n=normalize(N);
    if(n.z<0.) n=-n;
    float s=extra.x,t=extra.y,id=extra.z,ao=extra.w;
    vec3 sun=normalize(vec3(-.74,.87,.38));
    float shine=max(0.,dot(sun,n));
    float rim=pow(1.-abs(n.z),3.);
    float grain=hash(floor(P.xy*1350.));
    vec3 color;
    if(id<38.5){
     float q=id/38.;
     float edge=smoothstep(.945,1.,t);
     float thin=smoothstep(.65,1.,t);
     float veins=sin(s*153.+3.*sin(s*31.+id)+t*4.+sin(t*12.+s*12.))*.5+.5;
     float filaments=sin(s*383.+t*8.+sin(s*68.)*2.);
     float glow=pow(ao,.78)*(.50+.32*shine+.16*max(0.,-P.x)+.07*thin);
     float scatter=.16*rim+.115*edge+thin*.044*veins;
     vec3 heart=vec3(.42,.056,.055);
     vec3 coral=mix(vec3(.95,.254,.251),vec3(1.,.605,.472),q*.8+.1*sin(id*2.9));
     color=mix(heart,coral,clamp(.055+.28*t+.74*glow+.11*q,0.,1.));
     color+=vec3(.29,.435,.401)*(glow-.30+scatter);
     color+=vec3(.09,.12,.128)*smoothstep(.61,1.2,glow+q*.12+edge*.11);
     color+=.009*filaments*thin+.052*(grain-.5);
    }else{
     float ribs=pow(max(0.,cos(120.*t-19.*abs(s-.5))),9.);
     color=mix(vec3(.067,.105,.037),vec3(.51,.555,.205),.07+ao*.42+shine*.38+.085*ribs+.19*exp(-abs(s-.5)*92.));
     if(!gl_FrontFacing)color=mix(color,vec3(.55,.54,.36),.13);
     color+=.045*(grain-.5);
    }
    gl_FragColor=vec4(color,1.);
   }
  `
 })
 const rose=new T.Mesh(geo,mat)
 scene.add(rose)
 const phone=matchMedia('(max-width:760px) and (orientation:portrait)')
 const anchor=new T.Vector3(),perch=new T.Vector3()
 const wings=document.getElementById('wings')
 canvas.setAttribute('aria-hidden','true')
 canvas.style.cssText='position:absolute;pointer-events:none;left:0;top:0;width:100%;height:100%'
 dawn.append(canvas)
 const style=document.createElement('style')
 style.textContent=`
 .cover[data-scene="0"] .dawn.wind{background:#fff1df}
 .cover[data-scene="0"] .dawn.wind:before{content:'';position:absolute;inset:-5%;background:url(assets/morning.webp) 40% center/cover;filter:blur(30px);opacity:.44}
 @media(max-width:760px) and (orientation:portrait){.cover[data-scene="0"] .dawn.wind:before{background-image:url(assets/morning-small.webp);background-position:70% center}}
 .cover:not([data-scene="0"]) .wind canvas{display:none}`
 document.head.append(style)
 let size,cx,cy
 function fit(){
  const w=dawn.clientWidth,h=dawn.clientHeight
  size=phone.matches?Math.min(w*.5,h*.228):Math.min(w*.218,h*.38)
  cx=w*(phone.matches?.52:.743);cy=h*(phone.matches?.745:.53)
  anchor.fromBufferAttribute(geo.attributes.position,phone.matches?32*902+866:30*902+795)
  Object.assign(camera,{left:-cx/size,right:(w-cx)/size,top:cy/size,bottom:(cy-h)/size})
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,phone.matches?1.55:1,Math.sqrt(1850000/(w*h))))
  renderer.setSize(w,h,false)
 }
 let frame=0,prev=0,visible=true,clock=0,lastMove=0
 const velocity=new T.Vector2(),wind=new T.Vector2(),target=new T.Vector2(),point=new T.Vector2()
 function tick(now){
  frame=0
  if(!visible||document.hidden||cover.dataset.scene!=='0')return
  if(!reduced.matches)frame=requestAnimationFrame(tick)
  if(!reduced.matches&&now-prev<(wind.length()>.08?15:31))return
  const dt=Math.min(.05,(now-prev)/1000);prev=now
  if(now-lastMove>85)target.set(0,0)
  velocity.addScaledVector(target,dt*65).addScaledVector(wind,-dt*65).multiplyScalar(Math.exp(-10*dt))
  wind.addScaledVector(velocity,dt)
  if(reduced.matches){clock=0;wind.set(0,0)}else clock+=dt
  at.value.lerp(point,1-Math.exp(-7*dt))
  gust.value.copy(wind)
  time.value=clock
  const sway=Math.sin(clock*1.44)*.047+.023*Math.sin(clock*2.17)+wind.x*.12
  rose.rotation.set(-.45+.03*Math.cos(clock*1.28)-.1*wind.y,-.35+sway*.85,-.38-sway*.62)
  rose.position.set(sway-.04,-.04+.022*Math.sin(clock*1.66)+wind.y*.085,0)
  renderer.render(scene,camera)
  perch.copy(anchor).applyMatrix4(rose.matrixWorld)
  wings.style.left='0'
  wings.style.top='0'
  wings.style.translate='calc('+ (cx+size*perch.x)+'px - 50%) calc('+ (cy-size*perch.y)+'px - 50%)'
  dawn.classList.add('wind')
 }
 function wake(){if(!frame)frame=requestAnimationFrame(tick)}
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
 const resize=new ResizeObserver(()=>{fit();wake()})
 resize.observe(dawn)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()}).observe(cover)
 new MutationObserver(wake).observe(cover,{attributes:true,attributeFilter:['data-scene']})
 reduced.addEventListener('change',wake)
 document.addEventListener('visibilitychange',wake)
 fit();wake()
}
