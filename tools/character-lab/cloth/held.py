"""THE SHIRT UNDER ARMOUR: what lies beneath a plate or a strap (dress/armour.py) is held there and goes with it, easing over a few centimetres into cloth that hangs freely; what is well beneath a plate isn't drawn.
Where it is held is found as he stands at rest: how the shirt hangs there by itself, pressed in just enough to be beneath the plate, but never into him.
    h = Held(Kit(folder), body-light.npz, fit.npz); h.under(pieces) -> dict(at: the arrays of the clothes that are new, seen: which drawn points may still be seen)"""
import os, sys; H_ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H_, '..', d) for d in ('dress', 'motion', 'cloth')]
import numpy as np
from scipy.spatial import cKDTree
from closet import full, skin_to
from sizes import Hz, her
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12); smooth = lambda x: x * x * (3 - 2 * x)
EASE = (.004, .040)               # how far past an edge the shirt is still held whole, and how far off it hangs as ever (m)
ROOM = dict(plate=.0035, strap=.0012); OFF = .0025          # at least so far beneath; and at least so far from his skin
WELL = dict(plate=.010, limb=.040), 1.6                # how far in from an edge the shirt is left out of the drawing: that (a sleeve slips about beneath the plates on it), and so many times as far as it lies beneath the plate, or one could look in at it
ARM = dict(plate=(.15, .35), strap=(.35, .45), limb=(9., 1.))          # whose cloth it is: from what share of his arms' joints on a point of the shirt is his sleeve's, which nothing on his trunk holds
CLOSE = .004                      # how far the sleeve under a shoulder's plates may move about on his skin
OUT = .030                        # so far out through a plate or a strap cloth may hang and still be pressed in beneath it
LOOSE = .09                       # how far cloth that is free elsewhere may be from its place where the hold begins
def normals(P, T): n = np.zeros_like(P); c = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); [np.add.at(n, T[:, k], c) for k in range(3)]; return unit(n)
def spread(P, T, step=.005):
    """places all over these triangles, no further apart than that: which triangle each is on, and where"""
    a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; n = np.maximum(np.ceil(np.max([np.linalg.norm(q - p, axis=1) for p, q in ((a, b), (b, c), (c, a))], 0) / step).astype(int), 1).clip(1, 12); of, at = [], []
    for k in np.unique(n): i = np.flatnonzero(n == k); g = np.array([(x, y) for x in range(k) for y in range(k - x)], float); u = (g + 1 / 3) / k; w = np.c_[1 - u.sum(1), u]; of.append(np.repeat(i, len(w))); at.append(np.einsum('sk,tkc->tsc', w, P[T[i]]).reshape(-1, 3))
    return np.concatenate(of), np.concatenate(at)
