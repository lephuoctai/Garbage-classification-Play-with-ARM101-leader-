import {angle,jointAngle} from './bus.mjs'
export const valid=v=>Array.isArray(v)&&v.length===6&&v.every(x=>Number.isInteger(x)&&x>=0&&x<=4095)
// Clockwise seen from above the base and from the jaw toward the wrist.
export const ends=['max','min','max','min','max','max']
export function endpoint(axes){
 return ends.map((side,i)=>axes[i][side])
}
export function sync(history,now,axes){
 const reference=endpoint(axes)
 if(history.length<5||history.some(({raw,t})=>!valid(raw)||now-t>500||now<t)||now-history.at(-1).t>150)throw Error('Chờ đủ 5 mẫu mới')
 const zero=reference.map((_,i)=>{
  const values=history.map(f=>f.raw[i])
  if(Math.max(...values)-Math.min(...values)>4)throw Error('Giữ yên ID '+(i+1))
  return Math.round(values.reduce((x,y)=>x+y)/values.length)
 })
 return {zero,reference,sign:zero.map(()=>1)}
}
export function degrees(raw,p){
 if(!valid(raw)||!valid(p.zero)||!Array.isArray(p.sign)||p.sign.length!==6||!p.sign.every(x=>x===1||x===-1)||!Array.isArray(p.reference)||p.reference.length!==6||!p.reference.every(Number.isFinite))throw Error('Sai hồ sơ')
 return raw.map((x,i)=>jointAngle(x,p.zero[i],p.sign[i],p.reference[i]))
}
export function paired(a,b,now){
 return [a,b].every(f=>f&&valid(f.raw)&&now>=f.t&&now-f.t<=150)&&Math.abs(a.t-b.t)<=75
}
export function directions(history,t,profile,axes){
 const raw=sync(history,t,axes).zero
 const sign=raw.map((v,i)=>{
  const d=angle(v,profile.zero[i],1)
  if(Math.abs(d)<2||Math.abs(d)>90)throw Error('ID '+(i+1)+' cần rời mốc 2–90°, không cần canh chính xác')
  return Math.sign(d)*(ends[i]==='max'?-1:1)
 })
 return {...profile,sign}
}
