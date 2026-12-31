"""THE LIGHT BODY: the approved body in a weight a game can carry, his fine muscle written down in one picture. Still only the lab.
python light.py <body.blend> <out folder> [--texels 2048] [--sleeves] [--only read,mesh,sheet,bake,save]

read   his finest skin (1.35 million triangles) out of the file, in the modelling pose
mesh   points of his own cage, squares cut in four on the trunk, arms, legs and skull; then every point moved so that the light skin lies as close to
       the fine one as it can. No point is added anywhere else, and none is moved along the skin, so the rings round his joints stay
sheet  one flat layout for the whole skin: the model's own seams, less those down his face, chest and back and across his limbs
bake   which way the fine skin faces at every spot of the sheet, seen from the light one. There is no strength to set: what is there is there
save   light.blend: joints, weights, stance, shorts and the picture, all in it"""
import argparse, math, os, sys, time
import bpy
import numpy as np
from scipy import sparse as sp
from scipy.sparse import linalg as la
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
BODY = lambda: next(o for o in bpy.data.objects if o.name in ('GEO-body_male_realistic', 'GEO-body_female_realistic'))
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)

# the pieces of the model's own sheet: column and row of the tile it lies on, biggest piece of that tile first
PIECES = {(0, 0): ('head', 'ear', 'inside'), (1, 0): ('inside', 'inside'), (0, 1): ('back', 'loin'), (1, 1): ('chest',), (2, 1): ('belly',), (2, 0): ('hand', 'palm', 'wrist'),
          (3, 0): ('arm',), (4, 0): ('foot',), (5, 0): ('thigh front',), (6, 0): ('thigh back',), (7, 0): ('shin front', 'ankle front'), (8, 0): ('shin back', 'ankle back')}
FINER = ('back', 'loin', 'chest', 'belly', 'arm', 'wrist', 'hand', 'palm', 'thigh front', 'thigh back', 'shin front', 'shin back')      # wide squares, and fingers of eight sides: these are cut in four
SEWN = [{'chest', 'belly'}, {'back', 'loin'}, {'arm', 'wrist'}, {'thigh front', 'shin front'}, {'shin front', 'ankle front'}, {'thigh back', 'shin back'}, {'shin back', 'ankle back'}]
ACROSS = ('chest', 'belly', 'back', 'loin', 'head')      # sewn down his middle; the head only in front
SIZE = dict(head=1.12, ear=.9, inside=.45, foot=.8)      # room on the sheet for its size, 1 for all others

# ---- read
def read(src):
    bpy.context.preferences.filepaths.use_scripts_auto_execute = False; bpy.ops.wm.open_mainfile(filepath=src, use_scripts=False)
    b, rig = BODY(), bpy.data.objects['skeleton']; det = b.modifiers['Multires']; D = {}; w = np.array(b.matrix_world); R = w[:3, :3]
    def skin(level, pose):
        rig.data.pose_position = pose; det.levels = det.sculpt_levels = level; bpy.context.view_layer.update(); e = b.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh()
        P, N, Q = np.empty(len(m.vertices) * 3), np.empty(len(m.vertices) * 3), np.empty(len(m.loops), int); m.vertices.foreach_get('co', P); m.vertex_normals.foreach_get('vector', N); m.loops.foreach_get('vertex_index', Q); W = None
        if level == 1:
            W = np.zeros((len(m.vertices), len(b.vertex_groups)), 'f4')
            for v in m.vertices:
                for g in v.groups: W[v.index, g.group] = g.weight
        e.to_mesh_clear(); return P.reshape(-1, 3) @ R.T + w[:3, 3], unit(N.reshape(-1, 3) @ np.linalg.inv(R)), Q, W
    _, _, D['Q1'], D['W'] = skin(1, 'REST'); D['P'], D['N'], D['Q'], _ = skin(3, 'REST'); D['stood'], D['stoodN'], _, _ = skin(3, 'POSE')
    m = b.data; L = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', L); u = np.empty(len(L) * 2); m.uv_layers[0].data.foreach_get('uv', u)
    return dict(D, loops=L, count=np.array([p.loop_total for p in m.polygons]), uv=u.reshape(-1, 2), names=np.array([g.name for g in b.vertex_groups]))

