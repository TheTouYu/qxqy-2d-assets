import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {catalog,frames} from '../kit/atlas/index.mjs'
import {solve} from '../kit/atlas/layout.mjs'
const load=p=>readFileSync(p,'utf8')
const sim=JSON.parse(load('evidence/sim/sources.json'))
const tracks=Object.fromEntries(catalog.filter(x=>x.kind==='fx').map(x=>[x.id,frames(x.id)]))
const script='const data='+JSON.stringify(catalog)+',tracks='+JSON.stringify(tracks)+
  ',videoRoot='+JSON.stringify(pathToFileURL(sim.video).href)+';\n'+solve.toString()
const html=load('atlas/gallery.html').replace('/*DATA*/',()=>script.replaceAll('</','<\\/')).replace('/*APP*/',()=>load('atlas/gallery.js'))
writeFileSync('evidence/index.html',html)
console.log('Built',catalog.length,Object.keys(tracks).length,html.length)
