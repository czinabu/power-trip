"""What wardrobe.mjs took out of the game, in the lab's own terms: metres, z up, facing -y, .L his own left, the game's mirroring already applied.
And him, stood as the game's hero stands with every joint at rest, so that the clothes can be laid from the one onto the other."""
import base64, json, os, sys
import numpy as np
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'motion')]
from play import *
from sizes import her
arr = lambda q: np.frombuffer(base64.b64decode(q['b']), q['t'])
turnv = lambda v: np.stack([-v[..., 0], -v[..., 2], v[..., 1]], -1)       # the rig's frame, mirrored as it is drawn -> his
class Closet:
    def __init__(s, file, k):
        """k: metres to one unit of the rig (its 1.18 times play.py's K)"""
        s.d = d = json.load(open(file)); s.k = k; v3 = lambda q: turnv(arr(q).reshape(-1, 3).astype(float)); s.j = {n: turnv(np.array(v[:3])) * k for n, v in d['joints'].items()}; s.names = [n.replace('.', '') for n in d['body']['joints']]; s.rest = turnv(np.array(d['body']['rest'])) * k
        flip = lambda q: arr(q).reshape(-1, 3)[:, [0, 2, 1]].astype(int); b = d['body']; s.B, s.BT = v3(b['pos']) * k, flip(b['idx']); s.BW = s.dense(arr(b['si']), arr(b['sw']), s.names, s.names)
        s.parts = []
        for q in d['parts']:
            e = dict(name=q['piece'], mat=q['mat'], over=q['over'], basic=q['basic'], hull=q['hull'], on=q['on'], own=q['own'], shadow=q['shadow'], drawn=q['drawn'], see=q['transparent'], opacity=q['opacity'], hex=q['hex']); w = q.get('whole'); src = w or q
            e['P'], e['T'] = v3(src['pos']) * k, flip(src['idx']); e['N'] = v3(src['nrm']) if 'nrm' in src else None
            for c, m in (('color', 3), ('inkWide', 1), ('inkBias', 1)): e[c] = arr(src[c]).reshape(-1, m) if c in src else None
            if 'si' in q:
                J = [n.lstrip('<').replace('.', '') for n in q['joints']]; W = s.dense(arr(q['si']), arr(q['sw']), J, s.names)
                if w:      # the crease pass split every corner: each whole point takes its weights from the corner that came of it
                    i = arr(w['idx']).astype(int); o = np.zeros((len(e['P']), W.shape[1])); o[i] = W; W = o
                e['W'] = W
            else: e['W'] = None
            s.parts.append(e)
        s.cloth = d['cloth']
    @staticmethod
    def dense(si, sw, J, names):
        si, sw = si.reshape(-1, 4).astype(int), sw.reshape(-1, 4).astype(float); at = np.array([names.index(n) for n in J]); W = np.zeros((len(si), len(names)))
        for k in range(4): np.add.at(W, (np.arange(len(si)), at[si[:, k]]), sw[:, k])
        return W / np.maximum(W.sum(1, keepdims=True), 1e-9)
def full(body):
    """him with all his skin, what the shorts cover too: rig, points, triangles, weights"""
    r = Rig(body); z = np.load(body, allow_pickle=True); P, W = z['skin'].astype(float), four(r.W[z['skinOne']]); return r, lifted(r)[0](P, W) if LIFT else P, z['skinT'].astype(int), W
LIFT = her(0, 14.)                 # degrees
def lifted(r, out=LIFT):
    """Her arms held further out, as a tailor has one stand: they hang nearer her than his, and sleeves cut on them grew together with the shirt down to her waist. The rig is changed in place: this is her modelling pose now.
    What comes back takes points and ways, with their shares, there; lowered again, her skin lies as it did."""
    L = {n: np.array([[1., 0, 0, 0]]) for n in r.main}
    for S, m in (('.L', 1), ('.R', -1)):
        a, at = qaxis(np.array([0, 1., 0]), -np.radians(out) * m), r.head['upperarm' + S].copy(); L['upperarm' + S] = qinv(a)[None]; r.own['hinge']['elbow' + S] = qrot(a, np.array(r.own['hinge']['elbow' + S])).tolist()
        for n in r.main:
            if n.endswith(S) and n[:-2].rstrip('123') in ('upperarm', 'forearm', 'hand', *FINGERS): r.head[n], r.tail[n] = (at + qrot(a, np.asarray(q) - at) for q in (r.head[n], r.tail[n]))
    r.helpers(L); R, X = r.worlds(L, r.head['hips'][None]); J = np.stack([R[n][0] for n in r.names]), np.stack([X[n][0] for n in r.names]), np.stack([r.at(n) for n in r.names]); place = lambda P, W: skin_to(P, W, *J, back=True)
    r.P = place(r.P, r.W); return place, lambda N, W: unit(np.linalg.solve(np.einsum('nj,jab->nab', W, qmat(J[0])), N[..., None])[..., 0])
def rest_pose(r, tilt=.12):
    """Every joint's turn and place when he stands as the hero does at rest: limbs hanging, the arms leaning in by the rig's own .12"""
    T = hanging(r); one = np.array([[1., 0, 0, 0]]); R = {n: one for n in ('hips', 'spine', 'chest', 'neck', 'head')}
    for S, m in (('.L', 1), ('.R', -1)):
        R['clavicle' + S] = one; a = qaxis(np.array([[0, 1., 0]]), np.array([tilt * m]))
        for b in ('upperarm', 'forearm', 'hand'): R[b + S] = qmul(a, T[b + S][None])
        for b in ('thigh', 'shin', 'foot'): R[b + S] = T[b + S][None]
        R['toes' + S] = R['foot' + S]
        for g in FINGERS:
            for i in (1, 2, 3): R[f'{g}{i}{S}'] = R['hand' + S]
    return R
def stand(r, R, root):
    L = r.local(R); r.helpers(L); W, X = r.worlds(L, np.asarray(root)[None] if np.ndim(root) == 1 else root); return np.stack([W[n][0] for n in r.names]), np.stack([X[n][0] for n in r.names]), np.stack([r.at(n) for n in r.names])
def skin_to(P, W, Q, T, H, back=False):
    """points carried by the joints (Q turns, T places, H where they are in the modelling pose); back: from the posed place home again"""
    A = qmat(Q); M = np.einsum('nj,jab->nab', W, A); t = np.einsum('nj,ja->na', W, T - np.einsum('jab,jb->ja', A, H)); return np.linalg.solve(M, (P - t)[..., None])[..., 0] if back else np.einsum('nab,nb->na', M, P) + t