# ---- mesh
def pieces(z):
    """Name and side of the piece of the model's sheet that every face of the cage lies on."""
    L, c, U = z['loops'], z['count'], z['uv']; st = np.r_[0, np.cumsum(c)[:-1]]; mid = np.add.reduceat(U, st) / c[:, None]; tile = np.floor(mid).astype(int)
    seen, I, J = {}, [], []
    for f, (s, k) in enumerate(zip(st, c)):
        for a in range(k):
            x, y = s + a, s + (a + 1) % k; x, y = (x, y) if L[x] < L[y] else (y, x); q = (L[x], L[y], *np.round(U[x], 5), *np.round(U[y], 5))
            if q in seen: I.append(f); J.append(seen[q])
            else: seen[q] = f
    n, lab = sp.csgraph.connected_components(sp.coo_matrix((np.ones(len(I)), (I, J)), (len(c),) * 2), directed=False)
    nxt = np.arange(len(L)) + 1; nxt[st + c - 1] = st; area = np.abs(np.add.reduceat(U[:, 0] * U[nxt, 1] - U[:, 1] * U[nxt, 0], st)); size = np.bincount(lab, area); name = np.empty(len(c), dtype=object); side = tile[:, 1] >= 2
    for t in {tuple(x) for x in tile.tolist()}:
        here = np.unique(lab[(tile == t).all(1)])
        for i, k in enumerate(sorted(here, key=lambda k: -size[k])): name[lab == k] = PIECES[t[0], t[1] % 2][i]
    return name, side

def sheets_of(z):
    """The fine points under each four-sided face of the cage, as a square of 9 x 9: fine faces come in blocks, one per face of the cage."""
    c = z['count']; quad = np.flatnonzero(c == 4); st = np.r_[0, np.cumsum(c)[:-1]]; out = []
    for Q, l in ((z['Q1'], 1), (z['Q'], 3)):
        k = 2 ** l; Q = Q.reshape(-1, 4); at = np.r_[0, np.cumsum(c * 4 ** (l - 1))[:-1]]; q = Q[at[quad[0]]:at[quad[0]] + 4 ** l]; R, U = {}, {}
        for e in q.tolist(): R[e[0]] = e[1]; R[e[3]] = e[2]; U[e[0]] = e[3]; U[e[1]] = e[2]
        g = np.zeros((k + 1, k + 1), int); g[0, 0] = z['loops'][st[quad[0]]]
        for y in range(k + 1):
            if y: g[y, 0] = U[g[y - 1, 0]]
            for x in range(k): g[y, x + 1] = R[g[y, x]]
        flat = q.ravel(); way = np.array([[int(np.flatnonzero(flat == v)[0]) for v in row] for row in g]); out.append(Q.ravel()[at[quad][:, None, None] * 4 + way])
    return quad, *out

def best_cut(pts):
    """Triangles for a flat many-cornered face, none of them thin."""
    n = len(pts)
    def worst(t):
        a, b, c = (np.array(pts[i], float) for i in t); return min(np.degrees(np.arccos(np.clip(unit(q - p) @ unit(r - p), -1, 1))) for p, q, r in ((a, b, c), (b, c, a), (c, a, b))) if abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) > 1e-9 else -1
    def best(i, j):
        if j - i < 2: return 180, []
        o = []
        for k in range(i + 1, j): (a, x), (b, y) = best(i, k), best(k, j); o.append((min(a, b, worst((i, k, j))), x + y + [(i, k, j)]))
        return max(o, key=lambda q: q[0])
    return best(0, n - 1)[1]

class Part:
    """Faces of one kind: corners (fine points), the fine points under each, and how much each corner counts at each of those."""
    def __init__(s, corners, under, spots, tris, face):
        s.corners, s.under, s.tris, s.face = corners, under, tris, face; m = under.shape[1] - 1; y, x = np.mgrid[0:m + 1, 0:m + 1] / m; B = np.zeros((m + 1, m + 1, len(spots))); worst = np.full(x.shape, -9.)
        for t in tris:
            (ax, ay), (bx, by), (cx, cy) = (spots[i] for i in t); d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / d; v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / d; w = np.stack([1 - u - v, u, v], -1); m_ = w.min(-1); o = m_ > worst + 1e-9
            worst = np.where(o, m_, worst); B[o] = 0
            for i, k in enumerate(t): B[o, k] = w[o, i]
        s.B = B
CUTS = (((0, 1, 2), (0, 2, 3)), ((1, 2, 3), (1, 3, 0)))
SQUARE = ((0, 0), (1, 0), (1, 1), (0, 1))

