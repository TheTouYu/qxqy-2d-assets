import assert from 'node:assert/strict'
import {catalog,get,search,simulation,layout,frames,version} from '../kit/atlas/index.mjs'
import {readFileSync} from 'node:fs'
const check=(r,k)=>assert.equal(r,k)
const records=search('',{kind:'image'}),fx=search('',{kind:'fx'})
check(new Set(catalog.map(x=>x.id)).size,1889)
check(records.length,1730)
check(fx.length,159)
check(fx.filter(x=>x.loop).length,62)
check(search('',{eligible:true}).length,1698)
check(records.filter(x=>x.video).length,1416)
check(records.filter(x=>simulation(x.id)).length,1543)
check(get(107021),undefined)
check(get(10001123),undefined)
check(get(103026).variants.length,3)
check(get(100181).native.recording,'003554')
check(search('雷能量满值').length,2)
check(search('',{maxSeconds:5}).length,97)
assert.throws(()=>layout(100001,-1,15))
assert.throws(()=>layout(10001001,10,20))
for(const x of records){
  const {native:n,id}=x
  assert(x.editor.length)
  assert.equal(n.flags.length===0,x.eligible)
  for(const k of ['base','wide']){
    const {box,size,pad,offset,repeatBox}=n[k]
    assert(repeatBox&&box&&size)
    const [l,t,r,b]=box,[w,h]=size
    assert(l<r&&t<b)
    assert(Math.abs(pad[2]-(w-r))<.01)
    assert(Math.abs(pad[3]-(h-b))<.01)
    assert(Math.abs(offset[1]-(h-t-b)/2)<.01)
    if(x.eligible){
      const result=layout(id,r-l,b-t,11,-7)
      assert(Math.abs(result.w-w)<.01&&Math.abs(result.h-h)<.01)
      assert(Math.abs(result.x+offset[0]-11)<.02&&Math.abs(result.y+offset[1]+7)<.02)
      assert(Math.max(n.projectionError,...n.repeatError)<=2.5)
    }else assert.throws(()=>layout(id,60,60))
  }
}
let nativeCount=0,simCount=0
function verify(track,union){
  const visible=track.filter(x=>x[1])
  for(let i=1;i<track.length;i++)assert(track[i][0]>track[i-1][0])
  if(!visible.length)return check(union,null)
  assert.deepEqual(union,[0,1,2,3].map(i=>(i<2?Math.min:Math.max)(...visible.map(v=>v[1][i]))))
}
for(const x of fx){
  const {native:n,id}=x,t=frames(id),s=n.simulation
  check(t.simulation.length,s.frameCount)
  verify(t.simulation,s.union)
  check(s.gapCount,0)
  simCount+=s.frameCount
  check(n.takes.length,t.native.length)
  assert(n.union&&n.takes.length)
  for(const [k,track] of t.native.entries()){
    check(track.length,n.takes[k].count)
    verify(track,n.takes[k].union)
    nativeCount+=track.length
  }
  verify(n.takes.map((v,k)=>[k,v.union]),n.union)
  check(n.peak[2],Math.max(...t.native.flat().map(x=>x[2])))
}
check(nativeCount,22439)
check(simCount,22645)
for(const x of JSON.parse(readFileSync(new URL('../kit/atlas/data/bench.json',import.meta.url)))){
  check(x.count,x.legacy.controls);check(x.count,x.three.controls);check(x.count,x.expanded.controls)
  assert(x.expanded.psnr>x.three.psnr)
}
console.log('PASS',version,'1889 IDs, 1698 eligible layouts, 32 held,',nativeCount,'device and',simCount,'simulator samples')
