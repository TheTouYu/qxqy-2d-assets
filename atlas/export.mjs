import {catalog} from '../kit/atlas/index.mjs'
import {writeFileSync} from 'node:fs'
const labels={edge:'触边或邻格干扰',gap:'采样间隔偏长',cursor:'鼠标遮挡风险',cursorMask:'局部屏蔽指针',short:'提前翻页',unstable:'复测偏差',nonlinear:'比例外推偏差',loopWindow:'循环观察窗',tailOpen:'尾端仍亮',tailSeen:'已见尾端',empty:'无有效像素'}
const cols=['原生ID','类别','名称或别名','标签','形状','证据类型','宽UI','高UI','左','上','右','下','偏移X','偏移Y','占用比例','跨尺寸误差','宽版可见宽','宽版可见高','循环','标注时长秒','真机段数','最佳段秒','预览源并集宽px','预览源并集高px','自动换算','限制或尾帧','真机录屏','原始列表帧','现场截图']
const round=x=>Math.round(x*100)/100
const body=catalog.map(x=>{
  const f=x.kind==='fx',n=x.native,b=f?n.geometry:n.base,wide=n.wide?.box
  return [x.id,x.category,x.alias||x.name,x.tags.join(' '),x.shape,f?'真机多段并集':'真机80×80',...x.dimensions.map(round),...b.pad,...b.offset,
    round(x.fill*100)+'%',n.projectionError,wide?round(wide[2]-wide[0]):'',wide?round(wide[3]-wide[1]):'',f?x.loop?'是':'否':'',
    x.seconds,n.takes?.length,f?round(n.takes[n.choice].span/1000):'',...(f?n.simulation.geometry.size:['','']),x.eligible?'可估算':'禁用',
    x.flags.map(k=>labels[k]).join(' / '),'QQ20261226-'+(n.recording||'003554')+'.mp4',x.video?.[0],x.editor[0][0]]
})
if(body.some(row=>row.length!==cols.length))throw Error('schema')
const csv=rows=>'\ufeff'+[cols,...rows].map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'
writeFileSync('evidence/atlas.csv',csv(body))
writeFileSync('evidence/review.csv',csv(body.filter((_,i)=>!catalog[i].eligible&&catalog[i].kind==='image')))
console.log('Exported',body.length,'rows')
