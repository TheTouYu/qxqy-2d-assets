from inventory import DATA,E,read,rows

def build():
    metrics=read(E/'images.json')
    imgs=[x for x in read(DATA/'inventory.json') if x['kind']=='image']
    assert set(metrics)=={str(x['id']) for x in imgs}-set(map(str,read(DATA/'coverage.json')['missingFromImageTable']))
    result=[]
    actual={it['id']:it for it in read(DATA/'native.json')}
    for i,x in enumerate(sorted(imgs,key=lambda x:x['id'])):
        id=x['id']
        m=metrics.get(str(id))
        native=actual[id]
        result.append(dict(id=id,binding='v1.1/f23',page=i//128,cell=i%128,
                           simulation=m,eligible=not native['flags']))
    rows(DATA/'images.json',result)
    print(len(result),'native bindings',len(metrics),'simulated',sum(x['eligible'] for x in result),'eligible')
    print('error >2px',sum(max(m['maxError'])>2 for m in metrics.values()))
if __name__=='__main__':build()