def parts_of(z, G, quad, finer):
    """The light mesh's faces before any point is moved. A square beside one that is cut in four takes the new point on their shared edge as a fifth corner."""
    fine = np.isin(quad, np.flatnonzero(finer)); out = []; cut_edges = np.concatenate([G[fine][:, 0, [0, 8]], G[fine][:, 8, [0, 8]], G[fine][:, [0, 8], 0], G[fine][:, [0, 8], 8]]); has = {tuple(sorted(e)) for e in cut_edges.tolist()}
    for y in (0, 4):
        for x in (0, 4): s = G[fine][:, y:y + 5, x:x + 5]; out.append(('square', s, np.flatnonzero(fine)))
    g = G[~fine]; f = np.flatnonzero(~fine); C = g[:, [0, 0, 8, 8], [0, 8, 8, 0]]; extra = np.array([[tuple(sorted((r[k], r[(k + 1) % 4]))) in has for k in range(4)] for r in C.tolist()]); out.append(('square', g[~extra.any(1)], f[~extra.any(1)])); parts = []
    for e in np.unique(extra[extra.any(1)], axis=0):
        o = (extra == e).all(1); spots, idx = [], []
        for k in range(4):
            a, b = np.array(SQUARE[k], float), np.array(SQUARE[(k + 1) % 4], float); spots.append(tuple(a))
            if e[k]: spots.append(tuple((a + b) / 2))
        idx = [(int(q[1] * 8), int(q[0] * 8)) for q in spots]; parts.append(Part(np.stack([g[o][:, i, j] for i, j in idx], 1), g[o], spots, best_cut(spots), f[o]))
    return out, parts

def fit(z, squares, parts, rounds=3, along=.03, stay=.02):
    """Every light point moved to where the light skin, over all of its triangles, is nearest the fine skin. Each square is also cut in two the way that follows him best."""
    P, N = z['P'], z['N']; X = P.copy(); area = np.zeros(len(P)); q = z['Q'].reshape(-1, 4); a = .5 * np.linalg.norm(np.cross(P[q[:, 2]] - P[q[:, 0]], P[q[:, 3]] - P[q[:, 1]]), axis=1); [np.add.at(area, q[:, i], a / 4) for i in range(4)]
    miss = lambda p: ((np.einsum('yxc,fcd->fyxd', p.B, X[p.corners]) - P[p.under]) * N[p.under]).sum(-1)
    for r in range(rounds):
        L = list(parts)
        for _, s, f in squares:
            m = s.shape[1] - 1; c = s[:, [0, 0, m, m], [0, m, m, 0]]; two = [Part(c, s, SQUARE, CUTS[d], f) for d in (0, 1)]; e = [(miss(p) ** 2 * area[s]).sum((1, 2)) for p in two]; d = e[1] < e[0]; L += [Part(c[d == k], s[d == k], SQUARE, CUTS[k], f[d == k]) for k in (0, 1) if (d == k).any()]
        if r == rounds - 1: break
        use = np.unique(np.concatenate([p.corners.ravel() for p in L])); new = np.full(len(P), -1); new[use] = np.arange(len(use)); n = 3 * len(use); I, J, V, b = [], [], [], np.zeros(n)
        for p in L:
            k = p.corners.shape[1]; B = p.B.reshape(-1, k); S = p.under.reshape(len(p.under), -1); w = area[S]; nn = N[S]; M = (1 - along) * nn[..., :, None] * nn[..., None, :] + along * np.eye(3)
            H = np.einsum('sa,sb,fs,fsij->faibj', B, B, w, M, optimize=True).reshape(-1, 3 * k, 3 * k); g = np.einsum('sa,fs,fsij,fsj->fai', B, w, M, P[S], optimize=True); i = (new[p.corners][:, :, None] * 3 + np.arange(3)).reshape(len(H), 3 * k)
            I.append(np.repeat(i, 3 * k, 1).ravel()); J.append(np.tile(i, (1, 3 * k)).ravel()); V.append(H.ravel()); np.add.at(b, i.ravel(), g.ravel())
        A = sp.coo_matrix((np.concatenate(V), (np.concatenate(I), np.concatenate(J))), (n, n)).tocsr(); t = np.repeat(A.diagonal().reshape(-1, 3).mean(1), 3) * stay; A = A + sp.diags(t); X[use] = la.cg(A, b + t * P[use].ravel(), x0=X[use].ravel(), rtol=1e-7, maxiter=3000, M=sp.diags(1 / A.diagonal()))[0].reshape(-1, 3)
    E = [miss(p) for p in L]; e = np.concatenate([x.ravel() for x in E]) * 1e3; w = np.concatenate([area[p.under].ravel() for p in L]); o = np.argsort(abs(e)); print(f'light skin from fine skin: typical {math.sqrt((e * e * w).sum() / w.sum()):.2f} mm, 95% within {abs(e)[o][np.searchsorted(np.cumsum(w[o]) / w.sum(), .95)]:.2f} mm, most {abs(e).max():.1f}')
    return X, L

