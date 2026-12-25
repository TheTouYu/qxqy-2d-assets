import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const find=term=>JSON.parse(execFileSync(process.execPath,['game.mjs','find',term],{encoding:'utf8'}))
const shelf=find('千星图集').find(x=>x.id==='qxqy-atlas-20261226-v1')
assert(shelf,'Studio shelf entry missing or stale')
assert.notEqual(shelf.source.toLowerCase(),process.cwd().toLowerCase())
const mod=path=>import(pathToFileURL(join(shelf.source,'kit','atlas',path+'.mjs')))
const {version,layout,search,frames}=await mod('index')
const {fitAtlas,image}=await mod('fit')
const matches=search('雷能量满值')
assert.deepEqual(matches.map(r=>r.id),[10001001,10001010])
const box=layout(100005,50,45)
assert.throws(()=>layout(105061,10,10))
const sample=frames(matches[0].id)
assert(sample.native.length&&sample.simulation.length)
const input=image.loadPngFile(join(shelf.source,'evidence/fit/silhouette.png'))
const r=fitAtlas(input,{count:2})
assert.deepEqual(r.controls.map(c=>c.id),[100001,100006])
console.log('PASS',process.cwd(),version,matches.map(r=>r.id),JSON.stringify(box),r.psnr)
