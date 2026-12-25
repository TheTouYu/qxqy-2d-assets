-- Native int32 setter and paging regression. Run with a compiled external main.lua.
local keys,counts,ids,control={},{},{},{}
Enum={ImageSource={StaticReference=1},KeyEventType=setmetatable({},{__index=function(_,k)return k end})}
local function noop()end
for _,k in ipairs({'SetAnchorMin','SetAnchorMax','SetPivot','SetSizeDelta','SetAnchoredPosition','SetVisible','StopAnimation','PlayAnimation'}) do control[k]=noop end
function control:SetImage(_,id) self.imageId=id ids[id]=true end
game={GetUICanvasSize=function()return 2013,900 end,InstantiateClientUIControl=function()
 return setmetatable({}, {__index=control,__newindex=function(t,k,v)
   if k=='imageColor' then
     assert(math.type(v)=='integer' and v>=-2147483648 and v<2147483648)
   else rawset(t,k,v) end
 end})
end}
script={object={AddKeyEventListener=function(_,k,f)keys[k]=f end},EnableUpdate=noop}
dofile(arg[1])
OnStart()
for i=1,56 do keys.KeyboardMoveRightKeyDown() end
local n=0 for _ in pairs(ids)do n=n+1 end assert(n==1730)
keys.KeyboardMoveForwardKeyDown()
for i=1,20 do keys.KeyboardMoveRightKeyDown() end
keys.KeyboardMoveBackwardKeyDown()
print('PASS',n)
