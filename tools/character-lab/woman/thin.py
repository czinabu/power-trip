"""HER SHORTS AND TOP IN A WEIGHT A GAME CAN CARRY, for light.py: the same clothes in a tenth of the triangles. Elastic and cloth are thinned apart; the cloth runs on a little way beneath the
elastic, whose border stands free as a lip, so no gap can open between them. They go with her joints as before. A stand-in to look at her in the lab: real clothes come later."""
import os, sys
import bpy
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportswear
from her import ramp
PROUD = .0009                                       # how far the elastic stands out from the cloth (sportswear.py)
FACES = {'shorts top': (3200, 900), 'shorts': (2600, 900)}
HEM = .008                                          # the longest step along a hem

def numbers(o):
    """Points, triangles and shares of an object as it lies in the modelling pose."""
    me = o.data; P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); me.calc_loop_triangles(); T = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', T); W = np.zeros((len(me.vertices), len(o.vertex_groups)))
    for v in me.vertices:
        for g in v.groups: W[v.index, g.group] = g.weight
    return P.reshape(-1, 3), T.reshape(-1, 3), {g.name: W[:, g.index] for g in o.vertex_groups}

def once(P):
    """Points that lie at one place made one. -> which points stay, the new number of each"""
    _, a, b = np.unique(np.round(P * 1e6).astype(int), axis=0, return_index=True, return_inverse=True); return a, b.ravel()

def edges(T): return np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
def borders(T): E = edges(T); _, i, n = np.unique(np.sort(E, 1), axis=0, return_inverse=True, return_counts=True); return E[n[i.ravel()] == 1]
def along(P, E, step=8): return np.concatenate([P[E[:, 0]] * (1 - t) + P[E[:, 1]] * t for t in np.arange(0, 1, 1 / step)])

def thinned(P, T, faces):
    """-> points, triangles, and which way the full cloth faces at each point, for smooth light on few triangles"""
    me = bpy.data.meshes.new('t'); me.from_pydata(P.tolist(), [], T.tolist()); o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o); d = o.modifiers.new('thin', 'DECIMATE'); d.ratio = faces / len(T); bpy.context.view_layer.update(); new = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    X = np.empty(len(new.vertices) * 3); new.vertices.foreach_get('co', X); F = np.array([tuple(p.vertices) for p in new.polygons]); bpy.data.objects.remove(o); X = X.reshape(-1, 3)
    rim = along(P, borders(T), 16); at = cKDTree(rim); b = np.unique(borders(F)); X[b] = rim[at.query(X[b])[1]]; flat = np.flatnonzero(at.query(P)[0] > .003)          # hems stay the lines they were,
    while True:          # and are cut into even steps: long ones show as corners
        E = borders(F); E = E[np.linalg.norm(X[E[:, 0]] - X[E[:, 1]], axis=1) > HEM]
        if not len(E): break
        key = {(int(a), int(b)): i + len(X) for i, (a, b) in enumerate(E)}; X = np.r_[X, rim[at.query((X[E[:, 0]] + X[E[:, 1]]) / 2)[1]]]; new = []
        for t in F.tolist():
            k = next((k for k in range(3) if (t[k], t[k - 2]) in key), None)          # one side at a time; a corner's second one waits for the next round
            if k is None: new.append(t)
            else: m = key[t[k], t[k - 2]]; new += [[t[k], m, t[k - 1]], [m, t[k - 2], t[k - 1]]]
        F = np.array(new); used = np.unique(F); to = np.full(len(X), -1); to[used] = np.arange(len(used)); X, F = X[used], to[F]
    N = sportswear.normals(P, T); near = cKDTree(P)
    for _ in range(6):          # slivers on a hem that a moved point has turned over: the hem goes past them
        f = np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]); f /= np.linalg.norm(f, axis=1, keepdims=True) + 1e-15; on = {tuple(e) for e in borders(F).tolist()}; off = (f * N[near.query(X[F].mean(1))[1]]).sum(1) < .6; off &= np.array([(a, b) in on or (b, c) in on or (c, a) in on for a, b, c in F.tolist()])
        if not off.any(): break
        F = F[~off]
    used = np.unique(F); to = np.full(len(X), -1); to[used] = np.arange(len(used)); X, F = X[used], to[F]
    d, i = cKDTree(P[flat]).query(X, 40); w = np.exp(-((d - d[:, :1]) / .004) ** 2); K = (N[flat[i]] * w[..., None]).sum(1); return X, F, K / np.linalg.norm(K, axis=1, keepdims=True)          # not from the rounded border itself: on wide triangles it would run up as a smudge

