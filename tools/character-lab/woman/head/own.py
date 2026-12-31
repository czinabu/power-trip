"""HER OWN FACE: the model's natural woman's face moved, place by place, into one of her own. Every change is a smooth push of all points near a spot (both sides alike), so it goes for the fine skin, the light one and what lies on it.
x out to her side, y negative in front, z up; metres, the modelling pose."""
import numpy as np
from scipy.interpolate import PchipInterpolator
def ball(P,c,r):      # 1 at c, 0 from r on
    X=np.c_[abs(P[:,0]),P[:,1:]]; d=(((X-np.array(c))/np.array(r))**2).sum(1); return np.clip(1-d,0,1)**2
def smooth(a,b,v): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
def push(P,c,r,v,k=1):      # everything near c goes by v (x: outward)
    w=ball(P,c,r)*k; s=np.where(P[:,0]<0,-1.,1.)*smooth(0,.004,abs(P[:,0])); return P+np.stack([w*v[0]*s,w*v[1],w*v[2]],1)
def scale(P,c,r,s):      # drawn together (s below 1) or apart about c
    w=ball(P,c,r)[:,None]; m=np.where(P[:,:1]<0,-1.,1.)*np.array([1,0,0])+np.array([0,1,1]); C=np.array(c)*m; return P+w*(P-C)*(np.array(s)-1)
M=.001
def closed(P):      # her lips meet when she is at rest: what lies by the line between them is drawn to it, the lips' outer edges stay
    x,u0=P[:,0],np.interp(P[:,0],np.array([-21,-18,-15,-12,-9,-6,-3,0,3,6,9,12,15,18,21])*M,np.array([69.85,70.45,70.40,70.73,71.04,71.10,71.05,70.55,70.55,70.70,70.60,70.10,70.15,70.30,69.82])*M+1.5)
    u=P[:,2]-u0; g=np.sign(u)*np.interp(abs(u),np.array([0,1,2,3,4,5,6,7])*M,np.array([0,.12,.72,1.75,3.0,4.35,5.75,7])*M); w=smooth(.0215,.0165,abs(x))*smooth(-.146,-.152,P[:,1])*(abs(u)<7*M); P=P.copy(); P[:,2]+=(g-u)*w; return P
def slim(P):      # the sides of her head, cheeks and jaw drawn in to a woman's measures (cheekbones 139 mm, jaw 107); eyes, nose and mouth stay as they are, her neck too
    a,y,z=abs(P[:,0]),P[:,1],P[:,2]; D=np.interp(z,[1.517,1.528,1.540,1.553,1.567,1.58,1.60,1.62,1.64,1.66,1.69,1.72,1.75],[0,2.0,4.4,6.4,6.8,6.1,5.2,4.4,4.0,3.7,3.1,2.4,1.0])*M
    lo=np.interp(z,[1.54,1.57,1.60,1.63],[.030,.034,.042,.049]); hi=np.interp(z,[1.54,1.555,1.57,1.60,1.64,1.68,1.72,1.75],[.050,.056,.062,.069,.073,.073,.058,.040]); lo=np.where(z>1.67,lo*np.interp(z,[1.67,1.75],[1,.0]),lo)
    back=smooth(1.572,1.592,z); f=back+(1-back)*smooth(-.044,-.072,y); g=smooth(0,1,np.clip((a-lo)/(hi-lo),0,1)*.5+.0)*2      # (as a bow: it starts softly and is full at the side)
    P=P.copy(); P[:,0]-=np.sign(P[:,0])*D*np.clip(g,0,1)*f; return P
_up=PchipInterpolator(np.array([1476,1488,1500,1512,1524,1536,1548,1560,1570,1582,1592,1605,1620,1632,1640])*M,np.array([0,.5,2.2,4.8,6.8,6.9,6.0,5.0,4.3,3.7,3.2,2.4,1.2,.3,0])*M)
def raised(z): return np.where((np.asarray(z)>1.476)&(np.asarray(z)<1.640),_up(np.clip(z,1.476,1.640)),0.)
def short(P):      # from her eyes down she was longer than most women: from the bridge of her nose to beneath her chin 117 mm now, not 124. Nose, mouth and chin come up, each by its part; ears, nape and neck stay
    P=P.copy(); f=smooth(-.038,-.080,P[:,1])*(1-smooth(.060,.068,abs(P[:,0]))*smooth(1.566,1.578,P[:,2])); P[:,2]+=raised(P[:,2])*f; return P
def own(P,whole=True):      # whole=False: before the lower half is shortened, the measures by which joints and ink are laid
    P=P.copy()
    # ears nearer to her head
    a=abs(P[:,0]); skull=np.interp(P[:,2],[1.57,1.585,1.60,1.62,1.64,1.65,1.66],[.060,.066,.0695,.0725,.0752,.0765,.0785]); e=smooth(0,.006,a-skull)*smooth(1.574,1.588,P[:,2])*smooth(1.662,1.654,P[:,2])*smooth(-.105,-.085,P[:,1])*smooth(.0,-.015,P[:,1]); P[:,0]-=np.sign(P[:,0])*e*(a-skull)*.40
    # nose: narrower wings, less far out, the tip turned up a little, a straight bridge
    P=scale(P,(0,-.162,1.603),(.030,.034,.024),(.84,1,1))
    P=push(P,(0,-.176,1.612),(.022,.034,.034),(0,3.0*M,.6*M))
    P=push(P,(0,-.158,1.645),(.012,.02,.02),(0,.9*M,0))
    P=push(P,(0,-.178,1.606),(.012,.016,.012),(0,0,1.0*M))
    # mouth: a little narrower and further in, its corners up
    P=scale(P,(0,-.160,1.569),(.040,.03,.022),(.93,1,1))
    P=push(P,(0,-.166,1.570),(.036,.03,.024),(0,1.6*M,0))
    P=push(P,(.0235,-.152,1.5695),(.012,.016,.010),(0,0,1.0*M))
    # chin forward, the jaw's line clearer
    P=push(P,(0,-.152,1.537),(.030,.034,.024),(0,-3.2*M,-.6*M))
    P=push(P,(.038,-.100,1.533),(.030,.045,.022),(.8*M,-.4*M,0))
    P=push(P,(.054,-.060,1.548),(.024,.03,.026),(1.6*M,0,-.6*M))
    # cheekbones, and the hollow beneath
    P=push(P,(.054,-.125,1.614),(.026,.034,.017),(1.2*M,-1.2*M,.6*M))
    P=push(P,(.050,-.112,1.580),(.030,.050,.030),(-1.2*M,.5*M,0))
    # eyes: at ease, the lid lying over the top of the iris; the outer corners a little higher
    P=push(P,(.0335,-.1455,1.6458),(.017,.012,.0060),(0,-.15*M,-.75*M))
    P=push(P,(.0490,-.136,1.6400),(.009,.016,.008),(0,0,.9*M))
    # brow: a little higher outside
    P=push(P,(.050,-.142,1.664),(.022,.026,.014),(0,-.5*M,1.4*M))
    # a narrower chin
    P=scale(P,(0,-.140,1.528),(.052,.062,.036),(.88,1,1)); P=slim(closed(P)); return short(P) if whole else P
