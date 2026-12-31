"""HER BROWS AND LASHES, hair by hair, on her own face: brows() and lashes() give points, triangles, greys and, for each point, how far along its hair it lies."""
import numpy as np
from skin import near,moved,unit,smooth
Z=np.load('head.npz')
def curve(K,n):      # an even walk through a few points (Catmull-Rom)
    K=np.asarray(K,float); Q=np.r_[[2*K[0]-K[1]],K,[2*K[-1]-K[-2]]]; out=[]
    for i in range(len(K)-1):
        a,b,c,d=Q[i:i+4]; t=np.linspace(0,1,24,endpoint=False)[:,None]; out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t**2+(3*b-a-3*c+d)*t**3))
    W=np.r_[np.concatenate(out),[K[-1]]]; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(W,axis=0),axis=1))]; g=np.linspace(0,s[-1],n); return np.stack([np.interp(g,s,W[:,j]) for j in range(W.shape[1])],1)
def sliver(C,wide,face,tone):      # a hair: a flat strip along the points C, `wide` at its foot and nothing at its tip, turned to `face`
    n=len(C); d=unit(np.gradient(C,axis=0)); s=unit(np.cross(d,face)); w=np.asarray(wide)[:,None]; P=np.empty((2*n-1,3)); P[0:2*n-2:2]=(C-s*w/2)[:-1]; P[1:2*n-2:2]=(C+s*w/2)[:-1]; P[-1]=C[-1]
    F=[]; 
    for i in range(n-2): a=2*i; F+=[(a,a+1,a+3),(a,a+3,a+2)]
    a=2*(n-2); F.append((a,a+1,a+2)); t=np.r_[np.repeat(np.arange(n-1),2),n-1]/(n-1); return P,np.array(F),np.full(len(P),tone),t
def join(L):
    P,F,C,t,k=[],[],[],[],0
    for p,f,c,u in L: P.append(p); F.append(f+k); C.append(c); t.append(u); k+=len(p)
    return np.concatenate(P),np.concatenate(F),np.concatenate(C),np.concatenate(t)
def upto(P,F,out):      # every triangle looks the way `out` does
    f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); q=(f*out[F[:,0]]).sum(1)<0; F=F.copy(); F[q]=F[q][:,::-1]; return F
BROW=[(.0148,1.6576),(.0220,1.6598),(.0310,1.6624),(.0400,1.6642),(.0480,1.6642),(.0555,1.6616),(.0622,1.6572)]      # its middle, seen from the front: out from the nose, over a low arch, down to its tail
def half(t): return np.interp(t,[0,.10,.30,.55,.75,1],[.0024,.0034,.0036,.0031,.0021,.0005])
def on(xz):      # a spot of the face at rest seen from the front, on her own face
    xz=np.atleast_2d(xz); p=np.c_[xz[:,0],np.interp(xz[:,0],[0,.02,.04,.05,.06,.07],[-.157,-.153,-.147,-.140,-.128,-.105]),xz[:,1]]; from skin import T0,P0
    d,i=T0.query(p,40); k=np.argmin(np.linalg.norm(P0[i][:,:,[0,2]]-xz[:,None],axis=2)+.0*d,1); return moved(P0[i[np.arange(len(p)),k]]*[1,1,1])