def clothes():
    for g, (n_cloth, n_band) in FACES.items():
        A, B, E = (bpy.data.objects[g + e] for e in ('', ' band', ' edge')); (Pa, Ta, Wa), (Pb, Tb, Wb), (Pe, Te, _) = map(numbers, (A, B, E)); P = np.r_[Pa, Pb]; stay, to = once(P); names = sorted(set(Wa) | set(Wb)); W = np.stack([np.r_[Wa.get(k, np.zeros(len(Pa))), Wb.get(k, np.zeros(len(Pb)))] for k in names], 1)[stay]; P = P[stay]
        Ta, Tb = to[Ta], to[Tb + len(Pa)]; T = np.r_[Ta, Tb]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; N = sportswear.normals(P, T); on = [np.isin(np.arange(len(P)), t) for t in (Ta, Tb)]
        M = np.unique(np.sort(edges(T), 1), axis=0); line = cKDTree(along(P, M[(on[0] & on[1])[M].all(1)])); s = line.query(P)[0] * np.where(on[1], 1, -1); high = PROUD * ramp(s, -.0006, .0010)          # s: how far inside the elastic
        rim = cKDTree(along(Pe, borders(Te))); outer = cKDTree(P).query(Pe)[0] < 1e-6; pair = {}
        for a, b in np.r_[edges(Te), edges(Te)[:, ::-1]].tolist():
            if outer[a] and not outer[b] and (a not in pair or np.linalg.norm(Pe[b] - Pe[a]) < np.linalg.norm(Pe[pair[a]] - Pe[a])): pair[a] = b
        first = np.array(list(pair)); go = Pe[list(pair.values())] - Pe[first]; at = cKDTree(Pe[first]); d, i = at.query(Pe[first], 24); w = np.exp(-(d / .005) ** 2); go = (go[i] * (w / w.sum(1, keepdims=True))[..., None]).sum(1); tree = cKDTree(P); parts, V0, T0, count = [], [], [], 0
        for o, f, lift, n in ((A, .004 - s, -high, n_cloth), (B, s + .0012, PROUD - high, n_band)):
            X, t, _, mv = sportswear.cut(P, T[:, [0, 1, 2, 2]], f, lift[:, None] * N); X, F, K = thinned(X + mv, t, n); parts.append((o, X, F, K)); R = borders(F); R = R[(at.query(X)[0] < .003)[R].all(1)]          # the border of the garment itself, turned in against her skin
            r = np.unique(R); back = np.full(len(X), -1); back[r] = np.arange(len(r)); k = len(r); a, b = back[R[:, 0]], back[R[:, 1]]; T0.append(np.concatenate([np.c_[b, a, a + k], np.c_[b, a + k, b + k]]) + sum(map(len, V0))); V0.append(np.concatenate([X[r], X[r] + go[at.query(X[r])[1]]]))
        for o, V, t, K in parts + [(E, np.concatenate(V0), np.concatenate(T0), None)]:
            me = bpy.data.meshes.new(o.name); me.from_pydata(V.tolist(), [], t.tolist()); me.shade_smooth(); [me.materials.append(m) for m in o.data.materials]; o.vertex_groups.clear(); o.data = me; count += len(t)
            if K is not None: me.normals_split_custom_set_from_vertices(K.tolist())
            d, i = tree.query(V, 6); w = 1 / (d + .001) ** 2; q = (W[i] * (w / w.sum(1, keepdims=True))[..., None]).sum(1); q[q < .004] = 0; q /= q.sum(1, keepdims=True)
            for j, k in enumerate(names):
                has = np.flatnonzero(q[:, j]); v = o.vertex_groups.new(name=k) if len(has) else None; [v.add([int(x)], float(q[x, j]), 'REPLACE') for x in has]
        print(g, len(T) + len(Te), '->', count, 'triangles')
