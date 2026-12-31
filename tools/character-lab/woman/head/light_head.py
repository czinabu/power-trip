"""HER HEAD'S SKIN FOR A GAME: the head, neck and what lies inside her mouth, nose and lids out of the light body, with her own face on it (own.py), a flat layout of its own for the face's picture
(the body's own layout of the head, opened wider where the eyes, nose and mouth are) and rings counted out from the lip line and from each lid's edge, by which lips, lashes and lids are painted and joined."""
import numpy as np
from scipy import sparse as sp
from scipy.sparse.csgraph import connected_components as cc
from own import own
unit=lambda v: v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
d=np.load('../light/body-light.npz',allow_pickle=True); P0,T,U,one=d['skin'].astype(float),d['skinT'].astype(int),d['skinUV'].astype(float),d['skinOne'].astype(int); n=len(P0)
k,l=cc(sp.coo_matrix((np.ones(T.size),(T.ravel(),np.roll(T,-1,1).ravel())),(n,n)),directed=False)
size=np.bincount(l); main=l[np.argmax(P0[:,2])]      # the piece with her crown is the face
lt=l[T[:,0]]; inner=[i for i in range(k) if i!=main and P0[l==i][:,2].min()>1.50 and P0[l==i][:,2].max()<1.70]
keep=(lt==main)|np.isin(lt,inner); use=np.unique(T[keep]); new=np.full(n,-1); new[use]=np.arange(len(use)); T1=new[T[keep]]; P=P0[use]; U0=U[use]; lab=l[use]; on=one[use]
G,gi=np.unique(on,return_inverse=True); m=len(G); Pg=np.zeros((m,3)); Pg[gi]=P; Tg=gi[T1]; Tg_ok=(Tg[:,0]!=Tg[:,1])&(Tg[:,1]!=Tg[:,2])&(Tg[:,0]!=Tg[:,2])
Q=own(P); Qg=np.zeros((m,3)); Qg[gi]=Q
def normals(P,T): f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N=np.zeros_like(P); [np.add.at(N,T[:,j],f) for j in range(3)]; return unit(N)
Ng=normals(Qg,Tg)
# which points lie on the outside of her head, and the rings
A=sp.coo_matrix((np.ones(Tg.size),(Tg.ravel(),np.roll(Tg,-1,1).ravel())),(m,m)).tocsr(); A=((A+A.T)>0).tocsr()
isface=np.zeros(m,bool); isface[gi[lab==main]]=True; isin=np.zeros(m,bool); isin[gi[lab!=main]]=True
# the light skin is made of triangles: a ring counts along the cage's own squares, so diagonals are left out by asking the cage
r=np.load('../light/read.npz',allow_pickle=True); L,c=r['loops'],r['count']; st=np.r_[0,np.cumsum(c)[:-1]]; nxt=np.arange(len(L))+1; nxt[st+c-1]=st; cage=L.max()+1
from scipy.spatial import cKDTree
near,ci=cKDTree(r['P'][:cage]).query(Pg); print('points of the head',m,'on the cage',(near<2.5e-3).sum(),'furthest',near.max().round(4)); 
ek=np.sort(np.stack([L,L[nxt]],1),1); CE=sp.coo_matrix((np.ones(len(ek)),(ek[:,0],ek[:,1])),(cage,cage)).tocsr(); CE=((CE+CE.T)>0).tocsr()
back=np.full(cage,-1); back[ci]=np.arange(m); cage_in=np.zeros(cage,bool); b=np.load('loops.npz',allow_pickle=True)
def rings(seed,within,most):      # steps along the cage's edges, from `seed` over the points `within`
    f=np.full(cage,most+1.); f[seed]=0; fr=np.asarray(seed)
    for i in range(1,most+1): nb=np.unique(CE[fr].indices); nb=nb[(f[nb]>most)&within[nb]]; f[nb]=i; fr=nb
    return f[ci]
faceC=np.zeros(cage,bool); faceC[ci[isface]]=True
lip=rings(np.unique(b['b1615']),faceC,14)
eye=[]
for s in (1,-1):
    e=np.flatnonzero(isface&isin&(Pg[:,0]*s>.015)&(Pg[:,0]*s<.055)&(Pg[:,2]>1.62)&(Pg[:,2]<1.66)); eye.append(rings(ci[e],faceC,14)); print('lid edge',len(e),Pg[e].min(0).round(4),Pg[e].max(0).round(4))
# the picture's layout
box=lambda u: (u.min(0),u.max(0)); M=lab==main; lo,hi=box(U0[M]); a=(U0-lo)/(hi-lo)
def warp(x,mid,wide,k): g=np.linspace(0,1,2001); w=1+k*np.exp(-((g-mid)/wide)**2); w=np.r_[0,np.cumsum((w[1:]+w[:-1])/2)]; return np.interp(x,g,w/w[-1])
V=np.zeros((len(P),2)); pad=.006; top=.88
V[M,1]=pad+(top-2*pad)*warp(a[M,0],.47,.17,2.2); V[M,0]=pad+(1-2*pad)*warp(a[M,1],.5,.16,2.4)      # up in the picture is up on her; across is across
x=pad; 
for i in sorted(inner,key=lambda i:-size[i]):
    q=lab==i
    if size[i]<4: V[q]=(.995,.995); continue
    lo2,hi2=box(U0[q]); s=.085/(hi2-lo2).max(); w=(hi2-lo2)*s; V[q]=(U0[q]-lo2)*s+(x,top+.012); x+=w[0]+.01
print('pieces beside the face end at',round(x,3)); 
if np.linalg.det(np.stack([V[T1[0,1]]-V[T1[0,0]],V[T1[0,2]]-V[T1[0,0]]]))<0: print('(mirrored layout)')
hollow=np.array([P0[l==i][:,2].max()<1.65 and abs(P0[l==i][:,0]).min()>.055 for i in range(k)])[lab]      # (the hollows of her ears: skin like the rest)
np.savez('head.npz',P=Q,P0=P,N=Ng[gi],T=T1,uv0=U0,uv=V,lab=lab,main=main,one=on,g=gi,Pg=Qg,Tg=Tg,lip=lip[gi],eyeL=eye[0][gi],eyeR=eye[1][gi],inside=(lab!=main)&~hollow,use=use)
print('points',len(P),'triangles',len(T1),'face',(T1[:,0]>=0).sum())
