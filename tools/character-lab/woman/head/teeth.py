"""HER TEETH, GUMS AND TONGUE: Blender Studio's realistic jaw (CC0, Human Base Meshes 1.4.1), the teeth one can see, thinned out, set behind her lips. Upper ones stay with her head, the lower ones and the tongue go with the jaw."""
import bpy,numpy as np
from scipy import sparse as sp
from scipy.sparse.csgraph import connected_components as cc
z=np.load('jaw.npz'); P,T,L=z['P'].astype(float),z['T'],z['lab']
def thin(P,T,want):      # the same shape with about `want` triangles
    m=bpy.data.meshes.new('t'); m.from_pydata(P.tolist(),[],T.tolist()); m.update(); o=bpy.data.objects.new('t',m); bpy.context.scene.collection.objects.link(o); d=o.modifiers.new('d','DECIMATE'); d.ratio=min(1,want/len(T)); d.use_collapse_triangulate=True
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); Q=np.array([v.co for v in e.vertices]); F=np.array([p.vertices for p in e.polygons]); bpy.data.objects.remove(o); return Q,F
def sub(P,T,keep): u=np.unique(T[keep]); n=np.full(len(P),-1); n[u]=np.arange(len(u)); return P[u],n[T[keep]]
SCALE,TO=.94,np.array([0,-.1250,1.5698])
def put(P): return P*SCALE+TO
out={}; mid={i:P[L==i].mean(0) for i in range(1,29)}; up=[]; low=[]
for i,c in mid.items():
    if c[1]>.004: continue      # (the back teeth are never seen)
    upper=c[2]>0 ; q=L[T[:,0]]==i; p,t=sub(P,T,q); f=p[t].mean(1); n=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]); n/=np.linalg.norm(n,axis=1,keepdims=True)
    p,t=thin(p,t,64); (up if upper else low).append((p,t))
def join(L): k=0; A,B=[],[]; [None for p,t in L if (A.append(p),B.append(t+sum(len(a) for a in A[:-1])))]; return np.concatenate(A),np.concatenate(B)
for n,l in (('upper',up),('lower',low)): out[n+'_P'],out[n+'_T']=join(l); print(n,len(l),'teeth',len(out[n+'_T']),'triangles',out[n+'_P'].min(0).round(4),out[n+'_P'].max(0).round(4))
# gums: the strips round the teeth, seen when she smiles or shouts; the tongue is a plain shape of its own
p,t=sub(P,T,L[T[:,0]]==0); f=p[t].mean(1); n=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12); front=(f[:,1]<.004)&((n*np.stack([f[:,0],f[:,1]-.02,0*f[:,0]],1)).sum(1)>-.004)
for k,q,want in (('gumup',front&(f[:,2]>.003)&(f[:,2]<.022),260),('gumlow',front&(f[:,2]<=.003)&(f[:,2]>-.020),260)): a,b=sub(p,t,q); out[k+'_P'],out[k+'_T']=thin(a,b,want); print(k,len(out[k+'_T']))
nu,nv=14,9; A=[]
for i in range(nv+1):      # from its tip (0) back
    v=i/nv; y=-.1475+.060*v; w=.0175*np.sqrt(np.clip(1-(1-np.clip(v/.55,0,1))**2.2,0,1))+.001; h=.0085*np.clip(v/.18,0,1)**.5
    for j in range(nu): a=j/nu*2*np.pi; x=np.cos(a); q=np.sin(a); top=1.5655+.004*np.sin(np.pi*min(1,v*1.1))-.0016*np.exp(-(x/.22)**2)*(q>0); A.append((x*w,y,top-.007+(h*.72*q if q>0 else h*q*.9)))
B=[]
for i in range(nv):
    for j in range(nu): a,b=i*nu+j,i*nu+(j+1)%nu; B+=[(a,b,b+nu),(a,b+nu,a+nu)]
out['tongue_P'],out['tongue_T']=np.array(A),np.array(B)
for k in ('upper','lower','gumup','gumlow'): out[k+'_P']=put(out[k+'_P'])
DEEP=np.array([.115,.034,.030])      # what the back of a mouth looks like
def shade(P,base,front,near,far):      # her own colour in front, lost in the dark further back in her mouth
    d=np.clip((P[:,1]-near)/(far-near),0,1)[:,None]; d=d*d*(3-2*d); return np.array(base)*front*(1-d)+DEEP*d
U,Lw=out['upper_P'],out['lower_P']
out['upper_C']=shade(U,(1.,.945,.85),.80,-.1560,-.1240)*(.62+.38*np.clip((1.5812-U[:,2])/.007,0,1))[:,None]
out['lower_C']=shade(Lw,(1.,.93,.82),.60,-.1528,-.1335)*(.62+.38*np.clip((Lw[:,2]-1.5590)/.007,0,1))[:,None]
out['gumup_C']=shade(out['gumup_P'],(.62,.235,.22),.60,-.1545,-.1370); out['gumlow_C']=shade(out['gumlow_P'],(.62,.235,.22),.46,-.1520,-.1380); out['tongue_C']=shade(out['tongue_P'],(.62,.215,.21),.60,-.1450,-.1080)
from own import raised
for k in ('upper','lower','gumup','gumlow','tongue'): out[k+'_P'][:,2]+=raised(1.5698)-(.0024 if k in ('upper','gumup') else 0)      # (up with her mouth; the upper ones reach down to the line where the lips meet, or only the points of the side ones show)
np.savez('teeth.npz',**out); print({k:(len(out[k+'_T']),out[k+'_P'].min(0).round(4).tolist(),out[k+'_P'].max(0).round(4).tolist()) for k in ('upper','lower','gumup','gumlow','tongue')})
