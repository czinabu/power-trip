# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE NEW HERO BODY: a man built straight at the game's own proportions (rig.js DIM), so nothing has to be stretched as
# it loads (body.py's is modelled on BUILT and reshaped by model/proportion.js). MakeHuman's muscular man, scaled to the
# hero's height, already has his joints within a few centimetres of the rig's; this moves them onto it exactly, fills
# the ribs and back out under the broad shoulders, keeps a man's own hips, and skins him to the rig's joints and to
# helper joints that follow them (model/body.js HELPERS). Shown by ?body=new, in shorts, beside ?body=plain.
#   python tools/blender/hero_body.py -- <folder> [out.glb]
# <folder>: MakeHuman's base.npz, targets.npz and default_weights.mhw (README.md says where they come from)
import sys, os, json
import numpy as np
from math import sin, cos
import bpy, bmesh
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
SRC, OUT = argv[0], argv[1] if len(argv) > 1 else 'src/player/model/hero-body-new.glb'
A3 = np.array
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------- 1. HIS SHAPE: every number to tune is here (metres in the rig's frame; the hero stands 2.246 tall) ----------
HEIGHT = 2.246
MUSCLE, WEIGHT = 1.0, 0.5                      # 0..1, 0.5 the average man
DETAIL = {'torso/torso-vshape-incr': 0.6, 'torso/torso-muscle-pectoral-incr': 0.6, 'torso/torso-muscle-dorsi-incr': 0.6, 'stomach/stomach-pregnant-decr': 0.3, 'stomach/stomach-tone-incr': 1.0,
          **{f'armslegs/{s}-{k}-muscle-incr': w for s in 'lr' for k, w in (('upperarm', 0.6), ('upperarm-shoulder', 0.7), ('lowerarm', 0.6), ('upperleg', 0.5), ('lowerleg', 0.6))}}
WIDE = ([1.0, 1.17, 1.33, 1.5, 1.65, 1.75, 1.85], [1.03, 1.03, 0.98, 1.1, 1.2, 1.18, 1.0])   # the trunk's width by height
BACK = ([0.9, 1.1, 1.35, 1.6, 1.8, 1.95], [0, -0.022, -0.045, -0.03, -0.012, 0])            # ...and how far it sits back over the joints
TRAP, TIP, DRAWN = 0.0, 0.045, 0.008         # the slope from the neck, the shoulder's tip let down, and drawn in
HAND, FOOT = 0.94, 0.95
RELIEF, GROOVE = 0.6, 0.45                     # how much further his muscles stand out than MakeHuman models them, and how dark the hollows between them are painted
ARM = 1.13                                     # how thick his arms are, against MakeHuman's man
# the rig's joints at rest (rig.js DIM and buildRig: keep them the same)
DIM = dict(hipY=1.225, hipX=0.105, thigh=0.54, shin=0.505, torsoY=0.11, chestY=0.17, headY=0.505, shX=0.288, shY=0.32, upper=0.37, fore=0.325)
CHEST = DIM['hipY'] + DIM['torsoY'] + DIM['chestY']
G = {'hips': A3([0, DIM['hipY'], 0]), 'torso': A3([0, DIM['hipY'] + DIM['torsoY'], 0]), 'chest': A3([0, CHEST, 0]), 'head': A3([0, CHEST + DIM['headY'], 0])}
SIDES = (('l', 'R', 1), ('r', 'L', -1))        # MakeHuman's left (+x) is the rig's R side
for _, sd, s in SIDES:
    hip = A3([DIM['hipX'] * s, DIM['hipY'] - 0.06, 0]); knee = hip - [0, DIM['thigh'], 0]
    sh = A3([DIM['shX'] * s, CHEST + DIM['shY'], 0]); ax = A3([-sin(0.12) * s, -cos(0.12), 0]); el = sh + ax * DIM['upper']
    G.update({'hip' + sd: hip, 'knee' + sd: knee, 'ank' + sd: knee - [0, DIM['shin'], 0], 'sh' + sd: sh, 'el' + sd: el, 'wr' + sd: el + ax * DIM['fore']})

# ---------- 2. MakeHuman's man ----------
base = np.load(os.path.join(SRC, 'base.npz')); T = np.load(os.path.join(SRC, 'targets.npz'))
WEIGHTS = json.load(open(os.path.join(SRC, 'default_weights.mhw')))['weights']
text, at = base['fgstr'].tobytes().decode(), list(base['fgidx']) + [None]
NAMES = [text[at[i]:at[i + 1]] for i in range(len(at) - 1)]
FACES, GROUP, V = base['fvert'].astype(int), base['group'].astype(int), base['coord'].astype(float)
SKIN = FACES[GROUP == NAMES.index('body')]; USED = np.unique(SKIN)
def target(path, w):
    if w: V[T[f'targets/{path}.index']] += T[f'targets/{path}.vector'].astype(float) / 1000 * w
for race in ('african', 'asian', 'caucasian'): target(f'macrodetails/{race}-male-young', 1 / 3)
share = lambda x: (max(0, 1 - 2 * x), 1 - abs(2 * x - 1), max(0, 2 * x - 1))
for m, mw in zip(('min', 'average', 'max'), share(MUSCLE)):
    for w, ww in zip(('min', 'average', 'max'), share(WEIGHT)): target(f'macrodetails/universal-male-young-{m}muscle-{w}weight', mw * ww)
for path, w in DETAIL.items(): target(path, w)
floor = V[USED][:, 1].min(); S = HEIGHT / (V[USED][:, 1].max() - floor); V = (V - [0, floor, 0]) * S
J = {n[6:]: V[np.unique(FACES[GROUP == i])].mean(0) for i, n in enumerate(NAMES) if n.startswith('joint-')}

# ---------- 3. onto the rig's joints ----------
def turn(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); K = A3([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + a @ b)
def bone(h, t, gh, gt, thick=1.0):             # carries a limb from its own two ends to the rig's
    u = (t - h) / np.linalg.norm(t - h); k = np.linalg.norm(gt - gh) / np.linalg.norm(t - h)
    M = turn(t - h, gt - gh) @ (np.eye(3) * thick + np.outer(u, u) * (k - thick)); return lambda Q: (Q - h) @ M.T + gh
def trunk(Q):
    y = np.interp(Q[:, 1], [J['l-upper-leg'][1] - 0.3, J['l-upper-leg'][1], J['l-shoulder'][1], 3], [G['hipR'][1] - 0.3, G['hipR'][1], G['shR'][1] - 0.04, 3])
    return np.stack([Q[:, 0] * np.interp(y, *WIDE), y, Q[:, 2] + np.interp(y, *BACK)], 1)
collar, skull = A3([0, 1.922, -0.024]), A3([0, 2.06, 0.036])
MOVE = {'trunk': trunk, 'neck': bone(J['neck'], J['head'], collar, skull, 1.1), 'head': lambda Q: Q - J['head'] + skull}
# HE IS SHAPED WITH HIS ARMS HALF OUT, as MakeHuman's man stands: with them down at his sides (the rig's rest) the armpits are
# folded shut, and open torn when an arm goes up. P holds the joints in that stance and BACK_TO how each limb turns from it to the
# rig's rest; to_rest() below carries the finished pieces there, by just the turns the game will undo
P, BACK_TO, FINGER, TOE = dict(G), {}, {}, {}
unit = lambda v: v / np.linalg.norm(v)
for l, sd, s in SIDES:
    j = lambda n: J[f'{l}-{n}']; low = A3([0, 0.048, 0])      # (the arm hangs a little under its joint)
    up, fo, ha, th, sn = (unit(j(b) - j(a)) for a, b in (('shoulder', 'elbow'), ('elbow', 'hand'), ('hand', 'finger-3-4'), ('upper-leg', 'knee'), ('knee', 'ankle')))
    P['el' + sd] = P['sh' + sd] + up * DIM['upper']; P['wr' + sd] = P['el' + sd] + fo * DIM['fore']
    P['knee' + sd] = P['hip' + sd] + th * DIM['thigh']; P['ank' + sd] = P['knee' + sd] + sn * DIM['shin']
    MOVE['clav' + sd] = bone(j('clavicle'), j('shoulder'), A3([0.035 * s, 1.835, 0.015]), G['sh' + sd] - low)
    MOVE['upper' + sd] = bone(j('shoulder'), j('elbow'), G['sh' + sd] - low, P['el' + sd], ARM)
    MOVE['fore' + sd] = bone(j('elbow'), j('hand'), P['el' + sd], P['wr' + sd], (1 + ARM) / 2)
    h, t = j('hand'), j('finger-3-4')
    hand = MOVE['hand' + sd] = bone(h, t, P['wr' + sd], P['wr' + sd] + ha * np.linalg.norm(t - h) * HAND, HAND)
    for f in range(1, 6):
        for k in range(1, 5): FINGER[sd, f, k] = hand(j(f'finger-{f}-{k}')[None])[0]
    MOVE['thigh' + sd] = bone(j('upper-leg'), j('knee'), P['hip' + sd], P['knee' + sd])
    MOVE['shin' + sd] = bone(j('knee'), j('ankle'), P['knee' + sd], P['ank' + sd])
    a, t = j('ankle'), j('foot-2'); size = A3([FOOT, G['ank' + sd][1] / a[1], FOOT])
    foot = MOVE['foot' + sd] = lambda Q, a=a, g=P['ank' + sd], size=size: (Q - a) * size + g
    TOE[sd] = foot(j('foot-1')[None])[0]
    rest, down, r = (G['wr' + sd] - G['sh' + sd]) / (DIM['upper'] + DIM['fore']), A3([0, -1, 0]), 0.1 * s - np.arctan2(t[0] - a[0], t[2] - a[2])   # (the foot level, its toes a little out)
    BACK_TO.update({'sh' + sd: turn(up, rest), 'el' + sd: turn(fo, rest), 'wr' + sd: turn(ha, rest), 'hip' + sd: turn(th, down), 'knee' + sd: turn(sn, down), 'ank' + sd: A3([[cos(r), 0, sin(r)], [0, 1, 0], [-sin(r), 0, cos(r)]])})
def part(b):                                   # which of those a MakeHuman bone goes with
    sd = 'R' if b.endswith('.L') else 'L' if b.endswith('.R') else ''; n = b.split('.')[0]
    if n in ('root', 'pelvis', 'breast') or n.startswith('spine'): return 'trunk'
    if n in ('clavicle', 'shoulder01'): return 'clav' + sd
    if n.startswith('neck'): return 'neck'
    for k, v in (('upperarm', 'upper'), ('lowerarm', 'fore'), ('upperleg', 'thigh'), ('lowerleg', 'shin'), ('wrist', 'hand'), ('metacarpal', 'hand'), ('finger', 'hand'), ('foot', 'foot'), ('toe', 'foot')):
        if n.startswith(k): return v + sd
    return 'head'
def gather(name):                              # MakeHuman's own painted weights, its bones folded together by name()
    out = {}
    for b, pairs in WEIGHTS.items():
        for g, f in (name(b) if isinstance(name(b), list) else [(name(b), 1)]):
            a = out.setdefault(g, np.zeros(len(V)))
            for i, w in pairs: a[i] += w * f
    tot = np.maximum(sum(out.values()), 1e-9); return {g: a / tot for g, a in out.items()}
PART = gather(part); POSED = np.zeros_like(V)
for q, w in PART.items(): m = w > 0; POSED[m] += MOVE[q](V[m]) * w[m, None]

# where the shoulders and thighs meet the wider trunk: smoothed, then given their own detail back
EDGES = np.unique(np.sort(np.concatenate([SKIN[:, [i, (i + 1) % 4]] for i in range(4)]), axis=1), axis=0)
DEG = np.maximum(np.bincount(EDGES.ravel(), minlength=len(V)), 1).astype(float)[:, None]
def smooth(X, n, k=0.5):
    X = X.copy()
    for _ in range(n):
        s = np.stack([np.bincount(EDGES[:, 0], X[EDGES[:, 1], c], len(X)) + np.bincount(EDGES[:, 1], X[EDGES[:, 0], c], len(X)) for c in range(X.shape[1])], 1)
        X[USED] += k * (s[USED] / DEG[USED] - X[USED])
    return X
def normals(X):
    n = np.zeros_like(X); f = np.cross(X[SKIN[:, 2]] - X[SKIN[:, 0]], X[SKIN[:, 3]] - X[SKIN[:, 1]])
    for i in range(4): np.add.at(n, SKIN[:, i], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
BESIDE = np.zeros(len(V), int); BESIDE[EDGES[:, 0]] = EDGES[:, 1]; BESIDE[EDGES[:, 1]] = EDGES[:, 0]
def frame(X):
    n = normals(X); t = X[BESIDE] - X; t -= n * (t * n).sum(1, keepdims=True); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-12)
    return np.stack([t, np.cross(n, t), n], 2)
was, now = smooth(V, 14), smooth(POSED, 14)
full = now + np.einsum('nij,nj->ni', frame(now), np.einsum('nji,nj->ni', frame(was), V - was))
fold = step(0.02, 0.3, sum(w for q, w in PART.items() if q[:4] == 'clav' or q[:5] in ('upper', 'thigh')))
X = POSED + (full - POSED) * fold[:, None]
x, y = np.abs(X[:, 0]), X[:, 1].copy()
X[:, 1] += TRAP * step(0.05, 0.1, x) * (1 - step(0.14, 0.25, x)) * step(1.8, 1.88, y) - TIP * step(0.08, 0.32, x) * step(1.6, 1.8, y)
X[:, 0] *= 1 - DRAWN * step(0.27, 0.345, x) * step(1.6, 1.72, y)

# his muscles, drawn out: what stands proud of a smoothed him stands prouder, and what lies between them is painted darker (as every outfit's folds are)
calm = 1 - step(0.03, 0.055, np.hypot(np.abs(X[:, 0]) - 0.125, X[:, 1] - 1.67)); calm *= X[:, 2] > 0.03; X += (smooth(X, 6) - X) * calm[:, None]   # (the points of his chest: too small to draw at this size)
flesh = 1 - np.clip(smooth(sum(w for q, w in PART.items() if q[:4] in ('hand', 'foot', 'head', 'neck'))[:, None], 3)[:, 0] * 1.5, 0, 1)
proud = sum(((X - smooth(X, n)) * normals(smooth(X, 4))).sum(1) for n in (6, 16)) / 2; proud -= smooth(proud[:, None], 40)[:, 0]
X += normals(smooth(X, 2)) * (proud * RELIEF * flesh * (0.55 + 0.45 * step(0.9, 1.2, X[:, 1])))[:, None]
SHADE = 0.5 + 0.5 * GROOVE * np.clip(smooth(proud[:, None], 1)[:, 0] / 0.006, -1, 0.35) * flesh

# ---------- 4. WHAT EACH POINT FOLLOWS: the rig's joints, and the helpers between them ----------
def joint(b):
    sd = 'R' if b.endswith('.L') else 'L' if b.endswith('.R') else ''; n = b.split('.')[0]
    if n in ('root', 'pelvis', 'breast') or n.startswith('spine'): return 'trunk'
    if n == 'clavicle': return f'arm{sd}.clv'
    if n == 'shoulder01': return [(f'arm{sd}.clv', 0.4), (f'arm{sd}.sh', 0.6)]
    if n == 'neck01': return [('chest', 0.5), ('nkm', 0.5)]
    if n == 'neck02': return 'nkm'
    if n == 'neck03': return [('nkm', 0.5), ('head', 0.5)]
    if n.startswith('finger'): f, k = n[6:].split('-'); return f'arm{sd}.f{f}.{k}'
    for k, v in (('upperarm', f'arm{sd}.sh'), ('lowerarm', f'arm{sd}.el'), ('wrist', f'arm{sd}.wr'), ('metacarpal', f'arm{sd}.wr'),
                 ('upperleg', f'leg{sd}.hip'), ('lowerleg', f'leg{sd}.knee'), ('foot', f'leg{sd}.ank'), ('toe', f'leg{sd}.toe')):
        if n.startswith(k): return v
    return 'head'
W = gather(joint)
# the trunk by height: each bend is spread over a hand's breadth through a helper that takes half of it
SPINE = [('hips', 1.16), ('wsm', 1.235), ('spm', 1.33), ('torso', 1.41), ('chm', 1.5), ('chest', 1.6)]
tr = W.pop('trunk'); h = X[:, 1]
for i, (n, c) in enumerate(SPINE):
    up = step(SPINE[i - 1][1], c, h) if i else 1; dn = 1 - step(c, SPINE[i + 1][1], h) if i + 1 < len(SPINE) else 1
    W[n] = W.get(n, 0) + tr * np.minimum(up, dn)
names = list(W); M = smooth(np.stack([W[n] for n in names], 1), 3); W = dict(zip(names, (M / np.maximum(M.sum(1, keepdims=True), 1e-9)).T))
zero = np.zeros(len(V)); get = lambda n: W.get(n, zero)
along = lambda a, b: np.clip((X - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
def halfway(par, kid, mid, near=True):         # a bend shared between what is above it, a helper at half, and what is below
    a = sum(get(p) for p in par); b = get(kid); tot = a + b; u = np.where(tot > 1e-6, b / np.maximum(tot, 1e-6), 0); near = near & (a > 0) & (b > 0)
    keep = np.where(near, np.maximum(0, 1 - 2 * u) * tot / np.maximum(a, 1e-6), 1)
    for p in par: W[p] = get(p) * keep
    W[kid] = np.where(near, tot * np.maximum(0, 2 * u - 1), b); W[mid] = get(mid) + np.where(near, tot * (1 - np.abs(2 * u - 1)), 0)
def spread(of, chain, tau):                    # a twist spread down a limb
    w = W.pop(of); tau = np.clip(tau, 0, 2); k = np.minimum(1, tau.astype(int)); u = tau - k
    for i, n in enumerate(chain): W[n] = get(n) + w * np.where(k == i, 1 - u, 0) + w * np.where(k + 1 == i, u, 0)
for _, sd, s in SIDES:
    a, l = 'arm' + sd, 'leg' + sd; near = lambda j, r: np.linalg.norm(X - P[j + sd], axis=1) < r
    halfway(['chest', a + '.clv'], a + '.sh', a + '.shm', near('sh', DIM['upper'] * 0.6))
    halfway([a + '.sh'], a + '.el', a + '.elm'); halfway([l + '.hip'], l + '.knee', l + '.knm')
    halfway(['hips', 'wsm'], l + '.hip', l + '.hpm', near('hip', DIM['thigh'] * 0.5))
    spread(a + '.el', [a + '.el', a + '.tw1', a + '.tw2'], along(P['el' + sd], P['wr' + sd]) * 2)
    spread(a + '.sh', [a + '.up1', a + '.up2', a + '.sh'], (along(P['sh' + sd], P['el' + sd]) - 0.1) / 0.6 * 2)

# ---------- 5. HIS SHORTS: cut from him and let out ----------
N = normals(X); calm = smooth(X, 9); Nc = normals(calm); limb = lambda p: sum(w for k, w in PART.items() if k[:len(p)] == p)
BELT, HEM = 1.235, 0.985

# his belly, carved finer than MakeHuman's points can hold: the line down the middle, the three across it, the two that bound them, and the ribs' teeth at his sides
ROWS, CARVE = (1.375, 1.46, 1.54), 0.006
def carve(p):                                  # how deep a groove runs through this point, 0..1
    x, y, z = abs(p[0]), p[1], p[2]
    if z < 0.02 or not 1.2 < y < 1.72: return 0.0
    dip = lambda d, w: np.exp(-(d / w) ** 2); side = np.interp(y, [1.22, 1.32, 1.42, 1.52, 1.62], [0.05, 0.072, 0.086, 0.094, 0.1])
    span = step(1.22, 1.3, y) * (1 - step(1.58, 1.64, y))
    g = dip(x, 0.009) * span * 0.9 + dip(x - side, 0.013) * span * 0.8
    for r in ROWS: g = max(g, dip(y - r - 0.12 * max(0, x - 0.03), 0.0085) * (1 - step(side - 0.012, side + 0.006, x)) * step(0.004, 0.02, x) * 0.85)
    for i in range(3):                         # (each tooth runs down and forward)
        g = max(g, dip((y - 1.475 - 0.052 * i) - 0.7 * (x - 0.13), 0.009) * step(0.112, 0.128, x) * (1 - step(0.16, 0.185, x)) * 0.6)
    return float(min(1, g))

# ---------- 6. from the stance he was shaped in to the rig's rest ----------
from mathutils import Matrix, Quaternion
ONE = Quaternion()
def split(q):                                  # (model/body.js split: the turn about the bone, and the swing that is the rest)
    tw = Quaternion((q.w, 0, q.y, 0)); tw = ONE.copy() if tw.magnitude < 1e-5 else tw.normalized()
    if tw.w < 0: tw = -tw
    return q @ tw.conjugated(), tw
mat = lambda R: Matrix([list(map(float, r)) for r in R]).to_quaternion()
STANCE = {}                                    # each joint and helper: how it stands in the stance against the rest, (turn, its place there, its place at rest)
for _, sd, s in SIDES:
    a, l = 'arm' + sd, 'leg' + sd; T0 = {k: mat(BACK_TO[k + sd].T) for k in ('sh', 'el', 'wr', 'hip', 'knee', 'ank')}
    hang = Quaternion((0, 0, 1), -0.12 * s); own = {k: q @ hang if k in ('sh', 'el', 'wr') else q for k, q in T0.items()}     # (the joints' own turns, as the rig holds them)
    put = lambda n, q, k: STANCE.__setitem__(n, (np.array(q.to_matrix()), P[k + sd], G[k + sd]))
    for k in ('sh', 'el', 'wr'): put(f'{a}.{k}', T0[k], k)
    for k in ('hip', 'knee', 'ank'): put(f'{l}.{k}', T0[k], k)
    for n in ('toe',): put(f'{l}.{n}', T0['ank'], 'ank')
    for f in range(1, 6):
        for k in range(1, 4): put(f'{a}.f{f}.{k}', T0['wr'], 'wr')
    sw, tw = split(own['sh']); hsw, htw = split(hang)
    put(a + '.up1', sw @ hsw.conjugated(), 'sh'); put(a + '.up2', (sw @ tw.slerp(ONE, 0.5)) @ (hsw @ htw.slerp(ONE, 0.5)).conjugated(), 'sh')
    put(a + '.shm', ONE.slerp(sw, 0.5) @ ONE.slerp(hsw, 0.5).conjugated(), 'sh')
    bend = own['sh'].conjugated() @ own['el']; put(a + '.elm', own['sh'] @ ONE.slerp(bend, 0.5) @ hang.conjugated(), 'el')
    roll = split(own['el'].conjugated() @ own['wr'])[1]
    for n, q in (('.tw1', 1 / 3), ('.tw2', 2 / 3)): put(a + n, own['el'] @ ONE.slerp(roll, q) @ hang.conjugated(), 'el')
    put(l + '.hpm', ONE.slerp(T0['hip'], 0.5), 'hip'); put(l + '.knm', T0['hip'] @ ONE.slerp(T0['hip'].conjugated() @ T0['knee'], 0.5), 'knee')
def to_rest(p, ws):                            # ws: [(joint, weight)]: the point from which the game's own skinning brings him back to p in the stance
    M, o = np.zeros((3, 3)), np.zeros(3)
    for n, w in ws:
        R, at_, r0 = STANCE.get(n, (np.eye(3), np.zeros(3), np.zeros(3))); M += w * R; o += w * (at_ - R @ r0)
    return np.linalg.solve(M, p - o), M
for (sd, f, k), p in list(FINGER.items()): FINGER[sd, f, k] = to_rest(p, [(f'arm{sd}.wr', 1)])[0]
for sd, p in list(TOE.items()): TOE[sd] = to_rest(p, [(f'leg{sd}.ank', 1)])[0]

bpy.ops.wm.read_factory_settings(use_empty=True); scene = bpy.context.scene
B = lambda p: Vector((p[0], -p[2], p[1]))      # rig (three) -> Blender
JOINTS = [('hips', G['hips'], None), ('torso', G['torso'], 'hips'), ('chest', G['chest'], 'torso'), ('head', G['head'], 'chest'),
          ('wsm', G['hips'], 'hips'), ('spm', G['torso'], 'hips'), ('chm', G['chest'], 'torso'), ('nkm', G['head'], 'chest')]
for _, sd, s in SIDES:
    a, l = 'arm' + sd, 'leg' + sd
    JOINTS += [(l + '.hip', G['hip' + sd], 'hips'), (l + '.knee', G['knee' + sd], l + '.hip'), (l + '.ank', G['ank' + sd], l + '.knee'), (l + '.toe', TOE[sd], l + '.ank'),
               (l + '.hpm', G['hip' + sd], 'hips'), (l + '.knm', G['knee' + sd], l + '.hip'), (a + '.clv', A3([0.035 * s, 1.835, 0]), 'chest'),
               (a + '.sh', G['sh' + sd], 'chest'), (a + '.el', G['el' + sd], a + '.sh'), (a + '.wr', G['wr' + sd], a + '.el'), (a + '.up1', G['sh' + sd], 'chest'), (a + '.up2', G['sh' + sd], 'chest'),
               (a + '.shm', G['sh' + sd], 'chest'), (a + '.elm', G['el' + sd], a + '.sh'), (a + '.tw1', G['el' + sd], a + '.el'), (a + '.tw2', G['el' + sd], a + '.el')]
    for f in range(1, 6):
        for k in range(1, 4): JOINTS.append((f'{a}.f{f}.{k}', FINGER[sd, f, k], a + '.wr' if k == 1 else f'{a}.f{f}.{k - 1}'))
arm = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', arm); scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
for n, p, up in JOINTS:
    e = arm.edit_bones.new(n); e.head = B(p); e.tail = B(p + [0, 0.05, 0])
    if up: e.parent = arm.edit_bones[up]
bpy.ops.object.mode_set(mode='OBJECT')
JW = [n for n, *_ in JOINTS]; assert not set(W) - set(JW), set(W) - set(JW)
MW = np.stack([get(n) for n in JW], 1); order = np.argsort(-MW, 1)[:, :4]
TOP = np.take_along_axis(MW, order, 1); TOP /= np.maximum(TOP.sum(1, keepdims=True), 1e-9)
def piece(name, pts, faces, cuts=(), hem=0.0, where=lambda c: True, fine=False):
    """cuts: (point, normal): what lies on the normal's side goes (where: only of these faces). fine: his belly is cut finer and carved. hem: how far the cut edge turns in"""
    use = np.unique(faces); to = {o: i for i, o in enumerate(use)}
    me = bpy.data.meshes.new(name); me.from_pydata([B(pts[i]) for i in use], [], [[to[i] for i in f] for f in faces]); me.update()
    ob = bpy.data.objects.new(name, me); scene.collection.objects.link(ob); vg = [ob.vertex_groups.new(name=n) for n in JW]
    for i, o in enumerate(use):
        for j, w in zip(order[o], TOP[o]):
            if w > 1e-4: vg[j].add([i], float(w), 'REPLACE')
    bm = bmesh.new(); bm.from_mesh(me); cl = bm.verts.layers.float_color.new('shade')
    for v, o in zip(bm.verts, use): v[cl] = (SHADE[o], 0.5, 0.5, 1)
    if fine:
        front = [f for f in bm.faces if all(v.co.y < -0.01 and 1.2 < v.co.z < 1.74 and abs(v.co.x) < 0.22 for v in f.verts)]
        bmesh.ops.subdivide_edges(bm, edges=list({e for f in front for e in f.edges}), cuts=2, use_grid_fill=True, smooth=0.6); bm.normal_update()
        for v, n in [(v, v.normal.copy()) for v in bm.verts]:
            g = carve((v.co.x, v.co.z, -v.co.y))
            if g > 0.01: v.co -= n * g * CARVE; v[cl] = (max(0.18, v[cl][0] - 0.2 * g), 0.5, 0.5, 1)
    for co, no in cuts:
        fs = [f for f in bm.faces if where(f.calc_center_median())]
        geom = list({v for f in fs for v in f.verts}) + list({e for f in fs for e in f.edges}) + fs
        bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-5, plane_co=B(co), plane_no=B(no), clear_outer=True)
    loops = [e for e in bm.edges if e.is_boundary]; print('  ', name, len(bm.verts), 'points,', len(loops), 'open edges')
    if hem:
        bm.normal_update(); edge = [e for e in bm.edges if e.is_boundary]; new = bmesh.ops.extrude_edge_only(bm, edges=edge)['geom']
        for v in [g for g in new if isinstance(g, bmesh.types.BMVert)]: v.co -= v.normal * hem
    bm.normal_update(); lit = [A3([v.normal.x, v.normal.z, -v.normal.y]) for v in bm.verts]   # (lit as he stands in the stance: at rest the armpits are folded)
    nl = bm.verts.layers.float_vector.new('_NRM'); dl = bm.verts.layers.deform.active or bm.verts.layers.deform.verify()
    for v, n in zip(bm.verts, lit):
        top = sorted(v[dl].items(), key=lambda e: -e[1])[:4]; tot = sum(w for _, w in top); v[dl].clear()
        for g, w in top: v[dl][g] = w / tot
        q, M = to_rest(A3([v.co.x, v.co.z, -v.co.y]), [(JW[g], w / tot) for g, w in top]); v.co = B(q); v[nl] = Vector(unit(np.linalg.solve(M, n)))
    bm.to_mesh(me); bm.free(); me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0
    ob.modifiers.new('rig', 'ARMATURE').object = rig; ob.parent = rig; return ob
shortsP = calm + Nc * (np.maximum(0, ((X - calm) * Nc).sum(1)) + 0.006 + 0.004 * step(1.1, 0.98, X[:, 1]))[:, None]
arms = limb('upper') + limb('fore') + limb('hand') + limb('clav'); y = X[:, 1]
shortsF = SKIN[(arms[SKIN].max(1) < 0.5) & (y[SKIN].min(1) > HEM - 0.08) & (y[SKIN].max(1) < BELT + 0.08)]
piece('new__shorts', shortsP, shortsF, [(A3([0, BELT, 0]), A3([0, 1, 0])), (A3([0, HEM, 0]), A3([0, -1, 0]))], 0.012)
under = (arms < 0.5) & (y > HEM + 0.05) & (y < BELT - 0.05) | (y > G['head'][1] + 0.12)     # (the skin under them; and his head is the hero's own, or a helmet: only the neck is made here)
piece('new__skin', X, SKIN[~under[SKIN].all(1)], [(A3([0, G['head'][1] - 0.055, 0]), A3([0, 1, 0.25]))], where=lambda c: c.z > 1.9, fine=True)
print('BODY', len(USED), 'verts; joints', len(JW)); w = PART['trunk'] + limb('thigh') > 0.5
for y0 in (1.05, 1.15, 1.25, 1.35, 1.5, 1.65, 1.75): m = np.isin(np.arange(len(V)), USED) & (np.abs(X[:, 1] - y0) < 0.012); print(f'  at {y0}: trunk {2 * np.abs(X[m & w][:, 0]).max() / HEIGHT:.3f} of his height, with the arms {2 * np.abs(X[m][:, 0]).max() / HEIGHT:.3f}')
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_normals=False, export_texcoords=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='NONE', export_skins=True, export_animations=False, export_yup=True, export_attributes=True)
print('->', OUT, os.path.getsize(OUT))
