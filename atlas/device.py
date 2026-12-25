"""Read v1.1 captures without UI automation. Produce candidates for review, never auto-promote."""
import argparse, hashlib
from collections import Counter
from itertools import groupby
import av, numpy as np, cv2 as cv
from inventory import DATA,E,read,dump

items=read(DATA/'inventory.json')
images=sorted(x['id'] for x in items if x['kind']=='image')
fx=[x['id'] for x in items if x['kind']=='fx']

def locate(im):
    # Detect four square magenta marks. Require a matching aspect and an unambiguous code strip.
    n,_,stats,centers=cv.connectedComponentsWithStats(cv.inRange(im,(165,0,165),(255,106,255)))
    good=[]
    for i in range(1,n):
        x,y,w,h,area=stats[i]
        if min(w,h)>=5 and .63<w/h<1.6 and area>.57*w*h:good.append(centers[i]+.5)
    if len(good)<4:return
    points=np.array(good)
    for x,y in sorted(good,key=lambda p:p[1]):
        for u,v in good:
            if u<x+280 or abs(v-y)>3:continue
            s=(u-x)/1480
            bottom=[]
            for a in [x,u]:
                d=np.linalg.norm(points-[a,y+840*s],axis=1)
                if min(d)>max(5,10*s):break
                bottom.append(points[d.argmin()][1])
            if len(bottom)!=2:continue
            sy=(np.mean(bottom)-(v+y)/2)/840
            cx=(x+u)/2
            cy=(v+y)/2+420*sy
            def sample(x,y):
                i,j=round(cx+x*s),round(cy-y*sy)
                r=max(1,round(s*4))
                return float(np.median(im[j-r:j+r,i-r:i+r]))
            bits=[sample((i-3.5)*26,420) for i in range(8)]
            if any(55<b<200 for b in bits) or not 65<sample(111,420)<190:continue
            step=sum(1<<i for i,b in enumerate(bits) if b>128)
            bg=sample(0,-420)
            if not (0<=step<56 or 128<=step<148):continue
            if abs(bg-(239 if step<128 and step%2 else 16))>30:continue
            return step,(float(cx),float(cy),float(s),float(sy)),bg

def box(mask,scale,w,h,center):
    x,y,a,b=cv.boundingRect(mask)
    if not a or not b:return None
    sx,sy=scale
    l,t,r,d=[round(i,2) for i in ((x-center[0])/sx+w/2,(y-center[1])/sy+h/2,
                                    (x+a-center[0])/sx+w/2,(y+b-center[1])/sy+h/2)]
    return [l,t,r,d]

