"""Build the searchable index. Never infer IDs from a sort order or a gap."""
from video import E,SHA,SECTIONS,read_rows,pages
from pathlib import Path
import json, subprocess
import numpy as np, cv2 as cv

DATA=Path('kit/atlas/data')
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def dump(p,obj):
    p.parent.mkdir(exist_ok=True,parents=True)
    p.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
def rows(p,items):
    p.parent.mkdir(exist_ok=True,parents=True)
    p.write_text('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in items)+'\n]\n',encoding='utf8')
def inventory():
    times=np.loadtxt(E/'times.txt')
    matches=read(E/'matches.json')
    host=Path(read('.agents/skills.lock.json')['mainRepo'])
    tbl=read(host/'resources/ui_semantic_names.json')['tables']
    icons=subprocess.check_output(['node','game.mjs','icons'],encoding='utf8').splitlines()
    aliases={}
    for line in icons:
        key,name,id,*rest=line.split('\t')
        aliases.setdefault(int(id),[]).append(dict(key=key,name=name,variant=int(rest[0]) if rest else None,recipe=rest[1] if len(rest)>1 else ''))
    img,sheet=pages()
    tags={i['id']:i['nameZh'] for i in tbl['imageTags']}
    labels={i['id']:[tags[t] for t in i['tags'] if tags[t]!='全选'] for i in tbl['imageIcons']}
    shapes=['矩形','圆形','三角形','四角星','五角星','圆环']
    for id,item in img.items():
        alt=aliases.get(id,[])
        name=shapes[id-100001] if id<=100006 else '雷火冰草岩水风'[id-103001]+'元素' if 103001<=id<=103007 else ' / '.join(a['name'] for a in alt)
        item.update(kind='image',name=str(id),alias=name,variants=alt,tags=list(dict.fromkeys(labels.get(id,[]))),
                    video=matches.get(str(id)),shape=name if id<=100006 else '线条' if item['group']=='line' else None)
    fx={}
    tags={i['id']:i['nameZh'] for i in tbl['uiEffectTags']}
    definitions={i['id']:i for i in tbl['uiEffects']}
    for f,y,mode,*entries in read_rows('fx'):
        frame=int(f)
        source=cv.copyMakeBorder(cv.imread(str(E/f'strips/{f}.png')),0,16,0,0,cv.BORDER_REPLICATE)
        for i,entry in enumerate(entries):
            id=int('10001'+entry[:3])
            name=entry[3:]
            cy=round(int(y)+37.55*i)
            assert id not in fx and cy<=805
            info=definitions.get(id)
            if info: assert name==info['nameZh'] and (mode=='L')==(info['duration']<0)
            slot=len(img)+len(fx)
            sy,sx=slot//40*48,slot%40*48
            tile=source[cy-280-16:cy-280+16,35:67]
            assert tile.shape==(32,32,3), (id,cy)
            sheet[sy:sy+48,sx:sx+48]=cv.resize(tile,(48,48))
            fx[id]=dict(id=id,kind='fx',group=mode,category='循环特效' if mode=='L' else '非循环特效',name=name,
                        loop=mode=='L',seconds=None if not info or mode=='L' else info['duration'],
                        tags=[tags[t] for t in info['tagList'] if tags[t]!='全选'] if info else [],
                        editor=[],slot=slot,video=[frame,round(times[frame],4),1481,cy,None])
    # First and last readable entries of the independently checked live viewports.
    order=list(fx)
    windows=[(0,1,13,358),(1,14,24,352),(2,25,42,347),(3,51,75,341),(4,80,147,335),
             (5,147,159,329),(5,8,32,585),(6,33,48,346),(7,49,64,341),(8,65,85,335),
             (9,85,97,329),(10,98,109,356),(11,110,125,351),(12,126,139,345),(13,139,151,340),(14,142,160,326)]
    for n,a,b,y in windows:
        file=f'fx{n:02d}.jpg'
        assert (E/'live'/file).exists()
        for i,id in enumerate(order[order.index(10001000+a):order.index(10001000+b)+1]):
            cy=round(y+33.37*i)
            assert cy<721,(n,id,cy)
            fx[id]['editor'].append([file,1315,cy])
    assert len(img)==1730 and len(fx)==159 and all(it['editor'] for it in fx.values())
    assert len(matches)==1416 and len(set(img)&set(labels))==1543
    items=list(img.values())+list(fx.values())
    rows(DATA/'inventory.json',items)
    assert cv.imwrite(str(E/'thumbs.jpg'),sheet,[1,95])
    indexes=list(SECTIONS.values())+[len(times)]
    report=dict(sha256=SHA,frames=len(times),lastPTS=times[-1],videoImages=len(matches),liveImages=len(img),
                fx=len(fx),loops=sum(a['loop'] for a in fx.values()),fxDictionary=len(set(fx)&set(definitions)),
                missingFromVideo=[id for id in img if str(id) not in matches],missingFromImageTable=sorted(set(img)-set(labels)),
                notInLive=sorted(set(labels)-set(img)),sections={k:[indexes[i],indexes[i+1]-1,round(times[indexes[i]],3),
                round(times[indexes[i+1]-1],3)] for i,k in enumerate(SECTIONS)})
    dump(DATA/'coverage.json',report)
    print({k:v if not isinstance(v,list) else len(v) for k,v in report.items()})
if __name__=='__main__':inventory()
