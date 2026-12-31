"""Scenes for the game's stage (stage-head.js): metres, y up, z ahead; every part with its points, normals, triangles, painted greys, picture places and joints."""
import numpy as np, json, base64
three=lambda P: np.stack([P[:,0],P[:,2],-P[:,1]],1)
def b(a,k): return dict(k=k,b=base64.b64encode(np.asarray(a,{'f4':'<f4','u2':'<u2','u4':'<u4','u1':'u1'}[k]).tobytes()).decode())
def tris(F): F=np.asarray(F); return F if F.shape[1]==3 else np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]])
def normals(P,T): f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N=np.zeros_like(P); [np.add.at(N,T[:,j],f) for j in range(3)]; return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
def part(name,mat,P,F,N=None,C=None,uv=None,ink=None,w=None,**k):
    """w: list of (joint number, share) arrays or a joint number"""
    P=np.asarray(P,float); T=tris(F).astype(int); N=normals(P,T) if N is None else np.asarray(N,float); q=dict(name=name,mat=mat,P=b(three(P),'f4'),N=b(three(N),'f4'),T=b(T.ravel(),'u4'),**k)
    if C is not None: C=np.asarray(C,float); q['C']=b(np.repeat(C[:,None],3,1) if C.ndim==1 else C,'f4')
    if uv is not None: q['uv']=b(uv,'f4')
    if ink is not None: q['ink']=b(np.broadcast_to(ink,len(P)),'f4')
    if w is not None:
        if np.isscalar(w): i=np.zeros((len(P),4),int); i[:,0]=w; s=np.zeros((len(P),4)); s[:,0]=1
        else: i,s=w
        q['wi']=b(i,'u2'); q['w']=b(s,'f4')
    return q
def picture(path): kind='jpeg' if path.endswith('jpg') else 'png'; return f'data:image/{kind};base64,'+base64.b64encode(open(path,'rb').read()).decode()
def save(path,bones,parts,pics): json.dump(dict(bones=bones,parts=parts,pics=pics),open(path,'w')); print(path,len(parts),'parts',sum(len(json.dumps(p)) for p in parts)//1024,'KB')
