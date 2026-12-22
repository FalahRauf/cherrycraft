export function flower(){
 const {sin,cos,PI,pow,max,abs}=Math, parts=[]
 function sheet(name,type,U,V,fn){
  const p=[],f=[]
  for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){
   const a=p.length
   p.push(fn(i/U,j/V))
   if(i&&j)f.push([a-U-2,a-U-1,a],[a-U-2,a,a-1])
  }
  parts.push({p,f,name,type,U,V})
 }
 for(let i=0;i<39;i++){
  const q=i/38, a=2.39996*i+.29*sin(i*17.3),r=.057+1.01*q**1.04
  const open=q*q, half=1.44-.39*q+.08*sin(i*57)
  sheet('Coral '+(i+1),0,i<12?26:44,14,(s,t)=>{
   const u=s*2-1,h=1-u*u
   const v=1-pow(1-t,1.62)
   t=v*(1-.295*pow(abs(u),5)-.09*u*u)
   const theta=a+u*half*(.77+.23*t)+.45*(1-t)+.085*sin(4*t+i)*q
   const curl=max(0,(v-.72)/.28)**2*h
   const crease=.5+.5*sin(7*u+i*2.6+sin(u*11+i))
   const fold=.018*sin(9*u+i)+.01*sin(17*u+3*i)+.005*sin(32*u+i*5)
   const lip=(.034*sin(5*u+i)+fold+.005*sin(44*u-i)-.028*Math.exp(-((u-.29*sin(i*11))**2)*95))*q**.48
   const roll=curl*(.023+.096*q)*(.55+.58*crease)
   const reach=r*(.26+.76*t+.12*sin(PI*t)-.125*v**4+.18*open*t**3)
   const rad=reach*(1-.105*u*u+.114*u)+fold*t*q+(.02+.022*q)*sin(3*u+i)*t*q+.019*cos(i*11)*t*q+roll
   const z=-.52+.13*q+(.92+.45*q-.83*open)*t + (.155+.17*q)*sin(PI*t*.8)
    +(.118*h-.08*u*u-.086*u+.061*sin(i*3.4))*t*q**.45
    +lip*v**3-roll*(.56+.74*open)+.032*sin(3*u+i)*t+.035*cos(i*11)*t*q
   return [rad*cos(theta),rad*sin(theta),z]
  })
 }
 const stem=t=>[.69*t+.09*sin(3*t),-1.97*t,-.34-.65*t]
 sheet('Stem',2,14,22,(s,t)=>{const [x,y,z]=stem(t);return [x+.049*cos(PI*2*s),y,z+.049*sin(PI*2*s)]})
 for(const [i,[root,angle,len,width,dz]] of [[.33,-2.56,1.63,.35,.14],[.48,.13,1.32,.31,.25],[.65,-2.94,1.14,.31,.2],[.17,.74,1.5,.25,-.2],[.29,-.31,1.48,.28,.08]].entries()){
  const [x,y,z]=stem(root)
  sheet('Leaf '+i,1,10,42,(s,t)=>{
   const u=s*2-1,k=sin(PI*t)**.84*width*(1-.052*(Math.round(42*t)%2)),w=u*k
   return [x+cos(angle)*t*len-sin(angle)*w,y+sin(angle)*t*len+cos(angle)*w,z+dz*t+(i===3?-.13:.22)*sin(t*PI)+k*(abs(u)*.41+u*(.38+.38*sin(7*t+i))+.055*sin(38*t-5*abs(u))*u*u)]
  })
 }
 // The overlapping bases meet in a shaded cup below the visible folds.
 sheet('Receptacle',0,48,7,(s,t)=>{
  const a=2*PI*s,r=t*(.56+.028*sin(5*a))
  return [r*cos(a),r*sin(a),-.235+.11*t*t]
 })
 return parts
}
