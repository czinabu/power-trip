# STRETCH CHECK (testing only): bends the arms, legs and head of an outfit file far from rest and lists the pieces with
# edges that tear out long, which is a point following the wrong joint (a cuff that hangs on the hip, a belt on the wrist).
# The game's helper joints (up1, elm...) stay at rest here, so short tears at the armpit and elbow of a sleeve are normal; -v names points:
#   python3 tools/blender/stretch.py src/player/model/hero-jedi.glb [ratio]
import json, struct, sys, math
import numpy as np
d = open(sys.argv[1], 'rb').read(); LIM = float(sys.argv[2]) if len(sys.argv) > 2 else 4
n = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + n]); B = d[28 + n:]
T = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; C = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = T[a['componentType']]; w = C[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride')
    if s and s != w * np.dtype(t).itemsize: x = np.stack([np.frombuffer(B, t, w, o + k * s) for k in range(a['count'])])
    else: x = np.frombuffer(B, t, a['count'] * w, o).reshape(-1, w)
    return x.astype(np.float64) / 255 if a.get('normalized') and t is np.uint8 else x
def axis(k, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a); return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[k])
nodes = J['nodes']; parent = {c: i for i, q in enumerate(nodes) for c in q.get('children', [])}
S = J['skins'][0]; joints = S['joints']; name = [nodes[j]['name'] for j in joints]; inv = acc(S['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); rest = np.linalg.inv(inv); at = {j: k for k, j in enumerate(joints)}
POSES = {'arms up': {'armR.sh': ('x', -110), 'armL.sh': ('x', -110)}, 'arms out': {'armR.sh': ('z', 80), 'armL.sh': ('z', -80)}, 'elbows': {'armR.el': ('x', -100), 'armL.el': ('x', -100)}, 'knees': {'legR.kn': ('x', 90), 'legL.kn': ('x', 90)}, 'head': {'head': ('y', 60)}}
print('joints', [q for q in name if q.startswith(('arm', 'leg')) and len(q) < 9])
bad = {}
for pose, turn in POSES.items():
    M = [None] * len(joints)
    def world(k):
        if M[k] is None:
            p = parent.get(joints[k]); local = rest[k] if p not in at else np.linalg.inv(rest[at[p]]) @ rest[k]
            m = (np.eye(4) if p not in at else world(at[p])) @ local
            if name[k] in turn: r = np.eye(4); q = rest[k][:3, :3]; r[:3, :3] = q.T @ axis(*turn[name[k]]) @ q; m = m @ r
            M[k] = m
        return M[k]
    P = np.stack([world(k) @ inv[k] for k in range(len(joints))])
    for m in J['meshes']:
        for p in m['primitives']:
            a = p['attributes']; v = acc(a['POSITION']); h = np.c_[v, np.ones(len(v))]; w = acc(a['WEIGHTS_0']); j = acc(a['JOINTS_0']).astype(int)
            q = sum(w[:, k, None] * np.einsum('nij,nj->ni', P[j[:, k]], h)[:, :3] for k in range(4)); f = acc(p['indices']).reshape(-1, 3); e = np.unique(np.sort(np.r_[f[:, :2], f[:, 1:], f[:, [2, 0]]], 1), axis=0)
            L0 = np.linalg.norm(v[e[:, 0]] - v[e[:, 1]], axis=1); L1 = np.linalg.norm(q[e[:, 0]] - q[e[:, 1]], axis=1); hit = (L1 > LIM * L0) & (L1 > 0.08)
            if hit.any() and "-v" in sys.argv:
                for k in e[hit][:4]: print(m["name"], pose, *[(v[i].round(2).tolist(), {name[j[i, c]]: round(w[i, c], 2) for c in range(4) if w[i, c]}) for i in k])
            if hit.any(): c = v[e[hit][:, 0]].mean(0); bad.setdefault(m['name'], []).append(f"{pose}: {hit.sum()} edges, longest {L1[hit].max():.2f}, about {c.round(2).tolist()}")
for k, v in bad.items(): print(k, '|', ' | '.join(v))
print(len(bad), 'pieces tear')
