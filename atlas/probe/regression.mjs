import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import config from './build.config.mjs'

const data=p=>readFileSync(p,'utf8')
const main=JSON.parse(data('.agents/skills.lock.json')).mainRepo
assert(!config.templates.find(x=>x.kind==='animation').props?.animationId)
const dir=mkdtempSync('evidence/map/verify-')
for(const type of ['probe','fixed']){
  const r=spawnSync(process.execPath,[join(main,'tools/qax-anim-set.mjs'),'--input','evidence/map/'+type+'.gil',
    '--output',join(dir,type+'.gil'),'--animation-record','1073742505','--animation-only','--id','10001001'],{encoding:'utf8'})
  const log=r.stdout+r.stderr
  writeFileSync(join(dir,type+'.txt'),log)
  if(type==='probe'){assert.notEqual(r.status,0);assert.match(log,/f86.*message/)}
  else {assert.equal(r.status,0,log);assert.match(log,/f501:10001001/);assert.match(log,/verify: OK/)}
}
const log=data('evidence/testlog3797/lua.txt').trim().split(/\r?\n/)
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
assert.match(log[0],/ATLAS v1\.1.*images 1730 fx 159/)
assert.equal(sha('evidence/map/test3797.gia'),'d09039bbebfe4719763c5534f168d578be45f519ed869b967639f15b64d8f981')
const steps=log.slice(1).map(s=>Number(s.match(/ATLAS step (\d+) auto=true/)[1]))
assert.deepEqual(steps,Array.from({length:338},(_,i)=>i%56))
const script=data('evidence/map/new.lua')
const ids=config.constants.__ATLAS_IMAGES__
assert(script.includes('local ids,fx={'+ids+'}'))
assert.equal(sha('evidence/map/new.lua'),'2f83515fc289080c9ba2fdce616f8629cf74f5797f2073cea8dce5644dee56b3')
console.log('PASS slot regression, 338 native steps, 6 full sweeps, no reject or readback mismatch')