def brows(s,seed=4,n=190):
    r=np.random.default_rng(seed); W=curve(BROW,61); L=[]; O=[]
    for k in range(n):
        t=(k+.5)/n; t=.015+.985*t**.92; u=r.uniform(-1,1); i=t*60; j=int(min(59,i)); c=W[j]+(W[j+1]-W[j])*(i-j); al=unit((W[min(60,j+1)]-W[max(0,j-1)])[None])[0]; up=np.array([-al[1],al[0]]); h=half(t)
        lean=np.interp(t,[0,.12,.35,.6,1],[1.15,.75,.42,.18,.02])*(1 if u<.1 else np.interp(t,[0,.2,.45,1],[1,.55,-.10,-.10]))+r.normal(0,.10); go=al*np.cos(lean)+up*np.sin(lean); length=np.interp(t,[0,.12,.25,.6,1],[.0046,.0070,.0086,.0082,.0056])*r.uniform(.8,1.12)
        foot=c+up*h*(u*.95-.12); q=np.linspace(0,1,4); bend=np.interp(t,[0,.3,1],[-.30,-.35,-.15])*(1 if u<.3 else .4); line=np.array([foot+go*length*a+np.array([go[1],-go[0]])*(-bend)*length*a*a*.5 for a in q])
        p,nn=near(on(line)); lift=np.array([.00012,.00055,.00075,.00045])*r.uniform(.8,1.3); C=p+nn*lift[:,None]; C[:,0]*=1; P,F,G,T=sliver(C,np.array([.00046,.00044,.00030,0])*r.uniform(.85,1.2),nn,r.choice([.9,1.1,1.3,1.5])*np.interp(t,[0,.12],[1.35,1])); L.append((P,F,G,T)); O.append(np.repeat(nn[:1],len(P),0))
    P,F,C,T=join(L); O=np.concatenate(O); F=upto(P,F,O)
    if s<0: P=P*[-1,1,1]; O=O*[-1,1,1]; F=F[:,::-1]
    return P,F,C,O
def edge(s,up):      # the outer edge of a lid from the nose out: her own points of ring 3, in order
    e=Z['eyeL' if s>0 else 'eyeR']; q=np.flatnonzero((e==3)&~Z['inside']); p=Z['P'][q]; x=p[:,0]*s; line=np.interp(x,[.0175,.0335,.0475,.0500],[1.6392,1.6402,1.6412,1.6400]); m=(p[:,2]>line) if up else (p[:,2]<line); p=p[m]; return p[np.argsort(p[:,0]*s)]
def lashes(s,up=True,seed=7,n=46):
    r=np.random.default_rng(seed); E=edge(s,up); W=curve(E,81); from eyes import C as EC; c=EC*np.array([s,1,1]); L=[]; O=[]; lo,hi=(.19,1.0) if up else (.34,.97); n=n if up else 24
    for k in range(n):
        t=lo+(hi-lo)*(k+.5)/n+r.normal(0,.004); i=np.clip(t,0,1)*80; j=int(min(79,i)); foot=W[j]+(W[j+1]-W[j])*(i-j); o=unit((foot-c)[None])[0]; f=unit(np.array([[o[0],o[1],0]]))[0]
        clump=np.sin(k*2.1)*.10; fan=np.interp(t,[0,.35,.7,1],[-.35,-.05,.45,.95])*s+clump; side=np.array([1.,0,0]); f=unit((f+side*fan)[None])[0]
        if up: length=np.interp(t,[0,.2,.35,.6,.9,1],[.0022,.0032,.0052,.0066,.0078,.0068])*r.uniform(.82,1.08); C=np.array([foot+f*length*np.sin(a*1.15)/1.15*.82+np.array([0,0,1])*length*(.10*a+.50*a*a) for a in np.linspace(0,1,5)])
        else: length=np.interp(t,[0,.5,.9,1],[.0018,.0026,.0034,.0028])*r.uniform(.8,1.1); C=np.array([foot+f*length*a*.8-np.array([0,0,1])*length*(.62*a-.22*a*a) for a in np.linspace(0,1,4)])
        w=np.interp(np.linspace(0,1,len(C)),[0,.4,1],[.00070,.00046,0] if up else [.00032,.00024,0]); P,F,G,T=sliver(C,w,np.repeat(np.cross(unit((W[j+1]-W[j])[None]),f[None]),len(C),0)*0+np.array([[0,-.45,.9 if up else -.9]]),1.0); L.append((P,F,G,T)); O.append(np.repeat([[0,-.6,.8 if up else -.8]],len(P),0))
    P,F,C,T=join(L); O=np.concatenate(O); return P,F,C,O
if __name__=='__main__':
    for f in (brows,lashes): P,F,C,O=f(1); print(f.__name__,len(P),len(F),P.min(0).round(4),P.max(0).round(4))
    E=edge(1,True); print(E.round(4)); print(edge(1,False).round(4))
