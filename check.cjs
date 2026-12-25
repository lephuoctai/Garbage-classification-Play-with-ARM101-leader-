const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 process.env.PORT='0'
 const {server}=await import('./server.mjs')
 let browser
 try{
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1180,height:800}})
 const errors=[];page.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url(),r.request().headers())})
 page.on('pageerror',e=>{errors.push(e);console.error(e)})
 page.setDefaultTimeout(9500)
 const url='http://127.0.0.1:'+server.address().port
 await page.route('**/game.mjs',async route=>{
  const res=await route.fetch()
  await route.fulfill({response:res,body:(await res.text())+'\nwindow.test={grip,stage,calibrate,connect,players,items:()=>items,state:()=>state,time:()=>remaining,fast:()=>remaining=.1}'})
 })
 await page.goto(url)
 await page.waitForFunction(()=>window.test)
 await page.waitForTimeout(200)
 if(process.env.UPDATE_PREVIEW==='1')await page.screenshot({path:'preview.png'})
 const reach=await page.evaluate(()=>test.players.map(p=>[300,600,900].map(x=>{
   p.x=x;p.y=175;p.held={t:0,a:0};test.stage.pose(p)
   const err=Math.hypot(x-p.tx,175-p.ty)
   p.held=null;return Math.round(err)
 })))
 console.log('Bin reach errors',reach)
 assert(reach.flat().every(v=>v<50))
 await page.click('#reference')
 await page.waitForFunction(()=>test.players.every(p=>p.q[5]>99))
 await page.click('#reference')
 await page.click('#settings')
 await page.waitForFunction(()=>document.querySelector('select').options.length>0)
 console.log(await page.locator('select').first().innerText())
 await page.click('#close')
 await page.click('#start')
 await page.keyboard.down('w');await page.keyboard.down('ArrowUp')
 await page.waitForTimeout(120)
 await page.keyboard.up('w');await page.keyboard.up('ArrowUp')
 assert(await page.evaluate(()=>test.players.every(p=>p.y<450)))
 await page.evaluate(()=>test.players.forEach((p,i)=>{
  const o=test.items()[i+2];p.x=o.x;p.y=o.y
  window.dispatchEvent(new KeyboardEvent('keydown',{code:p.keys[4]}))
 }))

 assert(await page.evaluate(()=>test.players.every(p=>p.held)))
 await page.evaluate(()=>test.players.forEach((p,i)=>{p.x=300+300*((p.held.t+i)%3);p.y=160}))
 await page.keyboard.press('f');await page.keyboard.press('Enter')
 assert.deepEqual(await page.evaluate(()=>test.players.map(p=>p.score)),[1,0])
 await page.evaluate(()=>test.fast())
 await page.waitForFunction(()=>test.state()==='end')
 await page.keyboard.press('Space')
 assert(await page.evaluate(()=>test.time()>29&&test.players.every(p=>!p.score)))
 const streams=new Map(),attempts=[0,0]
 const frames=[[2300,2100,2000,2500,2100,2000],[2100,2300,2200,2400,2000,2200]]
 const original=server.listeners('request')[0]
 server.off('request',original).on('request',(req,res)=>{
  const i=['/COM9998','/COM9999'].indexOf(req.url)
  if(i<0)return original(req,res)
  attempts[i]++
  streams.set(i,res)
  res.writeHead(200,{'Content-Type':'text/event-stream'})
  res.write('retry: 1800\n\n')
  const ticker=setInterval(()=>res.write('data: '+frames[i].join(',')+'\n\n'),25)
  res.on('close',()=>clearInterval(ticker))
 })
 await page.evaluate(()=>test.players.forEach((p,i)=>test.connect(p,'COM'+(9998+i))))
 await page.waitForFunction(()=>{
  test.calibrate(test.players,false)
  return test.players.every(p=>p.first)
 })
 frames.forEach((f,i)=>f.forEach((v,j)=>f[j]+=i?100:-100))
 await page.waitForFunction(()=>{
  test.calibrate(test.players,true)
  return test.players.every(p=>p.cal)
 })
 const sample=()=>page.evaluate(()=>test.players.map(p=>p.arm.axes.map(a=>a.child.quaternion.z)))
 await page.waitForFunction(()=>test.players.every(p=>p.q[5]>80))
 const first=await sample()
 frames[0]=frames[0].map(x=>x-150)
 await page.waitForFunction(()=>test.players[0].q[5]<82)
 const second=await sample()
 assert(first[0].every((q,i)=>q!==second[0][i]))
 assert.deepEqual(first[1],second[1])
 frames[1]=frames[1].map(x=>x+150)
 await page.waitForFunction(()=>test.players[1].q[5]<82)
 const third=await sample()
 assert(second[1].every((q,i)=>q!==third[1][i]))
 assert.deepEqual(second[0],third[0])
 console.log('12 joints OK')
 const grab=await page.evaluate(()=>{
  const p=test.players[0],items=test.items(),pose=test.stage.pose
  const old=items.slice(),score=p.score
  try{
   test.stage.pose=()=>{}
   Object.assign(p,{tx:450,ty:350,tz:450,held:null})
   items.splice(0,items.length,{x:531,y:350,t:1})
   test.grip(p)
   const missed=!p.held
   items.push({x:373,y:350,t:2},{x:520,y:350,t:0})
   test.grip(p)
   const picked=p.held?.t
   Object.assign(p,{tx:300,ty:165,tz:500})
   test.grip(p)
   return [missed,picked,p.score-score]
  }finally{
   test.stage.pose=pose
   items.splice(0,items.length,...old)
   p.score=score
  }
 })
 assert.deepEqual(grab,[true,0,1])
 console.log('High grab, nearest item, range and drop OK')
 streams.get(1).end()
 await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('COM9999'))
 const stopped=await page.evaluate(()=>test.time())
 await page.waitForTimeout(250)
 assert.equal(await page.evaluate(()=>test.time()),stopped)
 await page.waitForFunction(t=>test.time()<t-.1,stopped)
 assert.deepEqual(attempts,[1,2])
 console.log('Reconnect attempts',attempts)
 assert.equal(errors.length,0)
 console.log('PASS')
 }finally{await browser?.close();server.close()}
})()
