import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {createInterface} from 'node:readline'
const active=new Map()
export const server=createServer(async(req,res)=>{
 const host='127.0.0.1:'+server.address().port
 const route=req.url.slice(1)||'index.html'
 if(req.headers.host!==host||req.method!=='GET')return res.writeHead(403).end()
 if(/^COM[1-9]\d{0,3}$/.test(route)||route==='ports'){
  if(req.headers['sec-fetch-site']!=='same-origin'||(req.headers.origin&&req.headers.origin!=='http://'+host)||req.headers.accept!=='text/event-stream')return res.writeHead(403).end()
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'})
  res.write('retry: 1500\n\n')
  if(active.has(route))return res.end()
  const child=spawn(process.env.GAME_PS||'pwsh.exe',['-NoProfile','-NonInteractive','-File','./reader.ps1',route],{cwd:import.meta.dirname,windowsHide:true})
  active.set(route,child)
  let last=Date.now()
  const watchdog=setInterval(()=>{if(Date.now()-last>3500)child.kill()},500)
  createInterface({input:child.stdout}).on('line',line=>{
   last=Date.now()
   res.write('data: '+line+'\n\n')
  })
  child.stderr.on('data',b=>console.error(String(b)))
  child.on('error',console.error)
  res.on('close',()=>child.kill())
  child.on('close',()=>{active.delete(route);clearInterval(watchdog);res.end()})
  return
 }
 const type=/^(game|robot|stage|sync|bus)\.mjs$|^vendor\/(three\.module|three\.core|STLLoader)\.js$/.test(route)?'text/javascript':
 /^assets\/[\w-]+\.stl$/.test(route)?'application/octet-stream':
 {'index.html':'text/html','robot.urdf':'application/xml','style.css':'text/css'}[route]
 try{
  if(typeof type!=='string')throw Error()
  const data=await readFile(new URL(route,import.meta.url))
  res.setHeader('Content-Type',type+'; charset=utf-8')
  res.setHeader('X-Frame-Options','DENY')
  res.end(data)
 }catch{res.writeHead(404).end()}
}).listen(Number(process.env.PORT??8042),'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+server.address().port
 console.log(url)
 if(process.argv.includes('--open'))spawn('explorer.exe',[url])
})
process.on('exit',()=>{for(const child of active.values())child.kill()})