class Held:
    out, faces, ease = OUT, -.2, EASE          # (cloth beneath a piece faces it, more or less)
    even = 0                                   # (a strap's rounded edges face aside, and would gather cloth from there: which way it presses is taken over so many places round each)
    low = None                                 # (between these heights a strap lets go of it, going down: what is at her belt already hangs over that)
    bag = None                                 # (how much of each point is a lowered hood's, which hangs down over a strap: that doesn't hold it)
    def __init__(s, K, body, fitf, still=(40, 90)):
        """K is run here until the shirt hangs still on him as he stands at rest"""
        from outfit import slerp1
        r, S, ST, SW = full(body); z = np.load(fitf, allow_pickle=True); a = s.a = K.a; s.K, s.n = K, K.J['nums']['C']['n']; s.names = r.names; ix = [r.names.index(n) for n in K.joints]; s.to = ix; s.Q, s.X, s.B = (np.asarray(z[k], float)[ix] for k in 'QXH')
        W0, X0, _ = K.moves['idle']; K.begin()
        for i in range(sum(still)): t = smooth(min((i + 1) / still[0], 1.)); K.frame(slerp1(W0[0].astype(float), s.Q, t), X0[0] * (1 - t) + s.X * t)
        K.lib.shape(*K.refs); K.lib.give(*K.refs); s.x = a['Cx'].reshape(-1, 3)[:s.n].astype(float).copy(); s.T = a['Ct'].reshape(-1, 3); s.N = normals(s.x, s.T); L = K.J['nums']['L']; s.P = np.zeros((L['nd'] + L['nw'], 3)); s.P[a['Lvs']] = a['Lvp'].reshape(-1, 3); near = s.at = cKDTree(s.x).query(s.P)[1]; s.PN = s.N[near]; s.nd = L['nd']
        j, w = a['Lhj'].reshape(-1, 4), a['Lhw'].reshape(-1, 4); s.W = np.zeros((s.n, len(K.joints))); [np.add.at(s.W, (np.arange(s.n), j[:, k]), w[:, k]) for k in range(4)]; s.arm = s.W[:, [n.split('.')[0] in ('upperarm', 'forearm', 'hand') for n in K.joints]].sum(1); s.Parm = s.arm[near]; s.leash = a['Cleash'].copy(); s.home = a['Lhp'].reshape(-1, 3).astype(float).copy(); s.there = s.go(s.home, s.W); s.skin = skin_to(S, SW, z['Q'], z['X'], z['H']); s.skinN = normals(s.skin, ST); s.tree = cKDTree(s.skin)
    def go(s, P, W, back=False): return skin_to(P, W, s.Q, s.X, s.B, back=back)
    def clear(s, P):
        """how far these are out from his skin, and which way is out"""
        d, i = s.tree.query(P, 6); n = unit(s.skinN[i].mean(1)); return ((P - s.skin[i].mean(1)) * n).sum(1), n
    def outward(s, at, P, N): return N[cKDTree(P).query(at)[1]]
    def far(s, at, strap): return np.full(len(at), s.out)          # how far out from each of these places of a piece cloth is still pressed in
    def about(s, k):
        """and as much, nearly, at the points next to those"""
        for _ in range(2): m = np.maximum(k[s.T].max(1) - .001, 0); [np.maximum.at(k, s.T[:, c], m) for c in range(3)]
        return k
    def beneath(s, P, N, X, T, W, strap):
        """for each point, seen from the piece's inner side (X, T: where it is at rest): how far past its edge it is (0: beneath it), how far in from that edge, how deep beneath, which way is in, and whose joints that place has"""
        n = unit(np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]])); of, at = spread(X, T); m = n[of] * (-1 if strap else 1); inner = (m * s.outward(at, P, N)).sum(1) < -.35          # (a strap has no underside of its own: its face, from below)
        if not inner.any(): return np.full(len(P), 9.), np.zeros(len(P)), np.zeros(len(P)), np.zeros((len(P), 3)), np.zeros((len(P), W.shape[1]))
        c, m, of = at[inner], m[inner], of[inner]; m = unit(m[cKDTree(c).query(c, s.even)[1]].sum(1)) if strap and s.even else m; o = s.far(c, strap); d, i = cKDTree(c).query(P, 24, distance_upper_bound=max(.09, o.max() + .02)); ok = np.isfinite(d); i = np.where(ok, i, 0); q = P[:, None] - c[i]; h = (q * m[i]).sum(2); side = np.linalg.norm(q - h[..., None] * m[i], axis=2); good = ok & (h > -o[i]) & (h < .055) & ((m[i] * N[:, None]).sum(2) < s.faces); side = np.where(good, side, 9.); k = side.argmin(1); r = np.arange(len(P)); j = i[r, k]
        cell = np.zeros(len(T), bool); cell[of] = True; e = np.sort(np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]], 1); t = np.tile(np.arange(len(T)), 3); u, b = np.unique(e, axis=0, return_inverse=True); b = b.ravel(); a, z = np.zeros(len(u)), np.zeros(len(u)); np.add.at(a, b, cell[t]); np.add.at(z, b, 1); rim = u[(a > 0) & (a < np.maximum(z, 2))]          # (where the inner side ends)
        g = cKDTree(np.r_[(X[rim[:, 0]] + X[rim[:, 1]]) / 2, X[rim[:, 0]]]).query(P)[0] if len(rim) else np.zeros(len(P)); return np.maximum(side[r, k] - .0045, 0), g, h[r, k], m[j], W[T[of[j]]].mean(1)
    def under(s, trunk, straps=(), limbs=()):
        """trunk: plates that go with his chest or his belly, straps: leather on his trunk; the shirt beneath those goes with them. limbs: plates over his shoulders and arms: the sleeve beneath those lies close on his skin and goes with that"""
        n = s.n; k, near, W, tot, push = np.zeros(n), np.zeros(n), np.zeros_like(s.W), np.zeros(n), np.zeros((n, 3)); seen = np.ones(len(s.P), bool); out = s.clear(s.x)[0]; skirt = s.home[:, 2] < Hz(1.04)
        for p, kind in [(p, 'plate') for p in trunk] + [(p, 'strap') for p in straps] + [(p, 'limb') for p in limbs]:
            strap = kind == 'strap'; Wp = p['W'][:, s.to]; X = s.go(p['P'], Wp); room = ROOM['strap' if strap else 'plate']; far, g, deep, way, w = s.beneath(s.x, s.N, X, p['T'], Wp, strap); q = 1 - smooth(np.clip((far - s.ease[0]) / (s.ease[1] - s.ease[0]), 0, 1)); a, b = ARM[kind]; q[(far > 8) | skirt] = 0; q = q if s.low is None else q * smooth(np.clip((s.x[:, 2] - s.low[0]) / (s.low[1] - s.low[0]), 0, 1)); q = q * (1 - smooth(np.clip((s.arm - a) / b, 0, 1))); q = q if s.bag is None or not strap else q * (1 - smooth(np.clip(s.bag / .5, 0, 1)))
            need = np.maximum(room - deep, 0)
            if not strap: at, g, down, _, _ = s.beneath(s.P, s.PN, X, p['T'], Wp, strap); seen &= ~((at <= .001) & (g > WELL[0][kind] + WELL[1] * np.maximum(down, room)) & (s.Parm < a + b / 2))
            if kind == 'plate': m = (at <= .001) & (np.arange(len(at)) >= s.nd); sewn = np.zeros(n); np.maximum.at(sewn, s.at[m], np.maximum(room - down[m], 0)); need = np.maximum(need, s.about(sewn))          # (a collar lies on the shirt, and has to be beneath as well)
            need = need * q; m = need > np.linalg.norm(push, axis=1); push[m] = (way * need[:, None])[m]
            if kind == 'limb': near = np.maximum(near, q)
            else: c = q ** 3 + 1e-9 * (q > 0); W += w * c[:, None]; tot += c; k = np.maximum(k, q)
        m = tot > 0; W[m] /= tot[m][:, None]; W = s.W * (1 - k)[:, None] + W * k[:, None]; j = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, j, 1); w /= w.sum(1, keepdims=True); W4 = np.zeros_like(W); np.put_along_axis(W4, j, w, 1); on = np.maximum(k, near)
        x = s.x + push; d, o = s.clear(x); fix = np.maximum(np.minimum(OFF, out) - d, 0) * (on > 0); x = x + o * fix[:, None]; s.k, s.near, s.push, s.fix = k, near, push, fix          # (never pressed into him)
        to = s.there + (x - s.there) * smooth(np.clip(on / .6, 0, 1))[:, None]; m = on > 0; H = s.home.copy(); H[m] = s.go(to[m], W4[m], True); free = np.where(s.leash < 0, LOOSE, s.leash); leash = np.minimum(free * (1 - k) ** 1.3, CLOSE + np.maximum(free - CLOSE, 0) * (1 - near) ** 1.3); leash = np.where(k > .995, 0, np.where(m, np.minimum(leash, free), s.leash))
        return dict(at=dict(Cleash=leash, Lhp=H.ravel(), Lhj=j.ravel(), Lhw=w.ravel()), seen=seen)
    def put(s, at):
        """into the clothes, to run them here"""
        for n, v in at.items(): s.a[n][:] = np.ravel(v)
