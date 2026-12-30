"""MUSCLE DEFINITION for candidate C. The scan is of a real, lean man standing relaxed, so every muscle is already on him, only faintly.
This splits his skin into relief of three sizes (about 1, 2 and 4 cm across), and brings the faint parts up toward what is already strong
on him, area by area, without touching what is strong enough. Nothing is drawn on: where he has no relief, none appears.
python -I define_c.py <body.blend> <recipe.json> <out.blend>
recipe: {"level": [mm, mm, mm], "most": times, "areas": {name: share}, "strokes": [...]}"""
import bpy, sys, os, json, time
import numpy as np
from scipy import sparse as sp
from scipy.sparse import linalg as la
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
BODY = 'GEO-body_male_realistic'
ramp = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

class Skin:
    """A fine quad mesh and real-size smoothing on it (cotangent weights, so point spacing does not matter)."""
    def __init__(s, P, Q):
        s.P, s.Q = P, Q; T = np.r_[Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]; n = len(P); I, J, W, A = [], [], [], np.zeros(n)
        for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
            i, j, k = T[:, a], T[:, b], T[:, c]; u, v = P[i] - P[k], P[j] - P[k]; cr = np.linalg.norm(np.cross(u, v), axis=1)
            w = np.clip(.5 * (u * v).sum(1) / np.maximum(cr, 1e-12), .01, 5); I += [i, j]; J += [j, i]; W += [w, w]; A += np.bincount(k, cr / 6, n)
        W = sp.coo_matrix((np.concatenate(W), (np.concatenate(I), np.concatenate(J))), (n, n)).tocsr(); s.L = sp.diags(np.asarray(W.sum(1)).ravel()) - W; s.M = sp.diags(A); s.area = A
    def blur(s, X, sigma, steps=2):
        S = (s.M + sigma ** 2 / 2 / steps * s.L).tocsc(); D = sp.diags(1 / S.diagonal()); X = np.asarray(X, float); one = X.ndim == 1; X = X[:, None] if one else X
        for _ in range(steps): B = s.M @ X; X = np.stack([la.cg(S, B[:, c], x0=X[:, c], rtol=1e-5, maxiter=300, M=D)[0] for c in range(X.shape[1])], 1)
        return X[:, 0] if one else X
    def normals(s, X):
        n = np.zeros_like(X); f = np.cross(X[s.Q[:, 2]] - X[s.Q[:, 0]], X[s.Q[:, 3]] - X[s.Q[:, 1]])
        for i in range(4): np.add.at(n, s.Q[:, i], f)
        return n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]

def _one(q): return _S.blur(*q)
def side_by_side(S, jobs):
    """Several blurs at once, one per processor."""
    global _S; _S = S
    import multiprocessing as mp
    with mp.get_context('fork').Pool(min(4, len(jobs))) as pool: return pool.map(_one, jobs)

def fine(body, level):
    """His skin at one level of detail, in the modelling pose."""
    det = body.modifiers['Multires']; det.levels = det.sculpt_levels = level; bpy.context.view_layer.update()
    e = body.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh(); P = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', P)
    Q = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', Q); e.to_mesh_clear(); return P.reshape(-1, 3), Q.reshape(-1, 4)

