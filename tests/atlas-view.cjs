const {JSDOM}=require('../evidence/viewtest/node_modules/jsdom')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const dom=new JSDOM(fs.readFileSync('evidence/index.html','utf8'),{
  url:'https://atlas.local/',runScripts:'dangerously',
  beforeParse(w){
    w.HTMLCanvasElement.prototype.getContext=()=>({fillRect(){},strokeRect(){},setLineDash(){},drawImage(){}})
    w.HTMLMediaElement.prototype.pause=()=>{}
    w.cancelAnimationFrame=()=>{}
    w.scrollTo=()=>{}
  }})
const doc=dom.window.document,$=id=>doc.getElementById(id)
function filter(id,value){
  const el=$(id)
  el.value=value
  if(id==='q')el.oninput();else el.onchange()
}
function count(n){assert.equal(parseInt($('count').textContent),n)}
count(1889)
$('next').click()
assert.equal($('page').textContent,'2 / 53')
filter('status','ok');count(1698)
filter('status','omit');count(32)
assert.equal($('w'),null)
filter('status','new');count(187)
$('clear').click()
filter('q','100005');count(1)
assert($('answer').textContent.includes('W 80'))
filter('q','雷能量满值');count(2)
assert($('timecode').textContent.includes('帧'))
filter('take','-1')
assert.equal($('seek').max,'299')
$('seek').value=0;$('seek').oninput()
assert.match($('timecode').textContent,/1 \/ 300/)
$('clear').click()
doc.querySelector('[data-k=fx]').click();count(159)
filter('time','L');count(62)
filter('time','');filter('status','tail');count(43)
filter('q','不存在');count(0)
console.log('PASS jsdom search, pagination, layout, risk isolation, takes, seek, simulation, empty state')
dom.window.close()