def crop(im,pose,i,motion):
    x,y,sx,sy=pose
    if motion:
        x+=(i%4-1.5)*390*sx
        y+=(i//4-.5)*390*sy
        hw=hh=191
    else:
        x+=(i%16-7.5)*96*sx
        y+=(i//16-3.5)*98*sy
        hw,hh=47,48
    l,t=round(x-hw*sx),round(y-hh*sy)
    return im[t:round(y+hh*sy),l:round(x+hw*sx)],(x-l,y-t)

def measure_pair(first,second,step,result):
    f,t,pose,black,dark=first
    g,u,q,white,light=second
    if np.max(np.abs(np.subtract(pose,q))*[1,1,1000,1000])>1 or light.shape!=dark.shape:return
    w,h=(88,52) if step%4 else (80,80)
    for i,id in enumerate(images[step//4*128:step//4*128+128]):
        a,center=crop(dark,pose,i,False)
        b,_=crop(light,pose,i,False)
        alpha=255*(1-np.median(b.astype(np.float32)-a,axis=2)/(white-black))
        mask=(alpha>=32).astype('uint8')
        inner=(alpha>=128).astype('uint8')
        # A cursor or changing HUD can invalidate the difference.
        noisy=float(np.mean(alpha < -24))
        x=box(mask,pose[2:],w,h,center)
        entry={'size':[w,h],'box':x,'frames':[f,g],'pts':[t,u],'scale':pose[2:],'noise':round(noisy,5)}
        if x:
            l,top,r,d=x
            entry.update(pad=[l,top,round(w-r,2),round(h-d,2)],offset=[round((l+r-w)/2,2),round((h-top-d)/2,2)],
              core=box(inner,pose[2:],w,h,center),centerClear=not bool(mask[round(center[1]),round(center[0])]),
              softPixels=int(mask.sum()-inner.sum()),holes=any(cv.contourArea(c)>=10 for c in cv.findContours(mask,cv.RETR_LIST,cv.CHAIN_APPROX_SIMPLE)[0] if cv.contourArea(c,oriented=True)>0),
              fraction=[round((r-l)/w,4),round((d-top)/h,4)],ratio=round((r-l)/(d-top),4),
              fill=round(float(mask.sum())/(w*h*pose[2]*pose[3]),4),
              clipped=bool(mask[0].any() or mask[-1].any() or mask[:,0].any() or mask[:,-1].any()))
        result.setdefault(id,{})['wide' if step%4 else 'base']=entry

def frames(path):
    with av.open(str(path)) as vid:
        stream=vid.streams.video[0]
        stream.codec_context.thread_count=3
        for i,f in enumerate(vid.decode(stream)):
            im=f.to_ndarray(format='bgr24')
            pos=locate(im)
            if pos:
                step,pose,bg=pos
                yield step,(i,round(f.time*1000,2),pose,bg,im)

def motion_run(seq,page):
    tracks={}
    for _,(i,t,pose,bg,im) in seq:
        for j,id in enumerate(fx[page*8:page*8+8]):
            a,center=crop(im,pose,j,True)
            mask=(np.max(cv.absdiff(a,(bg,bg,bg,0)),axis=2)>=32).astype('uint8')
            bb=box(mask,pose[2:],100,100,center)
            tracks.setdefault(id,[]).append([t,bb,int(mask.sum()),i,pose[2:]])
    for id,row in tracks.items():
        union=np.array([x[1] for x in row if x[1]])
        if not len(union):continue
        b=[*union[:,:2].min(axis=0),*union[:,2:].max(axis=0)]
        yield id,dict(frames=row,union=b,peak=max(range(len(row)),key=lambda i:row[i][2]),
                      clipped=min(b[:2])<=-139 or max(b[2:])>=239,
                      spanMs=round(row[-1][0]-row[0][0],2),
                      maxGapMs=round(max(np.diff([x[0] for x in row]),default=0),2))

def analyze(path):
    seen=Counter()
    fx_out,stills,results={},{},{}
    for code,seq in groupby(frames(path),key=lambda x:x[0]):
        if code>=128:
            for id,record in motion_run(seq,code-128):
                if id not in fx_out or record['spanMs']>fx_out[id]['spanMs']:fx_out[id]=record
            continue
        # Wait for settling, keep only the fourth stable frame.
        candidate=None
        for n,(_,rec) in enumerate(seq):
            seen[code]+=1
            if n<=3:candidate=rec
        if n<2 or code in stills:continue
        stills[code]=candidate
        base=code//2*2
        if base in stills and base+1 in stills and stills[base] is not None:
            measure_pair(stills[base],stills[base+1],base,results)
            stills[base]=stills[base+1]=None
    if not results and not fx_out:raise ValueError('无合格对照页，请检查四角标记、两种底色与页码')
    with open(path,'rb') as src:sha=hashlib.file_digest(src,'sha256').hexdigest()
    dest=E/('device-'+sha[:12]+'.json')
    dump(dest,dict(sha256=sha,steps=seen,images=results,fx=fx_out,reviewed=False))
    print(dest,len(results),'paired',sum(bool(x.get('base',{}).get('box') and x.get('wide',{}).get('box')) for x in results.values()),'two sizes',len(fx_out),'effects')

def test():
    pages=[]
    for code,bg in [(0,16),(1,239),(2,16),(3,239),(128,16)]:
        im=np.full((900,1600,3),bg,np.uint8)
        for x in (60,1540):
            for y in (30,870):im[y-10:y+10,x-10:x+10]=(255,0,255)
        im[18:42,680:920]=128
        for i in range(8):
            x=709+26*i
            im[21:39,x-9:x+9]=255 if code&(1<<i) else 0
        if code<128:im[95:110,61:100]=134
        step,pose,value=locate(im)
        assert step==code and pose==(800,450,1,1)
        if code==128:im[250:270,205:225]=221
        pages.append((step,(code,code*100,pose,value,im)))
    r={}
    for i in [0,2]:measure_pair(pages[i][1],pages[i+1][1],i,r)
    assert r[100001]['base']['box']==[21,28,60,43] and r[100001]['wide']['pad']==[25,14,24,23]
    assert r[100002]['base']['box'] is None
    assert dict(motion_run(pages[-1:],0))[10001001]['union']==[40,45,60,65]
    im[:50]=0
    assert locate(im) is None
    print('PASS fiducials, 5 codes, two sizes, empty, motion, missing corners')

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('recording',nargs='?')
    a=p.parse_args()
    analyze(a.recording) if a.recording else test()
