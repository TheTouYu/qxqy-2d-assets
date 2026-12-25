"""Join every native take to independent Studio C/T timelines. PTS are ms."""
from motion import *
from inventory import dump,read,rows

def merge(boxes):
    a=np.array([b for b in boxes if b])
    if not len(a):return None
    return [*a[:,:2].min(axis=0),*a[:,2:].max(axis=0)]

def geometry(bb,w=100,h=100):
    if not bb:return None
    l,t,r,b=bb
    return dict(size=[round(r-l,2),round(b-t,2)],pad=[l,t,round(w-r,2),round(h-b,2)],
                offset=[round((l+r-w)/2,2),round((h-t-b)/2,2)],ratio=round((r-l)/(b-t),4))

def build():
    sources=read(E/'sim/sources.json')
    sims={v['id']:v for v in sources['fx']}
    assert set(sims)==set(fx)
    segs=read(E/'motion.json')
    log=(E/'testlog3799/lua.txt').read_text(encoding='utf-8-sig')
    steps=[int(l.split('step ')[1].split()[0]) for l in log.splitlines() if 'step ' in l]
    assert set(range(128,148))=={x for x in steps if x>=128}
    items={i['id']:i for i in read(DATA/'inventory.json')}
    totals=Counter()
    out=[]
    timelines=[]
    for i,id in enumerate(fx):
        item=items[id]
        sim=sims[id].copy()
        assert sim['name']==item['name'] and sim['loop']==item['loop']
        sim.update(read(E/f'metrics/{id}.json'))
        frames=sim.pop('frames')
        sim['geometry']=geometry(sim['union'],sim['width'],sim['height'])
        sim['peakFrame']=frames[sim['peak']]
        sim.pop('video')
        takes=[]
        for seg in segs:
            if seg['step']!=128+i//8:continue
            # Cursor travels through cell zero just before the switch to page 147.
            data=[r for r in seg['track'] if i!=0 or not (42182<=r[1]<42482)]
            start=data[0][1]
            track=[[round(r[1]-start,2),*r[2+i%8]] for r in data]
            union=merge([r[1] for r in track])
            peak=max(range(len(track)),key=lambda k:track[k][2])
            visible=[r[0] for r in track if r[1]]
            takes.append(dict(frame=data[0][0],start=start,span=track[-1][0],count=len(track),peak=peak,union=union,
                    first=visible[0] if visible else None,last=visible[-1] if visible else None,
                    maxGap=round(max(np.diff([r[0] for r in track]),default=0),2),frames=track))
        assert takes
        allbox=merge([t['union'] for t in takes])
        # Prefer the slowest visible take. Keep short samples separately for random paths.
        choice=max(range(len(takes)),key=lambda k:(bool(takes[k]['union']),takes[k]['span']))
        best=takes[choice]
        peak=max((t['frames'][t['peak']]+[k] for k,t in enumerate(takes)),key=lambda r:r[2])
        # The first cell contains a cursor mask in the later part of the recording.
        flags=[]
        if not allbox:flags.append('empty')
        if i%8==0:flags.append('cursorMask')
        if allbox and (min(allbox[:2])<=-139 or max(allbox[2:])>=239):flags.append('edge')
        if best['maxGap']>52:flags.append('gap')
        if item['loop']:flags.append('loopWindow')
        elif best['span']+34<item['seconds']*1000:flags.append('short')
        elif not best['union'] or best['last']>best['span']-33:flags.append('tailOpen')
        else:flags.append('tailSeen')
        totals.update(flags)
        totals['observed']+=int(bool(allbox))
        totals['simFrames']+=len(frames)
        totals['nativeSamples']+=sum(t['count'] for t in takes)
        totals['simGapCount']+=sim['gapCount']
        if allbox and (min(allbox[:2])<0 or max(allbox[2:])>100):totals['overflow']+=1
        timelines.append(dict(id=id,native=[t.pop('frames') for t in takes],simulation=frames))
        out.append(dict(id=id,step=128+i//8,cell=i%8,takes=takes,choice=choice,peak=peak,union=allbox,
                        geometry=geometry(allbox),flags=flags,simulation=sim))
    rows(DATA/'fx.json',out)
    rows(DATA/'frames.json',timelines)
    dump(DATA/'motion.json',dict(video=SHA,log='f0267727e16e99fc58397ae0cc4bc654d192ae48fab3d65419476556a960618f',
        simulator=sources['hash'],version=sources['version'],segments=len(segs),summary=totals))
    print(totals)
    print('no pixels',[x['id'] for x in out if not x['union']])
    print('edge',[x['id'] for x in out if 'edge' in x['flags']])
if __name__=='__main__':build()