def wide(z, name, side=.012):
    """The wide squares of his skull and neck: those whose longest side is over 12 mm, with no holes among them and none alone. His face keeps the model's own rows."""
    L, c = z['loops'], z['count']; st = np.r_[0, np.cumsum(c)[:-1]]; nxt = np.arange(len(L)) + 1; nxt[st + c - 1] = st; long = np.maximum.reduceat(np.linalg.norm(z['P'][L] - z['P'][L[nxt]], axis=1), st); on = (name == 'head') & (long > side) & (c == 4)
    f = np.repeat(np.arange(len(c)), c); e = np.sort(np.stack([L, L[nxt]], 1), 1); o = np.lexsort(e.T); same = (e[o][1:] == e[o][:-1]).all(1); a, b = f[o][:-1][same], f[o][1:][same]
    for _ in range(3): n = np.bincount(a, on[b], len(c)) + np.bincount(b, on[a], len(c)); on = (name == 'head') & (c == 4) & ((n >= 3) | (on & (n >= 2)))
    return on

def mesh(z, finer=FINER):
    name, side = pieces(z); quad, G1, G = sheets_of(z); squares, parts = parts_of(z, G, quad, np.isin(name, finer) | wide(z, name)); X, L = fit(z, squares, parts)
    st = np.r_[0, np.cumsum(z['count'])[:-1]]; F, cage, T = [], [], []      # every face, its corners in order, the first cut going from its first corner
    for p in L:
        for c, f in zip(p.corners.tolist(), quad[p.face].tolist()):
            if len(c) == 4: d = p.tris[0][0]; F.append(c[d:] + c[:d]); cage.append(f)
            else: F += [[c[i] for i in t] for t in p.tris]; cage += [f] * len(p.tris)
    for f in np.flatnonzero(z['count'] == 3): F.append(z['loops'][st[f]:st[f] + 3].tolist()); cage.append(f)
    o = np.argsort(np.array(cage), kind='stable'); F = [F[i] for i in o]; cage = np.array(cage)[o]; use = np.unique(np.concatenate([np.array(f) for f in F])); new = np.full(len(z['P']), -1); new[use] = np.arange(len(use))
    # where each light point is among the points of level 1, whose weights are known
    one = np.full(len(z['P']), -1); one[G[:, ::4, ::4].ravel()] = G1.ravel(); tri = z['loops'][np.concatenate([np.arange(st[f], st[f] + 3) for f in np.flatnonzero(z['count'] == 3)])]; one[tri] = tri
    k = np.array([len(f) for f in F]); print(len(use), 'points,', (k - 2).sum(), 'triangles,', (k == 4).sum(), 'of', len(k), 'faces four-sided')
    return dict(X=X[use], F=new[np.concatenate([np.array(f) for f in F])], k=k, cage=cage, one=one[use], piece=name[cage].astype(str), side=side[cage], use=use)

