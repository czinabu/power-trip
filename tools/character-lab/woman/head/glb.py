"""Reads a .glb the lab wrote: its joints, meshes (as arrays) and moves."""
import json,struct,numpy as np
KIND={5120:'i1',5122:'<i2',5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}; WIDE={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def read(path):
    f=open(path,'rb').read(); n=struct.unpack('<I',f[12:16])[0]; j=json.loads(f[20:20+n]); raw=f[28+n:]
    def get(a): a=j['accessors'][a]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); k=np.dtype(KIND[a['componentType']]); c=WIDE[a['type']]; x=np.frombuffer(raw,k,a['count']*c,o).reshape(-1,c) if c>1 else np.frombuffer(raw,k,a['count'],o); return x/{5120:127.,5121:255.,5122:32767.,5123:65535.}[a['componentType']] if a.get('normalized') else x
    parent={c:i for i,q in enumerate(j['nodes']) for c in q.get('children',[])}; joints=j['skins'][0]['joints']; at={q:i for i,q in enumerate(joints)}
    bones=[dict(n=j['nodes'][q]['name'],p=at.get(parent.get(q),-1),t=j['nodes'][q].get('translation',[0,0,0]),r=j['nodes'][q].get('rotation')) for q in joints]
    parts={m['name']:{**{k:get(a) for k,a in m['primitives'][0]['attributes'].items()},'T':get(m['primitives'][0]['indices']).reshape(-1,3).astype(int)} for m in j['meshes']}
    for p in parts.values(): p['WEIGHTS_0']=np.asarray(p['WEIGHTS_0'],float); p['WEIGHTS_0']/=p['WEIGHTS_0'].sum(1,keepdims=True)
    moves={a['name']:[(j['nodes'][c['target']['node']]['name'],c['target']['path'],get(a['samplers'][c['sampler']]['input']),get(a['samplers'][c['sampler']]['output'])) for c in a['channels']] for a in j['animations']}
    return bones,parts,moves
if __name__=='__main__':
    b,p,m=read('/mnt/project-files/character-lab/woman/round-1-light/light-body.glb'); print([(q['n'],q['p'],q['r']) for q in b if q['r']][:5],{k:len(v['POSITION']) for k,v in p.items()}); print({k:(len(v),len(v[0][2]),float(v[0][2][-1])) for k,v in m.items()})
    d=np.load('../light/body-light.npz',allow_pickle=True); u=np.unique(d['skinT'][d['skinShow']]); g=p['skin']['POSITION']; s=d['skin'][u]; s=np.stack([s[:,0],s[:,2],-s[:,1]],1); print(len(u),len(g)); q=g-s; print(q.min(0),q.max(0)); print('same triangles',(u[p['skin']['T']]==d['skinT'][d['skinShow']]).all())
