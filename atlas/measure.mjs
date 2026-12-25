// Quantify the local Studio render policy. Keep RGBA out of the catalogue.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
const root=resolve(process.env.QXQY_SIM_ROOT||'H:/@home/h/miliastra-beyond-simulator')
const {createCanvas,loadImage}=createRequire(join(root,'package.json'))('@napi-rs/canvas')
const mod=p=>import(pathToFileURL(join(root,'studio/assets',p)))
const {supportsImageStretch,rasterizeSlices}=await mod('image-stretch.js')
const {drawPrimitiveShape}=await mod('primitives.js')
const primitives=['rect','circle','triangle','fourstar','fivestar','ring']
const read=p=>JSON.parse(readFileSync('evidence/sim/'+p+'.json'))
const sources=read('sources'), result={}
const round=x=>Math.round(x*1e4)/1e4
function measure(canvas){
  const {width:w,height:h}=canvas, ctx=canvas.getContext('2d')
  const {data}=ctx.getImageData(0,0,w,h)
  let l=w,r=0,t=h,b=0,n=0,soft=0,faint=0
  for(let i=0;i<w*h;i++){
    const a=data[i*4+3]
    if(a<24){if(a>=12)faint++;continue}
    if(a<230)soft++
    const x=i%w,y=Math.floor(i/w)
    l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);n++
  }
  if(!n) return {size:[w,h],box:null,count:0}
  const cw=r-l,ch=b-t
  return {size:[w,h],box:[l,t,r,b],pad:[l,t,w-r,h-b],offset:[(r+l-w)/2,(h-b-t)/2],
          ratio:round(cw/ch),fraction:[round(cw/w),round(ch/h)],fill:round(n/(w*h)),count:n,
          edge:l*t*(w-r)*(h-b)===0,soft,faint,centerClear:data[(Math.floor(h/2)*w+Math.floor(w/2))*4+3]<24}
}
for(const id of [...primitives.map((_,i)=>100001+i),...sources.still]){
  const primitive=primitives[id-100001]
  const {meta,pivot,etag}=primitive?{}:read(id)
  const img=primitive?null:await loadImage(join(sources.images,id+'.png'))
  const sliced=supportsImageStretch(meta)
  function render(w,h,useSlices=sliced){
    if(useSlices)return measure(rasterizeSlices(img,meta,w,h,createCanvas))
    const c=createCanvas(w,h),ctx=c.getContext('2d')
    if(img)ctx.drawImage(img,0,0,w,h)
    else {ctx.translate(w/2,h/2);drawPrimitiveShape(ctx,primitive,w,h)}
    return measure(c)
  }
  const base=render(80,80),wide=render(88,52),large=render(160,160)
  function residual(test){
    if(!base.box||!test.box)return null
    const err=test.box.map((x,i)=>round(Math.abs(x-base.box[i]*test.size[i%2]/80)))
    return Math.max(...err)
  }
  result[id]={mode:primitive?'proxy':sliced?'slice':'basic',primitive,
    pivot,border:sliced?meta.border:undefined,etag:etag?.replaceAll('"',''),
    raw:img?render(img.width,img.height,false):null,base,wide,large,
    maxError:[residual(wide),residual(large)]}
}
writeFileSync('evidence/images.json',JSON.stringify(result))
for(const mode of ['proxy','slice','basic']){
 const a=Object.values(result).filter(x=>x.mode===mode)
 console.log(mode,a.length,'empty',a.filter(x=>!x.base.box).length,'within 2px',a.filter(x=>x.maxError.every(d=>d!==null&&d<=2)).length)
}
