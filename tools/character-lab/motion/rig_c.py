"""JOINTS FOR CANDIDATE C, for moving pictures of him. Nothing here goes into the game.
The joints of pose.py, plus helpers that only follow: a joint that takes part of a bend, so a knee or an elbow keeps its size when it folds, and
joints down the arm, forearm and thigh that share a twist out along the limb. Every helper only turns, so the same rig can be played by any engine.
Frames: metres, z up, facing -Y, .L is his own left (+x). Every turn is measured from the modelling pose, in which all joints are at rest."""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from skin import Skin, sp, la
from scipy.spatial import cKDTree

qmul = lambda a, b: np.concatenate([a[..., :1] * b[..., :1] - (a[..., 1:] * b[..., 1:]).sum(-1, keepdims=True), a[..., :1] * b[..., 1:] + b[..., :1] * a[..., 1:] + np.cross(a[..., 1:], b[..., 1:])], -1)
qinv = lambda q: q * np.array([1., -1, -1, -1])
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def qrot(q, v): t = 2 * np.cross(q[..., 1:], v); return v + q[..., :1] * t + np.cross(q[..., 1:], t)
def qaxis(axis, a): a = np.asarray(a, float)[..., None]; return np.concatenate([np.cos(a / 2), np.sin(a / 2) * unit(np.asarray(axis, float))], -1)
def qpow(q, k):
    """That share of a turn, the short way."""
    q = np.where(q[..., :1] < 0, -q, q); s = np.linalg.norm(q[..., 1:], axis=-1, keepdims=True); a = np.arctan2(s, q[..., :1]) * k
    return np.concatenate([np.cos(a), np.where(s > 1e-9, q[..., 1:] / np.maximum(s, 1e-9), 0) * np.sin(a)], -1)
def swing_twist(q, axis):
    """q = swing * twist, the twist about axis."""
    axis = unit(np.asarray(axis, float)); d = (q[..., 1:] * axis).sum(-1, keepdims=True); t = unit(np.concatenate([q[..., :1], d * axis], -1)); return qmul(q, qinv(t)), t
def qmat(q):
    w, x, y, z = np.moveaxis(q, -1, 0); return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], -1), np.stack([2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], -1), np.stack([2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)], -1)], -2)
def qfrom(M):
    from scipy.spatial.transform import Rotation as R
    q = R.from_matrix(M.reshape(-1, 3, 3)).as_quat(); return np.concatenate([q[:, 3:], q[:, :3]], 1).reshape(M.shape[:-2] + (4,))

FINGERS = ('index', 'middle', 'ring', 'pinky', 'thumb')
KNEE_OUT = 9      # degrees his kneecaps look outward in the modelling pose
BEND = dict(forearm=(2, ('upperarm',)), shin=(2, ('thigh',)), upperarm=(1, ('clavicle', 'chest')), thigh=(1, ('hips', 'spine')), hand=(1, ('forearm',)), foot=(1, ('shin',)))      # child: helpers in its bend, and what it bends from
TWIST = dict(upperarm=3, forearm=3, thigh=3)                # joints that share out the twist, the bone itself included

# what carries the skin, for the weights: more than the joints' own lines, so the pelvis holds his hips and the ribs hold his chest. Points in metres on
# his left side and the middle; the right side is the mirror. {joint}: from that joint to its end, from the first share of its length to the second
BONES = dict(
    hips=[[(0, .03, .96), (0, .03, 1.06)], [(.03, .03, 1.02), (.125, .005, 1.045)], [(.06, -.03, 1.00), (.115, -.05, 1.015)], [(0, .07, .93), (0, .07, 1.05)], [(0, -.05, .93), (.03, -.05, .95)]],
    spine=[[(0, .02, 1.10), (0, .02, 1.20)], [(.075, .0, 1.12), (.085, .0, 1.18)], [(0, -.07, 1.10), (0, -.07, 1.20)]],
    chest=[[(0, .04, 1.26), (0, .05, 1.47)], [(.10, .0, 1.26), (.105, .01, 1.38)], [(0, -.07, 1.27), (0, -.05, 1.44)], [(.07, -.07, 1.27), (.08, -.06, 1.40)], [(.07, .08, 1.26), (.06, .08, 1.38)]],
    neck=[(.0, 1)], head=[(.1, 1), [(0, -.06, 1.70), (0, -.08, 1.66)], [(.04, 0, 1.72), (.05, 0, 1.70)]], clavicle=[(.35, .92), [(.08, .085, 1.44), (.13, .07, 1.46)]],
    upperarm=[(.06, 1)], thigh=[(.10, 1), [(.12, 0, .93), (.15, .01, .90)]])

