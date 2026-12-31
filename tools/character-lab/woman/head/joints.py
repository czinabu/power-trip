"""WHAT MOVES HER FACE: the same joints, by name, as the game's heroes have (src/player/model/face.js, jedi.js faceJoints), each at its true place on her own face, and how much of each every point of her skin takes.
The jaw's share is spread over the skin itself (a smooth field between what surely goes with the jaw and what surely stays), so the two lips part though they touch. A lid's is what each spot of its edge needs to reach the lower lid.
R is +x, as in the game. Metres, the modelling pose; three() turns it for the game."""
import numpy as np
from scipy import sparse as sp
from scipy.sparse.linalg import spsolve
from own import smooth,own,short
from eyes import C as EYE,R as BALL
K=EYE[0]/.0405      # her metres for one unit of the hero's head
AT={'jaw':(0,-.0600,1.6150),'lipU':(0,-.1660,1.5765),'lipD':(0,-.1650,1.5640)}
for s,x in (('R',1),('L',-1)):
    AT['lid'+s]=AT['low'+s]=AT['eye'+s]=tuple(EYE*[x,1,1]); AT['brow'+s]=(.0385*x,-.1470,1.6635); AT['cor'+s]=(.0222*x,-.1500,1.5695); AT['chk'+s]=(.0430*x,-.1350,1.6020)
ON={'lipD':'jaw'}      # (the lower lip hangs from the jaw, the rest from her head)
NAMES=['jaw','browL','browR','lidL','lidR','eyeL','eyeR','lowL','lowR','corL','corR','chkL','chkR','lipU','lipD']
def near(P,c,r): X=np.c_[abs(P[:,0]),P[:,1:]]; d=(((X-np.array(c))/np.array(r))**2).sum(1); return np.clip(1-d,0,1)**2
def spread(P,T,fixed,value,soft=1.):      # the smoothest field over the skin that takes `value` where `fixed`
    n=len(P); e=np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]; o=np.r_[T[:,2],T[:,0],T[:,1]]; a,b=P[e[:,0]]-P[o],P[e[:,1]]-P[o]; cot=(a*b).sum(1)/np.maximum(np.linalg.norm(np.cross(a,b),axis=1),1e-12); cot=np.clip(cot,.02,8)/2
    W=sp.coo_matrix((np.r_[cot,cot],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr(); L=sp.diags(np.asarray(W.sum(1)).ravel())-W; ar=np.zeros(n); f=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1)/6; [np.add.at(ar,T[:,j],f) for j in range(3)]; ar=np.maximum(ar,1e-10)
    A=(L@sp.diags(1/ar)@L*1e-6+soft*L*.02).tocsr(); u=np.flatnonzero(~fixed); k=np.flatnonzero(fixed); out=value.astype(float).copy(); out[u]=spsolve(A[u][:,u].tocsc(),-(A[u][:,k]@value[k])); return out
Z=np.load('head.npz'); g=Z['g']; T=Z['Tg']; T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]; m=len(Z['Pg']); P=np.zeros((m,3)); P[g]=own(Z['P0'],False)      # (all below is laid by her measures before the lower half of her face was shortened)
def joined(k,t=float): a=np.zeros(m,t); a[g]=Z[k]; return a
def upperlip():      # which points of the lip line are the upper lip's: the line walked round, cut at its two corners
    from scipy.spatial import cKDTree
    r=np.load('../light/read.npz',allow_pickle=True); E=np.load('loops.npz',allow_pickle=True)['b1615']; nb={}; [(nb.setdefault(a,[]).append(b),nb.setdefault(b,[]).append(a)) for a,b in E.tolist()]; o=[E[0,0]]; 
    while True:
        n=[k for k in nb[o[-1]] if len(o)<2 or k!=o[-2]][0]
        if n==o[0]: break
        o.append(n)
    o=np.array(o); p0=joined0(); d,i=cKDTree(p0).query(r['P'][o]); assert d.max()<3e-3,d.max(); o=i; x=P[o,0]; a,b=int(np.argmin(x)),int(np.argmax(x)); a,b=min(a,b),max(a,b); one,two=o[a+1:b],np.r_[o[b+1:],o[:a]]; up=one if p0[one,2].mean()>p0[two,2].mean() else two; lo=two if up is one else one; return up,lo,o[[a,b]]
