// Animate the actual page title. Its resting coordinates come from CSS.
export async function openRose(reduced,done){
 const curtain=document.getElementById('casa-intro')
 const controller=new AbortController()
 const animations=[]
 let settledTimer=0
 function finish(){
  if(controller.signal.aborted)return
  controller.abort()
  clearTimeout(settledTimer)
  curtain?.classList.add('settled')
  curtain?.remove()
  for(const animation of animations)try{animation.cancel()}catch{}
  done()
 }
 if(reduced.matches||scrollY>1)return finish()
 for(const event of ['pointerdown','keydown','wheel','scroll','orientationchange']){
  window.addEventListener(event,finish,{signal:controller.signal,passive:true})
 }
 reduced.addEventListener('change',finish,{signal:controller.signal})
 const next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 await next()
 await Promise.race([document.fonts.load('500 80px F'),new Promise(r=>setTimeout(r,600))])
 if(controller.signal.aborted)return
 const story=document.getElementById('story')
 const words=[...story.querySelectorAll('.split-name span')]
 if(words.length!==2)return finish()
 const box=story.getBoundingClientRect()
 const gap=box.width*.022
 const bounds=words.map(word=>word.getBoundingClientRect())
 const scale=Math.min(.86,(box.width*.91-gap)/(bounds[0].width+bounds[1].width))
 let left=(box.width-(bounds[0].width+bounds[1].width)*scale-gap)/2
 const ease='cubic-bezier(.67,0,.18,1)'
 // Keep the title above the curtain. Reveal the rest of the cover from its center.
 const cover=story.closest('.cover')
 curtain.style.display='none'
 for(const layer of cover.querySelectorAll('#wings,#air')){
  animations.push(layer.animate([{opacity:0},{}],{duration:560,delay:1180,fill:'both'}))
 }
 const reveal=cover.querySelector('.dawn').animate([
   {clipPath:'circle(0% at 50% 47%)'},
   {clipPath:'circle(77% at 50% 47%)'}
 ],{duration:1320,delay:700,easing:ease,fill:'both'})
 animations.push(reveal)
 words.forEach((word,i)=>{
  const b=bounds[i]
  const x=box.left+left+b.width*scale/2-b.left-b.width/2
  const y=box.top+box.height/2-b.top-b.height/2
  const from='translate3d('+x+'px,'+y+'px,0) scale('+scale+')'
  left+=b.width*scale+gap
  animations.push(word.animate([
   {transform:from,opacity:0},
   {transform:from,opacity:1,offset:.17},
   {transform:from,opacity:1,offset:.27,easing:ease},
   {transform:'translate3d(0,0,0) scale(1)',opacity:1}
  ],{duration:1960,fill:'both'}))
 })
 settledTimer=setTimeout(()=>curtain?.classList.add('settled'),1480)
 reveal.onfinish=finish
}
