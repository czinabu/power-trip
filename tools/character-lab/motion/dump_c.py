# the sculpted body in its modelling pose at detail level 1: points, quads, smooth normals of the finer skin, weights, joints
import bpy, os, sys, json, numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
src,out=sys.argv[1:3]; bpy.ops.wm.open_mainfile(filepath=src,use_scripts=False)
b=next(o for o in bpy.data.objects if o.name in ('GEO-body_male_realistic','GEO-body_female_realistic')); rig=bpy.data.objects['skeleton']; print([ (o.name,o.type,len(getattr(o.data,'vertices',[]))) for o in bpy.data.objects])
print([(m.name,m.type) for m in b.modifiers], len(b.vertex_groups)); rig.data.pose_position='REST'; det=b.modifiers['Multires']
def ev(l):
    det.levels=det.sculpt_levels=l; bpy.context.view_layer.update(); e=b.evaluated_get(bpy.context.evaluated_depsgraph_get()); m=e.to_mesh(); n=len(m.vertices)
    P=np.empty(n*3); m.vertices.foreach_get('co',P); N=np.empty(n*3); m.vertices.foreach_get('normal',N); Q=np.empty(len(m.loops),int); m.loops.foreach_get('vertex_index',Q)
    W=np.zeros((n,len(b.vertex_groups)),'f4')
    if l==1:
        for v in m.vertices:
            for g in v.groups: W[v.index,g.group]=g.weight
    c=np.array([p.loop_total for p in m.polygons]); e.to_mesh_clear(); return P.reshape(-1,3),N.reshape(-1,3),Q,c,W
P1,N1,Q1,c1,W=ev(1); P2,N2,Q2,c2,_=ev(2); print(P1.shape,P2.shape,set(c1.tolist()))
M=np.array(rig.matrix_world); B=[(x.name,x.parent.name if x.parent else None,list(x.head_local),list(x.tail_local)) for x in rig.data.bones]
bw=np.array(b.matrix_world); print('body world',bw.round(3).tolist(),'rig world',M.round(4).tolist()); print('weights sum',W.sum(1).min(),W.sum(1).max(), 'infl max',(W>1e-4).sum(1).max())
E=[]
for o in bpy.data.objects:
    if o.type=='MESH' and 'eye' in o.name.lower():
        m=o.data; p=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',p); p=p.reshape(-1,3); q=[list(f.vertices) for f in m.polygons]; w=np.array(o.matrix_world); E.append((o.name,(p@w[:3,:3].T+w[:3,3]).tolist(),q))
np.savez_compressed(out,P=P1,N=N1,Q=Q1.reshape(-1,4) if set(c1.tolist())=={4} else Q1,P2=P2,N2=N2,W=W,names=np.array([g.name for g in b.vertex_groups]),bones=json.dumps(B),rigworld=M,eyes=json.dumps(E)); print([e[0] for e in E])
# the shorts as they are on the standing body, band and hems with them, and that standing body to carry them back by
rig.data.pose_position='POSE'; bpy.context.view_layer.update(); S,F=[],[]; at=0
for s in sorted((o for o in bpy.data.objects if o.type=='MESH' and o.name.startswith('shorts')),key=lambda o:o.name):
    e=s.evaluated_get(bpy.context.evaluated_depsgraph_get()); m=e.to_mesh(); n=len(m.vertices); P=np.empty(n*3); m.vertices.foreach_get('co',P); w=np.array(s.matrix_world); S.append(P.reshape(-1,3)@w[:3,:3].T+w[:3,3]); F+=[[v+at for v in f.vertices] for f in m.polygons]; at+=n; print(s.name,n,len(m.polygons)); e.to_mesh_clear()
P=np.concatenate(S); stood=ev(2)[0]@bw[:3,:3].T+bw[:3,3]
z=dict(np.load(out,allow_pickle=True)); z['shorts']=P; z['shortsF']=np.array(json.dumps(F)); z['stood2']=stood; np.savez_compressed(out,**z)
# a lighter skin for moving pictures: the fine one with its points thinned out where it is flat, looking the same
rig.data.pose_position='REST'; me=bpy.data.meshes.new('light'); me.from_pydata(P2.tolist(),[],Q2.reshape(-1,4).tolist()); o=bpy.data.objects.new('light',me); bpy.context.scene.collection.objects.link(o)
d=o.modifiers.new('d','DECIMATE'); d.ratio=.40; d.use_collapse_triangulate=True; bpy.context.view_layer.update(); e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m=e.to_mesh(); n=len(m.vertices); P=np.empty(n*3); m.vertices.foreach_get('co',P); T=np.array([list(f.vertices) for f in m.polygons if len(f.vertices)==3]); print('light',n,len(T),len(m.polygons)); e.to_mesh_clear()
z['light']=P.reshape(-1,3); z['lightT']=T; np.savez_compressed(out,**z)
