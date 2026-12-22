const esbuild=require('esbuild'),fs=require('fs')
const base={bundle:true,minify:true,loader:{'.webp':'dataurl','.jpg':'dataurl'}}
function split(key,code){
 esbuild.buildSync({...base,stdin:{contents:code,resolveDir:__dirname},outfile:key+'.min.js'})
}
split('watercolor',"import art from './watercolor.js'; window.roseArt=art")
split('studio-kit',"import {createStudio} from './studio.js';window.roseStudio=createStudio")
split('local-rose',"import wide from './assets/morning.webp';import narrow from './assets/morning-small.webp';window.localRose={wide,narrow}")
for(const name of ['model','fabric'])split(name,"import {parts,occlusion} from './"+name+".js';window."+name+"Kit={parts,occlusion}")
// Baku's enamel meshes, indexed and quantized for the browser.
const {parts,palette}=require('./wings.json')
const base64=a=>Buffer.from(a.buffer).toString('base64')
let groups=parts.map(({v,f,k,side})=>{
 const ids=new Map(),vertices=[],indices=[]
 f.forEach((face,i)=>face.forEach(idx=>{
  const key=idx*10+k[i]
  if(!ids.has(key)){ids.set(key,vertices.length/4);vertices.push(...v[idx].map(x=>Math.round(x*110)+128),k[i])}
  indices.push(ids.get(key))
 }))
 return [side,base64(new Uint8Array(vertices)),base64(new Uint16Array(indices))]
})
esbuild.buildSync({...base,entryPoints:['app.js'],outfile:'bundle.js',define:{BAKU_WINGS:JSON.stringify({groups,palette})}})