def joined0(): a=np.zeros((m,3)); a[g]=Z['P0']; return a
LIP,EL,ER,INS,LAB=joined('lip'),joined('eyeL'),joined('eyeR'),joined('inside',bool),joined('lab',int); XC=.0222
def jaw():
    X,Y,H=abs(P[:,0]),P[:,1],P[:,2]; fixed=np.zeros(m,bool); v=np.zeros(m)
    def put(q,val): fixed[q]=True; v[q]=np.broadcast_to(val,m)[q] if np.ndim(val) else val
    # how far over the line from the corner of her mouth to the jaw's joint
    a,b=np.array([-.150,1.5695]),np.array([-.060,1.615]); d=b-a; L=np.linalg.norm(d); d/=L; q=np.stack([Y,H],1)-a; along=q@d; over=q@np.array([-d[1],d[0]])
    outer=~INS; put(outer&(over>.026)&(along>-.004),0.); put(outer&(H>1.592)&(X<.03),0.); put(outer&(H>1.62),0.); put(outer&(Y>-.052),0.)
    put(outer&(over<-.020)&(along<.080)&(H>1.533)&(Y<-.070),1.); put(outer&(H<1.553)&(H>1.533)&(X<.030)&(Y<-.12),1.); put(outer&(H<1.503),0.)
    ring=LIP==0; n=np.flatnonzero(ring); x=np.clip(X/XC,0,1); f=np.sqrt(np.clip(1-x**2.2,0,1)); U,D,cor=upperlip(); up,lo=np.zeros(m,bool),np.zeros(m,bool); up[U]=True; lo[D]=True; put(up,.40*(1-f)); put(lo,.40+.60*f); q=np.zeros(m,bool); q[cor]=True; put(q,.40)
    # the mouth's inside: its roof stays, its floor goes
    roof=INS&np.isin(LAB,(8,26)); floor=INS&np.isin(LAB,(9,27)); put(roof&(Y>-.150)&(H>1.584),0.); put(floor&(Y>-.150)&(H<1.557),1.); put(INS&~roof&~floor,0.); put(INS&(Y>-.074),.35)
    w=np.clip(spread(P,T,fixed,v),0,1); print('jaw: held',fixed.sum(),'of',m,'lips up',up.sum(),'down',lo.sum()); return w,up,lo
def lids(s):
    e=EL if s>0 else ER; c=EYE*np.array([s,1,1]); a=(P-c); h=np.arctan2(a[:,2],-a[:,1]); x=a[:,0]*s; rim=np.flatnonzero(e==2); a0,a1=rim[np.argmin(x[rim])],rim[np.argmax(x[rim])]; line=np.interp(x[rim],[x[a0],x[a1]],[a[a0,2],a[a1,2]]); o=lambda q: q[np.argsort(x[q])]; U,D=o(np.r_[rim[a[rim,2]>line+1e-6],a0,a1]),o(np.r_[rim[a[rim,2]<line-1e-6],a0,a1]); hu,hd=np.interp(x,x[U],h[U]),np.interp(x,x[D],h[D]); need=np.clip(hu-hd,0,None); most=need[U].max(); k=need/most
    # over the ball the share is what its edge needs; from the edge up to the brow it runs out
    top=(h>(hu+hd)/2)&(np.sign(P[:,0])==s); rise=np.degrees(h-hu); side=smooth(-.0165,-.0095,x)*smooth(.0185,.0115,x); f=1-smooth(2.0,34.,rise); f=np.where(e<=3,1.,f); w=np.where(top&(e<=13)&(a[:,1]<-.002),f*k*np.where(e<=2,1,side),0.)
    inner=INS&(e<=1)&top; w[inner]=k[inner]*np.where(e[inner]==1,1,.6)
    under=(h<=(hu+hd)/2)&(np.sign(P[:,0])==s); fall=np.degrees(hd-h); wide=np.sin(np.pi*np.clip((x+.0135)/.0285,0,1))**.7; l=np.where(under&(e<=13)&(a[:,1]<.0),(1-smooth(2.,42.,fall))*wide,0.); l[INS&(e==0)]*=.5
    print('lid',s,'edge',len(U),len(D),'turns',np.degrees(most).round(1)); return w,l,most
