"""ao.py <size> <samples>: how much of the sky each spot of the face's picture sees within 3.5 cm (Cycles), her eyes in place"""
import bpy, sys, numpy as np
from eyes import eye
S,n=int(sys.argv[1]),int(sys.argv[2]); z=np.load('head.npz'); P,T,V=z['P'],z['T'],z['uv']
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=n; w=bpy.data.worlds.new('w'); sc.world=w; w.light_settings.distance=.035
def mesh(name,P,T): m=bpy.data.meshes.new(name); m.from_pydata(P.tolist(),[],T.tolist()); m.shade_smooth(); o=bpy.data.objects.new(name,m); sc.collection.objects.link(o); return o
o=mesh('head',P,T); u=o.data.uv_layers.new(name='uv'); u.data.foreach_set('uv',V[T].astype('f4').ravel())
o.data.normals_split_custom_set_from_vertices(z['N'].astype('f4'))
for s in (1,-1): q=eye(s)[0]; mesh('eye',q['P'],q['F'])
im=bpy.data.images.new('ao',S,S,float_buffer=True); mt=bpy.data.materials.new('m'); mt.use_nodes=True; t=mt.node_tree.nodes.new('ShaderNodeTexImage'); t.image=im; mt.node_tree.nodes.active=t; o.data.materials.append(mt)
bpy.context.view_layer.objects.active=o; o.select_set(True); sc.render.bake.margin=6; bpy.ops.object.bake(type='AO'); a=np.empty(S*S*4,'f4'); im.pixels.foreach_get(a); a=a.reshape(S,S,4)[:,:,0]; np.save('ao.npy',a[::-1]); print('ao',a.min(),a.max(),a.mean())
