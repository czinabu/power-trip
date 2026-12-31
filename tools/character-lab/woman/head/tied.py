"""TIED BACK: swept from the hairline to a band at the back of her head, the tail falling to her shoulder blades, a few locks loose by her face."""
import numpy as np
from hairkit import *
TIE=(180,9.); td=way(*TIE); tie=scalp(*TIE)+td*.018; BAND=.0125
_j=rng(31).normal(0,1.0,260); JAG=lambda s: np.interp(np.asarray(s)%1*260,np.arange(260),np.clip(_j,-1.7,1.7))      # (no two locks begin on one line)
def walk(s,t):
    az=along(s); el=hairline(az)-1.2+JAG(s)*smooth(66,50,abs((np.asarray(az)+180)%360-180)); d0=way(az,el); t=np.asarray(t); q=t**.92; d=slerp(np.broadcast_to(d0,(len(t),3)),np.broadcast_to(td,(len(t),3)),(q*.995)[:,None]); a,e,_=polar(MID+d); up=abs((np.asarray(az)+180)%360-180)
    vol=np.interp(up,[0,30,55,75,100,140,180],[.0120,.0118,.0080,.0055,.0050,.0058,.0050]); lift=-.0012+.0016*smooth(0,.035,t)+vol*smooth(0,.52,t)+.0085*smooth(.74,1,t); p=scalp(a,e,lift)
    far=smooth(.80,1,t)[:,None]; c=p-tie; ax=(c*td).sum(1,keepdims=True)*td; side=c-ax; ring=tie+unit(side)*BAND-td*.002; p=p*(1-far)+ring*far; o=unit(unit(p-MID)*(1-far)+unit(side)*far); return p,o
def middle():      # the line down the middle of the tail
    z=np.array([0,0,1.]); return curve(np.array([tie-td*.006,tie+td*.014+z*.006,tie+td*.031+z*.008,tie+td*.046+z*.000,tie+td*.055-z*.020,tie+td*.058-z*.052,tie+td*.055-z*.095,tie+td*.048-z*.145,tie+td*.042-z*.195,tie+td*.043-z*.242,tie+td*.052-z*.290]),121)
def tail(n=46,seed=5):
    r=rng(seed); z=np.array([0,0,1.]); C=middle()[np.linspace(0,120,11).astype(int)]; side=np.array([1.,0,0]); L=[]; D=unit(np.gradient(C,axis=0)); up=np.cross(side,D); M=lambda k: curve(C,k)
    for k in range(n):
        ring=0 if k<24 else 1 if k<35 else 2; a=(k/24 if ring==0 else (k-24)/11+.04 if ring==1 else (k-35)/11+.02)*2*np.pi+r.uniform(-.12,.12); q=(1.,.66,1.06)[ring]*r.uniform(.94,1.04); rad=np.array([.0085,.0108,.0140,.0172,.0200,.0226,.0238,.0228,.0196,.0142,.0070])*q; end=(r.uniform(.72,1.0) if ring<2 else r.uniform(.45,.94))
        wave=r.normal(0,1,(11,3))*np.array([0,.0001,.0002,.0004,.0007,.0012,.0017,.0022,.0028,.0036,.0050])[:,None]; bow=.0045*np.sin(np.linspace(0,4.2,11)+r.uniform(0,6.28))*np.linspace(0,1,11)**1.4; K=C+side*(rad*np.cos(a)*1.10+bow)[:,None]+up*(rad*np.sin(a)*.86)[:,None]+wave; K=curve(K,61)[:max(18,int(61*(.55+.45*end)))]
        g=TIPS[k%len(TIPS)]; f=smooth(.52,1.02,np.linspace(0,1,len(K))*len(K)/61)[:,None]; mid=M(61)[:len(K)]+g*np.linspace(0,1,61)[:len(K),None]; K=K*(1-.80*f)+mid*.80*f; out=lambda p: unit(p-near_line(M(121),p)+1e-6)
        L.append(lock(K[np.linspace(0,len(K)-1,13).astype(int)],(.0068,.0095,.0034)[ring]*r.uniform(.8,1.2),(.0026,.0040,.0018)[ring],out,seg=(20,13,17)[ring],tone=r.uniform(.88,1.14)*(1.,.66,1.08)[ring],root=.42,tip=.02,belly=.40,seed=k,pack=1.22))
    return add(*L)
TIPS=np.array([[.012,.004,0],[-.013,.002,0],[.003,.013,0],[-.004,-.010,0],[.017,-.006,0],[-.018,.010,0],[.001,.001,0]])*1.0
def near_line(M,p): return M[np.argmin(np.linalg.norm(p[:,None]-M[None],axis=2),1)]
def band():      # a wrapped leather cord
    P=[];F=[]; n,m=28,9; a=np.arange(n)/n*2*np.pi; x=np.array([1.,0,0]); y=np.cross(td,x)
    for j in range(m): v=(j/(m-1)-.5)*.017; rr=BAND+.0022+.0011*np.sin(j/(m-1)*np.pi)+.0007*np.cos(j*np.pi); P+=[tie+td*(v+.004)+(x*np.cos(q)+y*np.sin(q))*rr for q in a]
    for j in range(m-1):
        for i in range(n): p,q=j*n+i,j*n+(i+1)%n; F+=[(p,q,q+n),(p,q+n,p+n)]
    P,F=np.array(P),np.array(F); return P,outward(P,F,tie),np.tile(np.where(np.arange(m)%2,1.15,.7)[:,None],(1,n)).ravel()
