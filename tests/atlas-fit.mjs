import {fitAtlas,image,legacyFit,lua} from '../kit/atlas/fit.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const W=80, background=[15,21,32],mint=[90,223,197],gold=[255,194,94],blue=[72,118,204]
const dot=(x,y,r)=>x*x+y*y<=r*r
const spark=(x,y,r)=>Math.max(Math.abs(x),Math.abs(y))+3.2*Math.min(Math.abs(x),Math.abs(y))<r
const cases={
  silhouette:(x,y)=>dot(x,y,30)&&!dot(x,y,24)?mint:background,
  ornament:(x,y)=>spark(x,y,19)?gold:spark(x-20,y+20,10)||spark(x+20,y-20,10)?mint:background,
  composite:(x,y)=>spark(x,y,15)?gold:dot(x,y,19)?blue:dot(x,y,30)&&!dot(x,y,24)?mint:background
}
function target(fn){
  const data=new Uint8ClampedArray(W*W*4)
  for(let y=0;y<W;y++)for(let x=0;x<W;x++){
    const col=[0,0,0]
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const s=fn(x+(i+.5)/4-40,y+(j+.5)/4-40)
      for(let c=0;c<3;c++)col[c]+=s[c]/16
    }
    data.set([...col,255],(y*W+x)*4)
  }
  return {width:W,height:W,data}
}
const dir='evidence/fit/'
mkdirSync(dir,{recursive:true})
const table=[],sheet={width:W*4,height:W*3,data:new Uint8ClampedArray(W*4*W*3*4)}
function place(row,col,a){
  for(let i=0;i<W;i++)sheet.data.set(a.data.slice(i*W*4,(i+1)*W*4),((row*W+i)*W*4+col*W)*4)
}
for(const [name,fn] of Object.entries(cases)){
  const input=target(fn),prefix=dir+name
  image.savePngFile(prefix+'.png',input)
  const count=name==='silhouette'?2:4
  const t=performance.now()
  const legacy=await legacyFit({input:prefix+'.png',count:count-1,modes:[1,2,3],alpha:255,workSize:80,background})
  const dt=performance.now()-t
  const old={psnr:image.psnr(legacy.preview,input),rmse:image.rmse(legacy.preview,input),ms:dt,controls:legacy.primitives.length}
  const pair=[false,true].map(expanded=>{
    const tries=Array.from({length:3},()=>fitAtlas(input,{count,expanded,background})).sort((a,b)=>a.ms-b.ms)
    return tries[1]
  })
  const brief=r=>({psnr:r.psnr,rmse:r.rmse,ms:r.ms,controls:r.controls.length,ids:r.controls.map(x=>x.id)})
  const entry={name,width:W,height:W,count,legacy:old,three:brief(pair[0]),expanded:brief(pair[1])}
  console.log(JSON.stringify(entry))
  assert.equal(old.controls,count)
  for(const r of pair)assert.equal(r.controls.length,count)
  assert(pair[1].psnr>pair[0].psnr)
  ;[input,legacy.preview,...pair.map(x=>x.preview)].forEach((v,i)=>place(table.length,i,v))
  writeFileSync(prefix+'.lua',lua(pair[1].controls))
  writeFileSync(prefix+'-legacy.json',JSON.stringify(legacy.primitives))
  table.push(entry)
}
image.savePngFile(dir+'sheet.png',sheet)
writeFileSync(dir+'bench.json',JSON.stringify(table,null,2)+'\n')
