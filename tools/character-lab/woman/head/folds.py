"""THE LINES A FACE GETS WHEN IT MOVES, in one small picture laid out as the face's own (paint.py): red, those of a smile (from the wings of her nose round the corners of her mouth, and under her eyes); green, those of a frown between her brows;
blue, those of raised brows across her forehead. Half is none, less is darker, more is lighter; the stage gives each as much as her face makes of it."""
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from hairs import curve
from own import smooth
t=np.load('texel.npz'); P,got,inside=t['P'],t['got'],t['inside']; S=len(P); x,y,h=abs(P[...,0]),P[...,1],P[...,2]; q=np.stack([x,h],-1).reshape(-1,2); front=((y<-.09)&~inside&(h>1.55)&(h<1.72))
def line(K,wide,fade,light=0,lw=.004):      # a soft crease along K (x out, z up): how dark, and a paler swell on its outer (cheek) side
    W=curve(K,121); d,i=cKDTree(W).query(q); al=np.gradient(W,axis=0)[i]; al/=np.linalg.norm(al,axis=1,keepdims=True); side=((q-W[i])*np.stack([al[:,1],-al[:,0]],1)).sum(1); u=i/120; f=np.interp(u,*fade); r=-np.exp(-(d/wide)**2)*f+light*np.exp(-((side*np.sign(light or 1)-lw)/(lw*.62))**2)*(d<lw*3)*f; return r.reshape(S,S)*front
def spot(c,r): d=((x-c[0])/r[0])**2+((y-c[1])/r[1])**2+((h-c[2])/r[2])**2; return np.clip(1-d,0,1)**2*front
smile=.125*line([(.0180,1.6060),(.0232,1.5970),(.0282,1.5870),(.0312,1.5770),(.0322,1.5670)],.0030,([0,.15,.45,.8,1],[.55,.9,1,.45,0]),.40,.0062)+.09*line([(.0200,1.6325),(.0270,1.6288),(.0350,1.6275),(.0430,1.6290),(.0490,1.6325)],.0011,([0,.2,.7,1],[0,.8,1,0]))-.16*spot((.0272,-.150,1.5690),(.0045,.02,.0060))+.05*spot((.045,-.13,1.608),(.018,.04,.013))
frown=.20*line([(.0050,1.6500),(.0067,1.6570),(.0066,1.6640),(.0056,1.6690)],.0011,([0,.25,.7,1],[0,1,.8,0]),.20,.0026)-.05*spot((0,-.16,1.656),(.010,.03,.012))-.08*spot((.018,-.15,1.6535),(.012,.03,.007))
wave=lambda z0: [(0.,z0-.0010),(.010,z0-.0004),(.020,z0+.0008),(.030,z0+.0006),(.040,z0-.0016)]
raised=sum(k*line(wave(z0),.0015,([0,.55,1],[1,.85,0]))+.03*k/.15*np.exp(-((h-z0-.0045)/.0025)**2)*smooth(.042,.020,x)*front for k,z0 in ((.055,1.6800),(.07,1.6885),(.045,1.6975)))
out=np.stack([smile,frown,raised],-1); Image.fromarray((np.clip(.5+out/2*1.0,0,1)[::-1]*255+.5).astype('u1')).resize((512,512),Image.LANCZOS).save('fold.png'); print('fold.png',[(round(float(a.min()),2),round(float(a.max()),2)) for a in (smile,frown,raised)])
