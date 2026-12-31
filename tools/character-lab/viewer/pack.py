# pack.py <blend> <out.json> [level]: the standing body as squares of points, one per face of the cage, 16 bits a coordinate, with the finest surface's own normals
# Skin that lies under her clothes (vertex group 'under clothes', her model has it) is left out.
# pack.py <light-body.glb> <out.json>: the jointed light body with its moves, wrapped up as it is (the page's host does not serve .glb files)
import sys, json, base64
src,out=sys.argv[1:3]; L=int(sys.argv[3]) if len(sys.argv)>3 else 2
if src.endswith('.glb'): open(out,'w').write(json.dumps({'glb':base64.b64encode(open(src,'rb').read()).decode()})); sys.exit()
import bpy; import numpy as np
bpy.context.preferences.filepaths.use_scripts_auto_execute=False; bpy.ops.wm.open_mainfile(filepath=src,use_scripts=False); b=next(o for o in bpy.data.objects if o.name in ('GEO-body_male_realistic','GEO-body_female_realistic')); m=b.modifiers['Multires']; g_=b.vertex_groups.get('under clothes'); under={v.index for v in b.data.vertices if g_ and any(q.group==g_.index and q.weight>.5 for q in v.groups)}
def baked(o):
    dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg); me=e.to_mesh(); P=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',P); N=np.empty(len(me.vertices)*3); me.vertex_normals.foreach_get('vector',N); W=np.array(o.matrix_world); P=P.reshape(-1,3)@W[:3,:3].T+W[:3,3]; N=N.reshape(-1,3)@np.linalg.inv(W[:3,:3]); N/=np.linalg.norm(N,axis=1)[:,None]
    F=[tuple(p.vertices) for p in me.polygons]; me.calc_loop_triangles(); T=np.empty(len(me.loop_triangles)*3,int); me.loop_triangles.foreach_get('vertices',T); e.to_mesh_clear(); baked.T=T.reshape(-1,3); return P,N,F
def grids(l):
    m.levels=l; bpy.context.view_layer.update(); P,N,F=baked(b); Q=np.array([f if len(f)==4 else (*f,f[-1]) for f in F]); k=2**l; at=0; G=[]; odd=[]
    way=None; first=[]
    for f in b.data.polygons:
        n=len(f.vertices); c=n*4**(l-1)
        if all(v in under for v in f.vertices): at+=c; continue
        if n==4:
            if way is None:      # each finer face runs (x,y) (x+1,y) (x+1,y+1) (x,y+1): walk from the first corner once, and every other square is laid out the same
                q=Q[at:at+c]; R={}; U={}; [(R.__setitem__(e[0],e[1]),R.__setitem__(e[3],e[2]),U.__setitem__(e[0],e[3]),U.__setitem__(e[1],e[2])) for e in q.tolist()]; w=np.zeros((k+1,k+1),int); w[0,0]=f.vertices[0]
                for y in range(k+1):
                    if y: w[y,0]=U[w[y-1,0]]
                    for x in range(k): w[y,x+1]=R[w[y,x]]
                fl=q.ravel(); way=np.array([[int(np.flatnonzero(fl==w[y,x])[0]) for x in range(k+1)] for y in range(k+1)])
            first.append(at*4)
        else: odd+=[tuple(x) for x in Q[at:at+c]]
        at+=c
    flat=Q.ravel(); G=flat[np.array(first)[:,None,None]+way[None]]; e=np.linalg.norm(P[G[:,:,1:]]-P[G[:,:,:-1]],axis=-1).max(); assert e<.06,('a square is torn',e)
    return P,N,np.array(G),odd
P3,N3,G3,_=grids(3); P,N,G,odd=grids(L); s=2**(3-L); g3=G3[:,::s,::s]; print('squares',G.shape,'same place to',abs(P3[g3]-P[G]).max())
lo=np.array([-.5,-.45,0]); size=2.0; q=lambda p: np.clip(np.round((p-lo)/size*65535),0,65535).astype('<u2')
def octa(n): n=n/abs(n).sum(-1,keepdims=True); x,y=n[...,0],n[...,1]; w=n[...,2]<0; X=np.where(w,(1-abs(y))*np.where(x>=0,1,-1),x); Y=np.where(w,(1-abs(x))*np.where(y>=0,1,-1),y); return np.clip(np.round(np.stack([X,Y],-1)*127),-127,127).astype('i1')
b64=lambda a: base64.b64encode(a.tobytes()).decode()
D=dict(n=G.shape[1],faces=len(G),lo=lo.tolist(),size=size,p=b64(q(P3[g3])),u=b64(octa(N3[g3]))); X=[]
i=np.array(sorted({v for f in odd for v in f})); at={v:k for k,v in enumerate(i)}; parts=[('skin',P[i],N[i],[(at[a],at[b_],at[c_],at[d_]) for a,b_,c_,d_ in odd])]
for o in bpy.data.objects:
    if o.type=='MESH' and o is not b and not o.hide_render: p,n,f=baked(o); f=baked.T; parts.append(('band' if o.name.startswith('shorts band') else 'cloth' if o.name.startswith('shorts') else 'skin',p,n,f))
for k,p,n,f in parts:
    t=np.array(f)
    if t.shape[1]==4: t=np.concatenate([t[:,[0,1,2]],t[:,[0,2,3]]]); t=t[(t[:,0]!=t[:,2])&(t[:,1]!=t[:,2])]
    X.append(dict(kind=k,p=b64(q(p)),u=b64(octa(n)),i=b64(t.astype('<u4')),n=len(p)))
D['parts']=X; json.dump(D,open(out,'w'),separators=(',',':')); import os; print(out,round(os.path.getsize(out)/1e6,2),'MB',len(G)*(G.shape[1]-1)**2*2,'triangles')
