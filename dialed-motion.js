// Movement methods extracted from the supplied rea-dialedcoffee/site/local-app.js.
// Keep the nested coordinate frames intact. Camera & origin from AnimCan.glb.
// The surrounding code adapts the original WebGL scene to the bouquet meshes.
import * as THREE from 'three'
import {gsap as e} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {CustomEase} from 'gsap/CustomEase'
import Lenis from 'lenis'
e.registerPlugin(ScrollTrigger,CustomEase)
CustomEase.create("hero", "M0,0 C0.616,0.007 0.132,1.002 1,1")
const kJ=e,V1=THREE.MathUtils,Q1=THREE.Group,v0=THREE.Vector2
const source={"eye":[0.34880590438842773,0.19607983529567719,-1.7127079963684082],"q":[0,1,0,7.549790126404332e-8],"fov":0.25178632140159607,"pivot":[0.34863558411598206,-0.030708789825439453,-0.7793070077896118]}
const settings={ infinite: false, lerp: 0.1, smoothWheel: true, touchMultiplier: 2, syncTouch: true };
const CQ={}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const unit=(value=0)=>({value})
export class DialedMotion{
 constructor(track,panel,object,scene,change){
 this.scene=scene
 this.params={dom:track,endDom:panel}
 this.camera=new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(source.fov),1,.01,100)
 this.camera.position.fromArray(source.eye)
 this.camera.quaternion.fromArray(source.q)
 this._savedFov=this.camera.fov
 this.gl={sizes:{setResponsiveFov:this.setResponsiveFov},misc:this,manager:this,time:{delta:0}}
 this.normalized={current:new v0()}
 this.easedMouse={normalized:this.createEasedNormalized(.05)}
 this.easedScroll={velocity:{current:0,target:0,springValue:0,springVelocity:0},spring:{stiffness:10,damping:8}}
 this.renderPlane={material:{uniforms:{uPosition:unit(new v0())}}}
 this.gsapResources=[]
 this.interface={drag:{ armFrom: 0.5, armTo: 1, axisLock: 10, commitDistance: 120, flickVelocity: 0.5, flickDistance: 30, clickSuppress: 5, proxyScale: 0.5, maxRotation: Math.PI * 0.15555555555555556, falloff: 300, dampFollow: 0.6, dampCommit: 0.05, dampRelease: 0.15, settleEpsilon: 0.01, transitionSpeed: 1 },bounce:{scale:0},pairs:[0,3.25,7].map((center,i)=>({animationOffset:{start:center-.75,center,end:center+.75},backgroundColor:new THREE.Color(),texture:i}))}
 this.globalUniforms={uBackgroundProgress:unit(),uDefaultTransition:unit(),uTransition:unit(),uColorBackground1Current:unit(new THREE.Color()),uColorBackground1Next:unit(new THREE.Color())}
 this.canUniforms={tDiffuseNext:unit(),tDiffuseCurrent:unit()}
 this.modelAnimationTime={value:0,offset:{value:0,strength:1}}
 this.morph=unit()
 this.drag={ pointerId: null, claimed: false, abandoned: false, startX: 0, startY: 0, lastX: 0, lastTime: 0, velocity: 0, distance: 0, rotation: 0, target: 0, damping: 0, spinning: false, pendingSpin: null, echoed: false }
 this.currentPairIndex=0
 this.minHeightViewOffset=0
 this.isNotNiceMotion=new URLSearchParams(location.search).has('notNiceMotion')
 this.isRendering=true
 this.transitionLocked=false
 this.measure()
 this.attach(object)
 this.setDefaultScroll({renderPlane:this.renderPlane,trigger:track,endTrigger:panel})
 this.initScrollTrigger()
 if(reduced.matches){this.canParent.reveal.position.y=.0975}
 else e.delayedCall(.72,()=>this.revealIn())
 this.lenis=new Lenis({...settings,smoothWheel:!reduced.matches,syncTouch:!reduced.matches})
 this.lenis.on('scroll',a=>{this.easedScroll.velocity.target=a.velocity;ScrollTrigger.update()})
 e.ticker.add(t=>this.lenis.raf(t*1000))
 ScrollTrigger.addEventListener('refreshInit',()=>this.measure())
 document.fonts.ready.then(()=>ScrollTrigger.refresh())
 Object.defineProperty(CQ,'can-drag',{set:({direction})=>change(direction)})
 for(const type of ['Down','Move','Up','Cancel'])document.addEventListener('pointer'+type.toLowerCase(),a=>{
 if(type==='Down'&&(reduced.matches||a.target.closest('button,a,input')||!panel.contains(a.target)))return
 this['onPointer'+type](a)
 })
 document.addEventListener('mousemove',ev=>this.normalized.current.set(ev.clientX/innerWidth*2-1,1-ev.clientY/innerHeight*2))
 }
 measure(){
 const r=this.params.dom.getBoundingClientRect(),b=this.params.endDom.getBoundingClientRect()
 Object.assign(this.gl.sizes,{height:innerHeight,width:innerWidth,isMobile:innerWidth<768,isTouchDevice:matchMedia('(hover:none)').matches})
 this.bounds={viewWidth:r.width,viewHeight:innerHeight,viewAspect:r.width/innerHeight,height:r.height,endHeight:b.height,endTop:b.top}
 this.isScrollBelow=r.top+r.height/2-innerHeight/2<0
 this.resizeCamera();this.getMinHeightViewOffset()
 }
 attach(A){
 A.position.fromArray(source.pivot)
 // The bouquet faces +Z, the reference camera looks toward +Z.
 A.rotation.y=Math.PI+.125*Math.PI
 A.scale.setScalar(.15714346/7.2)
         let B = A.position.clone();
        A.position.set(0, 0, 0), this.canParent = this.gl.misc.createNestedParents(["reveal", "scroll-position", "mouse", "scroll-rotation", "drag-rotation", "transition-rotation", "default"]), this.scene.add(this.canParent.firstItem), this.canParent.lastItem.add(A), this.canParent.reveal.position.copy(B), this.canParent.reveal.position.y -= 0.1, this.canParent.reveal.rotation.y = Math.PI * -0.125, this.canParent.reveal.rotation.x = Math.PI * 0.066;
 }
 setCoffeeBeansMorphInfluence(value){this.petalAmount=value}
 setDragging(flag){this.params.endDom.classList.toggle('dragging',flag)}
 tick(dt){
 this.gl.time.delta=Math.min(dt,.03333333333333333)*100
 this.isRendering=this.params.dom.getBoundingClientRect().bottom>0
 if(!this.gl.sizes.isTouchDevice&&!reduced.matches)this.updateMouse()
 this.updateCan();this.updateDragRotation()
 this.camera.setViewOffset(this.bounds.viewWidth,this.bounds.viewHeight,0,-this.minHeightViewOffset,this.bounds.viewWidth,this.bounds.viewHeight)
       let { velocity: A, spring: Q } = this.easedScroll;
      A.current = V1.damp(A.current, A.target, 0.05, this.gl.time.delta);
      let B = this.gl.time.delta / 100, I = A.springValue - A.current;
      A.springVelocity += -Q.stiffness * I * B, A.springVelocity = V1.damp(A.springVelocity, 0, Q.damping, B), A.springValue += A.springVelocity * B;
 }
     createNestedParents(A = []) {
      let Q = A, B = {}, I = null;
      for (let J of Q) {
        let K = new Q1();
        if (K.userData.random = Math.random(), K.name = J, I) I.add(K);
        B[J] = K, I = K;
      }
      return B.firstItem = B[Q[0]], B.lastItem = B[Q[Q.length - 1]], B;
    }
    setResponsiveFov(A, Q, B = 1, I = this.aspect, J = true) {
      let K = A * Math.PI / 180, U = Math.tan(K / 2) / B;
      if (!J || I < Q) U = U * Q / I;
      return 2 * Math.atan(U) * (180 / Math.PI);
    }
    createEasedNormalized(A) {
      let Q = new v0(), B = A;
      return { value: Q, update: (K) => {
        Q.x = V1.damp(Q.x, this.normalized.current.x, B, K), Q.y = V1.damp(Q.y, this.normalized.current.y, B, K);
      }, setAmount: (K) => {
        B = K;
      } };
    }
    setDefaultScroll(A) {
      if (this.enterScroll = kJ.fromTo(A.renderPlane.material.uniforms.uPosition.value, { y: () => this.gl.sizes.height }, { y: 0, ease: "none", immediateRender: false, scrollTrigger: { invalidateOnRefresh: true, scrub: true, trigger: A.trigger, start: () => `top-=${this.gl.sizes.height} top+=${Math.max((this.gl.sizes.height - this.bounds.height) / 2, 0)}`, end: () => `top top+=${Math.max((this.gl.sizes.height - this.bounds.height) / 2, 0)}`, refreshPriority: this.isScrollBelow ? -99 : -100 } }), this.gsapResources.push(this.enterScroll), this.leaveScroll = kJ.fromTo(A.renderPlane.material.uniforms.uPosition.value, { y: 0 }, { y: () => -this.gl.sizes.height, ease: "none", immediateRender: false, scrollTrigger: { invalidateOnRefresh: true, scrub: true, trigger: A.endTrigger ? A.endTrigger : A.trigger, start: () => `bottom top+=${this.gl.sizes.height - Math.max((this.gl.sizes.height - this.bounds.height) / 2, 0)}`, end: () => `bottom+=${this.gl.sizes.height} top+=${this.gl.sizes.height - Math.max((this.gl.sizes.height - this.bounds.height) / 2, 0)}`, refreshPriority: this.isScrollBelow ? -100 : -99 } }), this.gsapResources.push(this.leaveScroll), !this.isRendering) kJ.set(A.renderPlane.material.uniforms.uPosition.value, { y: this.isScrollBelow ? -this.gl.sizes.height : this.gl.sizes.height });
      this.gsapResources.push(kJ.fromTo(this, { scrollCameraOffset: 0, scrollCameraInverted: () => Math.max(this.bounds.height - this.gl.sizes.height, 0) }, { scrollCameraOffset: () => Math.max(this.bounds.height - this.gl.sizes.height, 0), scrollCameraInverted: 0, ease: "none", immediateRender: false, scrollTrigger: { invalidateOnRefresh: true, scrub: true, trigger: A.trigger, start: () => "top top", end: () => `top+=${Math.max(this.bounds.height - this.gl.sizes.height, 0)} top` } }));
    }
      runTransition(A, Q = 1, B = 1, I = false) {
        let J = this.interface.pairs[this.currentPairIndex], K = this.interface.pairs[A], U = e.timeline({ timeScale: I ? this.interface.drag.transitionSpeed : 1, onStart: () => {
          this.globalUniforms.uColorBackground1Next.value.set(K.backgroundColor), this.canUniforms.tDiffuseNext.value = K.texture;
        }, onComplete: () => {
          this.globalUniforms.uColorBackground1Current.value.copy(this.globalUniforms.uColorBackground1Next.value), this.canUniforms.tDiffuseCurrent.value = this.canUniforms.tDiffuseNext.value, this.globalUniforms.uTransition.value = 0, this.canParent["transition-rotation"].rotation.y = 0, this.currentPairIndex = A, U.kill();
        } });
        if (!I) U.fromTo(this.canParent["transition-rotation"].rotation, { y: 0 }, { y: B * Math.PI * 2, duration: 2, ease: "expo.inOut" }, 0);
        U.to(this.globalUniforms.uTransition, { value: 1, duration: 1.5, ease: I ? "power1.out" : "none" }, 0.5), U.fromTo(this.modelAnimationTime.offset, { value: J.animationOffset.center }, { value: Q === 1 ? J.animationOffset.end : J.animationOffset.start, duration: 1, ease: "expo.in" }, 0), U.fromTo(this.modelAnimationTime.offset, { value: Q === 1 ? K.animationOffset.start : K.animationOffset.end }, { value: K.animationOffset.center, duration: 1, ease: "expo.out" }, 1), U.to(this.morph, { value: 0, duration: 1, ease: "expo.in", onUpdate: () => {
          this.setCoffeeBeansMorphInfluence(this.morph.value);
        } }, 0), U.to(this.morph, { value: 0.66, duration: 1, ease: "expo.out", onUpdate: () => {
          this.setCoffeeBeansMorphInfluence(this.morph.value);
        } }, 1);
      }
      onCarouselLock(A) {
        if (this.transitionLocked = A, A && this.drag.pointerId !== null) this.resetDragPointer(), this.releaseDrag();
      }
      onCarouselTransition(A) {
        let Q = A.direction ?? 1, B = this.drag.pendingSpin !== null, I = this.drag.pendingSpin ?? 1;
        this.drag.echoed = true, this.runTransition(A.index, Q, I, B);
      }
      isDragArmed() {
        if (!this.isRendering) return false;
        if (this.transitionLocked || this.drag.spinning) return false;
        let A = this.scrollTl?.scrollTrigger?.progress;
        if (A === void 0) return false;
        return A >= this.interface.drag.armFrom && A <= this.interface.drag.armTo;
      }
      onPointerDown(A) {
        if (!A.isPrimary || this.drag.pointerId !== null) return;
        if (A.pointerType === "mouse" && A.button !== 0) return;
        if (!this.isDragArmed()) return;
        this.drag.pointerId = A.pointerId, this.drag.claimed = false, this.drag.abandoned = false, this.drag.startX = A.clientX, this.drag.startY = A.clientY, this.drag.lastX = A.clientX, this.drag.lastTime = performance.now(), this.drag.velocity = 0, this.drag.distance = 0;
      }
      onPointerMove(A) {
        if (A.pointerId !== this.drag.pointerId || this.drag.abandoned) return;
        let Q = A.clientX - this.drag.startX, B = A.clientY - this.drag.startY;
        if (!this.drag.claimed) {
          if (Math.max(Math.abs(Q), Math.abs(B)) < this.interface.drag.axisLock) return;
          if (Math.abs(B) > Math.abs(Q)) {
            this.drag.abandoned = true;
            return;
          }
          this.drag.claimed = true, this.drag.spinning = false, document.body.style.userSelect = "none", this.setDragging(true);
        }
        let I = performance.now(), J = I - this.drag.lastTime;
        if (J > 0) {
          let K = (A.clientX - this.drag.lastX) / J;
          this.drag.velocity = this.drag.velocity * 0.6 + K * 0.4;
        }
        this.drag.lastX = A.clientX, this.drag.lastTime = I, this.drag.distance = Q, this.drag.target = this.interface.drag.maxRotation * Math.tanh(Q / this.interface.drag.falloff), this.drag.damping = this.interface.drag.dampFollow;
      }
      onPointerUp(A) {
        if (A.pointerId !== this.drag.pointerId) return;
        let Q = this.drag.claimed, B = this.drag.distance, I = this.drag.velocity;
        if (this.resetDragPointer(), Math.abs(B) > this.interface.drag.clickSuppress) this.suppressNextClick();
        if (!Q) return;
        if (!(Math.abs(B) > this.interface.drag.commitDistance || Math.abs(I) > this.interface.drag.flickVelocity && Math.abs(B) > this.interface.drag.flickDistance)) {
          this.releaseDrag();
          return;
        }
        let K = Math.sign(B);
        if (this.drag.pendingSpin = K, this.drag.echoed = false, CQ["can-drag"] = { direction: K }, this.drag.pendingSpin = null, !this.drag.echoed) {
          this.releaseDrag();
          return;
        }
        this.drag.target = K * Math.PI * 2, this.drag.damping = this.interface.drag.dampCommit, this.drag.spinning = true;
      }
      onPointerCancel(A) {
        if (A.pointerId !== this.drag.pointerId) return;
        this.resetDragPointer(), this.releaseDrag();
      }
      resetDragPointer() {
        if (this.drag.claimed) document.body.style.userSelect = "";
        this.setDragging(false), this.drag.pointerId = null, this.drag.claimed = false, this.drag.abandoned = false, this.drag.distance = 0, this.drag.velocity = 0;
      }
      releaseDrag() {
        this.drag.target = 0, this.drag.damping = this.interface.drag.dampRelease, this.drag.spinning = false;
      }
      updateDragRotation() {
        if (this.drag.rotation === this.drag.target) return;
        if (this.drag.rotation = V1.damp(this.drag.rotation, this.drag.target, this.drag.damping, this.gl.time.delta), Math.abs(this.drag.target - this.drag.rotation) < this.interface.drag.settleEpsilon) this.drag.rotation = this.drag.spinning ? 0 : this.drag.target, this.drag.target = this.drag.rotation, this.drag.spinning = false;
        this.canParent["drag-rotation"].rotation.y = this.drag.rotation;
      }
      suppressNextClick() {
        let A = (Q) => {
          Q.stopPropagation(), Q.preventDefault();
        };
        document.addEventListener("click", A, { capture: true, once: true }), setTimeout(() => document.removeEventListener("click", A, { capture: true }), 300);
      }
      revealIn() {
        let A = e.timeline({ delay: 0.3, defaults: { duration: 1.75 } });
        this.gsapResources.push(A), A.to(this.canParent.reveal.position, { y: 0.0975, ease: "back.out(0.5)" }, 0), A.fromTo(this.canParent.reveal.rotation, { z: Math.PI * 0.25 }, { z: 0, ease: "power2.out" }, 0);
      }
      initScrollTrigger() {
        let A = e.timeline({ defaults: { duration: 1, ease: "none" }, scrollTrigger: { trigger: this.params.dom, start: () => "top top", end: () => `top+=${this.gl.sizes.height * 2} top`, scrub: true, invalidateOnRefresh: true, refreshPriority: -99 } });
        if (this.gsapResources.push(A), this.scrollTl = A, A.to(this.canParent["scroll-position"].position, { x: () => this.gl.sizes.isMobile ? 0 : -0.095, y: () => this.gl.sizes.isMobile ? 0.095 : 0.105 }, 0), A.fromTo(this.canParent["scroll-position"].scale, { x: 1, y: 1, z: 1 }, { x: () => this.gl.sizes.isMobile ? 0.6 : 0.9, y: () => this.gl.sizes.isMobile ? 0.6 : 0.9, z: () => this.gl.sizes.isMobile ? 0.6 : 0.9 }, 0), A.to(this.canParent["scroll-rotation"].rotation, { x: () => this.gl.sizes.isMobile ? 0 : -0.181, y: () => this.gl.sizes.isMobile ? Math.PI * 2 : Math.PI * 1.95, z: () => this.gl.sizes.isMobile ? 0.15 : 0.233 }, 0), A.to(this.canParent["scroll-rotation"].rotation, { y: !this.isNotNiceMotion ? Math.PI * 3 : Math.PI * 2 }, 1), A.fromTo(this.modelAnimationTime, { value: 0 }, { value: 2.65 }, 0), A.fromTo(this.modelAnimationTime.offset, { strength: 0 }, { strength: 1 }, 0), A.fromTo(this.morph, { value: 0 }, { value: 0.66, duration: 0.66, onUpdate: () => {
          this.setCoffeeBeansMorphInfluence(this.morph.value);
        } }, 0.33), !this.isNotNiceMotion) A.fromTo(this.modelAnimationTime, { value: 2.65 }, { value: 5.3, immediateRender: false }, 1);
        A.fromTo(this.globalUniforms.uBackgroundProgress, { value: 0 }, { value: 1 }, 0), A.fromTo(this.globalUniforms.uDefaultTransition, { value: 0 }, { value: 1 }, 0), A.fromTo(this.interface.bounce, { scale: 0 }, { scale: 1, duration: 0.33 }, 0.33), this.getMinHeightViewOffset(), A.fromTo(this, { minHeightViewOffset: 0 }, { minHeightViewOffset: () => this.gl.sizes.isMobile ? this._minHeightViewOffsetValue : 0, duration: 1 }, 0);
        let Q = e.timeline({ defaults: { duration: 1, ease: "none" }, scrollTrigger: { trigger: this.params.dom, start: () => `top+=${this.gl.sizes.height * 2} top+=${this.gl.sizes.height}`, end: () => `bottom top+=${this.gl.sizes.height}`, scrub: true, invalidateOnRefresh: true, refreshPriority: this.isScrollBelow ? -99 : -100 } });
        this.gsapResources.push(Q), Q.fromTo(this, { minHeightViewOffset: () => this.gl.sizes.isMobile ? this._minHeightViewOffsetValue : 0 }, { minHeightViewOffset: () => this.gl.sizes.isMobile ? this._minHeightViewOffsetValue - Math.max(this.bounds.endHeight - this.gl.sizes.height, 0) : 0, immediateRender: false, duration: 1 }, 0);
      }
      getMinHeightViewOffset() {
        let A = document.querySelector(".home-product-content-w");
        if (!A) return 0;
        let B = A.getBoundingClientRect().bottom - (this.bounds.endTop + Math.min(this.gl.sizes.height, this.bounds.endHeight) / 2), I = this.gl.sizes.height * 0.185;
        this._minHeightViewOffsetValue = B + I;
      }
      resizeCamera() {
        if (this.gl.sizes.isMobile) this.camera.fov = this.gl.sizes.setResponsiveFov(this._savedFov, 0.5777777777777777, 1, this.bounds.viewAspect);
        else this.camera.fov = this.gl.sizes.setResponsiveFov(this._savedFov, 1.6, 1, this.bounds.viewAspect);
        this.camera.aspect = this.bounds.viewWidth / this.bounds.viewHeight, this.camera.updateProjectionMatrix();
      }
      updateMouse() {
        for (let A in this.easedMouse) this.easedMouse[A].update(this.gl.time.delta);
      }
      updateCan() {
        this.canParent.default.rotation.y = this.easedMouse.normalized.value.x * 0.1, this.canParent.mouse.rotation.x = this.easedMouse.normalized.value.y * 0.1, this.canParent.default.rotation.y += this.gl.manager.easedScroll.velocity.springVelocity * 0.02, this.canParent.mouse.position.y = -this.gl.manager.easedScroll.velocity.springVelocity * 5e-4;
      }
}
const U=0.72,G='hero',Z=.06,q=.018
    function W0($A, _A, hA) {
      _A.lines.forEach((pA, Z0) => {
        $A.fromTo(pA.chars, { yPercent: 125, opacity: 0, force3D: true }, { yPercent: 0, opacity: 1, duration: U, stagger: q, ease: G, force3D: true }, hA + Z0 * Z);
      });
    }
    function C0($A, _A, hA) {
      _A.lines.forEach((pA, Z0) => {
        $A.to(pA.chars, { yPercent: -125, opacity: 0, duration: 0.42, stagger: { each: 0.014, from: "start" }, ease: "power3.in", force3D: true }, hA + Z0 * 0.05);
      });
    }
    function O0($A) {
      if (!$A.lines.length) return 0;
      let maxDelay = 0;
      $A.lines.forEach((line, idx) => {
        const d = idx * 0.05 + Math.max(0, line.chars.length - 1) * 0.014;
        if (d > maxDelay) maxDelay = d;
      });
      return maxDelay + 0.44;
    }
