"""A BOB: parted on her left, over the brow to her right and down to the jaw, a little longer in front than at the nape; her left side lies behind the ear."""
import numpy as np
from hairkit import *
FRONT=way(20,43.5); CROWN=way(172,74)      # the parting, from her hairline to the crown
def part_at(q): return slerp(FRONT[None],CROWN[None],np.atleast_1d(q)[:,None])[0]
S_=np.array([0,.10,.22,.36,.50,.62,.72]); TIP=np.array([-46,-62,-88,-128,-180,-218,-240.])      # which way each hair falls: from beside her right eye round the back to behind her left ear
ROOT=np.array([.02,.22,.52,.86,1.,.95,.80])
# her left side is drawn back over the ear and falls behind it: how far round and how high the foremost of it passes, from the parting on
EARSIDE=np.array([(20,43.5),(33,39.5),(46,32),(58,20.5),(70,7.5),(84,3.9),(99,4.5)],float)
def walk(s,t,inner=0.):
    t=np.asarray(t,float); k=smooth(.72,1.,s) if s>.72 else 0.; a=np.interp(s,S_,TIP) if s<=.72 else -240-6*k; q=np.interp(s,S_,ROOT) if s<=.72 else np.interp(s,[.72,1],[.80,.02]); d0=part_at(q); az=(a+180)%360-180; side=abs(az)
    zt=np.interp(side,[40,60,95,140,180],[1.531,1.536,1.547,1.558,1.562])+.006*(inner>0)      # how low it is cut
    top=np.interp(side,[40,62,90,140,180],[13,10,7,8,10]); d1=way(a,top); lift0=.0035; high=np.interp(side,[40,70,110,180],[.0155,.0172,.0165,.0160])-.0045*k-inner; u=np.linspace(0,1,7); D=slerp(np.broadcast_to(d0,(7,3)),np.broadcast_to(d1,(7,3)),u[:,None])
    if k>0:
        e=way(EARSIDE[:,0],EARSIDE[:,1]); D=unit(D*(1-k)+e*k)
    A,E,_=polar(MID+D); lift=lift0+(high-lift0)*smooth(0,.55,u)*(1-.55*k)-inner*.6*(1-u); upper=scalp(A,E,lift)
    if s<.16: j=smooth(.16,0,s); upper[1:6]+=np.array([[.0,-.0015,.0015],[-.001,-.0035,.0025],[-.001,-.0035,.001],[-.0005,-.0020,-.0005],[0,-.0005,-.0005]])*j      # the front sweeps clear of her brow
    w=upper[-1]; f=unit(np.array([w[0]-MID[0],w[1]-MID[1],0])); n=6; v=np.linspace(0,1,n+1)[1:]; z=w[2]+(zt-w[2])*v; turn=.018*smooth(.35,1,v)*(1-.25*smooth(60,40,side)); out=.0045*np.sin(np.pi*np.clip(v*1.25,0,1))+.0022*np.sin(v*5.5+s*21); lower=np.stack([w[0]+f[0]*(out-turn),w[1]+f[1]*(out-turn),z],1)
    if side<75: j=smooth(75,46,side); lower[:,1]+=-.010*j*smooth(0,1,v); lower[:,0]+=-np.sign(w[0])*.006*j*smooth(.2,1,v)      # beside her face it leans forward, past the cheekbone
    if k>0: b=np.array([[.0800,-.026,1.650],[.0790,-.017,1.630],[.0765,-.014,1.608],[.0735,-.016,1.588],[.0695,-.021,1.568],[.0640,-.028,1.549]]); lower=lower*(1-k)+b*k
    K=np.r_[upper,lower]; L=eased(curve(K,61),22); p=np.stack([np.interp(t*60,np.arange(61),L[:,j]) for j in range(3)],1); c=np.stack([np.zeros(len(p)),np.full(len(p),MID[1]),np.minimum(p[:,2],MID[2])],1); return p,unit(p-c)
