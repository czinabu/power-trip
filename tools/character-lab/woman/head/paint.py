"""THE FACE'S PICTURE. Three greys in one: red, how light or dark a spot is (half: as her skin); green, the blood beneath it (half: none, more: redder as lips and cheeks are, less: cooler); blue, how much of her hair's colour lies on it
(brows, the scalp by her hairline). So one picture goes with every tone of skin and every colour of hair. Drawn on the face at rest, by where each spot lies and how many rings of the net it is from the lip line and the lids' edges."""
import numpy as np, sys
from PIL import Image
from scipy import ndimage as nd
from own import smooth
S=int(sys.argv[1]) if len(sys.argv)>1 else 1024
z=np.load('head.npz'); V,T=z['uv']*S,z['T']; A=np.c_[z['P0'],z['lip'],z['eyeL'],z['eyeR'],z['N'],z['inside'],np.where(z['inside'],z['P0'][:,2]<1.62,0)]
pic=np.zeros((S,S,A.shape[1])); got=np.zeros((S,S),bool)
for t in T:
    p=V[t]; lo=np.maximum(np.floor(p.min(0)-.5).astype(int),0); hi=np.minimum(np.ceil(p.max(0)+.5).astype(int),S-1); X,Y=np.meshgrid(np.arange(lo[0],hi[0]+1)+.5,np.arange(lo[1],hi[1]+1)+.5)
    d=(p[1,0]-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(p[1,1]-p[0,1])
    if abs(d)<1e-9: continue
    b=((X-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(Y-p[0,1]))/d; c=((p[1,0]-p[0,0])*(Y-p[0,1])-(X-p[0,0])*(p[1,1]-p[0,1]))/d; ok=(b>-.02)&(c>-.02)&(b+c<1.02)
    if ok.any(): w=np.stack([1-b-c,b,c],-1)[ok]; yy,xx=(Y[ok]-.5).astype(int),(X[ok]-.5).astype(int); pic[yy,xx]=w@A[t]; got[yy,xx]=True
near=nd.distance_transform_edt(~got,return_distances=False,return_indices=True); pic=pic[near[0],near[1]]
P,lip,el,er,N,inside,mouth=pic[...,:3],pic[...,3],pic[...,4],pic[...,5],pic[...,6:9],pic[...,9]>.5,pic[...,10]>.5; x,y,h=abs(P[...,0]),P[...,1],P[...,2]; lerp=lambda a,b,t: a+(b-a)*t
def spot(c,r): d=((x-c[0])/r[0])**2+((y-c[1])/r[1])**2+((h-c[2])/r[2])**2; return np.clip(1-d,0,1)**2
# ---- light and dark
ao=np.load('ao.npy')[::-1]; ao=nd.gaussian_filter(np.array(Image.fromarray(ao).resize((S,S),Image.BICUBIC)),S/1400); k=smooth(1.47,1.53,h); light=lerp(1,.52+.48*np.clip(ao,0,1)**.9,k*(~inside))
e=np.where(P[...,0]>0,el,er); ex=x-.0335; upper=h>np.interp(x,[.0175,.0335,.0500],[1.6388,1.6402,1.6416])
line=smooth(4.15,3.35,e)*smooth(.0175,.0235,x)*(h<1.66)*(h>1.62)      # the lashes' roots, a line that starts thin at the nose end
light*=np.where(upper,lerp(1,.16,line),lerp(1,.62,line*smooth(.026,.040,x)))
light*=1-.30*np.exp(-((e-5.6)/.42)**2)*upper*smooth(.0195,.027,x)*smooth(.058,.050,x)*(h<1.655)      # the fold over the lid
light*=1-.55*smooth(.9,.15,lip)*(h<1.60)*(x<.0285)      # where the lips meet
soft=.05*spot((0,-.158,1.5545),(.020,.02,.006))+.10*spot((.0165,-.150,1.6535),(.012,.02,.014))+.07*spot((.052,-.112,1.585),(.026,.05,.028))+.05*spot((.0125,-.160,1.632),(.006,.02,.022))
glow=.07*spot((0,-.165,1.632),(.0055,.03,.024))+.08*spot((0,-.178,1.612),(.007,.014,.007))+.08*spot((.050,-.135,1.622),(.020,.03,.011))+.05*spot((.030,-.150,1.6715),(.026,.03,.010))+.06*spot((0,-.166,1.5625),(.012,.01,.0035))+.05*spot((0,-.158,1.541),(.012,.02,.010))+.05*spot((0,-.168,1.5835),(.006,.01,.0022))
under=smooth(-.10,-.66,N[...,2])*smooth(1.553,1.538,h)*smooth(-.012,-.035,y)*smooth(1.485,1.515,h)*(~inside)      # beneath her jaw it is darker, and a little way down her throat
soft=soft+.24*under+.12*spot((0,-.080,1.503),(.055,.055,.034))
light=light*(1-soft)*(1+glow)
# ---- blood
up=smooth(2.9,2.0,lip)*(h>1.5703); lo=smooth(3.2,2.2,lip)*(h<=1.5703); lips=np.where((x<.029)&(h>1.55)&(h<1.59),np.maximum(up,lo),0); light*=np.where(h>1.5703,1-.09*lips,1-.02*lips)
warm=np.maximum.reduce([.26*spot((.050,-.128,1.609),(.028,.05,.022)),.20*spot((0,-.176,1.608),(.018,.02,.014)),.20*spot((.080,-.05,1.61),(.02,.05,.045)),.16*spot((.034,-.14,1.632),(.018,.03,.006))])
cool=np.maximum(.12*spot((.03,-.10,1.535),(.06,.08,.022)),.10*spot((.024,-.145,1.630),(.012,.02,.007)))
blood=.5+.5*np.clip(lips*.58+warm*(1-lips)-cool*(1-lips),-1,1)
blood=np.where(mouth&inside,.5+.5*.95,blood); light=np.where(inside,np.where(mouth,.34,.42),light)
# ---- her hair's colour: beneath the brows' hairs, and on the scalp up to a hairline of fine short hairs
from hairs import BROW,curve,half as wide
from skin import polar,_r
scalp_r=lambda az,el: _r(np.stack([np.clip(el,-70,90),az],-1).reshape(-1,2)).reshape(az.shape)
W=curve(BROW,121); from scipy.spatial import cKDTree
q=np.c_[x[got],h[got]]; d,i=cKDTree(W).query(q); al=np.gradient(W,axis=0)[i]; al/=np.linalg.norm(al,axis=1,keepdims=True); v=(-(q-W[i])[:,0]*al[:,1]+(q-W[i])[:,1]*al[:,0]); t=i/120; hw=wide(t); f=smooth(1.30,.45,abs(v)/hw)*smooth(1.35,1.0,np.linalg.norm(q-W[i],axis=1)/hw)*(y[got]<-.09)
rng=np.random.default_rng(2); g1=nd.gaussian_filter1d(rng.normal(size=4000),2.2); g1/=g1.std(); g2=nd.gaussian_filter1d(rng.normal(size=4000),14); g2/=g2.std()
hair=np.zeros((S,S)); hair[got]=.66*f*np.interp(t,[0,.06,.16,.30,1],[0,.12,.62,1,1])*(y[got]<-.09)
az,el,_=polar(P); from hairkit import hairline; a_=abs(az); base=hairline(az); u=((az+180)/360*3999*3)%3999; n1=np.interp(u.ravel(),np.arange(4000),g1).reshape(S,S); n2=np.interp(u.ravel()/3,np.arange(4000),g2).reshape(S,S)
side=np.exp(-((a_-76)/11.)**2); over=el-base-(.9*n1+1.0*n2)*(1-.85*side); front=smooth(70,56,a_); scalp=smooth(-1.6-6.5*side-2.6*front,3.4-1.0*front,over)**(1+.6*side+.35*front)*.90; stands=_-scalp_r(az,el); ear=smooth(.0022,.0040,stands)*(a_>70)*(a_<125)*(el<12)*(el>-45); scalp=np.where(inside,0,scalp*(1-ear)); hair=np.maximum(hair,scalp); 
hair=hair[near[0],near[1]]; light=lerp(light,1.0,np.minimum(1,hair*1.1)*(el>-5))
out=np.stack([np.clip(light*.5,0,1),blood,hair],-1); Image.fromarray((out[::-1]*255+.5).astype('u1')).save('face.png'); np.savez_compressed('texel.npz',P=P.astype('f4'),got=got,lip=lip.astype('f4'),e=e.astype('f4'),inside=inside)
Image.fromarray((out[::-1]*255+.5).astype('u1')).save('face.png'); print('picture',S,got.mean())