def loose(seed=3):      # by her face: a few slim locks each side that leave the hairline over the temple one by one, fall over the outer cheekbone and hang free below it, coming apart towards their tips
    r=rng(seed); L=[]; E=np.linspace(-50,50,201)
    def at(az,h,lift): return np.array([(lambda q: [np.interp(-b,-q[::-1,2],q[::-1,j]) for j in (0,1)]+[b])(scalp(a,E,l)) for a,b,l in zip(az,h,lift)])
    for s in (1,-1):
        for k,(az,end,w,go) in enumerate(((43,1.556,.0029,0),(47.5,1.583,.0025,2.2),(39.5,1.604,.0019,-2.4),(52,1.596,.0021,4.6),(45.5,1.628,.0013,-1.0)) if s>0 else ((45,1.572,.0028,.8),(49.5,1.597,.0022,3.0),(41,1.622,.0017,-1.8),(54,1.612,.0018,5.0))):
            h0=scalp(az,hairline(az)-.5)[2]; h=np.r_[h0,h0-.0025,h0-.006,np.linspace(h0-.012,1.618,9)]; f=smooth(0,.050,h0-h); a=az+(np.interp(-h,-np.array([1.72,1.695,1.665,1.64,1.615]),[46,47.5,49.5,50.5,50.5])+go-az)*f; lift=np.interp(h0-h,[0,.0025,.006,.014,.05,.10],[-.0002,.0012,.0030,.0056,.0080,.0072])+r.uniform(0,.0014)*smooth(0,.03,h0-h); K=at(a*s,h,lift); K+=np.cumsum(r.normal(0,.0004,K.shape),0)*np.array([1,1,0])*smooth(0,.02,h0-h)[:,None]
            if end<1.606: n=max(3,int((1.618-end)/.008)); g=np.linspace(0,1,n+1)[1:]; d=1.618-end; K=np.r_[K,K[-1]+np.stack([-s*(.05*d*g+.0035*np.sin(g*3.1)),-.10*d*g-.0030*g*g,-d*g],1)]
            else: K=K[h>end] 
            q,n=near(K[1:]); d=((K[1:]-q)*n).sum(1); K[1:]+=n*np.maximum(0,.0012+.0030*smooth(0,.02,h0-K[1:,2])-d)[:,None]; K=eased(curve(K,41),4)[np.linspace(0,40,15).astype(int)]; L.append(lock(K,w,.0010+w*.12,lambda P: near(P)[1],seg=22,tone=r.uniform(.95,1.2),root=.10,tip=.03,belly=.34,seed=k))
    return add(*L)
def baby(n=250,seed=8):      # the short fine hairs along the hairline, and the wisps before her ears
    r=rng(seed); L=[]
    for k in range(n):
        az=r.uniform(-62,62) if k<n*.84 else r.choice([-1,1])*r.uniform(118,178); e=hairline(az)+(r.uniform(-3.6,.6) if k<n*.84 else r.uniform(-2.2,.6)); to=slerp(way(az,e)[None],td[None],np.linspace(0,r.uniform(.045,.13),4)[:,None]); a_,e_,_=polar(MID+to); a_=a_+np.linspace(0,1,4)*r.normal(0,3.5); p=scalp(a_,e_,np.array([.0002,.0012,.0020,.0022])*r.uniform(.7,1.6)); L.append(sliver(p,np.array([.00040,.00036,.00026,0]),unit(p-MID),r.uniform(.9,1.3)))
    for s in (1,-1):
        for k in range(46):      # before and over the ear they lie back, those of the point by the ear hang and curl
            u=r.uniform(); az=62+u*27; e=hairline(az)+r.uniform(-3.5,1.5); long=r.uniform(.012,.024); down=np.interp(az,[62,72,80,89],[.45,1.15,.75,.10])+r.normal(0,.18); q=np.linspace(0,1,6); a_=az+np.degrees(long/.075)*q*np.cos(down); e_=e-np.degrees(long/.075)*(np.sin(down)*q-.25*np.sin(down)*q*q); p=scalp(a_*s,e_,np.array([.0002,.0010,.0015,.0017,.0016,.0012])*r.uniform(.6,1.5)); L.append(sliver(p,np.array([.00042,.00042,.00038,.00032,.00020,0]),unit(p-MID),r.uniform(.9,1.3)))
    P,F,C,t=join(L); f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); bad=(f*(P[F[:,0]]-MID)).sum(1)<0; F[bad]=F[bad][:,::-1]; return P,F,C,unit(P-MID)
if __name__=='__main__':
    H=list(sheet(walk,82,np.r_[0,.025,.06,np.linspace(.11,.88,14),.94,1.],lambda t,s: (.0006+.0007*smooth(.05,.45,t))*smooth(0,.05,t)*(1-.92*smooth(.72,.94,t)),seed=11,wild=.62,tone=(.86,1.16),halo=(.36,.10,.10),spread=.62,high=(.25,1.5))); H[1]=outward(H[0],H[1],MID); T=tail(); L=loose(); B=band(); Y=baby()
    print('swept',len(H[1]),'tail',len(T[1]),'loose',len(L[1]),'band',len(B[1]),'baby',len(Y[1]))
    np.savez('tied.npz',**{f'{n}_{k}':v for n,q in (('swept',H),('tail',T),('loose',L)) for k,v in zip('PFCVt',q)},**{f'band_{k}':v for k,v in zip('PFC',B)},**{f'baby_{k}':v for k,v in zip('PFCN',Y)})