def corner(P,j):      # the pull of a corner: along the lips it grows as a bow does, from nothing in the middle, later along the lower lip, so an open smile is round below and not a wedge; past the corner it runs out into the cheek
    X=abs(P[:,0]); s=X/XC; bow=np.where(s<1,np.clip(s,0,1)**(1.9+1.3*smooth(.42,.62,j)),np.clip(1-((X-XC)/.027)**2,0,1)**2); dz=P[:,2]-1.5695-.10*np.clip(X-XC,0,None); up=np.clip(1-(np.clip(dz,0,None)/.0270)**2,0,1)**2; low=np.clip(1-(np.clip(-dz,0,None)/.0230)**2,0,1)**2; deep=np.clip(1-(np.clip(P[:,1]+.150,0,None)/.040)**2,0,1); return .94*bow*up*low*deep
def shares():
    j,up,lo=jaw(); w={}; X=abs(P[:,0]); out=~INS|(LIP<=1)
    for s,n in ((1,'R'),(-1,'L')): w['lid'+n],w['low'+n],shut=lids(s)
    side={'R':smooth(-.004,.004,P[:,0]),'L':smooth(.004,-.004,P[:,0])}; rest=np.ones(m)
    lipk=np.clip(1-(X/XC)**2,0,1)**.8; upper=j<.5
    for n in 'RL':
        c=corner(P,j); w['cor'+n]=c*np.where(P[:,0]*(1 if n=='R' else -1)>0,1,0)*out
        w['chk'+n]=.80*near(P,(.0430,-.1330,1.6020),(.0290,.042,.0230))*side[n]*out*(1-w['low'+n]); w['brow'+n]=.92*near(P,(.0370,-.146,1.6650),(.0400,.05,.0230))*side[n]*out*(1-w['lid'+n])*(1-smooth(1.652,1.646,P[:,2]))
    w['lipU']=.85*near(P,(0,-.165,1.5765),(.0300,.030,.0165))*lipk*upper*out; w['lipD']=.85*near(P,(0,-.164,1.5640),(.0300,.030,.0160))*lipk*~upper*out
    # what is left of a point goes to the jaw and the head
    names=[n for n in NAMES if n in w]; S=sum(w[n] for n in names); k=np.minimum(1,1/np.maximum(S,1e-9)); 
    for n in names: w[n]=w[n]*k
    # (the lower lip's joint hangs from the jaw already: its share counts as the jaw's)
    left=np.clip(1-sum(w[n] for n in names),0,1); w['jaw']=left*j; w['head']=left*(1-j)
    # corners: they go with the jaw as far as their own spot does
    return w,j,shut
def three(p): p=np.asarray(p,float); return np.stack([p[...,0],p[...,2],-p[...,1]],-1)
if __name__=='__main__':
    w,j,shut=shares(); n=['head']+NAMES; W=np.stack([w.get(k,np.zeros(m)) for k in n],1); np.savez('joints.npz',W=W[g],names=n,at=short(np.array([AT.get(k,(0,-.02088,1.53830)) for k in n])),on=[ON.get(k,'head') for k in n],shut=shut,j=j[g],K=K); print('most joints a point',(W>.002).sum(1).max(),'sum',W.sum(1).min().round(4),W.sum(1).max().round(4)); print({k:(int((W[:,i]>.01).sum()),W[:,i].max().round(2)) for i,k in enumerate(n)})
