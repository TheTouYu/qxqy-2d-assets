import fs from 'node:fs'
const read=path=>fs.readFileSync(new URL('../'+path,import.meta.url),'utf8').trim().split(/\r?\n/).filter(l=>!l.startsWith('#'))
const images=read('pages.tsv').flatMap(row=>row.split(' ').slice(2).flatMap(p=>p.split(':')[2].split(',').flatMap(span=>{
  const [a,b]=span.split('-').map(Number)
  return Array.from({length:b-a+1},(_,i)=>a+i)
})))
const ids=[...new Set(images)].sort((a,b)=>a-b)
const fx=read('fx.tsv').flatMap(row=>row.split(' ').slice(3).map(s=>Number('10001'+s.slice(0,3))))
if(ids.length!==1730||new Set(fx).size!==159)throw Error('Check dated inventory before changing the probe coverage')
export default {
  projectName:'atlas',moduleDirs:[],
  server:{hostId:'n1',removeIds:Array.from({length:10},(_,i)=>'n'+(i+2))},
  // The simulator serializes effectSlot as a string. Native component 98
  // expects an embedded message. Leave it empty and assign from Lua.
  templates:[{kind:'image',name:'cell'},{op:'remove',id:'n1'},{kind:'animation',name:'pulse'}],
  constants:{__ATLAS_IMAGES__:ids.join(','),__ATLAS_FX__:fx.join(',')},
  guidPlaceholders:{__GUID_CELL__:'cell',__GUID_PULSE__:'pulse'},
  output:{save:'../../evidence/map/atlas.save.json',gia:'../../evidence/map/atlas.gia'}
}
