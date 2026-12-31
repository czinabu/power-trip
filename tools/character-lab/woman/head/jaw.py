"""Her teeth as they come: the realistic jaw out of Blender Studio's Human Base Meshes 1.4.1 (CC0), piece by piece. jaw.py <human_base_meshes_bundle.blend>"""
import bpy,sys,numpy as np
from scipy import sparse as sp
from scipy.sparse.csgraph import connected_components as cc
f=sys.argv[1]      # human_base_meshes_bundle.blend
with bpy.data.libraries.load(f) as (a,b): b.objects=['Jaw - Realistic']
o=b.objects[0]; m=o.data; P=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',P); P=P.reshape(-1,3); F=[tuple(p.vertices) for p in m.polygons]
T=np.array([(p[0],p[i],p[i+1]) for p in F for i in range(1,len(p)-1)]); of=np.array([k for k,p in enumerate(F) for i in range(1,len(p)-1)]); n=len(P)
k,l=cc(sp.coo_matrix((np.ones(T.size),(T.ravel(),np.roll(T,-1,1).ravel())),(n,n)),directed=False)
print('pieces',k,'triangles',len(T),'attrs',[x.name for x in m.attributes],[u.name for u in m.uv_layers])
for i in range(k):
    q=l==i; print(i,q.sum(),int((l[T[:,0]]==i).sum()),P[q].min(0).round(4),P[q].max(0).round(4))
np.savez('jaw.npz',P=P,T=T,lab=l)
