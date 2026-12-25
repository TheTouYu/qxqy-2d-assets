"""Local preview sheets from user-supplied captures. No media in the portable kit."""
from native import *
import av

def sheets(path):
    index={x['id']:x['slot'] for x in read(DATA/'inventory.json')}
    run=read(DATA/'run.json')['sweeps'][0]
    observed=read(DATA/'native.json')
    thumb=cv.imread(str(E/'thumbs.jpg'))
    sheet=np.zeros((48*80,40*80,3),np.uint8)
    def put(id,tile):
        s=index[id]
        x,y=s%40*80,s//40*80
        sheet[y:y+80,x:x+80]=cv.resize(tile,(80,80),interpolation=cv.INTER_AREA)
    for i in range(14):
        a,b=pair(run,4*i)
        for j,id in enumerate(images[128*i:128*i+128]):
            chip,center=crop(a[-1],a[2],j,False)
            # When the pointer covers a corner, use the editor preview instead.
            r=observed[i*128+j]
            if r['recording']=='003554':
                frame=cv.imread(str(E/f"rerun/{4*i}-{r['base']['frames'][0]}.png"))
                chip,center=crop(frame,(960,404.4,.90133,.9015),j,False)
            if 'cursor' in r['flags']:
                slot=index[id]
                y,x=slot//40*48,slot%40*48
                chip=thumb[y:y+48,x:x+48]
            else:
                coord=(np.arange(80,dtype=np.float32)+.5)*90/80-45
                u,v=np.meshgrid(coord*.90133+center[0]-.5,coord*.9015+center[1]-.5)
                chip=cv.remap(chip,u,v,cv.INTER_LINEAR)
            put(id,chip)
    peaks={}
    for r in read(DATA/'fx.json'):
        k=r['choice']
        t=r['takes'][k]
        peaks.setdefault(round(t['start']+read_tracks[r['id']][k][t['peak']][0]),[]).append((r['id'],r['cell']))
    with av.open(path) as v:
        for f in v.decode(video=0):
            t=round(f.time*1000)
            if t not in peaks:continue
            im=f.to_ndarray(format='bgr24')
            if t>=42482:im[104:144,298:341]=16
            for id,slot in peaks.pop(t):
                a,center=crop(im,(960,404.4,.90133,.9015),slot,True)
                put(id,a)
    assert not peaks
    assert cv.imwrite(str(E/'gallery.jpg'),sheet,[1,92])

if __name__=='__main__':
    read_tracks={r['id']:r['native'] for r in read(DATA/'frames.json')}
    sheets(sys.argv[1])