# ---- sheet
def sheet(z, m, gap=.004, sleeves=False):
    """sleeves: the arms are opened along the model's own seam, like the legs. His lie on his sheet as rings, a third as fine along the arm as the rest of him; hers are opened."""
    F, k, X = m['F'], m['k'], m['X']; st = np.r_[0, np.cumsum(k)[:-1]]; name, side = m['piece'], m['side']; bpy.ops.wm.read_factory_settings(use_empty=True)
    me = bpy.data.meshes.new('light'); me.from_pydata(X.tolist(), [], [F[s:s + n].tolist() for s, n in zip(st, k)]); o = bpy.data.objects.new('light', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True); me.uv_layers.new(name='UVMap'); at = {}
    for f, (s, n) in enumerate(zip(st, k)):
        for a in range(n): i, j = F[s + a], F[s + (a + 1) % n]; at.setdefault((min(i, j), max(i, j)), []).append(f)
    # the model's own seams inside a piece (behind the ears, round the heel): where one cage edge lies at two places on its sheet
    L, c, U = z['loops'], z['count'], z['uv']; cs = np.r_[0, np.cumsum(c)[:-1]]; two = {}
    for f, (s, n) in enumerate(zip(cs, c)):
        for a in range(n): x, y = s + a, s + (a + 1) % n; x, y = (x, y) if L[x] < L[y] else (y, x); two.setdefault((L[x], L[y]), []).append(np.r_[U[x], U[y]])
    own = {e for e, q in two.items() if len(q) == 2 and abs(q[0] - q[1]).max() > 1e-4}
    if sleeves: G = sheets_of(z)[2]; own |= {tuple(sorted((int(a), int(m_)))) for i, j, h in (((0, 0), (0, 8), (0, 4)), ((0, 8), (8, 8), (4, 8)), ((8, 8), (8, 0), (8, 4)), ((8, 0), (0, 0), (4, 0))) for p, q, m_ in zip(G[:, i[0], i[1]].tolist(), G[:, j[0], j[1]].tolist(), G[:, h[0], h[1]].tolist()) if (min(p, q), max(p, q)) in own for a in (p, q)}      # an edge that was cut in two
    use = m['use']; seam = np.zeros(len(me.edges), bool)
    for e in me.edges:
        i, j = e.vertices; fs = at[min(i, j), max(i, j)]
        if len(fs) < 2: continue
        a, b = fs[:2]; q = {name[a], name[b]}; y = X[[i, j], 1].mean()
        if len(q) == 1 and side[a] == side[b]: seam[e.index] = tuple(sorted((use[i], use[j]))) in own
        elif len(q) == 1: seam[e.index] = name[a] not in ACROSS or (name[a] == 'head' and y > -.02)
        else: seam[e.index] = side[a] != side[b] or q not in SEWN
    me.edges.foreach_set('use_seam', seam); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.context.scene.tool_settings.use_uv_select_sync = True
    bpy.ops.uv.unwrap(method='MINIMUM_STRETCH', fill_holes=True, no_flip=True, iterations=60); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    u = np.empty(len(F) * 2); me.uv_layers['UVMap'].data.foreach_get('uv', u); u = u.reshape(-1, 2); own_face = np.repeat(np.arange(len(k)), k); group = np.array([f'{n}{s}' for n, s in zip(name, side)])[own_face]
    for g in np.unique(group):
        s = SIZE.get(g.replace('True', '').replace('False', ''), 1)
        if s != 1 and not g.startswith('head'): o_ = group == g; c0 = u[o_].mean(0); u[o_] = c0 + (u[o_] - c0) * s
    o_ = np.char.startswith(group.astype(str), 'head'); c0 = u[o_].mean(0); u[o_] = c0 + (u[o_] - c0) * SIZE['head']
    me.uv_layers['UVMap'].data.foreach_set('uv', u.ravel().astype('f4')); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM', rotate=True, rotate_method='CARDINAL', scale=True, margin_method='FRACTION', margin=gap, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    u = np.empty(len(F) * 2); me.uv_layers['UVMap'].data.foreach_get('uv', u); u = u.reshape(-1, 2)
    # triangles, with the directions a game will read the picture by (MikkTSpace)
    T = np.array([(s, s + a, s + a + 1) for s, n in zip(st, k) for a in range(1, n - 1)]); t = bpy.data.meshes.new('t'); t.from_pydata(X.tolist(), [], F[T].tolist()); t.shade_smooth(); w = t.uv_layers.new(name='UVMap'); w.data.foreach_set('uv', u[T.ravel()].ravel().astype('f4')); t.calc_tangents(uvmap='UVMap'); n = len(T) * 3
    A = {q: np.empty(n * d, 'f4') for q, d in dict(normal=3, tangent=3, bitangent_sign=1).items()}; [t.loops.foreach_get(q, a) for q, a in A.items()]; a = u[T]; area = .5 * np.abs(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])); real = .5 * np.linalg.norm(np.cross(X[F[T]][:, 1] - X[F[T]][:, 0], X[F[T]][:, 2] - X[F[T]][:, 0]), axis=1); body = np.isin(name[np.repeat(np.arange(len(k)), k - 2)], ('chest', 'back', 'arm')); print(f'sheet: {100 * area.sum():.0f}% used, {math.sqrt(area[body].sum() / real[body].sum()) * 20.48:.1f} texels a centimetre at 2048, {seam.sum()} seam edges')
    return dict(uv=u, seam=seam, T=T, N=A['normal'].reshape(-1, 3, 3), Tan=A['tangent'].reshape(-1, 3, 3), S=A['bitangent_sign'].reshape(-1, 3))

