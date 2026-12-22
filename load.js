const promises=new Map()
export function loadPart(name){
 if(!promises.has(name))promises.set(name,new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src=name+'.min.js'
  script.onload=resolve
  script.onerror=()=>{promises.delete(name);reject(new Error('Gagal memuat '+name))}
  document.head.append(script)
 }))
 return promises.get(name)
}
