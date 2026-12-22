import {flower} from './wind-shape.js'
const parts=flower()
for(const ob of Array.from(C.scene.objects))D.objects.remove(ob,{do_unlink:true})
const mats=[[.89,.16,.12,1],[.12,.23,.04,1],[.06,.15,.025,1]].map((color,i)=>{
 const m=D.materials.new(['Coral silk','Leaf','Stem'][i])
 m.diffuse_color=color;m.roughness=.58
 return m
})
for(const {name,type,p,f} of parts){
 const me=D.meshes.new(name);me.from_pydata(p,[],f);me.update()
 me.materials.append(mats[type])
 me.polygons.foreach_set('use_smooth',new Uint8Array(f.length).fill(1))
 const ob=D.objects.new(name,me)
 C.scene.collection.objects.link(ob)
}
fs.write('wind-geometry.json',JSON.stringify(parts))
return parts.length