# ---- bake
def texels(uv, R):
    """Which triangle each texel of the sheet lies on, and where on it."""
    tri, bar = np.full((R, R), -1, np.int32), np.zeros((R, R, 3), 'f4')
    for i, (a, b, c) in enumerate(uv * R - .5):
        x0, y0 = np.maximum(np.floor(np.minimum(np.minimum(a, b), c) - .02).astype(int), 0); x1, y1 = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c) + .02).astype(int), R - 1); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9 or x1 < x0 or y1 < y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); v = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; w = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; u = 1 - v - w; o = (u >= -1e-4) & (v >= -1e-4) & (w >= -1e-4)
        if o.any(): tri[Y[o], X[o]] = i; bar[Y[o], X[o]] = np.c_[u[o], v[o], w[o]]
    return tri, bar

def _look(job):
    """Straight in from just outside the light skin until the fine one is met."""
    p, n, reach = job; hit = np.full(len(p), -1); at = np.zeros((len(p), 3)); cast = _TREE.ray_cast
    for i, (a, d) in enumerate(zip((p + n * reach).tolist(), (-n).tolist())):
        q, _, k, _ = cast(a, d, 2 * reach)
        if q is not None: hit[i] = k; at[i] = q
    return hit, at

def facing(P, N, F, k, at):
    """The fine skin's smooth direction at a spot of its face k."""
    out = np.zeros_like(at); best = np.full(len(k), -9.); q = F[k]
    for t in ((0, 1, 2), (0, 2, 3)):
        a, b, c = (P[q[:, i]] for i in t); u, v, w = b - a, c - a, at - a; uu, uv, vv, wu, wv = (u * u).sum(1), (u * v).sum(1), (v * v).sum(1), (w * u).sum(1), (w * v).sum(1); d = np.maximum(uu * vv - uv ** 2, 1e-30); s, r = (vv * wu - uv * wv) / d, (uu * wv - uv * wu) / d
        B = np.stack([1 - s - r, s, r], 1); m = B.min(1); o = m > best; best = np.maximum(best, m); B = np.clip(B, 0, 1); B /= B.sum(1, keepdims=True); out[o] = sum(N[q[:, i]] * B[:, j:j + 1] for j, i in enumerate(t))[o]
    return unit(out)

def bake(z, m, s, R):
    """-> R x R x 3, the fine skin's direction at each texel in the light skin's own frame, first row at the bottom; and which texels are on him."""
    global _TREE
    import multiprocessing as mp
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    from scipy import ndimage as ndi
    P, N, F = z['P'], z['N'], z['Q'].reshape(-1, 4); tri, bar = texels(s['uv'][s['T']], R); on = tri >= 0; k, b = tri[on], bar[on].astype(float); mix = lambda A: (A[k] * b[..., None]).sum(1)
    p, n, t = mix(m['X'][m['F'][s['T']]]), mix(s['N']), mix(s['Tan']); nn = unit(n); _TREE = BVHTree.FromPolygons(P.tolist(), F.tolist()); hit, at = np.full(len(p), -1), np.zeros_like(p)
    for reach in (.003, .008, .02):      # near first, so that a finger never picks up the one beside it
        todo = np.flatnonzero(hit < 0)
        if not len(todo): break
        with mp.get_context('fork').Pool(4) as pool: r = pool.map(_look, [(p[i], nn[i], reach) for i in np.array_split(todo, 64)])
        h, q = (np.concatenate(a) for a in zip(*r)); o = h >= 0
        if o.any(): good = (facing(P, N, F, h[o], q[o]) * nn[todo[o]]).sum(1) > .15; w = todo[o][good]; hit[w], at[w] = h[o][good], q[o][good]
    lost = np.flatnonzero(hit < 0)
    for i in lost: at[i], _, hit[i], _ = _TREE.find_nearest(Vector(p[i]))
    f = facing(P, N, F, hit, at); c = unit(np.linalg.solve(np.stack([t, s['S'][k, 0][:, None] * np.cross(n, t), n], -1), f[..., None])[..., 0]); over = c[:, 2] < .02; c[over, 2] = .02; c = unit(c)
    print(f'baked {len(p)} texels; {len(lost)} found nothing straight ahead, {over.sum()} face further round than a picture can say; typical tilt {np.degrees(np.arccos(np.clip(c[:, 2], -1, 1))).mean():.1f} degrees')
    out = np.zeros((R, R, 3), 'f4'); out[on] = c; d, (iy, ix) = ndi.distance_transform_edt(~on, return_indices=True); out = out[iy, ix]; out[d > 12 * R / 1024] = (0, 0, 1); return out, on