WALK=grid(walk); INNER=grid(lambda s,t: walk(s,t,.0048))
def over(n=34,seed=4):      # single locks laid over it, so it is never one shell
    r=rng(seed); L=[]
    for k in range(n):
        s=(k+.5)/n*.98+.01+r.uniform(-.012,.012); s=min(max(s,.004),.996); lo,hi=(r.uniform(.0,.12),r.uniform(.93,1.0)) if r.uniform()<.65 else (r.uniform(.25,.45),r.uniform(.96,1.0)); tt=np.linspace(lo,min(1,hi),10); p,o=WALK(s,tt); p2,_=WALK(min(.999,s+r.normal(0,.02)),tt); m=smooth(.2,1,np.linspace(0,1,10))[:,None]; K=p*(1-m)+p2*m+o*(.0012+.0016*np.sin(np.pi*np.linspace(0,1,10)))[:,None]
        L.append(lock(K,r.uniform(.0045,.0085),.0030,lambda P: unit(P-np.stack([np.zeros(len(P)),np.full(len(P),MID[1]),np.minimum(P[:,2],MID[2])],1)),seg=18,tone=r.uniform(.9,1.2),root=.35,tip=.03,belly=.45,seed=k+50))
    return add(*L)
def ends(n=84,seed=6):      # slim ones of many lengths where it is cut, so the edge is hair and not a hem
    r=rng(seed); L=[]
    for k in range(n):
        s=(k+r.uniform(.1,.9))/n*.97+.015; lo=r.uniform(.50,.72); hi=r.uniform(.965,1.); tt=np.linspace(lo,hi,8); p,o=WALK(s,tt); m=np.linspace(0,1,8); more=np.r_[p,[p[-1]+(p[-1]-p[-2])*r.uniform(.1,.75)]]; oo=np.r_[o,o[-1:]]; mm=np.r_[m,1.12]; K=more+oo*(.0010+.0011*np.sin(np.pi*np.clip(mm,0,1)))[:,None]+np.cumsum(r.normal(0,.00035,(9,3)),0)
        L.append(lock(K,r.uniform(.0022,.0052),.0014,lambda P: unit(P-np.stack([np.zeros(len(P)),np.full(len(P),MID[1]),np.minimum(P[:,2],MID[2])],1)),seg=10,tone=r.uniform(.86,1.14),root=.2,tip=.04,belly=.55,seed=k+150))
    return add(*L)
def baby(n=130,seed=8):
    r=rng(seed); L=[]
    for k in range(n):
        az=r.uniform(-50,60); e=hairline(az)+r.uniform(-3.0,.8); go=np.where(az<20,-1,1)*r.uniform(.5,1.1); q=np.linspace(0,1,4); p=scalp(az+go*q*r.uniform(4,8),e+q*r.uniform(2.5,6)-q*q*2.5,np.array([.0002,.0014,.0022,.0024])*r.uniform(.7,1.5)); L.append(sliver(p,np.array([.00040,.00036,.00026,0]),unit(p-MID),r.uniform(.9,1.3)))
    P,F,C,t=join(L); f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); bad=(f*(P[F[:,0]]-MID)).sum(1)<0; F[bad]=F[bad][:,::-1]; return P,F,C,unit(P-MID)
if __name__=='__main__':
    t=np.r_[0,.02,.05,.09,np.linspace(.14,.90,17),.94,.97,1.]; deep=lambda t,s: (.0008+.0011*smooth(.08,.5,t))*smooth(0,.06,t)
    H=list(sheet(WALK,62,t[[0,1,2]+list(range(4,len(t)))],deep,seed=21,closed=False,wild=.6,tone=(.86,1.16),ends=.050,points=.010,halo=(.36,.085,.10),spread=.6,high=(.3,1.5))); H[1]=outward(H[0],H[1],MID); I=list(sheet(INNER,47,t[::2],lambda t,s: .0025*smooth(0,.1,t),seed=22,closed=False,wild=.4,tone=(.45,.66),ends=.05,points=.03)); I[1]=outward(I[0],I[1],MID); O=over(26); Y=baby(); X=ends()
    print('bob',len(H[1]),'inner',len(I[1]),'over',len(O[1]),'ends',len(X[1]),'baby',len(Y[1]))
    np.savez('bob.npz',**{f'{n}_{k}':v for n,q in (('bob',H),('inner',I),('over',O),('ends',X)) for k,v in zip('PFCVt',q)},**{f'baby_{k}':v for k,v in zip('PFCN',Y)})