export function textTransition(title,words){
 title.parentElement?.querySelectorAll('.oldHeadline').forEach(el=>el.remove())
 const old={lines:[...title.children].map((el)=>({chars:[...el.children]}))}
 const clone=title.cloneNode(true)
 clone.removeAttribute('id');clone.setAttribute('aria-hidden','true');clone.className='dial-heading oldHeadline'
 title.before(clone)
 old.lines.forEach((line,i)=>line.chars=[...clone.children[i].children])
 words()
 const next={lines:[...title.children].map((el)=>({chars:[...el.children]}))}
 const timeline=e.timeline({onComplete:()=>clone.remove()})
 C0(timeline,old,0);W0(timeline,next,O0(old))
}
export function wipe(T,RA,$A,hA,J0){
 const L='expo.inOut',M=2,pA=1,Z0=1,MA=1
 let G0=null
       G0 = $A, e.set(T, { backgroundImage: RA($A), clipPath: hA === 1 ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)", pointerEvents: "none" }), e.to(T, { clipPath: "inset(0% 0% 0% 0%)", duration: M / pA, ease: L, overwrite: true, onComplete: () => {
        if (Z0 !== MA) return;
        G0 = null, J0($A), e.set(T, { clearProps: "clipPath,backgroundImage" });
      } });
}


