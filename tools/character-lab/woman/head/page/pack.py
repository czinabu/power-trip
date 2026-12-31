"""HER FIGURE FOR THE LIVE PAGE: figure.json with its numbers in as few bytes as they need, all in one file. pack.py <figure.json> <out folder>
her.json: as text (as_text.py) what text.js hands on as her.bin: the length of the list (4 bytes), the list (json: every number block as [kind, where, how many, least, span]), then the blocks. Places (a 30th of a millimetre), directions and moves in 16 bits, shares and shades in 8"""
import sys,json,base64,struct,os,numpy as np
from as_text import text
D=json.load(open(sys.argv[1])); K=dict(f4='<f4',u2='<u2',u4='<u4',u1='u1'); blocks=[]; at=0
def put(a,lo=0.,span=0.):
    global at
    b=a.tobytes(); b+=b'\0'*(-len(b)%4); blocks.append(b); k={'uint8':'u1','uint16':'u2','uint32':'u4','float32':'f4'}[a.dtype.name]; r=[k,at,int(a.size),float(lo),float(span)]; at+=len(b); return r
def small(q,bits):      # the numbers as whole ones between the least and the greatest
    a=np.frombuffer(base64.b64decode(q['b']),K[q['k']]).astype(float); lo,hi=(a.min(),a.max()) if len(a) else (0,0); s=(hi-lo) or 1; n=2**bits-1; return put(np.round((a-lo)/s*n).astype('uint8' if bits==8 else 'uint16'),lo,s/n)
def whole(q): a=np.frombuffer(base64.b64decode(q['b']),K[q['k']]); return put(a.astype('uint8' if a.max(initial=0)<256 else 'uint16' if a.max()<65536 else 'uint32'))
for p in D['parts']:
    for n,bits in (('P',16),('N',16),('C',8),('uv',16),('uv1',16),('ink',8),('w',8)):
        if p.get(n): p[n]=small(p[n],bits)
    for n in ('T','wi'):
        if p.get(n): p[n]=whole(p[n])
for L in D['moves'].values():
    for c in L: c['t'],c['v']=small(c['t'],16),small(c['v'],16)
J=json.dumps(D,separators=(',',':')).encode(); J+=b' '*(-len(J)%4); os.makedirs(sys.argv[2],exist_ok=True); text(sys.argv[2],'her',struct.pack('<I',len(J))+J+b''.join(blocks))