def write_back(body, P):
    """Fine points -> the detail modifier. Finer levels keep riding on top."""
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(body.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.vertices.foreach_set('co', P.ravel()); me.update()
    o = bpy.data.objects.new('target', me); bpy.context.scene.collection.objects.link(o)
    for q in bpy.context.selected_objects: q.select_set(False)
    o.select_set(True); body.select_set(True); bpy.context.view_layer.objects.active = body; bpy.ops.object.multires_reshape(modifier='Multires'); bpy.data.objects.remove(o)

def areas(P, rig):
    """Soft masks by place on the body, from his own joints."""
    h = {b.name: np.array(b.head_local) for b in rig.data.bones}; t = {b.name: np.array(b.tail_local) for b in rig.data.bones}; X = np.abs(P[:, 0]); M = P * np.c_[np.where(P[:, 0] < 0, -1, 1), np.ones(len(P)), np.ones(len(P))]; z = P[:, 2]
    along = lambda a, b: ((M - a) @ (b - a)) / ((b - a) @ (b - a)); sh, el, wr = h['upperarm.L'], h['forearm.L'], h['hand.L']; u, f = along(sh, el), along(el, wr)
    out = (sh - [0, 0, 0])[0]; far = ramp(X, out - .035, out + .035) * (z > .7); A = {}
    A['hand'] = ramp(f, .90, 1.02) * (X > .33); A['forearm'] = far * ramp(u, .90, 1.05) * (1 - A['hand']); A['upper arm'] = far * ramp(u, .22, .42) * (1 - A['forearm'] - A['hand']).clip(0, 1); A['shoulder'] = far * (1 - ramp(u, .22, .42))
    body = 1 - far; front = ramp(-P[:, 1], -.03, .05); neck = ramp(z, h['neck'][2] - .03, h['neck'][2] + .05); face = ramp(z, h['head'][2] - .09, h['head'][2] - .02)
    A['head'] = face; A['neck'] = neck * (1 - face); trunk = body * (1 - neck); lap = ramp(z, .93, 1.03); legs = 1 - lap; rib = ramp(z, 1.20, 1.27)
    A['chest'] = trunk * lap * rib * front; A['stomach'] = trunk * lap * (1 - rib) * front; A['upper back'] = trunk * lap * rib * (1 - front); A['lower back'] = trunk * lap * (1 - rib) * (1 - front)
    seat = legs * ramp(z, .80, .86) * trunk; A['seat'] = seat; leg = trunk * legs * (1 - ramp(z, .80, .86)); kn = h['shin.L'][2]; A['knee'] = leg * np.clip(1 - abs(z - kn) / .075, 0, 1) ** .5; an = h['foot.L'][2]
    A['thigh'] = leg * (z > kn) * (1 - A['knee']); A['calf'] = leg * (z <= kn) * (1 - A['knee']) * ramp(z, an + .03, an + .10); A['foot'] = leg * (z <= kn) * (1 - ramp(z, an + .03, an + .10)); return A

SIZES = (.0035, .008, .016, .032)
def relief(S, keep=None):
    """His skin as three layers of relief, in metres along the skin, each with the general roundness taken out. keep: remember it here."""
    if keep and os.path.exists(keep) and np.array_equal((z := np.load(keep))['P'], S.P): return list(z['R']), z['N'], list(z['E'])
    B = side_by_side(S, [(S.P, s) for s in SIZES]); N = [S.normals(b) for b in B]; R = [((B[i] - B[i + 1]) * N[i + 1]).sum(1) for i in range(3)]
    R = [d - e for d, e in zip(R, side_by_side(S, [(d, SIZES[i + 1] * 2.2) for i, d in enumerate(R)]))]
    E = [np.sqrt(np.maximum(e, 0)) for e in side_by_side(S, [(d * d, .040) for d in R])]          # how strong each layer is round about
    if keep: np.savez(keep, P=S.P, R=R, N=N[2], E=E)
    return R, N[2], E

def define(S, A, r, keep=None):
    R, N, E = relief(S, keep); want = np.array(r['level']) * .001; share = sum(A[k] * np.array(v if isinstance(v, list) else [v] * 3)[:, None] for k, v in {**{k: 0 for k in A}, **r['areas']}.items()); D = np.zeros(len(S.P))
    for i, d in enumerate(R):
        up = np.clip(want[i] * share[i] / np.maximum(E[i], 1e-6), 1, r['most']) - 1; up = S.blur(up, .02); top = 3 * want[i]; e = d * up; D += top * np.tanh(e / top)
    return D, N

TURN = dict(front=0, back=180, left=90, right=270)
class Seen:
    """Which point of his skin is under a spot of a studio picture, him standing: spots are % of his height, across from his middle and up from the floor."""
    def __init__(s, P, H): s.P, s.H, s.map = P, H, {}
    def at(s, view, u, h, near=.009):
        if view not in s.map:
            from scipy.spatial import cKDTree
            a = np.radians(TURN[view]); s.map[view] = cKDTree(np.c_[s.P @ [np.cos(a), np.sin(a), 0], s.P[:, 2]]), s.P @ [-np.sin(a), np.cos(a), 0]
        t, d = s.map[view]; out = []
        for p in np.c_[u, h] * s.H / 100:
            i = np.array(t.query_ball_point(p, near) or t.query(p, 60)[1]); i = i[d[i] < d[i].min() + .02]      # only the skin toward the lens: a stroke on his stomach must not land on his back
            out.append(i[np.argmin(((t.data[i] - p) ** 2).sum(1))])
        return np.array(out)

def strokes(S, seen, L):
    """A sculptor's strokes. Each: view, pts [[across, up], ...], r (reach) in % of height, mm (+ raises, - presses in); a two-sided one is done on both sides of him."""
    D = np.zeros(len(S.P)); from_ = S.P
    from scipy.spatial import cKDTree
    tree = cKDTree(from_)
    for q in L:
        pts = np.array(q['pts'], float); v = q.get('view', 'front'); r = q['r'] * seen.H / 100
        for m in ((1, -1) if q.get('both', True) else (1,)):
            vv = v if m > 0 or v in ('front', 'back') else dict(left='right', right='left')[v]; path = np.concatenate([np.linspace(a, b, max(2, int(np.hypot(*(b - a)) * seen.H / 100 / .003))) for a, b in zip(pts[:-1], pts[1:])]) if len(pts) > 1 else pts
            c = from_[seen.at(vv, path[:, 0] * m, path[:, 1])]; near = np.unique(np.concatenate(tree.query_ball_point(c, r))).astype(int)
            if not len(near): continue
            d, i = cKDTree(c).query(from_[near]); f = np.minimum(i, len(c) - 1 - i) / max(1, len(c) - 1); w = q.get('taper', .25); e = 1 if not w or len(c) < 4 else .25 + .75 * ramp(f, 0, w)      # lighter at both ends, as a hand lifts
            D[near] += q['mm'] * .001 * (1 - (d / r) ** 2).clip(0) ** 2 * e
    return D

if __name__ == '__main__':
    src, recipe, out = sys.argv[1:4]; t0 = time.time(); r = json.load(open(recipe)); bpy.context.preferences.filepaths.use_scripts_auto_execute = False
    bpy.ops.wm.open_mainfile(filepath=src, use_scripts=False); body = bpy.data.objects[BODY]; rig = bpy.data.objects['skeleton']; rig.data.pose_position = 'REST'
    P, Q = fine(body, 2); S = Skin(P, Q); A = areas(P, rig); D, N = define(S, A, r, src.replace('.blend', '-relief.npz')); print('relief', round(time.time() - t0, 1), 's')
    if r.get('strokes'):
        rig.data.pose_position = 'POSE'; bpy.context.view_layer.update(); import pose; stood, _ = pose.baked(body); rig.data.pose_position = 'REST'; seen = Seen(stood, np.ptp(stood[:, 2]))
        K = strokes(S, seen, r['strokes']); D += S.blur(K, .004); print('strokes', len(r['strokes']), round(time.time() - t0, 1), 's')
    for k, a in A.items():
        m = a > .5
        if m.any(): print(f'{k:11s} moved: {np.sqrt((D[m] ** 2).mean()) * 1000:.2f} mm typical, {abs(D[m]).max() * 1000:.1f} most')
    write_back(body, P + N * D[:, None]); rig.data.pose_position = 'POSE'; bpy.context.view_layer.update()
    import pose, shutil; was = np.load(src.replace('.blend', '.npz'), allow_pickle=True); stood, F = pose.baked(body); np.savez_compressed(out.replace('.blend', '.npz'), P=stood, F=np.array(F), J=was['J']); shutil.copy(src.replace('.blend', '-joints.json'), out.replace('.blend', '-joints.json'))
    bpy.ops.wm.save_as_mainfile(filepath=out); print(round(time.time() - t0, 1), 's')