// rea-dialedcoffee scroll-snap.ts (Pz), bound to the local Lenis instance.
// The trigger has the same bounds as the opening, independent of sticky content.
export function installSnap(A,KQ){
 const LQ=ScrollTrigger
      let I = new URLSearchParams(window.location.search), J = { bezier: I.get("bezier") || "0.65,0.39,0.19,1", duration: Number(I.get("duration") || 1.5) };
      function K(C, N, F, $) {
        let O = (w, S) => 1 - 3 * S + 3 * w, M = (w, S) => 3 * S - 6 * w, L = (w) => 3 * w, D = (w, S, _) => ((O(S, _) * w + M(S, _)) * w + L(S)) * w, P = (w, S, _) => 3 * O(S, _) * w * w + 2 * M(S, _) * w + L(S);
        return (w) => {
          if (w <= 0) return 0;
          if (w >= 1) return 1;
          let S = w;
          for (let _ = 0; _ < 8; _++) {
            let T = P(S, C, F);
            if (T === 0) break;
            S -= (D(S, C, F) - w) / T;
          }
          return D(S, N, $);
        };
      }
      let [U, G, Z, q] = J.bezier.split(",").map(Number), W = K(U, G, Z, q);
      return LQ.create({ trigger: A, start: "top+=1% top", end: "bottom-=10% top", invalidateOnRefresh: true, onEnter: () => {
        if(KQ.userData?.navigation)return;
        let C = A.nextElementSibling;
        if (!C) return;
        KQ.scrollTo(C, { duration: J.duration, lock: true, easing: W });
      }, onEnterBack: () => {
        if(!KQ.userData?.navigation)KQ.scrollTo(0, { duration: J.duration, lock: true, easing: W });
      } });
}

