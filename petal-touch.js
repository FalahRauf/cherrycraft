// Traced on the 1672 × 941 photograph, relative to (640,40).
// Back to front. Each row describes a hinge, free edge and individual contour.
const petals = [
  [338,181,277,73,'M153 253 Q139 181 183 166 Q181 134 213 108 Q233 62 281 80 Q292 83 310 61 Q395 21 439 100 Q373 91 320 152 Q241 158 219 219 Q183 226 153 253Z'],
  [534,164,569,39,'M438 100 Q466 13 535 54 Q558 54 580 27 Q604 27 624 56 Q601 62 619 110 L650 175 Q597 106 547 117 Q489 75 438 100Z'],
  [640,212,675,83,'M624 59 Q695 61 698 139 L690 181 Q670 142 664 244 Q652 166 620 111 Q602 73 624 59Z'],
  [649,384,813,184,'M695 138 Q773 103 809 168 Q844 193 831 225 Q846 252 814 275 Q776 256 777 277 Q814 380 648 426 Q690 366 667 315 Q734 199 695 138Z'],
  [642,431,808,461,'M624 460 Q670 414 735 388 Q781 350 814 370 Q861 409 804 449 Q788 537 728 513 Q663 449 624 460Z'],
  [455,563,578,622,'M453 635 Q490 557 557 541 Q613 490 625 458 Q643 596 548 626 L511 634 Q445 704 453 635Z'],
  [311,557,369,679,'M298 651 Q302 606 409 599 Q474 577 529 564 Q485 613 437 615 Q366 729 298 651Z'],
  [301,551,227,718,'M158 521 Q138 552 123 574 Q115 602 144 607 Q147 677 182 692 Q236 755 292 715 Q305 698 302 657 Q317 615 391 604 Q324 594 258 556 Q203 578 158 521Z'],
  [182,437,44,504,'M42 470 Q86 436 116 424 Q104 454 151 488 L161 522 Q119 540 121 590 Q85 579 52 533 Q7 509 42 470Z'],
  [171,374,48,374,'M51 466 Q15 411 46 380 Q34 342 99 325 Q120 323 143 378 L145 427 Q92 424 51 466Z'],
  [213,338,121,299,'M99 326 Q102 280 157 261 Q182 221 212 223 L228 273 Q198 279 195 321 L143 378 Q111 369 99 326Z'],
  [297,230,237,184,'M210 277 Q187 171 322 152 Q271 180 269 226 Q243 228 227 273Z'],
  [435,169,397,102,'M319 153 Q362 95 416 99 Q462 103 481 123 Q396 120 354 161Z'],
  [572,227,544,112,'M452 107 Q502 75 558 119 Q607 156 626 249 Q579 146 536 141 Q512 122 475 125Z'],
  [602,326,704,197,'M629 260 Q654 197 675 245 Q681 142 707 173 Q739 191 712 224 Q740 230 668 314 Q660 272 637 321Z'],
  [260,372,219,286,'M176 363 Q197 275 228 274 Q229 239 268 224 L259 291 Q238 285 231 310Z'],
  [256,525,129,442,'M118 464 Q103 431 145 419 Q160 462 220 494 Q172 510 227 555 Q168 570 118 464Z'],
  [249,473,156,375,'M142 402 Q139 363 184 345 Q156 409 218 476 L249 510 Q162 480 142 402Z'],
  [337,294,322,170,'M316 307 Q239 252 291 187 Q315 145 382 146 Q308 191 316 263 L344 311Z'],
  [461,224,457,142,'M340 211 Q381 121 480 125 Q553 127 579 195 Q525 148 457 164 Q385 166 340 211Z'],
  [526,248,575,190,'M459 164 Q515 153 568 195 L571 158 Q621 211 618 255 L563 253 Q503 177 459 164Z'],
  [594,389,658,248,'M538 460 Q586 367 631 317 Q656 234 677 248 Q641 302 672 332 Q671 435 617 458 Q608 397 538 460Z'],
  [490,456,616,260,'M445 450 Q475 337 532 286 Q584 233 628 251 Q601 314 581 387 Q517 412 445 450Z'],
  [440,399,531,306,'M424 382 Q447 361 442 334 Q453 299 494 305 Q503 260 558 245 Q565 278 543 306 Q568 344 504 376 L447 422Z'],
  [407,325,373,209,'M337 279 Q319 198 399 177 Q419 202 448 200 Q449 279 432 342 Q395 308 405 244 Q354 202 337 279Z'],
  [437,328,491,201,'M433 340 Q426 290 461 257 Q448 219 489 193 Q517 183 521 212 Q490 199 505 243 Q471 279 480 304 Q447 306 443 349Z'],
  [371,360,254,312,'M193 401 Q198 287 283 299 Q358 325 347 303 Q390 331 404 359 Q352 350 310 344 Q244 286 193 401Z'],
  [307,448,223,357,'M249 486 Q168 419 219 353 Q249 300 321 348 Q248 315 241 398 Q229 431 281 468Z'],
  [340,439,291,376,'M273 457 Q213 382 313 357 Q345 360 371 382 Q300 379 288 422 L317 414Z'],
  [369,471,381,378,'M265 470 Q293 447 329 450 Q300 415 372 396 Q392 343 420 366 Q405 398 430 427 Q359 444 358 485Z'],
  [334,531,228,463,'M202 436 Q255 500 326 471 L382 478 Q330 514 301 532 Q215 501 202 436Z'],
  [412,528,488,385,'M308 530 Q329 502 359 490 Q390 431 438 425 Q458 396 485 395 Q516 355 543 344 Q523 426 466 461 L398 535Z'],
  [434,560,549,398,'M392 536 Q412 456 531 402 Q563 386 582 388 L531 461 Q478 509 392 536Z'],
  [352,598,249,535,'M192 518 Q199 485 251 520 Q305 549 428 532 Q360 600 272 581 Q242 568 192 518Z'],
  [453,570,573,447,'M341 598 Q353 557 438 523 Q475 484 524 469 Q586 423 621 436 Q587 442 562 527 Q524 579 407 596 Q419 556 451 526 Q384 591 341 598Z']
]

