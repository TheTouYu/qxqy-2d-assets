"""Local replay file. Only the user's video stream, original timestamps, no audio."""
import av,hashlib,sys
from motion import SHA,E
def prepare(path):
    with open(path,'rb') as f:assert hashlib.file_digest(f,'sha256').hexdigest()==SHA
    dest=E/'source/motion.mp4'
    tmp=E/'source/motion-preparing.mp4'
    assert tmp.resolve()!=dest.resolve()
    with av.open(str(path)) as src,av.open(str(tmp),'w',options={'movflags':'faststart'}) as out:
        video=src.streams.video[0]
        output=out.add_stream_from_template(video)
        for packet in src.demux(video):
            if packet.dts is None:continue
            packet.stream=output
            out.mux(packet)
    def timestamps(p):
        with av.open(str(p)) as src:
            return [round(pkt.pts*float(pkt.time_base),5) for pkt in src.demux(video=0) if pkt.pts is not None]
    assert timestamps(path)==timestamps(tmp)
    with av.open(str(tmp)) as v:
        assert len(v.streams)==1 and len(v.streams.video)==1
        print('PASS video-only source',v.duration/1e6)
    tmp.replace(dest)
if __name__=='__main__':prepare(sys.argv[1])