SKULL = dict(under=1.602, rise=.36, chin=-.15, ease=.034)      # a slanting plane from under his chin to the base of his skull: all above it goes with the head alone, so a turned head never pulls his face about
def with_head(P, W, h, S=SKULL):
    k = np.clip((P[:, 2] - S['under'] - S['rise'] * (P[:, 1] - S['chin'])) / S['ease'] + 1, 0, 1); k = (k * k * (3 - 2 * k))[:, None]; W = W * (1 - k); W[:, h] += k[:, 0]; return W

def trim(W, floor=.05):
    """Heat leaves long thin tails: an arm that pulls at his breastbone by a hundredth part. Every share is lowered by the same little, then by the fourth largest, so that three bones a point are left,
    and those made whole again. Nothing is cut off anywhere, so no crease comes of it."""
    W = np.clip(W - floor, 0, None); W = W / W.sum(1, keepdims=True); W = np.clip(W - np.sort(W, 1)[:, -4:-3], 0, None); return W / W.sum(1, keepdims=True)
def neck(P, W, main):
    """For her: chest, neck, head and both collarbones share the throat, and with all but three of them trimmed away the head took four fifths of it: a nod drew her slender throat in by a centimetre. Here the collarbones' shares
    near the middle go to the chest, and as no point of the neck then has more than four, nothing is trimmed there."""
    W = W.copy(); at = main.index; k = np.clip(abs(P[:, 0]) / .08, 0, 1); k = k * k * (3 - 2 * k)
    for n, m in (('clavicle.L', 1), ('clavicle.R', -1)): g = W[:, at(n)] * np.where(P[:, 0] * m > 0, 1 - k, 1); W[:, at(n)] -= g; W[:, at('chest')] += g
    w = np.clip(W - .02, 0, None); w /= w.sum(1, keepdims=True); t = np.clip((W[:, at('neck')] + W[:, at('head')]) / .15, 0, 1); t = (t * t * (3 - 2 * t))[:, None]; return w * t + trim(W) * (1 - t)
def four(W):
    """Four joints a point is all a game reads. Simply dropping the others leaves creases where the fourth and the fifth change places, so the four are lowered by the fifth: it is gone just as it takes over."""
    k = np.argsort(-W, 1)[:, :5]; w = np.take_along_axis(W, k, 1); w = w[:, :4] - w[:, 4:]; o = np.zeros_like(W); np.put_along_axis(o, k[:, :4], w / w.sum(1, keepdims=True), 1); return o

def carried(S, segs, k=1.):
    """Heat from the bones, spread over the skin (Baran and Popovic's bone heat): every point is warmed by the bone nearest to it, the more the nearer it is."""
    D = np.stack([np.min([np.linalg.norm(S.P - (a + np.clip(((S.P - a) @ (b - a)) / max((b - a) @ (b - a), 1e-9), 0, 1)[:, None] * (b - a)), axis=1) for a, b in L], 0) for L in segs], 1)
    d = D.min(1); near = np.exp(-np.maximum(D - d[:, None], 0) / .004); near /= near.sum(1, keepdims=True); H = S.M @ sp.diags(k / d ** 2); A = la.splu((S.L + H).tocsc()); W = np.clip(A.solve(H @ near), 0, 1); return W / W.sum(1, keepdims=True)