class Robed(Held):
    """the same for a robe or a hood with something strapped on over it. two: that and what he wears beneath it, as they hang still at rest (worn.py Two, shaped); under: what it lies on there, points and which way they face; bare: the same for his body alone"""
    out, faces, ease = .060, .9, (.020, .070)          # (a robe hangs in folds, whose sides face anywhere: all of them are pressed flat, a little further than the edge: its net is a wide one)
    even, back = her(0, 60), her(0, .100)                   # (down her back a robe hangs far off her: a strap there draws in what is so much further out (m), or it sinks into the cloth)
    def far(s, at, strap): return s.out + s.back * strap * smooth(np.clip((at[:, 1] - .03) / .03, 0, 1))
    def outward(s, at, P, N): return s.bare[1][s.bare[0].query(at)[1]]          # (so which way is out is told by his body)
    def __init__(s, two, body, fitf, under, bare):
        from robe import tris
        R, q, z = two.R, two.q, np.load(fitf, allow_pickle=True); s.names = body.r.names; s.to = list(range(len(s.names))); s.Q, s.X, s.B = (np.asarray(z[k], float) for k in 'QXH'); s.n = R.n; s.x = np.asarray(R.c['x'], float).reshape(-1, 3).copy(); s.T = tris(q['Q']); s.N = normals(s.x, s.T)
        s.P = np.zeros((R.nums['L']['nd'], 3)); s.P[R.l['vs']] = np.asarray(R.l['vp'], float).reshape(-1, 3); s.at = cKDTree(s.x).query(s.P)[1]; s.PN = s.N[s.at]; s.nd = len(s.P); s.W = np.asarray(R.sim.W, float); s.arm = np.asarray(q['arm'], float); s.Parm = np.asarray(R.M @ q['arm']); s.arm = np.where(s.x[:, 0] > 0, .4, 1) * s.arm;          # (over his left shoulder, where the strap begins, the robe is half his arm's already)
        s.leash = np.asarray(R.c['leash'], float).ravel().copy()
        s.home = np.asarray(R.l['hp'], float).reshape(-1, 3).copy(); s.there = s.go(s.home, s.W); s.skin, s.skinN = under; s.tree = cKDTree(s.skin); s.bare = cKDTree(bare[0]), bare[1]; s.drawn = {n: R.l[n].ravel().copy() for n in ('pl', 'pd')}
    def under(s, *a):
        q = super().under(*a); flat = 1 - np.maximum(s.k, s.near); q['at'].update({'L' + n: np.asarray(v) * flat for n, v in s.drawn.items()}); return q          # (nor do the folds it is drawn in stand out there)
