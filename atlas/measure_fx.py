"""Decode Studio C/T previews to bounds only. Times in milliseconds. No audio."""
import hashlib, json, os
from pathlib import Path
import av, cv2 as cv, numpy as np
from concurrent.futures import ThreadPoolExecutor

OUT=Path('evidence/metrics')
def box(mask):
    x,y,w,h=cv.boundingRect(mask)
    return [x,y,x+w,y+h] if w and h else None

def measure(asset):
    source=Path(sources['video'])/Path(asset['video']).name
    assert hashlib.sha256(source.read_bytes()).hexdigest()==asset['sha256']
    W,H=asset['width'],asset['height']
    frames=[]
    union=np.zeros((H,W),np.uint8)
    sensitive=union.copy()
    with av.open(str(source)) as vid:
        stream=vid.streams.video[0]
        stream.codec_context.thread_count=2
        for f in vid.decode(stream):
            assert (f.width,f.height)==(2*W,H)
            packed=f.to_ndarray(format='bgr24')
            c,t=packed[:,:W],packed[:,W:]
            # C + T*B on black and white, with display saturation.
            delta=cv.max(c,cv.bitwise_not(cv.add(c,t)))
            b,g,r=cv.split(delta)
            strength=cv.max(b,cv.max(g,r))
            weak=cv.threshold(strength,11,255,cv.THRESH_BINARY)[1]
            core=cv.threshold(strength,23,255,cv.THRESH_BINARY)[1]
            cv.bitwise_or(union,core,union)
            cv.bitwise_or(sensitive,weak,sensitive)
            frames.append([round(f.time*1000,2),box(core),cv.countNonZero(core)])
        dt=1000/float(stream.average_rate)
    times=np.array([a[0] for a in frames])
    gaps=np.diff(times)
    assert np.all(gaps>0)
    peak=max(range(len(frames)),key=lambda i:frames[i][2])
    nonzero=[i for i,a in enumerate(frames) if a[1]]
    bb=box(union)
    result=dict(frameCount=len(times),peak=peak,union=bb,union12=box(sensitive),
                unionPixels=cv.countNonZero(union),edge=bool(bb and (min(bb[:2])==0 or bb[2]==W or bb[3]==H)),
                observedMs=round(float(times[-1]+dt),2),stepMs=round(dt,3),maxGapMs=round(float(max(gaps,default=0)),2),
                gapCount=int(np.sum(gaps>1.6*dt)),first=nonzero[0] if nonzero else None,last=nonzero[-1] if nonzero else None,
                frames=frames)
    (OUT/f"{asset['id']}.json").write_text(json.dumps(result,separators=(',',':')),encoding='utf8')
    return asset['id'],len(frames),bb,result['gapCount'],result['observedMs'],asset['duration']

if __name__=='__main__':
    cv.setNumThreads(1)
    sources=json.loads(Path('evidence/sim/sources.json').read_text(encoding='utf8'))
    OUT.mkdir(exist_ok=True)
    with ThreadPoolExecutor(max_workers=4) as pool:
        for x in pool.map(measure,sources['fx']): print(*x,flush=True)
