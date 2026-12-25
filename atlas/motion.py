"""Measure all occurrences including partial and repeated takes in the supplied playtest."""
from device import *
from inventory import rows
import sys
SHA='a5c9563b1192fd772b8ed2a95738b06620c496d5947b532f4a6153ab450f786e'
def decode(path):
    with open(path,'rb') as f:assert hashlib.file_digest(f,'sha256').hexdigest()==SHA
    segs=[]
    (E/'rerun').mkdir(exist_ok=True)
    for step,seq in groupby(frames(path),key=lambda x:x[0]):
        if step<128:
            for n,(_,rec) in enumerate(seq):
                if n==5 and rec[1]<42000:cv.imwrite(str(E/f'rerun/{step}-{rec[0]}.png'),rec[-1])
            continue
        track=[]
        for _,(idx,t,p,bg,im) in seq:
            if t>116500:continue
            assert abs(p[0]-960)<2 and abs(p[1]-404)<2
            cursor=t>=42482
            if cursor:im[104:144,298:341]=16
            pose=(960.,404.4,.90133,.9015)
            active=cv.inRange(im,(0,0,0),(47,47,47))
            active=cv.bitwise_not(active)
            # Isolated codec speckles after a page turn can span the entire cell.
            _,labels,stats,_=cv.connectedComponentsWithStats(active)
            keep=(stats[:,cv.CC_STAT_AREA]>=8).astype('uint8')
            keep[0]=0
            active=keep[labels]
            row=[idx,t]
            for j,id in enumerate(fx[(step-128)*8:(step-127)*8]):
                mask,center=crop(active,pose,j,True)
                bb=box(mask,pose[2:],100,100,center)
                row.append([bb,cv.countNonZero(mask)])
            track.append(row)
        if track:
            print(step,track[0][1],track[-1][1],len(track),flush=True)
            segs.append(dict(step=step,track=track))
    dump(E/'motion.json',segs)
if __name__=='__main__':decode(sys.argv[1])
