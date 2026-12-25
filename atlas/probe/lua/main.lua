-- Native measuring fixture. Coordinates in the UI canvas, centre pivot, +Y up.
BUILD_TAG = 'v1.1'
MODULE_FP = 'dev'
MODULE_N = '0'
local tpl={cell=__GUID_CELL__,pulse=__GUID_PULSE__}
local ids,fx={__ATLAS_IMAGES__},{__ATLAS_FX__}
local cells,dots,pulses={},{},{}
local back,root,clock,step,playing,animated,ready=nil,nil,0,0,true,false,false
local pages=math.ceil(#ids/128)
-- Native imageColor requires signed integer ARGB (even an integral float fails).
local white,dark,light=-1,-15724528,-1052689
local function make(t,x,y,w,h)
  local n=assert(game.InstantiateClientUIControl(t,root),'atlas template '..t)
  n:SetAnchorMin(.5,.5)
  n:SetAnchorMax(.5,.5)
  n:SetPivot(.5,.5)
  n:SetSizeDelta(w,h)
  n:SetAnchoredPosition(x,y)
  n:SetVisible(true)
  return n
end
local function pic(x,y,w,h,color)
  local n=make(tpl.cell,x,y,w,h)
  n:SetImage(Enum.ImageSource.StaticReference,100001)
  n.imageColor=color
  return n
end
local function redraw()
  local page=animated and step or math.floor(step/4)
  local pale=not animated and step%2==1
  local wide=not animated and step%4>=2
  back.imageColor=pale and light or dark
  local code=animated and (128+page) or step
  for i,n in ipairs(dots) do
    n.imageColor=math.floor(code/2^(i-1))%2==1 and white or -16777216
  end
  for i,n in ipairs(cells) do
    local id=ids[page*128+i]
    n:SetVisible(not animated and id~=nil)
    if not animated and id then
      n:SetSizeDelta(wide and 88 or 80,wide and 52 or 80)
      local ok,e=pcall(function()
        n:SetImage(Enum.ImageSource.StaticReference,id)
        if n.imageId~=id then print('ATLAS readback '..id..' '..tostring(n.imageId)) end
      end)
      if not ok then n:SetVisible(false) print('ATLAS reject '..id..' '..tostring(e)) end
    end
  end
  for _,n in ipairs(pulses) do n:StopAnimation() n:SetVisible(false) end
  if animated then
    for i=1,8 do
      local id=fx[page*8+i]
      if id then
        local n=pulses[i]
        if not n then
          n=make(tpl.pulse,((i-1)%4-1.5)*390,(.5-math.floor((i-1)/4))*390,100,100)
          n.playSoundEffect=false
          pulses[i]=n
        end
        n.animationId=id
        n:SetVisible(true)
        n:PlayAnimation()
      end
    end
  end
  print('ATLAS step '..code..' auto='..tostring(playing))
end
local function change(d)
  step=(step+d)%(animated and math.ceil(#fx/8) or pages*4)
  clock=0
  redraw()
end
function OnStart()
  root=script.object
  local w,h=game.GetUICanvasSize()
  print('ATLAS '..BUILD_TAG..' canvas '..w..'x'..h..' images '..#ids..' fx '..#fx)
  back=pic(0,0,w+24,h+24,dark)
  for i=1,128 do cells[i]=pic(((i-1)%16-7.5)*96,(3.5-math.floor((i-1)/16))*98,80,80,white) end
  -- A grey strip, 8 binary page bits, four magenta calibration marks.
  pic(0,420,240,24,-8355712)
  for i=1,8 do dots[i]=pic((i-4.5)*26,420,18,18,white) end
  for _,x in ipairs({-740,740}) do for _,y in ipairs({-420,420}) do pic(x,y,20,20,-65281) end end
  local function key(k,f) pcall(function() root:AddKeyEventListener(Enum.KeyEventType['Keyboard'..k],f) end) end
  key('JumpKey',function() playing=not playing clock=0 end)
  key('MoveLeftKeyDown',function() playing=false change(-1) end)
  key('MoveRightKeyDown',function() playing=false change(1) end)
  key('MoveForwardKeyDown',function() animated=true step=0 playing=true change(0) end)
  key('MoveBackwardKeyDown',function() animated=false step=0 playing=true change(0) end)
  change(0)
  ready=true
  script:EnableUpdate(true)
end
function OnUpdate(dt)
  if not ready or not playing then return end
  clock=clock+math.min(dt or .016,.1)
  if clock>=(animated and 10.6 or .6) then change(1) end
end
