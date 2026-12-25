import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {solve} from './layout.mjs'
export const version='2026.12.26.1'
const read=name=>JSON.parse(readFileSync(new URL('./data/'+name+'.json',import.meta.url)))
const byId=name=>new Map(read(name).map(r=>[r.id,r]))
const image=byId('native'),fx=byId('fx'),sim=byId('images')
const names=['关闭 叉号','确认 对勾','右箭头','左箭头','向下','向上']
const shapeNames=['矩形','圆形','三角形','四角星','五角星','圆环']
export const catalog=read('inventory').map(row=>{
  const {id}=row, im=image.get(id), motion=fx.get(id)
  const flags=(im||motion).flags
  const size=im?.base.box
  const ratio=im?.base.ratio??motion?.geometry?.ratio
  const fill=im?.base.fill??(motion?motion.peak[2]/(.90133*.9015*10000):null)
  const shape=row.shape||names[id-100101]||row.tags.find(t=>t.endsWith('状'))||
       (im?.base.holes?'空心':ratio>1.35?'横向':ratio<.74?'纵向':'近方形')
  const dimensions=size?[size[2]-size[0],size[3]-size[1]]:motion?.geometry?.size
  return {...row,shape,flags,ratio,fill,dimensions,eligible:!!im&&!flags.length,
    native:im||motion,mode:sim.get(id)?.simulation?.mode??null}
})
const index=new Map(catalog.map(x=>[x.id,x]))
let timeline
export const get=id=>index.get(Number(id))
export const simulation=id=>sim.get(Number(id))?.simulation??fx.get(Number(id))?.simulation??null
export function frames(id){timeline??=byId('frames');return timeline.get(Number(id))}
export function layout(id,w,h,x=0,y=0){return solve(image.get(Number(id)),w,h,x,y)}
export function search(q='',{kind,category,shape,minRatio=0,maxRatio=Infinity,minFill=0,maxSeconds,eligible=false}={}){
  const words=String(q).toLowerCase().trim().split(/\s+/)
  return catalog.filter(r=>(!kind||kind===r.kind)&&(!category||r.category===category)&&(!shape||r.shape===shape)&&
    (!eligible||r.eligible)&&r.ratio>=minRatio&&r.ratio<=maxRatio&&r.fill>=minFill&&
    (maxSeconds==null||r.seconds!=null&&r.seconds<=maxSeconds)&&words.every(w=>[r.id,r.name,r.alias,r.category,r.shape,...r.tags,...r.variants?.map(v=>v.key)??[]].join(' ').toLowerCase().includes(w)))
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [cmd,...args]=process.argv.slice(2)
  if(cmd==='layout')console.log(JSON.stringify(layout(...args.map(Number))))
  else if(cmd==='get')console.log(JSON.stringify(get(args[0])??null))
  else{
    const rows=search([cmd,...args].filter(Boolean).join(' '))
    console.log(rows.length+' results')
    for(const r of rows.slice(0,40))console.log([r.id,r.alias||r.name,r.category,r.dimensions.map(x=>x.toFixed(1)).join('×'),r.flags.join(',')].join('\t'))
  }
}
