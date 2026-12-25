const $=id=>document.getElementById(id),v=$('video'),sheet=$('sheet')
const words={edge:'触边或邻格干扰',gap:'采样间隔偏长',cursor:'鼠标遮挡风险',cursorMask:'局部屏蔽指针',short:'提前翻页',unstable:'复测偏差',nonlinear:'比例外推偏差',loopWindow:'循环观察窗',tailOpen:'尾端仍亮',tailSeen:'已见尾端',empty:'无有效像素'}
const fmt=n=>Number(n).toFixed(1),pair=a=>a.map(fmt).join(' × '),list=a=>a.map(fmt).join(' / ')
let kind='',page=0,selected,filtered=[],timer=0
const first=location.hash.slice(1),pageSize=36
for(const [el,k] of [['cat','category'],['shape','shape']]){
  for(const name of new Set(data.map(x=>x[k]).filter(Boolean)))$(el).add(new Option(name,name))
}
function refresh(reset=true){
  if(reset)page=0
  const [cat,shape,ratio,fill,time,status]=['cat','shape','ratio','fill','time','status'].map(id=>$(id).value)
  const tokens=$('q').value.trim().toLowerCase().split(/\s+/)
  filtered=data.filter(x=>{
    if((kind&&kind!==x.kind)||(cat&&cat!==x.category)||(shape&&shape!==x.shape))return false
    if(ratio&&ratio!==(x.ratio>1.35?'h':x.ratio<.74?'v':'s'))return false
    if(fill&&fill!==(x.fill<.25?'a':x.fill<.60?'b':'c'))return false
    if(time&&(x.kind!=='fx'||time!==(x.loop?'L':x.seconds<=1?'1':x.seconds<=2?'2':'3')))return false
    if(status&&!({ok:x.eligible,omit:x.kind==='image'&&!x.eligible,new:x.kind==='image'&&!x.mode,extra:!x.video,tail:x.flags.includes('tailSeen'),edge:x.flags.includes('edge')})[status])return false
    const text=[x.id,x.category,x.shape,x.name,x.alias,...x.tags,...(x.variants||[]).map(t=>t.key)].join(' ').toLowerCase()
    return tokens.every(t=>text.includes(t))
  })
  const n=Math.ceil(filtered.length/pageSize)
  $('count').innerHTML='<b>'+filtered.length+'</b> 个匹配项'
  $('page').textContent=(n?page+1:0)+' / '+n
  $('prev').disabled=!page;$('next').disabled=page+1>=n
  const slice=filtered.slice(page*pageSize,(page+1)*pageSize)
  $('grid').replaceChildren(...slice.map(x=>{
    const b=document.createElement('button')
    b.className='card';b.dataset.id=x.id
    b.innerHTML='<div class="tile"><div style="background-position:-'+x.slot%40*80+'px -'+Math.floor(x.slot/40)*80+'px"></div><i>'+
      (x.flags.some(k=>!['tailSeen','loopWindow'].includes(k))?'△':'')+'</i></div><span>'+(x.alias||x.kind==='fx'&&x.name||x.category)+'</span><b>'+x.id+'</b><small>'+pair(x.dimensions)+'</small>'
    b.onclick=()=>choose(x,true)
    return b
  }))
  if(slice.length)choose(slice.find(x=>x===selected)||slice[0])
  else{cancelAnimationFrame(timer);v.pause();$('detail').textContent='没有匹配项，试试放宽筛选条件。'}
}
function choose(x,user=false){
  v.pause();cancelAnimationFrame(timer)
  selected=x
  for(const b of document.querySelectorAll('.card'))b.classList.toggle('selected',+b.dataset.id===x.id)
  const f=x.kind==='fx',n=x.native,s=f?n.geometry:n.base,motion=f?tracks[x.id]:null
  const line=(a,b)=>'<dt>'+a+'</dt><dd>'+b+'</dd>'
  const [file,ex,ey]=x.editor[0]
  const label=x.alias||f&&x.name||x.category
  const clip=f?n.takes[n.choice]:null
  const dims=pair(x.dimensions)
  let html='<header><h2>'+label+'</h2><button id="copy" title="复制 ID">'+x.id+'</button></header>'
  html+='<div class="sub">'+x.category+' · '+x.shape+' · '+(f?(x.loop?'循环':x.seconds+' 秒'):'已回读 ID')+'</div>'
  html+='<div id="panel"><canvas width="640" height="420" id="draw"></canvas></div>'
  html+='<div class="row legend"><span>┄ 控件</span><span class="mint">□ '+(f?'真机并集':'实测边界')+'</span><span class="amber">□ '+(f?'当前帧':'核心区域')+'</span><span>＋ 锚点</span></div>'
  if(f)html+='<div class="row"><select id="take" aria-label="播放片段">'+n.takes.map((t,i)=>'<option value="'+i+'" '+(i===n.choice?'selected':'')+'>真机 '+(i+1)+' · '+(t.span/1000).toFixed(2)+' s</option>').join('')+'<option value="-1">模拟器 · '+n.simulation.duration+' s</option></select><button id="play">播放</button><input id="seek" aria-label="逐帧" type="range" min="0" value="0"></div><div class="sub" id="timecode"></div>'
  html+='<dl>'+line(f?'轨迹并集':'可见宽高',dims+' UI')+line('左 / 上 / 右 / 下',list(s.pad))+line('中心偏移 X / Y',list(s.offset))+line('锚点 / 枢轴','0.5, 0.5 · 右上为正')+line(f?'峰值占用':'像素占用',fmt(x.fill*100)+'%')
  if(f){
    const sim=n.simulation
    html+=line('真机峰值帧','片段 '+(n.peak[3]+1)+' · '+n.peak[0]+' ms')+line('峰值帧包围框',pair([n.peak[1][2]-n.peak[1][0],n.peak[1][3]-n.peak[1][1]]))+
       line('预览源并集',pair(sim.geometry.size)+' px')+line('预览源弱光',pair([sim.union12[2]-sim.union12[0],sim.union12[3]-sim.union12[1]])+' px')
  }else{
    html+=line('88 × 52 实测',pair([n.wide.box[2]-n.wide.box[0],n.wide.box[3]-n.wide.box[1]]))+
      line('跨尺寸最大误差',n.projectionError+' UI')+line('重复测量误差',list(n.repeatError))+
      line('模拟器策略',({slice:'切片',basic:'普通',proxy:'几何代理'})[x.mode]||'无数据')
  }
  html+='</dl><div>'+[...new Set([...x.tags,...(s.holes?['含孔']:[])])].map(t=>'<span class="badge">'+t+'</span>').join('')+'</div>'
  html+='<p class="'+(x.eligible?'mint':'amber')+'">'+(x.eligible?'通过两档测量检查':x.flags.map(k=>words[k]).join(' · '))+'</p>'
  if(!f&&x.eligible)html+='<h3>根据可见尺寸换算控件</h3><div class="row"><input id="w" aria-label="目标可见宽" type="number" min=".1" step=".1" value="'+fmt(x.dimensions[0])+'"> × <input id="h" aria-label="目标可见高" type="number" min=".1" step=".1" value="'+fmt(x.dimensions[1])+'"><small>中心目标 (0, 0)</small></div><p id="answer"></p>'
  if(!f&&!x.eligible)html+='<p>当前样本仅供观察，已停用自动换算。</p>'
  if(f)html+='<p class="sub">观察窗内的最大范围，换页、叠加和弱光会影响测量。触边时需要独立复测。模拟器预览按自身画幅显示。</p>'
  html+='<code>'+(f?'n.animationId = '+x.id+'\nn:PlayAnimation()':'n:SetImage(Enum.ImageSource.StaticReference, '+x.id+')')+'</code>'
  html+='<details><summary>证据与定位</summary><p>现场 <a href="live/'+file+'" target="_blank" rel="noopener">'+file+'</a> ('+ex+', '+ey+')</p><p>'+(x.video?'列表原片第 '+x.video[0]+' 帧 · '+x.video[1]+' 秒 · ('+x.video[2]+', '+x.video[3]+')':'录屏缺编号，现场补录')+'</p><p>'+(f?'真机页码 '+n.step+' · 格 '+(n.cell+1)+' · '+n.takes.length+' 段':'录像 '+n.recording+' · 深浅底帧 '+n.base.frames.join(' / ')+' · 复测 '+n.base.repeatFrames.join(' / '))+'</p></details>'
  $('detail').innerHTML=html;$('detail').scrollTop=0
  if(user){history.replaceState(null,'','#'+x.id);if(innerWidth<730)$('detail').scrollIntoView()}
  $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(String(x.id));$('copy').textContent='已复制'}catch{prompt('复制 ID',x.id)}}
  if($('w')){
    const update=()=>{try{const a=solve(n,+$('w').value,+$('h').value)
      $('answer').textContent='W '+a.w+'  H '+a.h+'  ·  X '+a.x+'  Y '+a.y+(a.extrapolated?'　超出标定区间，需复测':'　按比例估算')
    }catch{$('answer').textContent='请输入正数'}}
    $('w').oninput=$('h').oninput=update;update()
  }
  const ctx=$('draw').getContext('2d')
  let track,idx,sim=false,take,playing=false
  function draw(){
    const span=sim?[n.simulation.width,n.simulation.height]:f?[382,382]:[90,90]
    const scale=Math.min(610/span[0],398/span[1]),w=span[0]*scale,h=span[1]*scale
    const left=320-w/2,top=210-h/2,control=f?100:80
    ctx.fillStyle='#101010';ctx.fillRect(0,0,640,420)
    if(f&&v.readyState>=2&&!v.seeking){
      if(sim)ctx.drawImage(v,0,0,span[0],span[1],left,top,w,h)
      else {
        const ox=960+(n.cell%4-1.5)*390*.90133-191*.90133,oy=404.4+(Math.floor(n.cell/4)-.5)*390*.9015-191*.9015
        ctx.drawImage(v,ox,oy,382*.90133,382*.9015,left,top,w,h)
        if(n.cell===0&&v.currentTime>=42.482)ctx.fillRect(left+(298-ox)*scale/.90133,top+(104-oy)*scale/.9015,43*scale/.90133,40*scale/.9015)
      }
    }else if(sheet.naturalWidth&&!sim)ctx.drawImage(sheet,x.slot%40*80,Math.floor(x.slot/40)*80,80,80,left,top,w,h)
    const rect=(b,color,base,dashed=false)=>{
      if(!b)return
      ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash(dashed?[7,6]:[])
      ctx.strokeRect(320+(b[0]-base[0]/2)*scale,210+(b[1]-base[1]/2)*scale,(b[2]-b[0])*scale,(b[3]-b[1])*scale)
    }
    if(x.flags.includes('cursor')){
      ctx.fillStyle='#ffcc84';ctx.font='22px sans-serif';ctx.fillText('列表缩略图 · 仅辨认',12,34)
      return
    }
    if(!sim)rect([0,0,control,control],'#ffffffb0',[control,control],true)
    const base=sim?span:[control,control]
    rect(sim?n.simulation.union:f?n.union:n.base.box,'#82e5c4',base)
    rect(f?track[idx][1]:n.base.core,'#ffcc84',base)
    ctx.fillStyle='#fff';ctx.fillRect(310,209,20,2);ctx.fillRect(319,200,2,20)
    if(f){
      $('seek').value=idx
      $('timecode').textContent=(idx+1)+' / '+track.length+' 帧 · '+track[idx][0]+' ms · '+(track[idx][1]?'可见':'低于阈值')+(v.error?' · 视频不可用，仅回放边界':'')
    }
  }
  sheet.onload=draw;v.onseeked=v.onloadeddata=v.onerror=null
  if(!f){draw();return}
  function seek(i){
    idx=i;v.currentTime=((sim?0:take.start)+track[idx][0])/1000;draw()
  }
  function stop(){playing=false;cancelAnimationFrame(timer);v.pause();$('play').textContent='播放'}
  function source(){
    stop()
    const k=+$('take').value
    sim=k===-1;take=sim?n.simulation:n.takes[k];track=sim?motion.simulation:motion.native[k]
    idx=take.peak;$('seek').max=track.length-1
    v.onseeked=v.onloadeddata=v.onerror=draw
    v.src=sim?videoRoot+'/'+x.id+'.webm':'source/motion.mp4'
    v.muted=true;seek(idx)
  }
  $('seek').oninput=()=>{stop();seek(+$('seek').value)}
  $('take').onchange=source
  $('play').onclick=()=>{
    if(playing){stop();return}
    seek(0);playing=true;$('play').textContent='暂停'
    let wall=performance.now(),fallback=false
    v.play().catch(()=>{fallback=true;wall=performance.now()})
    function tick(){
      if(!playing)return
      const t=fallback?performance.now()-wall:v.currentTime*1000-(sim?0:take.start)
      while(idx<track.length-1&&track[idx+1][0]<=t)idx++
      draw()
      if(idx===track.length-1||v.ended){stop();return}
      timer=requestAnimationFrame(tick)
    }
    timer=requestAnimationFrame(tick)
  }
  source()
}
function setKind(k){
  kind=k
  for(const b of document.querySelectorAll('[data-k]'))b.classList.toggle('active',b.dataset.k===kind)
  for(const s of document.querySelectorAll('#filters select'))s.value=''
  refresh()
}
for(const b of document.querySelectorAll('[data-k]'))b.onclick=()=>setKind(b.dataset.k)
$('q').oninput=()=>refresh()
for(const s of document.querySelectorAll('#filters select'))s.onchange=()=>refresh()
$('clear').onclick=()=>{$('q').value='';setKind('')}
for(const [id,d] of [['prev',-1],['next',1]])$(id).onclick=()=>{page+=d;refresh(false);scrollTo(0,0)}
selected=data.find(x=>x.id===Number(first))
if(selected)page=Math.floor(data.indexOf(selected)/pageSize)
refresh(false)