def picture(n, out, dither=0.):
    from PIL import Image
    a = (n * .5 + .5) * 255
    if dither: a = a + (np.random.default_rng(1).random(a.shape) - .5) * dither
    Image.fromarray(np.clip(np.round(a), 0, 255).astype('u1')[::-1]).save(out, optimize=True); return os.path.getsize(out)

# ---- save
def thin_shorts(share=.5, proud=.0006):
    """The same shorts in a tenth of the triangles: the cloth with its points thinned out, each band one strip with a lip above and below. Thinned cloth
    strays by a millimetre, so it is drawn in under the bands and the bands stand out by a hair more."""
    from mathutils import Vector
    from scipy.spatial import cKDTree
    bands = [o for o in bpy.data.objects if o.name.startswith('shorts ')]; at = cKDTree(np.array([v.co for o in bands for v in o.data.vertices]))
    for o in [o for o in bpy.data.objects if o.name.startswith('shorts')]:
        me = o.data
        if o.name == 'shorts':
            for v in me.vertices:
                d, i = at.query(v.co); out = (Vector(at.data[i]) - v.co).dot(v.normal)      # only where the band lies outside the cloth: between his legs the cloth covers the band
                if out > -.0004: v.co -= v.normal * .0014 * max(0, 1 - max(0, d - .004) / .004)
            d = o.modifiers.new('thin', 'DECIMATE'); d.ratio = share; d.use_symmetry = True; d.symmetry_axis = 'X'; bpy.context.view_layer.update(); new = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        else:      # rows of 5 points round him, as shorts.py laid them
            P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 5, 3)[::3 if 'band' in o.name else 2]; n = len(P); t = o.modifiers['edge'].thickness / 2 + proud; round_ = np.roll(P, -1, 0) - np.roll(P, 1, 0); N = unit(np.cross(round_, P[:, -1:] - P[:, :1])); N *= np.sign((N * (P - P.mean((0, 1)))).sum()); o.modifiers.clear()
            a, m, b = (P[:, i] + N[:, i] * t for i in (0, 2, 4)); V = np.concatenate([a, m, b, a, P[:, 0] - N[:, 0] * t, b, P[:, 4] - N[:, 4] * t]); j = np.arange(n); k = (j + 1) % n; F = [np.stack([x * n + j, y * n + j, y * n + k, x * n + k], 1) for x, y in ((0, 1), (1, 2), (4, 3), (5, 6))]      # lips have points of their own, so that their edges stay sharp
            f = np.concatenate(F); f = f if (np.cross(V[f[0, 1]] - V[f[0, 0]], V[f[0, 2]] - V[f[0, 0]]) @ N[0, 0]) > 0 else f[:, ::-1]; new = bpy.data.meshes.new(o.name); new.from_pydata(V.tolist(), [], f.tolist())
        o.modifiers.clear(); o.data = new; new.shade_smooth(); print(o.name, sum(len(p.vertices) - 2 for p in new.polygons), 'triangles')

def thin_eyes():
    for o in [o for o in bpy.data.objects if '.eye.' in o.name]:
        d = o.modifiers.new('thin', 'DECIMATE'); d.decimate_type = 'UNSUBDIV'; d.iterations = 2; bpy.context.view_layer.update(); new = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.remove(d); o.data = new; new.shade_smooth(); print(o.name, sum(len(p.vertices) - 2 for p in new.polygons), 'triangles')

