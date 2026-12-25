import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {get} from './index.mjs'
const lib=process.env.QXQY_SHAPEFIT||'E:/h/plugins/dsh-forge-pack/kit/game-forge/qianxing/shapefit'
const mod=p=>import(pathToFileURL(join(lib,p+'.mjs')))
const {rasterizeCoverage}=await mod('raster')
export const image=await mod('image')
export const {fitImage:legacyFit}=await mod('fit')
const masks=JSON.parse(readFileSync(new URL('./data/masks.json',import.meta.url)))
const types=['rect','ellipse','triangle']
const samples=new Map(masks.map(({id,side,alpha4})=>{
  if(!get(id)?.eligible||side!==40)throw Error('未校验的拟合图元 '+id)
  const d=Buffer.from(alpha4,'base64')
  if(d.length*2!==side**2)throw Error('蒙版长度')
  return [id,Float32Array.from([...d].flatMap(n=>[(n>>4)/15,(n&15)/15]))]
}))
function tile(id,w,h){
  if(id<=100003){
    const p={type:types[id-100001],cx:w/2,cy:h/2,w,h,color:[0,0,0],angle:0,alpha:1}
    return rasterizeCoverage(p,{width:w,height:h}).coverage
  }
  const src=samples.get(id)
  const at=(x,y)=>src[Math.min(39,Math.max(0,y))*40+Math.min(39,Math.max(0,x))]
  return Float32Array.from({length:w*h},(_,i)=>{
    const u=(i%w+.5)*40/w-.5,v=(Math.floor(i/w)+.5)*40/h-.5
    const x=Math.floor(u),y=Math.floor(v),a=u-x,b=v-y
    return (1-b)*((1-a)*at(x,y)+a*at(x+1,y))+b*((1-a)*at(x,y+1)+a*at(x+1,y+1))
  })
}
function placements(width,height,expand){
  const bank=[],unit=Math.min(width,height)/8,step=Math.max(2,Math.round(Math.max(width,height)/8))
  const ids=[100001,100002,100003,...(expand?samples.keys():[])]
  for(const id of ids)for(const k of [1,2,3,4,6,8]){
    const w=Math.max(2,Math.round(unit*k/2)*2)
    for(const h of id<=100003?[w,Math.max(2,Math.round(w/4)*2)]:[w]){
      const coverage=tile(id,w,h),xs=[],ys=[]
      for(let x=width/2%step;x<width;x+=step)if(x>=w/2&&x<=width-w/2)xs.push(Math.floor(x-w/2))
      for(let y=height/2%step;y<height;y+=step)if(y>=h/2&&y<=height-h/2)ys.push(Math.floor(y-h/2))
      const indices=[],alphas=[]
      let sum=0
      for(let i=0;i<coverage.length;i++){
        const a=coverage[i]
        if(a<.02)continue
        indices.push((Math.floor(i/w)*width+i%w)*4)
        alphas.push(a)
        sum+=a*a
      }
      if(!sum)continue
      for(const x of xs)for(const y of ys)bank.push({x,y,w,h,id,indices,alphas,sum,start:(y*width+x)*4})
    }
  }
  return bank
}
const clamp=x=>Math.max(0,Math.min(255,Math.round(x)))
// Minimize squared residual for each candidate using a closed-form RGB tint.
export function fitAtlas(input,{count=5,expanded=true,background=[15,21,32],workSize=80}={}){
  const start=performance.now()
  if(!Number.isInteger(count)||count<2||!Number.isInteger(workSize)||workSize<8||workSize>256)throw RangeError('count ≥ 2, workSize 8–256')
  const target=image.compositeOnBackground(input,background)
  const scale=Math.min(1,workSize/Math.max(input.width,input.height))
  const width=Math.round(input.width*scale),height=Math.round(input.height*scale)
  if(Math.min(width,height)<4)throw RangeError('图像短边过小')
  const src=image.resizeImage(target,width,height), canvas=new Uint8ClampedArray(src.data.length)
  for(let i=0;i<canvas.length;i+=4)canvas.set([...background,255],i)
  const bank=placements(width,height,expanded)
  const seed=canvas.slice()
  function attempt(rank){
  canvas.set(seed)
  const controls=[{id:100001,x:0,y:0,w:input.width,h:input.height,color:background}]
  for(let n=1;n<count;n++){
    let best=null,gain=0
    const choices=[]
    for(const p of bank){
      const {indices,alphas,sum,start}=p
      let r=0,g=0,b=0,base=0
      for(let i=0;i<indices.length;i++){
        const a=alphas[i],j=start+indices[i]
        for(let c=0;c<3;c++){
          const prev=canvas[j+c],err=src.data[j+c]-prev,delta=err+a*prev
          base+=err*err-delta*delta
          if(c===0)r+=a*delta
          else if(c===1)g+=a*delta
          else b+=a*delta
        }
      }
      const R=clamp(r/sum),G=clamp(g/sum),B=clamp(b/sum)
      const score=base+2*(R*r+G*g+B*b)-sum*(R*R+G*G+B*B)
      if(n===1&&score>0)choices.push({p,color:[R,G,B],score})
      if(score>gain){best={p,color:[R,G,B]};gain=score}
    }
    if(n===1){
      choices.sort((a,b)=>b.score-a.score)
      // Diversify the first layer by shape, then optimize all remaining tints.
      best=[...new Map(choices.toReversed().map(c=>[c.p.id,c])).values()].sort((a,b)=>b.score-a.score)[rank]
    }
    if(!best)break
    const {p,color}=best
    for(let i=0;i<p.indices.length;i++){
      const j=p.start+p.indices[i],a=p.alphas[i]
      for(let c=0;c<3;c++)canvas[j+c]=canvas[j+c]*(1-a)+color[c]*a
    }
    controls.push({id:p.id,x:((p.x+p.w/2)/width-.5)*input.width,y:(.5-(p.y+p.h/2)/height)*input.height,
      w:p.w/width*input.width,h:p.h/height*input.height,color})
  }
  const preview=image.resizeImage({data:canvas,width,height},input.width,input.height)
  return {controls,preview,psnr:image.psnr(preview,target),rmse:image.rmse(preview,target)}
  }
  const tries=Array.from({length:count<=2?1:3},(_,i)=>attempt(i))
  const winner=tries.sort((a,b)=>a.rmse-b.rmse)[0]
  return {...winner,ms:performance.now()-start}
}
export function lua(controls){
  return 'return {\n'+controls.map(({id,x,y,w,h,color:[r,g,b]})=>'  {'+[id,x,y,w,h,(255<<24)|(r<<16)|(g<<8)|b].join(',')+'},').join('\n')+'\n}\n'
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [file,prefix,n='8',mode]=process.argv.slice(2)
  if(!file||!prefix)throw Error('node fit.mjs input.png outputPrefix [count] [basic]')
  const {preview,...result}=fitAtlas(image.loadPngFile(file),{count:Number(n),expanded:mode!=='basic'})
  image.savePngFile(prefix+'.png',preview)
  writeFileSync(prefix+'.json',JSON.stringify(result,null,2))
  writeFileSync(prefix+'.lua',lua(result.controls))
  console.log(result.psnr,result.rmse,result.controls.length)
}
