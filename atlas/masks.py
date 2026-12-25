"""Sample nine monochrome silhouettes from the user's device capture, no RGB."""
from native import *
from base64 import b64encode

def run():
    meta=read(DATA/'run.json')
    records=read(DATA/'native.json')
    masks=[]
    for i in range(3,12):
        a,b=pair(meta['sweeps'][0],0)
        x,center=crop(a[4],a[2],i,False)
        y,_=crop(b[4],b[2],i,False)
        alpha=np.clip(255*(1-np.median(y.astype(float)-x,axis=2)/(b[3]-a[3])),0,255)
        assert not records[i]['flags'] and images[i]==records[i]['id']
        # Enforce white (tintable) source in the opaque core.
        core=x[alpha>225]
        assert len(core)>100 and np.median(core)>230
        uv=(np.arange(40,dtype=np.float32)+.5)*2-40
        u,v=np.meshgrid(uv*a[2][2]+center[0]-.5,uv*a[2][3]+center[1]-.5)
        field=cv.remap(alpha.astype('float32'),u,v,cv.INTER_LINEAR)
        field[field<32]=0
        field[field>224]=255
        data=np.rint(field/17).astype(np.uint8).ravel()
        packed=data[::2]*16+data[1::2]
        masks.append(dict(id=images[i],side=40,alpha4=b64encode(packed).decode()))
    rows(DATA/'masks.json',masks)
    print('9 native masks', [x['id'] for x in masks])
if __name__=='__main__':run()
