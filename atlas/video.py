"""Reproduce the two fixed ROIs of the dated recording. Coordinates are full-frame pixels."""
import av, cv2 as cv, numpy as np, hashlib, sys, json
from pathlib import Path
E=Path('evidence')
SHA='aeae0d75e510f08bb0d37fb64a017cbbe12bdbc39358c9168964125e2eeb11ba'
SECTIONS={'fn':712,'dc':771,'bm':1138,'bc':1255,'sh':1772,'pad':1832,'line':1875,'ch':1937,
          'skill':1996,'item':2121,'beast':2274,'human':2412}
def extract(path):
    assert hashlib.sha256(path.read_bytes()).hexdigest()==SHA, 'New recording requires recalibration'
    out=E/'strips'
    out.mkdir(exist_ok=True)
    times=[]
    with av.open(str(path)) as src:
        s=src.streams.video[0]
        s.codec_context.thread_type='AUTO'
        for i,p in enumerate(src.decode(s)):
            t=float(p.time)
            times.append(t)
            assert (p.width,p.height)==(1920,810)
            if t<2:continue
            im=p.to_ndarray(format='bgr24')
            if t<23.5: ok=cv.imwrite(str(out/f'{i}.png'),im[280:806,1430:1656])
            else: ok=cv.imwrite(str(out/f'{i}.jpg'),im[450:788,44:1876],[1,97])
            assert ok
    assert len(times)==2474
    np.savetxt(E/'times.txt',times,fmt='%.5f')

def read_rows(name):
    return [l.split() for l in Path('atlas/'+name+'.tsv').read_text(encoding='utf8').splitlines() if l and not l.startswith('#')]

def pages():
    imgs={}
    sheet=np.zeros((48*48,40*48,3),np.uint8)
    for key,cat,*pages in read_rows('pages'):
        for page in pages:
            n,y,ranges=page.split(':')
            file=key+n+'.jpg'
            frame=cv.imread(str(E/'live'/file))
            assert frame.shape==(720,1707,3)
            values=[]
            for pair in ranges.split(','):
                a,b=map(int,pair.split('-'))
                values.extend(range(a,b+1))
            for i,id in enumerate(values):
                X,Y=291+i%23*60,int(y)+i//23*60
                item=imgs.setdefault(id,dict(id=id,category=cat,group=key,editor=[],slot=len(imgs)))
                assert item['group']==key
                item['editor'].append([file,X,Y])
                item['editor'].sort(key=lambda pos:abs(pos[2]-589)+(500 if pos[0]=='fn0.jpg' and id>=100170 else 0))
                if item['editor'][0][0]!=file:continue
                x,y0=item['slot']%40*48,item['slot']//40*48
                sheet[y0:y0+48,x:x+48]=frame[Y-44:Y+4,X-24:X+24]
    return imgs,sheet

def match(imgs,sheet):
    hits={}
    edges=list(SECTIONS.values())+[2474]
    times=np.loadtxt(E/'times.txt')
    for k,key in enumerate(SECTIONS):
        ids=[x for x in imgs if imgs[x]['group']==key]
        rows=[]
        for j in range(0,len(ids),23):
            row=ids[j:j+23]
            tiles=[]
            for id in row:
                s=imgs[id]['slot']
                y,x=s//40*48,s%40*48
                tiles.append(cv.resize(sheet[y:y+48,x:x+48],(20,20),interpolation=cv.INTER_AREA))
            t=np.zeros((20,25*len(row)),np.uint8)
            for i,tile in enumerate(tiles): t[:,i*25+2:i*25+22]=cv.cvtColor(tile,cv.COLOR_BGR2GRAY)
            rows.append((row,t))
        scores=[[] for row in rows]
        for f in range(edges[k],edges[k+1]):
            im=cv.imread(str(E/f'strips/{f}.jpg'),0)
            g=cv.resize(im[:,250:1803],(575,125),interpolation=cv.INTER_AREA)
            # Exclude seams. Compare samples inside each cell to avoid matching panel boundaries.
            panorama=g[25:].reshape(-1,23,25)[:,:,2:22].reshape(-1,460)
            for j,(row,t) in enumerate(rows):
                template=t.reshape(20,-1,25)[:,:,2:22].reshape(20,-1)
                r=cv.matchTemplate(panorama[:,:template.shape[1]],template,cv.TM_CCOEFF_NORMED)
                score,loc=float(r.max()),int(r.argmax())
                scores[j].append((score,f,round((loc+35)*338/125)+450))
        print(key,round(times[edges[k]],2),round(times[edges[k+1]-1],2))
        for (row,t),best in zip(rows,scores):
            score,f,y=max(best)
            print(row[0],row[-1],round(score,3),f,y)
            for i,id in enumerate(row):
                x=round(327.5+67.5*i)
                options=[a for a in best if a[0]>=.70 and not (a[2]+31>=765 and x+23>=1702)]
                if not options:continue
                score,f,y=max(options)
                hits[id]=[f,round(times[f],4),x,y,round(score,4)]
    (E/'matches.json').write_text(json.dumps(hits))
    print(len(hits))
if __name__=='__main__':
    if len(sys.argv)>1: extract(Path(sys.argv[1]))
    match(*pages())
