"""Her fine skin with her own face, to lay things on: near() the spot of it nearest a point and which way it faces; scalp() the skull without its ears, by direction."""
import numpy as np
from scipy.spatial import cKDTree
from scipy.interpolate import RegularGridInterpolator
from scipy import ndimage as nd
from own import own,smooth
unit=lambda v: v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
def fine():
    d=np.load('base.npz',allow_pickle=True); P=own(d['P']); Q=d['Q']; f=np.cross(P[Q[:,2]]-P[Q[:,0]],P[Q[:,3]]-P[Q[:,1]]); N=np.zeros_like(P); [np.add.at(N,Q[:,j],f) for j in range(4)]; return P,unit(N),d['P'],Q
P,N,P0,Q=fine(); TREE=cKDTree(P); T0=cKDTree(P0)
def near(p,k=6):
    p=np.atleast_2d(p); d,i=TREE.query(p,k); w=1/(d+2e-4)**2; w/=w.sum(1,keepdims=True); n=unit((N[i]*w[...,None]).sum(1)); q=(P[i]*w[...,None]).sum(1); return p-n*((p-q)*n).sum(1,keepdims=True),n
def moved(p):      # a spot of the face at rest, on her own face
    p=np.atleast_2d(p); d,i=T0.query(p,8); w=1/(d+3e-4)**2; w/=w.sum(1,keepdims=True); return p+((P[i]-P0[i])*w[...,None]).sum(1)
MID=np.array([0,-.062,1.655])      # the middle of her skull
def _map():
    V=P-MID; r=np.linalg.norm(V,axis=1); az=np.degrees(np.arctan2(V[:,0],-V[:,1])); el=np.degrees(np.arcsin(V[:,2]/r)); ear=(abs(P[:,0])>.066)&(P[:,2]>1.575)&(P[:,2]<1.662)&(P[:,1]>-.085)&(P[:,1]<-.0); out=((V*N).sum(1)>0)&~ear&(r>.05)
    A=np.arange(-180,181,2.); E=np.arange(-70,91,2.); w=np.zeros((len(E),len(A))); s=w.copy(); pts=V[out]/r[out][:,None]; t=cKDTree(pts)
    G=np.stack(np.meshgrid(A,E),-1); a,e=np.radians(G[...,0]),np.radians(G[...,1]); D=np.stack([np.sin(a)*np.cos(e),-np.cos(a)*np.cos(e),np.sin(e)],-1); d,i=t.query(D.reshape(-1,3),12); k=1/(d+.004)**2; R=((r[out][i]*k).sum(1)/k.sum(1)).reshape(len(E),len(A)); return A,E,nd.gaussian_filter(R,1.0,mode=('nearest','wrap'))
A_,E_,R_=_map(); _r=RegularGridInterpolator((E_,A_),R_,bounds_error=False,fill_value=None)
def way(az,el): a,e=np.radians(az),np.radians(el); return np.stack([np.sin(a)*np.cos(e),-np.cos(a)*np.cos(e),np.sin(e)],-1)
def scalp(az,el,lift=0.0):
    az,el,lift=np.broadcast_arrays(np.asarray(az,float),np.asarray(el,float),np.asarray(lift,float)); a=(az+180)%360-180; r=_r(np.stack([np.clip(el,-70,90),a],-1)).reshape(a.shape); return MID+way(az,el)*(r+lift)[...,None]
def polar(p): v=np.asarray(p,float)-MID; r=np.linalg.norm(v,axis=-1); return np.degrees(np.arctan2(v[...,0],-v[...,1])),np.degrees(np.arcsin(v[...,2]/r)),r
if __name__=='__main__':
    for az in (0,30,60,90,120,150,180): print(az,[tuple(scalp(az,e).round(3)) for e in (-30,0,30,60,90)])
