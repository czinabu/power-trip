"""TIGHT CURLS: a round head of natural coils, each its own small spring, close at the temples and nape and full on top."""
import numpy as np
from hairkit import *
def spots(n):      # evenly over the scalp
    i=np.arange(n)+.5; z=1-2*i/n; a=i*np.pi*(3-5**.5)*2; d=np.stack([np.cos(a)*np.sqrt(1-z*z),np.sin(a)*np.sqrt(1-z*z),z],1); az,el,_=polar(MID+d); return az,el
def coil(p,axis,turns,rad,length,wide,thick,phase,hand,tone,seg):      # a ribbon wound round an axis, smaller towards both ends
    t=np.linspace(0,1,seg+1); axis=unit(axis[None])[0]; x=unit(np.cross(axis,[.3,.5,.81])[None])[0]; y=np.cross(axis,x); a=phase+hand*turns*2*np.pi*t; r=rad*(.72+.42*np.sin(np.pi*np.clip(t*1.05,0,1)))*(1-.45*smooth(.8,1,t)); rd=x*np.cos(a)[:,None]+y*np.sin(a)[:,None]; C=p+axis*(length*t)[:,None]+rd*r[:,None]
    w=wide*(.55+.45*smooth(0,.2,t))*(1-.75*smooth(.78,1,t)); L=np.stack([C-axis*w[:,None],C+rd*thick,C+axis*w[:,None]],1); P=L.reshape(-1,3); c=np.stack([.66*np.ones(seg+1),1.14*np.ones(seg+1),.80*np.ones(seg+1)],1)*(.52+.56*smooth(0,.75,t))[:,None]*tone; F=[]
    for i in range(seg):
        for j in range(2): q=i*3+j; F+=[(q,q+1,q+4),(q,q+4,q+3)]
    F=np.array(F); f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); o=np.repeat(rd,3,0)[F[:,0]]; F=F if (f*o).sum()>0 else F[:,::-1]; return P,F,c.ravel(),np.stack([np.tile([0,.05,.1],seg+1)+phase,np.repeat(t*.6,3)],1),np.repeat(t,3)
def full(az,el):      # how far her hair stands off her head: a round shape, close at the temples and the nape
    a=abs((np.asarray(az)+180)%360-180); e=np.asarray(el)-hairline(a); return (.006+.036*smooth(-2,38,e))*np.interp(a,[0,40,72,105,150,180],[.80,.92,.92,1.02,1.08,1.05])
def bumps(P,seed=3,n=760):      # the clusters her curls fall into: how high each spot stands, 0 to 1
    from scipy.spatial import cKDTree
    r=rng(seed); az,el=spots(n); a,e=az+r.normal(0,2.2,n),el+r.normal(0,2.2,n); c=scalp(a,e,full(a,e)); size=r.uniform(.0085,.0135,n); d,i=cKDTree(c).query(P,6); h=np.clip(1-(d/size[i])**2,0,1)*r.uniform(.7,1.15,n)[i]; return h.max(1)
_e=rng(41).normal(0,1.5,120); EDGE=lambda a: np.interp((np.asarray(a)+180)%360/3,np.arange(121),np.r_[_e,_e[0]])*smooth(70,58,abs(np.asarray(a)))      # (its border runs in and out)
def dome(n=136,m=30):
    P=[];C=[];O=[]
    for j in range(m):
        t=(j/(m-1)); a=np.arange(n)/n*360-180+(j%2)*180/n; h0=hairline(a); lo=-1.2+EDGE(a); e=h0+lo+(89.5-h0-lo)*t**1.02; k=smooth(-.02,.10,t); P.append(scalp(a,e,-.0008+full(a,e)*k*.90)); O.append(way(a,e)); C.append(np.full(n,k))
    P=np.concatenate(P); O=np.concatenate(O); k=np.concatenate(C); h=bumps(P); P=P+O*((h-.45)*.0074*k)[:,None]; F=[]
    for j in range(m-1):
        for i in range(n):
            p,q=j*n+i,j*n+(i+1)%n; F+=([(p,q,p+n),(q,q+n,p+n)] if j%2==0 else [(p,q,q+n),(p,q+n,p+n)])
    F=np.array(F); return P,outward(P,F,MID),(.66+.44*h)*(.62+.38*k),np.zeros((len(P),2)),np.zeros(len(P))
def make(seed=4,n=520):      # single coils standing out of it, most of all where one sees its outline
    r=rng(seed); az,el=spots(n); L=[]
    for k in range(n):
        a,e=az[k]+r.normal(0,2.5),el[k]+r.normal(0,2.5); over=e-hairline(a)
        if over<.6: continue
        h=full(a,e); o=way(a,e); side=unit(np.cross(o,r.normal(0,1,3))[None])[0]; ax=unit((o*r.uniform(.05,.55)+side*.9+np.array([0,0,-.35]))[None])[0]; big=np.interp(over,[0,10,30],[.62,.85,1.]); long=r.uniform(.010,.017)*big; p=scalp(a,e,h*r.uniform(.84,.98))-ax*long*.5; L.append(coil(p,ax,r.uniform(1.6,2.6),.0036*big*r.uniform(.8,1.3),long,.00115*big*r.uniform(.8,1.3),.0010*big,r.uniform(0,6.28),r.choice([-1,1]),r.uniform(.80,1.15),13))
    for k in range(480):      # and small ones along the hairline, so it has no edge: most of them round her face
        u=(k+r.uniform())/210 if k<210 else 0; a=float(along(u)) if k<210 else r.uniform(-66,66); e=hairline(a)+(r.uniform(-1.6,3.0) if k<210 else r.triangular(-3.6,.6,4.5)); o=way(a,e); side=unit(np.cross(o,r.normal(0,1,3))[None])[0]; ax=unit((o*r.uniform(.0,.35)+side)[None])[0]; long=r.uniform(.006,.010) if k<210 else r.uniform(.004,.013); p=scalp(a,e,r.uniform(.0008,.0040))-ax*long*.5; L.append(coil(p,ax,r.uniform(1.1,2.0),.0019*(r.uniform(.8,1.3) if k<210 else r.uniform(.7,1.7)),long,.00070*r.uniform(.8,1.3),.0005,r.uniform(0,6.28),r.choice([-1,1]),r.uniform(.74,1.0),7))
    return add(*L)
if __name__=='__main__':
    U,V=make(),dome(); print('curls',len(U[1]),'dome',len(V[1])); np.savez('curls.npz',**{f'{n}_{k}':v for n,q in (('curls',U),('dome',V)) for k,v in zip('PFCVt',q)})