class Over:
    """a robe or a hood (robe.py piece) over armour: how much further out from him the plates beneath make it lie, and where it is at home then. Both found as he stands at rest"""
    def __init__(s, body, q, fitf):
        z = np.load(fitf, allow_pickle=True); s.B = z['Q'], z['X'], z['H']; s.body, s.q = body, q; s.P = skin_to(body.P, body.W, *s.B); s.N = normals(s.P, body.T); e = np.r_[body.T[:, :2], body.T[:, 1:], body.T[:, [2, 0]]]; e = np.unique(np.sort(e, 1), axis=0); s.e = np.r_[e, e[:, ::-1]]; s.many = np.bincount(s.e[:, 0], minlength=len(s.P)); s.home = skin_to(q['home'], q['W'], *s.B); s.tree = cKDTree(s.P)
    def proud(s, pieces, rounds=6, most=.07):
        """how far the plates stand out from each point of his outside, easing off round their edges: those on his trunk from his trunk, those on his arms from his arms"""
        k = np.zeros(len(s.P)); G = s.body.G; arm = G[:, 1:3].max(1); limb = [n.split('.')[0] in ('upperarm', 'forearm', 'hand') for n in s.body.r.names]
        for on, mine in ((False, (arm < .5) & (G[:, 5] < .5)), (True, arm > .35)):
            C = [spread(skin_to(p['P'], p['W'], *s.B), p['T'], .007)[1] for p in pieces if (p['W'][:, limb].sum(1).mean() > .5) == on]
            if not C: continue
            C = np.concatenate(C); v = np.flatnonzero(mine)
            for v, near in zip(v, cKDTree(C).query_ball_point(s.P[v], .10)):
                if near: d = C[near] - s.P[v]; h = d @ s.N[v]; side = np.linalg.norm(d - h[:, None] * s.N[v], axis=1); m = (h > 0) & (h < most) & (side < .014 + .10 * h); k[v] = max(k[v], h[m].max()) if m.any() else k[v]
        raw = k.copy()
        for _ in range(rounds): mean = np.bincount(s.e[:, 0], k[s.e[:, 1]], minlength=len(k)) / np.maximum(s.many, 1); k = np.maximum(raw, .5 * k + .5 * mean)
        return k
    def lay(s, pieces, far=(.035, .11)):
        """dict(Cqr: how thick what he wears is at each point the robe feels, Lhp: the robe's places, further out by as much), and which of those moved"""
        k = s.proud(pieces); d, i = s.tree.query(s.home, 6); w = 1 / (d + .004); w /= w.sum(1, keepdims=True); more = (w * k[i]).sum(1); more = more * (1 - smooth(np.clip((d[:, 0] - more - far[0]) / (far[1] - far[0]), 0, 1))); n = unit((w[..., None] * s.N[i]).sum(1)); m = more > .0005; H = s.q['home'].copy(); H[m] = skin_to(s.home[m] + n[m] * more[m][:, None], s.q['W'][m], *s.B, back=True); return dict(Cqr=k[s.body.at], Lhp=H.ravel()), m, k