def beneath(P, X, T, k=24):
    """The spot of a skin that lies nearest to each point: its triangle, and the shares of that triangle's corners."""
    A = X[T]; j = cKDTree(A.mean(1)).query(P, k)[1]; a, w = A[j, 0], P[:, None] - A[j, 0]; u, v = A[j, 1] - a, A[j, 2] - a; dot = lambda p, q: (p * q).sum(-1); on = lambda p, q: np.clip(dot(p, q) / (dot(q, q) + 1e-15), 0, 1); uu, vv, uv, wu, wv = dot(u, u), dot(v, v), dot(u, v), dot(w, u), dot(w, v); D = uu * vv - uv ** 2 + 1e-18
    s, t, e, o = (vv * wu - uv * wv) / D, (uu * wv - uv * wu) / D, on(w - u, v - u), np.zeros(j.shape); off = (s < 0) | (t < 0) | (s + t > 1); s, t = np.stack([np.where(off, 9, s), on(w, u), o, 1 - e]), np.stack([np.where(off, 9, t), o, on(w, v), e])      # on its face, or on one of its three sides
    far = np.linalg.norm(w - s[..., None] * u - t[..., None] * v, axis=-1).transpose(1, 2, 0).reshape(len(P), -1); b = far.argmin(1); n = np.arange(len(P)); s, t = s[b % 4, n, b // 4], t[b % 4, n, b // 4]; return j[n, b // 4], np.stack([1 - s - t, s, t], 1)
class Rig:
    def __init__(s, dump, heat=1.):
        z = np.load(dump, allow_pickle=True); M = z['rigworld']; world = lambda p: np.asarray(p, float) @ M[:3, :3].T + M[:3, 3]
        s.P, s.N, s.Q = world(z['P']), unit(z['N']), z['Q']; B = json.loads(str(z['bones'])); s.main = [b[0] for b in B]; s.up = {b[0]: b[1] for b in B}
        s.head = {b[0]: world(b[2]) for b in B}; s.tail = {b[0]: world(b[3]) for b in B}; names = list(z['names']); W = np.array(z['W'], float)[:, [names.index(n) for n in s.main]]
        s.eyes = [(n.split('.')[-1], world(p), q) for n, p, q in json.loads(str(z['eyes']))]; W /= W.sum(1, keepdims=True)
        s.S = Skin(s.P, s.Q); seg = []; own = s.own = json.loads(str(z['carries'])) if 'carries' in z else {}      # her: the same lines where they lie in her (woman/jointed.py)
        for n in s.main:
            if own: seg.append([np.array(l) for l in own['lines'][n]]); continue
            b, m = (n[:-2], [1 if n[-1] == 'L' else -1, 1, 1]) if n[-2:] in ('.L', '.R') else (n, None); L = []
            for q in BONES.get(b, [(0, 1)]):
                if np.ndim(q) == 1: L.append((s.head[n] + (s.tail[n] - s.head[n]) * q[0], s.head[n] + (s.tail[n] - s.head[n]) * q[1]))
                else: L += [(np.array(q[0]) * k, np.array(q[1]) * k) for k in ([m] if m else [[1, 1, 1], [-1, 1, 1]])]
            seg.append(L)
        if heat: W = carried(s.S, seg, heat)
        # both sides alike
        i = cKDTree(s.P).query(s.P * [-1, 1, 1])[1]; other = [s.main.index(n[:-1] + ('R' if n[-1] == 'L' else 'L')) if n[-2:] in ('.L', '.R') else j for j, n in enumerate(s.main)]
        W = with_head(s.P, (W + W[i][:, other]) / 2, s.main.index('head'), own.get('skull', SKULL)); s.W0 = neck(s.P, W, s.main) if own else trim(W); s.names, s.of = list(s.main), {}; s.W = s.split(s.W0)
        s.dress(z, world)
    def dress(s, z, world):
        """His shorts brought back from the standing body to the modelling pose, riding on the skin under them; and the skin they cover left out, so none of it shows through when he moves."""
        P2, stood, C = world(z['P2']), z['stood2'], z['shorts']; F = json.loads(str(z['shortsF'])); T = cKDTree(stood); d, i = T.query(C, 12); w = 1 / (d + .002) ** 2; w /= w.sum(1, keepdims=True)
        at = np.array(C, float); s.shortsN = np.array(z['shortsN'], float) if 'shortsN' in z else None      # hers are kept in the modelling pose, and smooth
        for j in range(len(C)) if s.shortsN is None else ():          # the patch of skin round about says how it turned on the way
            a, b = stood[i[j]], P2[i[j]]; a0, b0 = w[j] @ a, w[j] @ b; u, _, v = np.linalg.svd(((a - a0) * w[j][:, None]).T @ (b - b0)); g = np.diag([1, 1, np.sign(np.linalg.det(v.T @ u.T))]); at[j] = b0 + v.T @ g @ u.T @ (C[j] - a0)
        s.shorts = at; s.shortsT = np.array([(f[0], f[k], f[k + 1]) for f in F for k in range(1, len(f) - 1)]); s.cloth = int(z['cloth']) if 'cloth' in z else None
        d, i = cKDTree(s.P).query(at, 24); w = (1 - (d / d[:, -1:]) ** 2) ** 2 * ((s.P[i, 0] * at[:, :1] > 0) | (abs(at[:, :1]) < .006)); s.shortsW = (s.W[i] * (w / w.sum(1, keepdims=True))[..., None]).sum(1)      # a wide, soft patch, so that a hem bends as one line
        if s.own: t, w = beneath(at, np.array(z['skin'], float), z['skinT']); s.shortsW = np.einsum('ck,ckj->cj', w, s.W[z['skinOne'][z['skinT'][t]]])      # hers go exactly with the skin beneath: a top has to stay on it where an arm is lifted
        # covered: inside all three edges by a centimetre and a half, seen on the standing body
        H = 1.85; near = T.query(C)[1]; one = stood[cKDTree(P2).query(s.P)[1]]; arm = sum(s.W0[:, s.main.index(n)] for n in s.main if n[:-2].rstrip('123') in ('forearm', 'hand', *FINGERS)); hx = .1; out = lambda p, q, n: ((p - q) @ np.array(n)) / np.linalg.norm(n)
        under = (out(one, [0, 0, .5546 * H], [0, .117, 1]) < -.015) & (arm < .3)
        for k in (1, -1): under &= (one[:, 0] * k < 0) | (out(one, [hx * k, 0, .452 * H], [.20 * k, -.25, -1]) < -.015)
        if 'skinUV' in z:      # the light body: its points are his own, so their weights are known
            i = z['skinOne']; T3 = z['skinT']; T3 = T3[z['skinShow'] if 'skinShow' in z else ~under[i][T3].all(1)]; keep = np.unique(T3); new = np.full(len(i), -1); new[keep] = np.arange(len(keep)); s.skinW, s.skinT, s.picture = s.W[i][keep], new[T3], z['picture'].tobytes()
            for k in ('skin', 'skinN', 'skinUV', 'skinTan'): setattr(s, k, np.array(z[k], float)[keep])
            s.full = s.skinW, s.shortsW; s.skinW, s.shortsW = four(s.skinW), four(s.shortsW); return
        # what is drawn: the lighter skin, its shading from the finest one, its weights from the points round about
        s.skin = world(z['light']); T3 = z['lightT']; d, i = cKDTree(P2).query(s.skin, 4); w = 1 / (d + 1e-4) ** 2; s.skinN = unit((unit(z['N2'])[i] * w[..., None]).sum(1)); d, i = cKDTree(s.P).query(s.skin, 6); w = 1 / (d + .003) ** 2
        s.skinW = (s.W[i] * (w / w.sum(1, keepdims=True))[..., None]).sum(1); u = under[i[:, 0]]; T3 = T3[~u[T3].all(1)]; keep = np.unique(T3); new = np.full(len(s.skin), -1); new[keep] = np.arange(len(keep)); s.skin, s.skinN, s.skinW, s.skinT = s.skin[keep], s.skinN[keep], s.skinW[keep], new[T3]
    def add(s, n, up, at, to):
        """One more joint, for something he carries."""
        s.names.append(n); s.main.append(n); s.up[n] = up; s.head[n], s.tail[n] = np.asarray(at, float), np.asarray(to, float)
        for k in ('W', 'W0', 'skinW', 'shortsW'): setattr(s, k, np.c_[getattr(s, k), np.zeros(len(getattr(s, k)))])
    def axis(s, b): return unit(s.tail[b] - s.head[b])
    def elbow(s, S):
        """The axis an elbow folds about in the modelling pose, and the way the forearm lies there without what it leans out from the body along that axis. His is told by the bend he has there;
        hers is the same place on the skin, and her forearm leans out: hung by the way it folds, it keeps clear of her hips as it should."""
        a, f = s.axis('upperarm' + S), s.axis('forearm' + S); e = np.array(s.own['hinge']['elbow' + S]) if s.own else np.cross(a, f); e = unit(e - a * (e @ a)); return e, unit(f - e * (e @ f))
    def knee(s, S): return np.array(s.own['hinge']['knee' + S]) if s.own else np.array([np.cos(np.radians(KNEE_OUT)), np.sin(np.radians(KNEE_OUT)) * (1 if S == '.L' else -1), 0])
    def apart(s, T, ahead, still=False):
        """For shoulders that are narrow beside the hips: whatever a move was recorded from has wide ones, and on her its forearms would brush through her hips. The upper arms hang a little further out, the forearms a little further in,
        so that her hands stay where they were; in the plain stance, with straight arms, the forearms go out as well. T: bone -> its turn as it hangs, ahead: the way the body faces there."""
        for S, m in (('.L', 1), ('.R', -1)) if s.own else ():
            for n in T:
                if n.endswith(S) and n[:-2].rstrip('123') in ('upperarm', 'forearm', 'hand', *FINGERS): T[n] = qmul(qaxis(ahead, np.radians(s.own['apart'][0 if n[:-2] == 'upperarm' else 1 + still]) * m), T[n])
        return T
    def split(s, W):
        """The plain weights shared out over the helpers, so that a point between two bones follows a joint that has turned just as far as it should."""
        W = {n: W[:, i].copy() for i, n in enumerate(s.main)}
        def hats(t, share, nodes, take):        # t 0..1 along the nodes
            K = len(nodes) - 1; x = np.clip(t, 0, 1) * K
            for k, n in enumerate(nodes): W[n] = (0 if n in take or n not in W else W[n]) + share * np.clip(1 - abs(x - k), 0, 1)
        for side in ('.L', '.R'):
            for b, k in TWIST.items():          # along the bone: turned less near its root for a bone that turns at the root, more toward the hand for the forearm
                n = b + side; x = ((s.P - s.head[n]) @ s.axis(n)) / np.linalg.norm(s.tail[n] - s.head[n]); f = np.linspace(0, 1, k); nodes = []
                for i in range(k):
                    if b == 'forearm': nodes.append(n if i == 0 else f'{n}~{i}')
                    else: nodes.append(n if i == k - 1 else f'{n}~{i}')
                    if nodes[-1] != n: s.of[nodes[-1]] = ('twist', n, f[i]); s.names.append(nodes[-1])
                share = W.pop(n); [W.setdefault(q, np.zeros(len(s.P))) for q in nodes]; t = np.clip((x - .12) / .76, 0, 1); hats(t, share, nodes, nodes)
            for b, (k, frm) in BEND.items():
                n = b + side; first = f'{n}~0' if f'{n}~0' in W else n; par = [p + side if p + side in s.main else p for p in frm]; par = [f'{p}~{TWIST["forearm"] - 1}' if p.startswith('forearm') else p for p in par]
                p = sum(W[q] for q in par); c = W[first]; tot = p + c; t = np.where(tot > 1e-9, c / np.maximum(tot, 1e-9), 0) * (k + 1); hold = np.clip(1 - t, 0, 1) * tot; keep = np.where(p > 1e-9, hold / np.maximum(p, 1e-9), 0)
                for q in par: W[q] = W[q] * keep
                for i in range(1, k + 1): h = f'{n}^{i}'; W[h] = np.clip(1 - abs(t - i), 0, 1) * tot; s.of[h] = ('bend', n, i / (k + 1)); s.names.append(h)
                W[first] = np.clip(1 - abs(t - (k + 1)), 0, 1) * tot
        return np.stack([W[n] for n in s.names], 1)
    def parent(s, n):
        if n in s.up: return s.up[n]
        kind, b, f = s.of[n]; return b if kind == 'twist' else s.up[b]
    def at(s, n): return s.head[n] if n in s.head else s.head[s.of[n][1]]
    def helpers(s, L):
        """L: joint -> its own turns (frames, 4) against its parent. Adds the helpers'."""
        for n, (kind, b, f) in s.of.items():
            sw, tw = swing_twist(L[b], s.axis(b))
            if kind == 'bend': L[n] = qpow(L[b] if b[:-2] not in TWIST or b.startswith('forearm') else sw, f)
            elif b.startswith('forearm'): L[n] = qpow(swing_twist(L['hand' + b[-2:]], s.axis(b))[1], f)
            else: L[n] = qpow(tw, f - 1)
        return L
    def worlds(s, L, root):
        """Every joint's turn and place in the world, for skinning."""
        R, X = {}, {}
        for n in s.names:
            p = s.parent(n)
            if p is None: R[n], X[n] = L[n], np.asarray(root, float); continue
            R[n] = qmul(R[p], L[n]); X[n] = X[p] + qrot(R[p], np.broadcast_to(s.at(n) - s.at(p), X[p].shape))
        return R, X
    def local(s, R): return {n: R[n] if s.up[n] is None else qmul(qinv(R[s.up[n]]), R[n]) for n in s.main}
    def pose(s, L, root, i=0):
        """His skin in one frame."""
        R, X = s.worlds(L, root); out = np.zeros_like(s.P)
        for k, n in enumerate(s.names):
            w = s.W[:, k]; on = w > 1e-5; out[on] += w[on, None] * (qrot(R[n][i][None], s.P[on] - s.at(n)) + X[n][i])
        return out
