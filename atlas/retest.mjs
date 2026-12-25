import {spawnSync} from 'node:child_process'
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const host=JSON.parse(readFileSync('.agents/skills.lock.json')).mainRepo
const node=process.execPath
const logs='evidence/logs'
mkdirSync(logs,{recursive:true})
const env={...process.env,PYTHONPATH:resolve('evidence/lib')+';'+(process.env.PYTHONPATH||'')}
function run(name,cmd,...args){
  const result=spawnSync(cmd,args,{env,encoding:'utf8',windowsHide:true,maxBuffer:16<<20})
  const output=join(logs,'retest-'+name+'.txt')
  writeFileSync(output,result.stdout+'\n'+result.stderr)
  if(result.status!==0)throw Error(name+' failed, inspect '+output+' '+(result.error||''))
  console.log('PASS',name)
}
const py=(name,...args)=>run(name,node,join(host,'scripts/py.mjs'),'atlas/'+name+'.py',...args)
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const share=JSON.parse(readFileSync('docs/atlas.json'))
const orig=share.files.map(hash)
const opt=process.argv.slice(2)
if(opt[0]==='--recording'){
  if(!opt[1])throw Error('Provide the path to a new complete capture')
  py('device',opt[1])
  console.log(readFileSync(join(logs,'retest-device.txt'),'utf8').trim())
}else{
  if(opt.length&&opt[0]!=='--rebuild')throw Error('Expected --recording or --rebuild')
  if(opt[0]==='--rebuild'){
    const video=opt[1]||'evidence/source/QQ20261225-232518.mp4'
    const image=opt[2]||'C:/Users/Administrator/Downloads/QQ20261226-003036.mp4'
    const fx=opt[3]||'C:/Users/Administrator/Downloads/QQ20261226-003554.mp4'
    for(const p of [video,image,fx,'evidence/live/fn0.jpg','evidence/sim/sources.json'])if(!existsSync(p))throw Error('Missing local input '+p)
    py('video',video);py('inventory')
    run('measure',node,'atlas/measure.mjs')
    py('native',image,fx);py('images');py('masks')
    py('measure_fx');py('motion',fx);py('fx');py('sheets',fx);py('silent',fx)
  }
  run('index',node,'tests/atlas.mjs')
  run('fit',node,'tests/atlas-fit.mjs')
  py('device')
  run('slot',node,'atlas/probe/regression.mjs')
  run('lua','lua53','atlas/probe/check.lua','evidence/map/new.lua')
  run('csv',node,'atlas/export.mjs')
  run('viewer',node,'atlas/build.mjs')
  run('dom',node,'tests/atlas-view.cjs')
  const changed=share.files.filter((p,i)=>hash(p)!==orig[i])
  if(changed.length)throw Error('Studio sources changed, inspect and revalidate: '+changed.join(', '))
  console.log('PASS unchanged Studio sources')
}
