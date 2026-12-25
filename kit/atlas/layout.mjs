// Device bounds are in local top-left coordinates. The pivot and positions are Y-up.
export function solve(record, width, height, cx=0, cy=0) {
  if (![width,height,cx,cy].every(Number.isFinite)||width<=0||height<=0) throw RangeError('需要正的可见宽高')
  if(!record?.base?.box || record.flags.length)throw Error('缺测、遮挡、裁切或复测偏差过大')
  const sample=[record.base,record.wide].sort((a,b)=>Math.abs(Math.log(a.ratio/(width/height)))-Math.abs(Math.log(b.ratio/(width/height))))[0]
  const [l,t,r,d]=sample.box
  const sx=width/(r-l),sy=height/(d-t)
  const [w,h]=sample.size
  const round=x=>Math.round(x*100)/100
  const x=cx-(l+r-w)*sx/2,y=cy-(h-t-d)*sy/2
  return {id:record.id,anchor:[.5,.5],pivot:[.5,.5],x:round(x),y:round(y),
    w:round(w*sx),h:round(h*sy),reference:sample.size,extrapolated:w*sx<79.99||w*sx>88.01||h*sy<51.99||h*sy>80.01,
    observedError:Math.max(record.projectionError,...record.repeatError)}
}
