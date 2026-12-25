// Read the installed Studio catalog. Only visual sources used for numerical measurement.
import {pathToFileURL} from 'node:url'
import {join,resolve} from 'node:path'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
const root=resolve(process.env.QXQY_SIM_ROOT || 'H:/@home/h/miliastra-beyond-simulator','studio')
const mod=path=>import(pathToFileURL(join(root,path)))
const {isRemoteImage}=await mod('assets/catalog.js')
const {ImageAssetStore}=await mod('host/image-assets.js')
const {UIVfxAssetStore}=await mod('host/ui-vfx-assets.js')
const catalog=JSON.parse(readFileSync(join(root,'assets/ui-vfx-data.json')))
const images=new ImageAssetStore(), videos=new UIVfxAssetStore()
const fx=catalog.assets.filter(x=>x.scope==='ui').map(({id,name,loop,video,width,height,duration})=>
  ({id,name,loop,width,height,duration,video,sha256:catalog.files[video].sha256}))
const still=Array.from({length:15000},(_,i)=>100001+i).filter(id=>isRemoteImage(id))
const dir='evidence/sim'
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/sources.json',JSON.stringify({fx,still,version:catalog.version,hash:catalog.catalogSha256,
  images:images.directory,video:videos.stores.video.directory},null,2))
async function run(queue,work){
 let ok=0,bad=0
 await Promise.all(Array.from({length:4},async()=>{
   while(queue.length){
     const item=queue.shift()
     try{ await work(item);ok++ }
     catch(e){ console.log(item.id||item,e.message,e.cause?.message||'');bad++ }
     if((ok+bad)%50===0)console.log({ok,bad,remaining:queue.length})
   }
 }))
 console.log('total',{ok,bad})
}
if(process.argv.includes('--prepare')){
 await run([...fx],x=>videos.get(x.video,{retry:true}))
 await run([...still],async id=>{
   const out=dir+'/'+id+'.json'
   if(existsSync(out)&&existsSync(join(images.directory,id+'.png')))return
   const {etag}=await images.get(id)
   const {meta,raw}=await images.metadata(id)
   writeFileSync(out,JSON.stringify({id,etag,meta,pivot:raw?.m_Pivot??null}))
 })
}