export function petalTouch(cover, reduced) {
  const dawn = cover.querySelector('.dawn')
  const portrait = matchMedia('(max-width:760px) and (orientation:portrait)')
  const picker = document.createElement('canvas').getContext('2d')
  if (!picker) return
  picker.lineJoin = 'round'
  picker.lineWidth = 26
  const layers = petals.map(([x,y,u,v,d],index) => {
    const outline = new Path2D(d)
    const length = Math.hypot(u-x,v-y)
    return {x,y,nx:(u-x)/length,ny:(v-y)/length,length,outline,index}
  }).reverse()
  let image, pending, moving, raf, last
  const active = new Set()
  const pool = []
  const enabled = () => !reduced.matches && !document.hidden && scrollY < 4 &&
    cover.dataset.scene === '0' && !cover.classList.contains('entering')

  function reset(){
    cancelAnimationFrame(raf)
    for (const layer of active) release(layer)
    moving = pending = null
    raf = 0
  }

  function release(layer){
    layer.canvas.remove()
    pool.push(layer.canvas)
    layer.canvas = null
    active.delete(layer)
    if (layer === moving) moving = null
  }
  function animate(now){
    if (!enabled()) return reset()
    const dt = Math.max(0,Math.min(.064, (now-last)/1000))
    last = now
    for (const layer of active) {
      const held = now < layer.pressed
      // Even a brief brush imparts momentum. Short petals recover sooner.
      const omega = (held ? 19 : 12) * layer.stiffness
      const decay = held ? 1.7 : 1.36
      const steps = Math.max(1,Math.ceil(dt*120)), step = dt/steps
      for(let i=0;i<steps;i++){
        layer.speed += (omega*omega*((held ? layer.target : 0)-layer.amount) - decay*omega*layer.speed)*step
        layer.amount += layer.speed*step
      }
      if (!held && Math.abs(layer.amount)<.004 && Math.abs(layer.speed)<.07) release(layer)
      else draw(layer)
    }
    raf = active.size ? requestAnimationFrame(animate) : 0
  }

  // Feather the silhouette once per contact, rather than blurring the flower each frame.
  function cutout({canvas,box,outline}){
    const sprite = canvas.sprite ||= document.createElement('canvas')
    sprite.width = canvas.width
    sprite.height = canvas.height
    const c = sprite.getContext('2d')
    c.translate(-box.x,-box.y)
    c.filter = 'blur(3px)'
    c.fill(outline)
    c.filter = 'none'
    c.globalCompositeOperation = 'source-in'
    c.drawImage(image,-640,-40,1672,941)
  }

  function draw({x,y,nx,ny,length,outline,box,canvas,amount,index}){
    const ctx = canvas.getContext('2d')
    ctx.setTransform(1,0,0,1,-box.x,-box.y)
    ctx.clearRect(box.x,box.y,canvas.width,canvas.height)
    ctx.save()
    ctx.clip(outline)
    const shade = ctx.createLinearGradient(x,y,x+nx*length,y+ny*length)
    shade.addColorStop(0,'rgba(88,12,16,0)')
    shade.addColorStop(1,'rgba(104,24,20,' + Math.abs(amount)*.16 + ')')
    ctx.fillStyle = shade
    ctx.fillRect(box.x,box.y,canvas.width,canvas.height)
    ctx.restore()

    // The hinge line stays still. The outer lip swings across it and catches light.
    const lip = [14,20,21,22,23].includes(index)
    const bend = amount*Math.min(.21,(lip ? 16 : 23)/length)
    const lift = Math.abs(bend)*.29
    const dx = -ny*bend + nx*lift
    const dy = nx*bend + ny*lift
    ctx.save()
    ctx.translate(x,y)
    ctx.transform(1+nx*dx,nx*dy,ny*dx,1+ny*dy,0,0)
    ctx.translate(-x,-y)
    ctx.drawImage(canvas.sprite,box.x,box.y)
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = 'rgba(255,222,178,' + Math.abs(amount)*.055 + ')'
    ctx.fillRect(box.x,box.y,canvas.width,canvas.height)
    ctx.restore()
    // Hide the cut at the base where it meets the adjacent folds.
    const fade = ctx.createLinearGradient(x,y,x+nx*length,y+ny*length)
    fade.addColorStop(0,'transparent')
    fade.addColorStop(.54,'black')
    ctx.globalCompositeOperation = 'destination-in'
    ctx.fillStyle = fade
    ctx.fillRect(box.x,box.y,canvas.width,canvas.height)
    ctx.globalCompositeOperation = 'source-over'
  }

  function prepare(){
    if (image || reduced.matches) return
    const src = image = new Image()
    src.onload = () => {
      if (src !== image) return
      if (pending && performance.now()-pending.timeStamp < 600) touch(pending)
      pending = null
    }
    src.src = portrait.matches ? 'assets/morning-small.webp' : 'assets/morning.webp'
  }

  function touch(event){
    if (!enabled() || event.target.closest('a,button') || !event.isPrimary) return
    const mobile = portrait.matches
    const rect = dawn.getBoundingClientRect()
    const h = mobile ? rect.height*.64 : Math.max(rect.height,rect.width*941/1672)
    const w = mobile ? h*1024/576 : h*1672/941
    const sx = w/1672, sy = h/941
    const left = (rect.width-w)*(mobile ? .75 : .46) + 640*sx
    const top = (rect.height-h)*(mobile ? 1 : .48) + 40*sy
    const x = (event.clientX-rect.left-left)/sx
    const y = (event.clientY-rect.top-top)/sy
    if (x<20 || x>840 || y<20 || y>736) return
    const hit = layers.find(layer=>picker.isPointInPath(layer.outline,x,y)) ||
      layers.find(layer=>picker.isPointInStroke(layer.outline,x,y))
    if (!hit) return
    prepare()
    if (!image.complete || !image.naturalWidth) { pending=event; return }
    const lateral = event.movementY*hit.nx-event.movementX*hit.ny
    const sign = Math.sign(lateral) || (hit.nx<0 ? -1 : 1)
    if (hit !== moving) {
      moving = hit
      if (!active.has(hit)) {
        if (active.size >= 6) release([...active].sort((a,b)=>a.pressed-b.pressed)[0])
        hit.canvas = pool.pop() || document.createElement('canvas')
        hit.canvas.setAttribute('aria-hidden','true')
        hit.amount = 0
        hit.speed = sign*7
        hit.stiffness = Math.max(.88, Math.min(1.14, 1.3-hit.length*.002))
        active.add(hit)
      }
      const canvas = hit.canvas
      dawn.append(canvas)
      const values = petals[hit.index][4].match(/\d+/g).map(Number)
      const xs = values.filter((_,i)=>i%2===0), ys = values.filter((_,i)=>i%2)
      const box = hit.box = {x:Math.min(...xs)-44,y:Math.min(...ys)-44}
      canvas.width = Math.max(...xs)-box.x+44
      canvas.height = Math.max(...ys)-box.y+44
      cutout(hit)
      canvas.style.width = canvas.width*sx+'px'
      canvas.style.height = canvas.height*sy+'px'
      canvas.style.transform = 'translate3d('+(left+box.x*sx)+'px,'+(top+box.y*sy)+'px,0)'
      hit.target = sign
      canvas.dataset.petal = hit.index
      if (!raf) {
        last = performance.now()
        raf = requestAnimationFrame(animate)
      }
    }
    if (Math.abs(lateral)>1.2) hit.target = sign
    hit.pressed = performance.now() + (event.type==='pointerdown' ? 270 : 165)
  }
  for (const type of ['pointermove','pointerdown']) cover.addEventListener(type,touch,{passive:true})
  prepare()
  portrait.addEventListener('change',()=>{reset();image=null;prepare()})
  window.addEventListener('resize',reset)
  document.addEventListener('visibilitychange',reset)
  reduced.addEventListener('change',reset)
}
