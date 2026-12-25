import * as T from 'three'
import {robot} from './robot.mjs'
const rad=Math.PI/180,scale=1710
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
// SO-101 planar links measured between the URDF joint origins, in metres.
export function reach(p){
 const dx=p.x-p.base,dy=552-p.y,r=Math.hypot(dx,dy)/scale
 const a=.116,b=.135,c=.1594
 const pitch=clamp(-73+Math.max(0,r-.18)*280,-73,-16)*rad
 const x=r-.0304-c*Math.cos(pitch),z=(p.held?.084:.058)-.1166-c*Math.sin(pitch)
 const bend=Math.acos(clamp((x*x+z*z-a*a-b*b)/(2*a*b),-1,1))
 const upper=Math.atan2(z,x)+Math.atan2(b*Math.sin(bend),a+b*Math.cos(bend))
 const shoulder=76.03-upper/rad,elbow=bend/rad-73.82
 return [Math.atan2(dx,dy)/rad,shoulder,elbow,-2.84-pitch/rad-shoulder-elbow,p.roll||0,p.held?10:47]
}
export async function createStage(players,bins,types){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-600,600,335,-335,1,5000)
 cam.position.set(600,-985,3000);cam.up.set(0,0,1);cam.lookAt(600,-335,0)
 const renderer=new T.WebGLRenderer({canvas:document.querySelector('#world'),antialias:true})
 renderer.shadowMap.enabled=true
 const sky=new T.HemisphereLight(0xe4f3ff,0x91a1bd,1.65)
 sky.position.set(0,0,1);scene.add(sky)
 const sun=new T.DirectionalLight(0xfff6df,2.2)
 sun.position.set(345,-530,1300);sun.target.position.set(600,-330,0)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-810,right:810,top:700,bottom:-700,near:10,far:2300})
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=1.7
 scene.add(sun,sun.target)
 const materials=new Map(),cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,24)
 function mesh(parent,g,color,x,y,z,w,h,d){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.61,metalness:.17}))
  const m=new T.Mesh(g,materials.get(color));m.scale.set(w,h,d)
  m.position.set(x,-y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m
 }
 const box=(x,y,z,w,h,d,col,parent=scene)=>mesh(parent,cube,col,x,y,z,w,h,d)
 function cyl(x,y,z,r,h,col,parent=scene){
  const m=mesh(parent,tube,col,x,y,z,r,h,r);m.rotation.x=Math.PI/2;return m
 }
 const steel=0x647988,dark=0x162631,metal=0xa1b0bb
 for(let i=0;i<12;i++)for(let j=0;j<8;j++)box(i*110+5,j*110,-82,109,109,12,(i+j)%2?0x344654:0x30414e)
 for(const side of [0,1]){
  const edge=x=>side?1200-x:x
  for(let i=0;i<3;i++){
   const x=edge(18+i*28)
   cyl(x,170,-35,13,250,steel).rotation.x=0
   for(const y of [114,235])cyl(x,y,-35,16,14,metal).rotation.x=0
  }
  box(edge(90),598,-50,202,145,46,dark)
  for(let k=0;k<12;k++)box(edge(90),543+k*10,-23,160,5,9,steel)
  for(let i=0;i<8;i++)box(edge(12+i*22),510,-45,10,25,5,0xffb822).rotation.z=.45
 }
 for(const y of [285,466]){
  box(600,y,-32,1240,20,85,steel)
  box(600,y,12,1240,4,4,metal)
  for(let x=18;x<1200;x+=65)cyl(x,y,11,5,5,dark)
 }
 box(600,375,-38,1300,166,70,dark)
 const tracks=Array.from({length:18},()=>{const g=new T.Group();scene.add(g)
  box(0,375,-4,78,157,8,0x283641,g)
  for(const y of [306,445])box(0,y,1,60,4,2,steel,g)
  for(const s of [-1,1])box(0,375+s*7,1,22,5,1,0x526876,g).rotation.z=s*.65
  return g
 })
 function prop(t){
  const g=new T.Group()
  const block=(...args)=>box(...args,g),disc=(...args)=>cyl(...args,g)
  if(t===0){
   for(const [y,r,h,col] of [[6,16,46,0x52e5ea],[-17,12,8,0xa5fffb],[-25,7,10,0x98fff8],[-32,9,7,0x10c28a],[5,17,20,0x009669],[10,17.3,4,0xf1ffeb]]){
    disc(0,y,17,r,h,col).rotation.x=0
   }
  }else if(t===1){
   for(let j=0;j<5;j++)block(0,0,2+j*4,48,56,3.8,j===4?0xfffcec:0xd8d9ce).rotation.z=.025*j
   block(0,0,11,53,9,23,0xf8b81e)
   for(let i=0;i<3;i++)block(0,-10-i*5,20,33,2,1,steel)
  }else{
   block(0,0,8,58,16,14,metal).rotation.z=.43
   for(const [x,y,r,z] of [[-10,-9,16,21],[14,10,13,25]]){
    disc(x,y,z,r,10,0x909bac);disc(x,y,z+6,r*.45,3,dark)
    for(let j=0;j<4;j++)block(x,y,z,r*2.4,7,9,0x909bac).rotation.z=j*Math.PI/4
   }
  }
  return g
 }
 const models=types.map((_,i)=>prop(i))
 bins.forEach((x,i)=>{
  const col=types[i]
  box(x,167,-62,224,140,27,dark)
  for(const s of [-1,1]){
   box(x+s*108,167,-9,12,148,116,col)
   box(x,167+s*68,-9,219,12,116,col)
  }
  box(x,215,47,220,39,10,col)
  const sample=models[i].clone();scene.add(sample);sample.position.set(x,-149,0);sample.rotation.z=-.2
  for(const u of [-94,94])cyl(x+u,215,54,5,4,dark)
 })
 const modelsByPlayer=await Promise.all(players.map(p=>robot(p.color)))
 for(const p of players){
  p.arm=modelsByPlayer[p.i]
  const root=p.arm.root
  root.scale.setScalar(scale);root.rotation.z=Math.PI/2;root.position.set(p.base,-552-.0388353*scale,-47)
  root.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true})
  scene.add(root)
  cyl(p.base,582,-65,99,30,dark);cyl(p.base,582,-51,93,7,p.color)
  cyl(p.base,582,-48,83,5,steel)
  p.ring=new T.Mesh(new T.RingGeometry(32,36,40),new T.MeshBasicMaterial({color:p.color,depthTest:false}))
  p.ring.renderOrder=10;scene.add(p.ring)
  p.highlight=p.ring.clone()
  p.highlight.scale.setScalar(p.i?1.36:1.2)
  scene.add(p.highlight)
 }
 const tip=new T.Vector3(),pool=types.map(()=>[])
 function pose(p){
  p.q=p.port&&p.cal&&p.raw?p.q:reach(p)
  p.arm.pose(p.q)
  p.arm.tip.getWorldPosition(tip)
  p.tx=tip.x;p.ty=-tip.y;p.tz=tip.z
  if(p.port){p.x=p.tx;p.y=p.ty}
  p.ring.position.set(p.tx,-p.ty,p.ty<250?52:5)
 }
 function draw(items,time){
  const count=[0,0,0]
  function show(o,x,y,z){
   const row=pool[o.t],i=count[o.t]++
   if(!row[i]){row[i]=models[o.t].clone();scene.add(row[i])}
   row[i].visible=true;row[i].position.set(x,-y,z);row[i].rotation.z=o.a
  }
  for(const row of pool)for(const m of row)m.visible=false
  for(const o of items)show(o,o.x,o.y,2)
  for(const p of players)if(p.held)show(p.held,p.tx,p.ty,p.tz-18)
  tracks.forEach((g,i)=>g.position.x=i*80-95+(time*94)%80)
  renderer.render(scene,cam)
 }
 return {pose,draw}
}
