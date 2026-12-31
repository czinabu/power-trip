"""HAIR AS SCULPTED LOCKS. sheet(): one skin of hair combed along given paths, every lock its own ridge with a clean valley beside it; lock(): a single lock with a body of its own.
Both give points, triangles, greys (roots, valleys and tips darker), and where each point lies on the hair's own picture (across, along)."""
import numpy as np
from skin import scalp,way,polar,near,unit,smooth,MID
from hairs import curve,sliver,join
rng=lambda k: np.random.default_rng(k)
def slerp(a,b,t): a,b=unit(a),unit(b); w=np.arccos(np.clip((a*b).sum(-1,keepdims=True),-1,1)); s=np.sin(w); return np.where(s<1e-5,a,(np.sin((1-t)*w)*a+np.sin(t*w)*b)/np.maximum(s,1e-5))
def wander(r,n,rows,size):      # n slow random walks along `rows`, smooth, about 0
    k=r.normal(size=(n,5))*size; t=np.linspace(0,4,rows); i=np.minimum(t.astype(int),3); f=t-i; f=f*f*(3-2*f); return k[:,i]*(1-f)+k[:,i+1]*f
U=np.array([-1,-.70,-.18,.34,.76])      # the points across a lock: its valley, up over its back, down to the next one's valley
def body(u,lean): return np.clip(1-np.abs(u)**2.4,0,1)**.62*(1+.38*lean*u)
def sheet(walk,locks,rows,deep,seed=1,closed=True,wild=.25,tone=(.86,1.16),grain=.0007,ends=0.,points=0.,vlen=.2,halo=(.30,.10,.30),spread=.42,high=(.65,1.25)):
    """walk(s,t): the path a hair at s (0..1 along where it grows) takes, t 0 at its root to 1; gives (point, outward). deep(t,s): how high the locks stand over their valleys"""
    r=rng(seed); w=np.clip(np.exp(r.normal(0,spread,locks)),.34,2.6); b=np.r_[0,np.cumsum(w)]/w.sum(); t=np.linspace(0,1,rows) if np.isscalar(rows) else np.asarray(rows); R=len(t); B=np.repeat(b[:,None],R,1); g=np.minimum(np.diff(b),np.roll(np.diff(b),1)); W=wander(r,locks+1,R,.5)*np.r_[g,g[:1]][:,None]*wild
    if closed: W[-1]=W[0]
    else: W[0]=W[-1]=0
    B=B+W; lean=r.uniform(-1,1,locks); high=high[0]+(high[1]-high[0])*r.uniform(0,1,locks)**1.5; shade=r.uniform(*tone,locks); P=[];C=[];V=[]; cols=locks*len(U)+(0 if closed else 1); phase=r.uniform(0,6.28,(locks,2)); cut=1-r.uniform(0,1,locks)*ends      # (ends: how unevenly they are cut; points: how far each runs to a point)
    for c in range(cols):
        i,j=divmod(c,len(U)); u=U[j]; i2=min(i,locks-1); 
        if i==locks: i2,u=locks-1,1.
        s=B[i2]+(B[i2+1]-B[i2])*(u+1)/2; tt=t*cut[i2]*(1-points*abs(u)**1.6); p,o=walk(s%1 if closed else s,tt); h=body(u,lean[i2])*high[i2]*deep(t,s)+grain*np.sin(u*7+phase[i2,0]+t*3)*(1-abs(u)**4); P.append(p+o*h[:,None]); sh=halo[2]*np.exp(-((t-halo[0]-.035*np.sin(i2*2.4))/halo[1])**2)*(1-.6*abs(u)**2); C.append(shade[i2]*(.56+.50*np.clip(1-np.abs(u)**2.2,0,1)+.10*np.sin(u*6+phase[i2,1]))*(1+sh)*(.80+.20*smooth(0,.18,t))*(1+.10*smooth(.6,1,t))); V.append(np.stack([np.full(R,(i2*7.3+(u+1)/2)*.11),t*vlen/.2],1))      # (halo: where along the hair the light lies on it, how wide, how strong)
    P,C,V=np.array(P),np.array(C),np.array(V); n=cols; F=[]
    for c in range(n if closed else n-1):
        a,b_=c*R,((c+1)%n)*R; k=np.arange(R-1); F.append(np.stack([a+k,b_+k,b_+k+1],1)); F.append(np.stack([a+k,b_+k+1,a+k+1],1))
    return P.reshape(-1,3),np.concatenate(F),C.ravel(),V.reshape(-1,2),np.tile(t,n)
def grid(walk,n=241,m=61):      # a way of growing asked once for many hairs, then for any hair and any spot along it
    t=np.linspace(0,1,m); G=[walk(s,t) for s in np.linspace(0,1,n)]; P=np.array([g[0] for g in G]); O=np.array([g[1] for g in G])
    def at(s,t):
        s,t=np.broadcast_arrays(np.clip(np.asarray(s,float),0,1)*(n-1),np.clip(np.asarray(t,float),0,1)*(m-1)); i=np.minimum(s.astype(int),n-2); j=np.minimum(t.astype(int),m-2); a,b=(s-i)[...,None],(t-j)[...,None]; f=lambda X: (X[i,j]*(1-b)+X[i,j+1]*b)*(1-a)+(X[i+1,j]*(1-b)+X[i+1,j+1]*b)*a; return f(P),unit(f(O))
    return at