def save(src, z, m, s, png, out):
    """In the approved body's own file: same joints, same stance, same light and height, the light skin in place of the fine one."""
    bpy.context.preferences.filepaths.use_scripts_auto_execute = False; bpy.ops.wm.open_mainfile(filepath=src, use_scripts=False); b, rig = BODY(), bpy.data.objects['skeleton']; rig.data.pose_position = 'REST'; bpy.context.view_layer.update()
    w = np.array(b.matrix_world); X = (m['X'] - w[:3, 3]) @ np.linalg.inv(w[:3, :3]).T; F, k = m['F'], m['k']; st = np.r_[0, np.cumsum(k)[:-1]]
    me = bpy.data.meshes.new('light body'); me.from_pydata(X.tolist(), [], [F[i:i + n].tolist() for i, n in zip(st, k)]); me.shade_smooth(); u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', s['uv'].ravel().astype('f4')); me.edges.foreach_set('use_seam', s['seam'])
    o = bpy.data.objects.new('light body', me); bpy.context.scene.collection.objects.link(o); o.parent = b.parent; o.matrix_parent_inverse = b.matrix_parent_inverse; o.matrix_basis = b.matrix_basis; W = z['W'][m['one']]
    for g, n in enumerate(z['names']):
        v = o.vertex_groups.new(name=str(n))
        for i in np.flatnonzero(W[:, g] > 1e-4): v.add([int(i)], float(W[i, g]), 'REPLACE')
    a = o.modifiers.new('Armature', 'ARMATURE'); a.object = rig; t = o.modifiers.new('cut', 'TRIANGULATE'); t.quad_method = 'FIXED'      # the same triangles the picture was made for
    q = bpy.data.materials.new('light body'); q.use_nodes = True; n = q.node_tree; p = n.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (.27, .27, .27, 1); p.inputs['Roughness'].default_value = .62
    i = n.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(png); i.image.colorspace_settings.name = 'Non-Color'; i.image.pack(); d = n.nodes.new('ShaderNodeNormalMap'); d.uv_map = 'UVMap'; n.links.new(i.outputs[0], d.inputs['Color']); n.links.new(d.outputs[0], p.inputs['Normal']); me.materials.append(q)
    if 'under clothes' in o.vertex_groups:      # her skin under the clothes stays in the file and is never shown: every point with nothing but covered faces round it
        g = o.vertex_groups['under clothes']; deep = W[:, g.index] > .5; whole = np.minimum.reduceat(deep[F], st); shown = np.zeros(len(X), bool); shown[F[np.repeat(~whole, k)]] = True; g.remove(list(range(len(X)))); g.add(np.flatnonzero(~shown).tolist(), 1, 'REPLACE')
        h = o.modifiers.new('under clothes', 'MASK'); h.vertex_group = g.name; h.invert_vertex_group = True; h.threshold = .5; o.modifiers.move(2, 0); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'woman')); import thin; bpy.context.view_layer.update(); thin.clothes()
    else: thin_shorts()
    bpy.data.objects.remove(b); thin_eyes(); rig.data.pose_position = 'POSE'; bpy.context.view_layer.update(); bpy.ops.wm.save_as_mainfile(filepath=out)

if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('src'); a.add_argument('out'); a.add_argument('--texels', type=int, default=2048); a.add_argument('--only', default='read,mesh,sheet,bake,save'); a.add_argument('--finer', default=','.join(FINER)); a.add_argument('--sleeves', action='store_true'); a = a.parse_args(); do = a.only.split(','); t0 = time.time(); at = lambda n: os.path.join(a.out, n); os.makedirs(a.out, exist_ok=True)
    def step(n, f):
        if n in do: r = f(); np.savez(at(n + '.npz'), **r); print(n, round(time.time() - t0, 1), 's'); return r
        return dict(np.load(at(n + '.npz'))) if os.path.exists(at(n + '.npz')) else None
    z = step('read', lambda: read(a.src)); m = step('mesh', lambda: mesh(z, a.finer.split(','))); s = step('sheet', lambda: sheet(z, m, sleeves=a.sleeves))
    if 'bake' in do: n, on = bake(z, m, s, a.texels); np.savez_compressed(at('bake.npz'), n=np.round(n * 32767).astype('i2'), on=on); print('picture', picture(n, at('light-normal.png')) // 1024, 'KB', round(time.time() - t0, 1), 's')
    if 'save' in do: save(a.src, z, m, s, at('light-normal.png'), at('light.blend')); print('saved', round(time.time() - t0, 1), 's')
