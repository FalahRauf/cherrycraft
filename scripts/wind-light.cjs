const path=require('path')
const fs=require('fs'),parts=require(path.resolve(__dirname,'../src/js/wind-geometry.json'))
const p=[],f=[]
for(const part of parts){const start=p.length;for(let t of part.f)f.push(t.map(i=>i+start));p.push(...part.p)}
const n=p.length,W=576,buf=new Float32Array(W*W),x=new Float32Array(n),y=x.slice(),z=x.slice(),ao=x.slice()
const N=64, key=x.slice()
for(let s=0;s<2*N;s++){
 const angle=s*2.39996, radius=Math.sqrt((s%N)/N)
 const a=s<N?angle:2.84+.38*radius*Math.cos(angle)
 const co=Math.cos(a),si=Math.sin(a),v=s<N?.03+.97*s/N:.72+.21*radius*Math.sin(angle),h=Math.sqrt(1-v*v)
 for(let k=0;k<n;k++){
 const [u,b,c]=p[k]
 x[k]=W*.5+(-si*u+co*b)*150
 y[k]=W*.5+((co*u+si*b)*v-h*c)*150
 z[k]=(co*u+si*b)*h+v*c
 }
 buf.fill(-5)
 for(const [i,j,k] of f){
 const x0=x[i],y0=y[i],dx=x[j]-x0,dy=y[j]-y0,du=x[k]-x0,dv=y[k]-y0,det=dx*dv-dy*du
 if(Math.abs(det)<.00001)continue
 const u0=Math.ceil(Math.min(x0,x[j],x[k])),u1=Math.max(x0,x[j],x[k]),v0=Math.ceil(Math.min(y0,y[j],y[k])),v1=Math.max(y0,y[j],y[k])
 for(let yy=v0;yy<=v1;yy++)for(let xx=u0;xx<=u1;xx++){
 const l=((xx-x0)*dv-(yy-y0)*du)/det,m=((yy-y0)*dx-(xx-x0)*dy)/det
 if(l<0||m<0||l+m>1)continue
 const r=yy*W+xx
 buf[r]=Math.max(buf[r],z[i]+l*(z[j]-z[i])+m*(z[k]-z[i]))
 }
 }
 for(let k=0;k<n;k++){
 const dz=buf[Math.round(y[k])*W+Math.round(x[k])]-z[k]
 if(s<N)ao[k]+=dz>.016?.12*Math.exp(-dz*10):1
 else key[k]+=dz>.015?Math.exp(-dz*14)*.36:1
 }
}
const out=Buffer.from(ao.map((a,i)=>16*Math.round(15*a/N)+Math.round(15*key[i]/N)))
fs.writeFileSync(path.resolve(__dirname,'../src/js/wind-light.js'),'export default "'+out.toString('base64')+'"\n')
