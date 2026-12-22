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
  const q=i/38, a=2.39996*i+.18*sin(i*17.3),r=.036+1.04*q**1.25
  const open=q*q, half=1.43-.57*q+.07*sin(i*57)
  sheet('Coral '+(i+1),0,40,21,(s,t)=>{
   const u=s*2-1,h=1-u*u
   t*=1-.28*pow(abs(u),6)-.065*u*u
   const theta=a+u*half*(.72+.28*t)+.36*(1-t)+.06*sin(4*t+i)*q
   const curl=max(0,(t-.66)/.34)**2
   const fold=sin(8*u+i)*.018+sin(17*u+3*i)*.009+sin(34*u+i*5)*.004
   const lip=(.047*sin(5*u+i)+fold+.009*sin(37*u-i)-.05*Math.exp(-((u-.21*sin(i*11))**2)*85))*q**.5
   const reach=r*(.28+.72*t-.13*sin(PI*t)+(.14*open+.05)*curl)
   const rad=reach*(1-.11*u*u+.086*u)+fold*q*t+(.027+.033*q)*sin(3*u+i)*t*q+.023*cos(i*11)*t*q
   const z=-.42+.23*q+(.99-.55*q-.11*open)*t + (.16+.14*q)*sin(PI*t*.8)
    +(.105*h-.095*u*u-.1*u+.039*sin(i*3.4))*t*q**.45
    +lip*t**3-(.028+.05*open)*curl +.043*sin(3*u+i)*t+.042*cos(i*11)*t*q
   return [rad*cos(theta),rad*sin(theta),z]
  })
 }
 const stem=t=>[.69*t+.09*sin(3*t),-1.97*t,-.34-.65*t]
 sheet('Stem',2,14,22,(s,t)=>{const [x,y,z]=stem(t);return [x+.049*cos(PI*2*s),y,z+.049*sin(PI*2*s)]})
 for(const [i,[root,angle,len,width,dz]] of [[.33,-2.56,1.63,.35,.14],[.48,.13,1.32,.31,.25],[.65,-2.94,1.14,.31,.2],[.17,.74,1.5,.25,-.2],[.29,-.31,1.48,.28,.08]].entries()){
  const [x,y,z]=stem(root)
  sheet('Leaf '+i,1,12,48,(s,t)=>{
   const u=s*2-1,k=sin(PI*t)**.8*width*(1-.04*(Math.round(24*t)%2)),w=u*k
   return [x+cos(angle)*t*len-sin(angle)*w,y+sin(angle)*t*len+cos(angle)*w,z+dz*t+.22*sin(t*PI)+k*(abs(u)*.33+u*.43)]
  })
 }
 return parts
}