def eased(L,k=6):      # a path without corners, its ends where they were
    L=L.copy()
    for _ in range(k): L[1:-1]=L[1:-1]*.5+(L[:-2]+L[2:])*.25
    return L
def lock(K,wide,thick,out,seg=12,tone=1.,root=.6,tip=.1,belly=.4,ridges=1,twist=0.,seed=0,sink=0.,pack=1.,plain=True):
    """one lock along the points K: `wide` half its width at the belly, `thick` how far it stands out; out(p): which way is outward there"""
    r=rng(seed); L=curve(K,seg+1) if pack==1 else curve(K,201)[np.round(np.linspace(0,1,seg+1)**pack*200).astype(int)]; d=unit(np.gradient(L,axis=0)); o=out(L) if callable(out) else np.broadcast_to(out,L.shape); s=unit(np.cross(d,o)); o=np.cross(s,d); t=np.linspace(0,1,seg+1)
    if twist: a=twist*t[:,None]; s,o=s*np.cos(a)+o*np.sin(a),o*np.cos(a)-s*np.sin(a)
    k=(root+(1-root)*smooth(0,belly,t))*(1+(tip-1)*smooth(belly,1,t)**1.25); u=np.array([-1,-.72,-.32,.10,.50,.84,1]); h=np.array([-.30,.42,.92,1.,.80,.30,-.30]); under=np.array([.55,0,-.55]); hu=np.array([-.62,-.80,-.62])
    X=np.r_[u,under]; H=np.r_[h,hu]; G=np.r_[.62,.92,1.10,1.0,1.08,.86,.62,.5,.42,.5]
    if plain: X=np.array([-1,-.56,.05,.60,1,0]); H=np.array([-.25,.70,1.,.62,-.25,-.80]); G=np.array([.62,1.02,1.04,.98,.62,.45])      # (six points round it are enough: the strands are in its picture)
    m=len(X); P=(L[:,None]+s[:,None]*(X[None,:,None]*(wide*k)[:,None,None])+o[:,None]*((H[None]*(thick*k)[:,None])-sink)[...,None])
    C=tone*G[None]*(.62+.46*smooth(0,.35,t))[:,None]*(1-.10*smooth(.75,1,t))[:,None]; V=np.stack([np.broadcast_to(X[None]*.055+r.uniform(0,1),P.shape[:2]),np.broadcast_to((t*np.linalg.norm(np.diff(L,axis=0),axis=1).sum()/.2)[:,None],P.shape[:2])],-1); F=[]
    for i in range(seg):
        for j in range(m): a,b=i*m+j,i*m+(j+1)%m; F+=[(a,b,b+m),(a,b+m,a+m)]
    e=seg*m; F+=[(0,j+1,j) for j in range(1,m-1)]+[(e,e+j,e+j+1) for j in range(1,m-1)]
    P=P.reshape(-1,3); F=np.array(F); f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); q=(f*(P[F].mean(1)-L[np.minimum(F[:,0]//m,seg)])).sum(); F=F if q>0 else F[:,::-1]; return P,F,C.ravel(),V.reshape(-1,2),np.repeat(t,m)
def add(*L):
    k=0; out=[[],[],[],[],[]]
    for p,f,c,v,t in L: out[0].append(p); out[1].append(np.asarray(f)+k); out[2].append(c); out[3].append(v); out[4].append(t); k+=len(p)
    return [np.concatenate(o) for o in out]
def outward(P,F,o):      # a sheet's triangles all looking out
    f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); return F if (f*(P[F].mean(1)-o)).sum()>0 else F[:,::-1]
LINE=np.array([(0,41.9),(14,41.9),(28,40.2),(40,36.0),(50,29.4),(58,22.0),(65,13.5),(70,8),(74,5),(78,3.8),(82,4),(87,5.2),(94,6),(101,4.5),(108,-1),(114,-9),(121,-19),(130,-29),(142,-37),(155,-42),(180,-45)],float)      # her hairline: from the middle of her brow (how far round, how high seen from the middle of her skull), the temple, a short point before the ear, over and behind it, the nape
def hairline(az):      # over her brow it wavers a little, as every real one does
    b=(np.asarray(az,float)+180)%360-180; return np.interp(abs(b),LINE[:,0],LINE[:,1])+(.62*np.sin(b*.31+.7)+.42*np.sin(b*.73+2.1)+.30*np.sin(b*1.63+.4))*smooth(66,48,abs(b))
_a=np.linspace(-180,180,1441); _p=scalp(_a,hairline(_a)); _s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(_p,axis=0),axis=1))]; ROUND=_s[-1]; along=lambda s: np.interp(np.asarray(s)%1*ROUND,_s,_a)      # s: even steps round the hairline, 0 and 1 at the nape
