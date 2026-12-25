import {createStage} from './stage.mjs'
import {degrees,paired,sync,directions,valid,endpoint} from './sync.mjs'
const $=s=>document.querySelector(s), c=$('#hud').getContext('2d')
c.scale(1.2,1.2)
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const colors=['#31adff','#ff8637'], types=['#39deb7','#facc5b','#be9aff']
const bins=[300,600,900], keys=new Set()
const players=colors.map((color,i)=>({i,color,base:i?850:350,keys:i?['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter']:['KeyA','KeyD','KeyW','KeyS','KeyF']}))
let items,remaining,state,spawn,sequence,paused=false,previous=performance.now()
const dialog=$('dialog')
let reference=false
$('#reference').onclick=()=>{
 reference=!reference
 $('#reference').textContent=reference?'Trở về điều khiển':'Xem tư thế Sync'
 $('#settings').blur()
}
function reset(mode){
 state=mode;remaining=30;spawn=1.2;sequence=0
 items=Array.from({length:10},(_,i)=>({x:53+i*121,y:i%2?404:345,t:[0,2,1,0,1,2,0,2,1,0][i],a:Math.sin(i*17+1)*.48}))
 for(const p of players)Object.assign(p,{x:p.i?736:464,y:392,score:0,held:null,flash:0})
}
reset('ready')
$('#start').disabled=true
$('#message').textContent='Đang tải SO-101…'
const stage=await createStage(players,bins,types).catch(err=>{
 $('#message').textContent='Không tải được mô hình 3D · Kiểm tra WebGL'
 throw err
})
$('#start').disabled=false
function target(p){
 let nearest=null,radius=80
 for(const item of items){
  const d=Math.hypot(item.x-p.tx,item.y-p.ty)
  if(d<=radius){nearest=item;radius=d}
 }
 return nearest
}
function grip(p){
 stage.pose(p)
 if(state!=='play'||paused)return
 if(!p.held){
  const o=target(p)
  if(o){p.held=o;items.splice(items.indexOf(o),1)}
  else feedback(p,'Trượt',false)
 }else{
  const index=bins.findIndex(x=>Math.abs(x-p.tx)<=116&&p.ty>=98&&p.ty<=261)
  const good=index===p.held.t
  if(good)p.score++
  feedback(p,good?'+1':index<0?'Ngoài thùng':'Sai thùng',good)
  p.held=null
 }
}
function feedback(p,text,good){Object.assign(p,{notice:text,good,fx:p.x,fy:p.y,flash:.72})}
function begin(){
 if(paused||reference)return
 reset('play');previous=performance.now()
 $('#start').blur()
}
$('#start').onclick=begin
window.onkeydown=e=>{
 if(dialog.open||e.altKey||e.ctrlKey)return
 if(e.code==='Space'&&state!=='play'){e.preventDefault();if(!e.repeat)begin();return}
 if(!players.some(p=>p.keys.includes(e.code))&&!['KeyQ','KeyE','Comma','Period'].includes(e.code))return
 e.preventDefault()
 keys.add(e.code)
 for(const p of players)if(!p.port&&e.code===p.keys[4]&&!e.repeat)grip(p)
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>keys.clear()
function update(dt,now){
 const missing=players.filter(p=>p.port&&(!p.cal||!p.raw||now-p.last>550))
 const skew=players.every(p=>p.port&&p.raw)&&Math.abs(players[0].last-players[1].last)>150
 paused=dialog.open||reference||document.hidden||missing.length>0||skew
 const end=state==='end'
 const [a,b]=players.map(p=>p.score)
 $('#action').hidden=reference||state==='play'&&!paused
 $('#start').hidden=paused
 $('#start').textContent=end?'↻　Chơi lại':'▶　Bắt đầu'
 $('#message').textContent=missing.length?'Chờ '+missing.map(p=>p.port+(p.cal?'':' · cần lấy mốc')).join(' / '):skew?'Chờ đồng bộ hai tay':end?(a===b?'Hòa':a>b?'Xanh thắng':'Cam thắng')+'  '+a+' – '+b:''
 for(const p of players){
  if(reference){
   p.q=endpoint(p.arm.axes)
   p.arm.pose(p.q)
   p.ring.visible=false
   continue
  }
  p.ring.visible=true
  if(p.port&&p.cal&&p.raw&&now-p.last<=550){
   p.q=degrees(p.raw,p.cal)
   stage.pose(p)
   const closed=p.q[5]<22||(!!p.closed&&p.q[5]<35)
   if(!paused&&p.closed!=null&&closed!==p.closed&&closed===!p.held)grip(p)
   p.closed=closed
  }else if(!p.port&&!paused&&!end){
   const [l,r,u,d]=p.keys.map(k=>+keys.has(k))
   const roll=Number(keys.has(p.i?'Period':'KeyE'))-Number(keys.has(p.i?'Comma':'KeyQ'))
   p.roll=clamp((p.roll??(p.i?-82:82))+roll*dt*100,-157,162)
   const speed=510*Math.min(dt,.06)/Math.max(1,Math.hypot(r-l,d-u))
   p.x=clamp(p.x+(r-l)*speed,45,1155);p.y=clamp(p.y+(d-u)*speed,120,498)
  }
 }
 if(!reference)for(const p of players)if(!p.port||!p.raw||!p.cal||now-p.last>550)stage.pose(p)
 if(paused||state!=='play')return
 remaining=Math.max(0,remaining-dt)
 if(!remaining){state='end';return}
 for(const p of players)p.flash-=dt
 for(const o of items)o.x+=94*dt
 items=items.filter(o=>o.x<1250)
 spawn-=dt
 if(spawn<=0){
  items.push({x:-45,y:sequence++%2?345:404,t:Math.floor(Math.random()*3),a:Math.random()-.5})
  spawn+=1.29
 }
}
function box(x,y,w,h,r,fill,stroke,l=2){
 c.beginPath();c.roundRect(x,y,w,h,r);paint(fill,stroke,l)
}
function paint(fill,stroke,l){
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=l;c.stroke()}
}
function label(s,x,y,size,col='#fff',align='center'){
 c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.font='800 '+size+'px "Segoe UI",sans-serif';c.fillText(s,x,y)
}
function dot(x,y,r,fill){c.beginPath();c.arc(x,y,r,0,7);paint(fill)}
function hud(){
 box(0,0,1200,79,0,'#101e29')
 for(const p of players){
  const x=p.i?1149:51
  dot(x,39,24,p.color);label('0'+(p.i+1),x,39,21,'#10212d')
  const side=p.i?'right':'left',pos=p.i?1105:95
  label(p.i?'ĐỘI CAM':'ĐỘI XANH',pos,p.held?27:40,23,p.color,side)
  if(p.held)label('Giữ · '+['Chai nhựa','Giấy','Sắt vụn'][p.held.t],pos,56,16,types[p.held.t],side)
  label(String(p.score).padStart(2,'0'),p.i?905:295,38,42)
  box(p.i?700:350,36,150,8,4,'#35454f')
  const w=remaining*5
  box(p.i?700:500-w,36,w,8,4,remaining<=5?'#ff6757':'#d8fb57')
 }
 label('0:'+String(Math.ceil(remaining)).padStart(2,'0'),600,37,48,remaining<=5?'#ff6757':'#edffbf')
 for(const p of players)if(p.flash>0){
  const x=clamp(p.fx,70,1130),y=Math.max(95,p.fy-75+40*p.flash)
  box(x-66,y-18,132,36,14,'#0b1726');label(p.notice,x,y,17,p.good?'#daff68':'#ffa589')
 }
}
function loop(now){
 update((now-previous)/1000,now);previous=now
 for(const p of players){
  const item=!p.held&&!paused&&state==='play'&&target(p)
  p.highlight.visible=!!item
  if(item)p.highlight.position.set(item.x,-item.y,16)
 }
 stage.draw(items,30-remaining)
 c.clearRect(0,0,1200,670)
 bins.forEach((x,i)=>label(['CHAI NHỰA','GIẤY','SẮT VỤN'][i],x,207,18,'#101e29'))
 hud()
 if(reference){
  box(285,575,630,68,12,'#101e29')
  label('Mốc Sync   ·   Đế +110°   Vai −100°   Khuỷu +96,8°',600,595,18)
  label('Cổ tay −95°   Xoay +162,8°   Kẹp +100°',600,622,18)
 }
 requestAnimationFrame(loop)
}
function status(p){
 const online=performance.now()-p.last<=550
 const text=p.port?p.port+(!online?' · đang thử lại':p.cal?' · 6 khớp':p.first?' · cần nhận chiều':' · cần Sync'):p.i?'← ↑ ↓ →　Di chuyển　 Enter　Gắp / thả':'W A S D　Di chuyển　 F　Gắp / thả'
 $(p.i?'#right':'#left').textContent=text
 p.out.textContent=text+(p.port&&online?'　'+(p.cal?p.q.map(x=>Math.round(x)+'°'):p.raw).join(' / '):'')+(p.note||'')
}
function connect(p,name){
 p.stream?.close()
 p.port=name;p.last=-Infinity;p.closed=null;p.raw=null;p.first=null;p.note='';p.history=[]
 p.cal=JSON.parse(localStorage.getItem('six:'+p.i+':'+name)||'null')
 localStorage.setItem('port'+p.i,name)
 if(name){
  const stream=p.stream=new EventSource('/'+name)
  stream.onerror=()=>{p.last=-Infinity;p.closed=null;p.history=[]}
  stream.onmessage=e=>{
   const raw=e.data.split(',').map(Number)
   if(!valid(raw)){stream.onerror();return}
   if(performance.now()-p.last>550){p.closed=null;p.history=[]}
   p.last=performance.now();p.raw=raw
   p.history.push({raw,t:p.last})
   if(p.history.length>5)p.history.shift()
  }
 }
 status(p)
}
function calibrate(group,second){
 try{
  const now=performance.now()
  if(group.some(p=>!p.port))throw Error('Chọn COM trước')
  if(group.length===2&&!paired(group[0].history.at(-1),group[1].history.at(-1),now))throw Error('Đợi hai tay có mẫu đồng bộ')
  const profiles=group.map(p=>{
   if(second&&!p.first)throw Error('Sync trước khi nhận chiều')
   return second?directions(p.history,now,p.first,p.arm.axes):sync(p.history,now,p.arm.axes)
  })
  group.forEach((p,i)=>{
   p.closed=null
   if(second){
    p.cal=profiles[i];p.first=null;p.note=' · Đã lưu'
    localStorage.setItem('six:'+p.i+':'+p.port,JSON.stringify(p.cal))
   }else{
    p.first=profiles[i];p.cal=null;p.note=' · Đã lấy mốc'
    localStorage.removeItem('six:'+p.i+':'+p.port)
   }
  })
 }catch(e){for(const p of group)p.note=' · '+e.message}
 group.forEach(status)
}
$('#both').onclick=()=>calibrate(players,false)
$('#direction').onclick=()=>calibrate(players,true)
for(const p of players){
 const row=document.createElement('div')
 row.innerHTML='<b style="color:'+p.color+'">'+(p.i?'Cam':'Xanh')+'</b>　<select aria-label="Cổng '+(p.i+1)+'"></select> <button>Sync</button> <button>Nhận chiều</button><output></output>'
 $('article').append(row)
 p.out=row.querySelector('output');p.select=row.querySelector('select')
 p.select.onchange=()=>{
  const name=p.select.value
  if(name&&players[1-p.i].port===name){p.select.value=p.port;p.note=' · Cổng đã dùng';return}
  connect(p,name)
 }
 row.querySelectorAll('button').forEach((btn,j)=>btn.onclick=()=>calibrate([p],j===1))
 stage.pose(p)
 connect(p,localStorage.getItem('port'+p.i)||'')
}
function scan(){
 const source=new EventSource('/ports')
 source.onerror=()=>{source.close();$('#scan').textContent='Thử quét lại'}
 source.onmessage=e=>{
  source.close()
  const names=e.data.split(',').filter(n=>/^COM\d+$/.test(n))
  for(const p of players){
   p.select.replaceChildren(new Option('Bàn phím',''))
   for(const n of new Set([...names,...(p.port?[p.port]:[])]))p.select.add(new Option(n,n))
   p.select.value=p.port
  }
  $('#scan').textContent=names.length?'Quét COM':'Không thấy COM · Quét lại'
 }
}
$('#settings').onclick=()=>{keys.clear();if(reference)$('#reference').click();dialog.showModal();scan()}
dialog.onclose=()=>{previous=performance.now();$('#settings').blur()}
$('#close').onclick=()=>dialog.close()
$('#scan').onclick=scan
document.onvisibilitychange=()=>{previous=performance.now()}
setInterval(()=>players.forEach(status),200)
requestAnimationFrame(loop)
