const esbuild=require('esbuild'),fs=require('fs')
const base={bundle:true,minify:true,loader:{'.webp':'dataurl','.jpg':'dataurl'}}
function split(key,code){
 esbuild.buildSync({...base,stdin:{contents:code,resolveDir:__dirname},outfile:key+'.min.js'})
}
split('watercolor',"import art from './watercolor.js'; window.roseArt=art")
split('studio-kit',"import {createStudio} from './studio.js';window.roseStudio=createStudio")
for(const name of ['model','fabric'])split(name,"import {parts,occlusion} from './"+name+".js';window."+name+"Kit={parts,occlusion}")
// Baku's enamel meshes, indexed with lossless Int16 coordinates (avoids Uint8 wrap on ±1.35 wing tips).
const {parts,palette}=require('./wings.json')
const base64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64')
let groups=parts.map(({v,f,k,side})=>{
 const ids=new Map(),pos=[],col=[],indices=[]
 f.forEach((face,i)=>face.forEach(idx=>{
  const key=idx*10+k[i]
  if(!ids.has(key)){
   ids.set(key,col.length)
   pos.push(...v[idx].map(x=>Math.max(-32767,Math.min(32767,Math.round(x*10000)))))
   col.push(k[i])
  }
  indices.push(ids.get(key))
 }))
 return [side,base64(new Int16Array(pos)),base64(new Uint8Array(col)),base64(new Uint16Array(indices))]
})
esbuild.buildSync({...base,entryPoints:['app.js'],outfile:'bundle.js',define:{BAKU_WINGS:JSON.stringify({groups,palette})}})
