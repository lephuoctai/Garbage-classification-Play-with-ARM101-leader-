import * as T from 'three'
import {STLLoader} from './vendor/STLLoader.js'



export const names=['Xoay đế','Nâng vai','Gập khuỷu','Gập cổ tay','Xoay cổ tay','Kẹp']
const keys=['shoulder_pan','shoulder_lift','elbow_flex','wrist_flex','wrist_roll','gripper']
const xyz=s=>s.split(/\s+/).map(Number)
function place(obj,node){
 const o=node.querySelector('origin'),[r,p,y]=xyz(o.getAttribute('rpy'))
 obj.position.set(...xyz(o.getAttribute('xyz')))
 obj.rotation.set(r,p,y,'ZYX')
 return obj
}
const cache={}
export async function robot(color){
 const xml=new DOMParser().parseFromString(await (await fetch('robot.urdf')).text(),'application/xml')
 const links={},loader=new STLLoader(),pending=[]
 for(const link of xml.querySelectorAll('robot > link')){
  const group=links[link.getAttribute('name')]=new T.Group()
  for(const v of link.querySelectorAll('visual')){
   const path=v.querySelector('mesh').getAttribute('filename')
   const black=v.querySelector('material').getAttribute('name')==='sts3215'
   cache[path]??=loader.loadAsync(path)
   pending.push(cache[path].then(g=>group.add(place(new T.Mesh(g,new T.MeshStandardMaterial({color:black?0x273342:color,roughness:.52})),v))))
  }
 }
 const joints={}
 for(const j of xml.querySelectorAll('robot > joint')){
  const origin=place(new T.Group(),j),child=links[j.querySelector('child').getAttribute('link')]
  links[j.querySelector('parent').getAttribute('link')].add(origin)
  origin.add(child)
  if(j.getAttribute('type')==='fixed')continue
  const limit=j.querySelector('limit')
  joints[j.getAttribute('name')]={child,axis:new T.Vector3(...xyz(j.querySelector('axis').getAttribute('xyz'))),min:+limit.getAttribute('lower')*180/Math.PI,max:+limit.getAttribute('upper')*180/Math.PI}
 }
 await Promise.all(pending)

 const axes=keys.map(k=>joints[k])
 return {axes,root:links.base_link,tip:links.gripper_frame_link,pose(values){
  axes.forEach(({child,axis,min,max},i)=>child.quaternion.setFromAxisAngle(axis,Math.max(min,Math.min(max,values[i]))*Math.PI/180))

 }}
}
