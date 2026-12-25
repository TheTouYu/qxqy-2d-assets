"""Validate the dated v1.1 recording against two independent sweeps."""
from device import *
from inventory import rows
from pathlib import Path
import sys
SHA='b4df9a5b6a2caa1e296fcf1db350719f4bcf9f5ca4e8bc957b334f5f87cb94d3'
cache=E/'pairs'

def collect(path):
    with open(path,'rb') as f:assert hashlib.file_digest(f,'sha256').hexdigest()==SHA
    cache.mkdir(parents=True,exist_ok=True)
    metadata=[]
    for code,seq in groupby(frames(path),key=lambda x:x[0]):
        for n,(_,rec) in enumerate(seq):
            if n==6:
                idx,time,pose,bg,im=rec
                assert cv.imwrite(str(cache/f'{idx}.png'),im[35:775,250:1670])
                metadata.append([code,idx,time,pose,bg])
    dump(cache/'index.json',metadata)

def pair(run,step):
    pairs=[]
    for code,idx,time,pose,bg in run[step:step+2]:
        im=cv.imread(str(cache/f'{idx}.png'))
        assert code==step+len(pairs) and im is not None
        # Median fiducial transform for the two sweeps. Keep per-frame residuals.
        assert abs(pose[0]-960)<1 and abs(pose[1]-405)<1 and max(abs(s-.9) for s in pose[2:])<.004
        pairs.append((idx,time,(710.,369.4,.90133,.9015),bg,im))
    return pairs

def supplement(path,allruns):
    """Two cursor-free observations of the first three image pages in the FX file."""
    from motion import SHA as sha
    with open(path,'rb') as source:assert hashlib.file_digest(source,'sha256').hexdigest()==sha
    groups=[[821,839,857,24,36,54,72,90,108,126,144,162],
            [889,910,928,953,974,995,1013,1031,1050,1066,1079,1090]]
    observed={}
    with av.open(str(path)) as v:
        for i,f in enumerate(v.decode(video=0)):
            if i>max(groups[1]):break
            if i not in groups[0] and i not in groups[1]:continue
            im=f.to_ndarray(format='bgr24')
            code,pose,bg=locate(im)
            assert abs(pose[0]-960)<1 and abs(pose[1]-404)<1
            observed[i]=(code,(i,round(f.time*1000,2),(960,404.4,.90133,.9015),bg,im))
    for k,ids in enumerate(groups):
        assert [observed[i][0] for i in ids]==list(range(12))
        rerun={}
        for step in range(0,12,2):
            measure_pair(observed[ids[step]][1],observed[ids[step+1]][1],step,rerun)
        for i in range(3):
            for cell in (86,87):
                id=images[128*i+cell]
                allruns[k][id]=rerun[id]
    return sha

def result(extra=None):
    meta=read(cache/'index.json')
    starts=[i for i,x in enumerate(meta) if x[0]==0]
    runs=[meta[i:i+56] for i in starts if [x[0] for x in meta[i:i+56]]==list(range(56))]
    print('segments',len(meta),'runs',len(runs),'start',starts)
    assert len(runs)>=2
    allruns=[]
    for run in runs:
        one={}
        for step in range(0,56,2):
            pair0,pair1=pair(run,step)
            measure_pair(pair0,pair1,step,one)
        allruns.append(one)
    extra_sha=supplement(extra,allruns) if extra else None
    # A cursor near (860,550) straddles cells 86 and 87 in different sweeps.
    lookup={i:x for i,x in enumerate(images)}
    stats=Counter()
    out=[]
    def error(x,y):
        if not x['box'] or not y['box']:return None
        return round(max(abs(a*y['size'][j%2]/x['size'][j%2]-b) for j,(a,b) in enumerate(zip(x['box'],y['box']))),3)
    for index,id in lookup.items():
        v=allruns[0][id]
        a,b=v['base'],v['wide']
        flags=[]
        replacement=bool(extra and index<384 and index%128 in (86,87))
        if index%128 in (86,87) and not replacement:flags.append('cursor')
        if any(m.get('clipped') for m in v.values()):flags.append('edge')
        if not a['box'] or not b['box']:flags.append('empty')
        drift=[error(v[k],allruns[1][id][k]) for k in ['base','wide']]
        if any(d is None or d>2.5 for d in drift):flags.append('unstable')
        err=error(a,b)
        if err is None or err>2.5:flags.append('nonlinear')
        stats.update(flags)
        stats.update(['excluded' if flags else 'usable'])
        for k in ['base','wide']:
            v[k]['repeatFrames']=allruns[1][id][k]['frames']
            v[k]['repeatBox']=allruns[1][id][k]['box']
        out.append(dict(id=id,**v,repeatError=drift,projectionError=err,flags=flags,
                        recording='003554' if replacement else '003036'))
    rows(DATA/'native.json',out)
    print(stats)
    print('edges',[(i['id'],i['flags']) for i in out if 'edge' in i['flags']])
    print('largest errors',sorted(((v['projectionError'],v['id']) for v in out if v['projectionError']),reverse=True)[:10])
    dump(DATA/'run.json',dict(video=SHA,supplement=extra_sha,log='d09039bbebfe4719763c5534f168d578be45f519ed869b967639f15b64d8f981',
        version='1.1',canvas=[2013.33325,900],size=[1920,810],origin=[960,404.4],scale=[.90133,.9015],threshold=32,summary=stats,
        sweeps=[[[c,f,t,[round(x,4) for x in p],b] for c,f,t,p,b in run] for run in runs[:2]]))
if __name__=='__main__':
    if len(sys.argv)>1 and sys.argv[1]!='--cached':collect(sys.argv[1])
    result(sys.argv[2] if len(sys.argv)>2 else None)
