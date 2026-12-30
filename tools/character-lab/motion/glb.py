"""A skinned body and its clips as one GLB. Joints rest unturned, so a clip is nothing but each joint's own turns and the hips' path."""
import json, struct
import numpy as np
Y = lambda v: np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1)        # z up, facing -Y  ->  y up, facing +Z
YQ = lambda q: np.stack([q[..., 1], q[..., 3], -q[..., 2], q[..., 0]], -1)

def write(out, rig, meshes, clips, fps=30):
    """meshes: (name, points, normals, triangles, weights over rig.names, colour[, dict(uv, tan, png): the light body's sheet, how it lies on him, and the picture]); clips: name -> (joint turns, hips' path[, its own frames a second]); a joint a clip does not name rests"""
    blob, views, acc = bytearray(), [], []
    def put(a, kind, target=None, norm=False):
        a = np.ascontiguousarray(a); code = {'f4': 5126, 'u4': 5125, 'u2': 5123, 'u1': 5121, 'i2': 5122, 'i1': 5120}[a.dtype.str[1:]]
        while len(blob) % 4: blob.append(0)
        v = dict(buffer=0, byteOffset=len(blob), byteLength=a.nbytes)
        if target: v['target'] = target
        blob.extend(a.tobytes()); views.append(v); c = dict(bufferView=len(views) - 1, componentType=code, count=len(a), type=kind)
        if norm: c['normalized'] = True
        if kind in ('VEC3', 'SCALAR') and code == 5126: b = a.reshape(len(a), -1); c['min'], c['max'] = b.min(0).tolist(), b.max(0).tolist()
        acc.append(c); return len(acc) - 1
    N = rig.names; at = {n: i for i, n in enumerate(N)}; nodes = []
    for n in N:
        p = rig.parent(n); t = Y(rig.at(n) - (rig.at(p) if p else 0)); nodes.append(dict(name=n.replace('~', '_twist').replace('^', '_bend'), translation=[round(float(x), 6) for x in t]))
        if p: nodes[at[p]].setdefault('children', []).append(at[n])
    inv = np.tile(np.eye(4), (len(N), 1, 1)); inv[:, 3, :3] = -Y(np.stack([rig.at(n) for n in N])); ibm = put(inv.astype('f4'), 'MAT4'); gm, mats, pics = [], [], []; top = [0]
    for name, P, No, T, W, col, *more in meshes:
        k = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, k, 1); w /= w.sum(1, keepdims=True); w8 = np.round(w * 65535).astype(int); w8[:, 0] += 65535 - w8.sum(1)
        a = dict(POSITION=put(Y(P).astype('f4'), 'VEC3', 34962), NORMAL=put(Y(No).astype('f4'), 'VEC3', 34962), JOINTS_0=put(k.astype('u1'), 'VEC4', 34962), WEIGHTS_0=put(w8.astype('u2'), 'VEC4', 34962, True))
        mats.append(dict(name=name, pbrMetallicRoughness=dict(baseColorFactor=[*col, 1], metallicFactor=0, roughnessFactor=.65)))
        for q in more:
            t = np.c_[Y(q['tan'][:, :3]), q['tan'][:, 3:]]; a |= dict(TEXCOORD_0=put((q['uv'] * [1, -1] + [0, 1]).astype('f4'), 'VEC2', 34962), TANGENT=put(t.astype('f4'), 'VEC4', 34962))      # its first row is the top one
            while len(blob) % 4: blob.append(0)
            views.append(dict(buffer=0, byteOffset=len(blob), byteLength=len(q['png']))); blob.extend(q['png']); pics.append(dict(bufferView=len(views) - 1, mimeType='image/png', name=name)); mats[-1]['normalTexture'] = dict(index=len(pics) - 1)
        gm.append(dict(name=name, primitives=[dict(attributes=a, indices=put(T.astype('u4').ravel(), 'SCALAR', 34963), material=len(mats) - 1)]))
        nodes.append(dict(name=name, mesh=len(gm) - 1, skin=0)); top.append(len(nodes) - 1)
    an = []
    for name, (L, root, *own) in clips.items():
        n = len(root); time = put((np.arange(n) / (own[0] if own else fps)).astype('f4'), 'SCALAR'); sam, ch = [dict(input=time, output=put(Y(root).astype('f4'), 'VEC3'))], [dict(sampler=0, target=dict(node=0, path='translation'))]
        for j in N:
            if j not in L: continue
            q = YQ(L[j]); q = q * np.where(np.cumprod(np.r_[1, np.where((q[1:] * q[:-1]).sum(1) < 0, -1, 1)]) < 0, -1, 1)[:, None]
            if abs(q - q[:1]).max() < 1e-5 and abs(q[0] - [0, 0, 0, 1]).max() < 1e-5: continue
            sam.append(dict(input=time, output=put(np.round(q * 32767).astype('i2'), 'VEC4', None, True))); ch.append(dict(sampler=len(sam) - 1, target=dict(node=at[j], path='rotation')))
        an.append(dict(name=name, samplers=sam, channels=ch))
    g = dict(asset=dict(version='2.0', generator='character-lab'), scene=0, scenes=[dict(nodes=top)], nodes=nodes, meshes=gm, materials=mats, skins=[dict(joints=list(range(len(N))), inverseBindMatrices=ibm, skeleton=0)], accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(blob))])
    if an: g['animations'] = an
    if pics: g |= dict(images=pics, samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)], textures=[dict(source=i, sampler=0) for i in range(len(pics))])
    while len(blob) % 4: blob.append(0)
    g['buffers'][0]['byteLength'] = len(blob); j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    with open(out, 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(blob)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
