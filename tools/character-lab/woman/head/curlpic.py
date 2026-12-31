"""THE CURLS' OWN PICTURE: a tile, 64 mm across, filled with small coils of hair lying over one another. Red: light and dark; green: how far each bit stands out, for the edge of the light."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
S=512; MM=S/64.; r=np.random.default_rng(12); Zb=np.full((S,S),-9.); A=np.zeros((S,S)); H=np.zeros((S,S)); g=np.arange(-9,10); GX,GY=np.meshgrid(g,g)
n=430
for k in range(n):
    x0,y0=r.uniform(0,64,2); ang=r.normal(-np.pi/2,.75); L=r.uniform(12,24); rad=r.uniform(1.9,3.6); pitch=rad*r.uniform(1.25,1.9); w=rad*r.uniform(.30,.42); lean=r.uniform(.35,.75)*r.choice([-1,1]); lay=k/n*9+r.uniform(0,2); tone=r.uniform(.82,1.12); ph=r.uniform(0,6.28); hand=r.choice([-1,1]); m=int(L/pitch*rad*6.3*3.4); t=np.linspace(0,1,m); a=ph+hand*t*L/pitch*2*np.pi; ax=np.array([np.cos(ang),np.sin(ang)]); sd=np.array([-ax[1],ax[0]]); bend=r.normal(0,3.0)*(t-.5)**2; taper=np.clip(np.minimum(t/.12,(1-t)/.18),.25,1)
    along=L*t+lean*rad*np.cos(a)*taper; cx=x0+ax[0]*along+sd[0]*(rad*np.sin(a)*taper+bend); cy=y0+ax[1]*along+sd[1]*(rad*np.sin(a)*taper+bend); cz=rad*np.cos(a)*taper; dx,dy=np.gradient(cx),np.gradient(cy); l=np.hypot(dx,dy)+1e-6; nx,ny=-dy/l,dx/l
    for i in range(m):
        R=w*MM*(.55+.45*taper[i]); px,py=cx[i]*MM,cy[i]*MM; ix,iy=int(np.floor(px)),int(np.floor(py)); ox,oy=GX-(px-ix),GY-(py-iy); d2=(ox*ox+oy*oy)/(R*R); q=d2<1; yy,xx=(iy+GY[q])%S,(ix+GX[q])%S; z=lay+cz[i]*.35+np.sqrt(1-d2[q])*w*.6; ok=z>Zb[yy,xx]; yy,xx=yy[ok],xx[ok]; across=(ox[q][ok]*nx[i]+oy[q][ok]*ny[i])/R; Zb[yy,xx]=z[ok]
        up=np.clip(-(ny[i])*np.sign(ny[i]+1e-9)*0+(oy[q][ok]*-1)/R*.35,-.4,.4); A[yy,xx]=tone*(.36+.64*(1-np.abs(across)**2.4))*(.42+.58*(cz[i]/rad*.5+.5)**.8)*(1+up*.4)*(1+.20*np.sin(across*8.5+k)+.08*np.sin(across*17+k*2)); H[yy,xx]=cz[i]/rad*.5+.5-abs(across)*.35
A=nd.gaussian_filter(A,.7,mode='wrap'); H=nd.gaussian_filter(H,.8,mode='wrap'); deep=nd.gaussian_filter(Zb,6,mode='wrap'); A*=.82+.18*np.clip((Zb-deep)/2+.5,0,1.3); A=A/A.mean()*.62; print('mean',A.mean().round(3),'range',np.percentile(A,[2,50,98]).round(2)); Image.fromarray((np.stack([np.clip(A,.12,1),np.clip(H*.7+.18,0,1),H*0],-1)*255).astype('u1')).save('curl.png')
