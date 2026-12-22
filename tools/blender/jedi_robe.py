# (part of jedi.py) THE OUTER ROBE AND THE HOOD: heavy wool, a size out from everything under it. The robe's skirts are
# real cloth in the game (jedi.js outerRobe); its body, bell sleeves, cowl and hood are these.
gap = lambda y: 0.118 + max(0, 1.9 - y) * 0.1      # the front stands open in a long V that widens to the hem
WRIST = 0.93
def robe_keep(i, p):
    r = BR[i]
    if r.startswith('upper'): return True
    if r.startswith('fore') or r.startswith('hand'): return K.ARM[r[-1]].coords(p)[0] < WRIST + 0.03
    return r in TRUNKB and 1.1 < p.y < 1.975 and not (p.z > 0 and abs(p.x) < gap(p.y) - 0.012)
def robe_ease(p, arm):
    s, d, a = on_arm(p); u = smooth(0.3, 0.8, arm); out = 0.5 + 0.5 * math.cos(a - 2.3)      # (the bell hangs down and back, not into his side)
    return lerp(0.042 + 0.01 * smooth(1.5, 1.2, p.y), 0.04 + smooth(UL - 0.08, UL + FL, d) * (0.03 + 0.06 * out), u)
def robe_snap(p, raw):
    s = 'R' if raw.x > 0 else 'L'; t, a, r = K.ARM[s].coords(raw)
    if raw.y < 1.42 and r < 0.1 and t > 0.6: A = K.ARM[s]; q = p - A.a; return p + A.ax * (WRIST * A.L - q.dot(A.ax))
    if raw.y > 1.94: return Vector((p.x, max(p.y, 1.975), p.z))
    if raw.z > 0.02 and abs(raw.x) < gap(raw.y) + 0.05: u = clamp((abs(raw.x) - gap(raw.y) + 0.012) / 0.062); return Vector((math.copysign(lerp(gap(p.y), max(abs(p.x), gap(p.y) + 0.03), u), p.x), p.y, p.z))
    return Vector((p.x, 1.1, p.z)) if raw.y < 1.2 else p
def robe_fold(p, n, arm):
    s, d, a = on_arm(p); x = 1 if s == 'R' else -1; u = smooth(0.35, 0.9, arm); h = 0.0
    if u:
        h += u * 0.02 * ridge((d - UL) * 58 + 0.9 * math.sin(a) + 0.3) * bump(d, UL, 0.09) * (0.35 + 0.65 * (0.5 + 0.5 * math.cos(a)))
        h += u * 0.017 * ridge(a * 2 - d * 9 * x + 0.8, 2.2) * smooth(0.1, 0.24, d)      # long folds spiralling down to the cuff
    if u < 1:
        h += (1 - u) * 0.016 * ridge(p.x * 58 + 9 * (1.95 - p.y) * (1 if p.x > 0 else -1) + (1.1 if p.z > 0 else 0), 2.0) * smooth(1.92, 1.7, p.y)      # hanging from the shoulders
        h += (1 - u) * 0.012 * ridge((p.y - 1.62) * 40 + abs(p.x) * 30) * smooth(0.12, 0.2, abs(p.x)) * bump(p.y, 1.62, 0.13)
    return h
ROBE, W_ = grown(robe_keep, ease=robe_ease, fold=robe_fold, src=relaxed(BP, BF, 22, 0.6), snap=robe_snap)
# let out wherever something under it stands prouder, then eased, so nothing he wears comes through the wool
_all = Skin(*[q['M'] for q in PIECES if q['name'].split('__')[-1] in ('torso-tunic', 'torso-tunic+plain+armour', 'arms-sleeves') or '__pec' in q['name'] or '__ribsin' in q['name']])
_n = normals(ROBE.v, ROBE.f); _nb2 = [set() for _ in ROBE.v]
for f in ROBE.f:
    for i in range(len(f)): a, b = f[i], f[(i + 1) % len(f)]; _nb2[a].add(b); _nb2[b].add(a)
_out = []
for p, q in zip(ROBE.v, _n):
    hit = _all.bvh.ray_cast(p + q * 0.09, -q, 0.16)[0]; _out.append(max(0.0, 0.02 - (p - hit).dot(q)) if hit else 0.0)
for _ in range(6): _out = [max(o, sum(_out[j] for j in nb) / max(1, len(nb)) * 0.985) for o, nb in zip(_out, _nb2)]
for _ in range(4): _out = [(o + sum(_out[j] for j in nb) / max(1, len(nb))) / 2 for o, nb in zip(_out, _nb2)]
ROBE.v = [p + q * min(o, 0.075) for p, q, o in zip(ROBE.v, _n, _out)]
_ec = {}
for f in ROBE.f:
    for i in range(len(f)): k = tuple(sorted((f[i], f[(i + 1) % len(f)]))); _ec[k] = _ec.get(k, 0) + 1
_rim = {}
for (a, b), c in _ec.items():
    if c == 1: _rim.setdefault(a, []).append(b); _rim.setdefault(b, []).append(a)
for _ in range(3): ROBE.v = [p if i in _rim else p.lerp(sum((ROBE.v[j] for j in _nb2[i]), Vector()) / len(_nb2[i]), 0.35) for i, p in enumerate(ROBE.v)]
_was = {i: ROBE.v[i].copy() for i in _rim}; _at = dict(_was)      # its edges run clean again: the front opening is drawn straight, and the cloth beside it follows
for k in range(160):
    q = {i: _at[i].lerp((_at[r[0]] + _at[r[1]]) / 2, 0.5) for i, r in _rim.items() if len(r) == 2 and (k < 14 or (_was[i].z > 0.04 and 1.2 < _was[i].y < 1.86 and abs(_was[i].x) < 0.24))}
    _at.update(q)
_d = {i: _at[i] - _was[i] for i in _rim}; _mv = [_d.get(i, Vector()) for i in range(len(ROBE.v))]
for _ in range(12): _mv = [_d[i] if i in _d else sum((_mv[j] for j in _nb2[i]), Vector()) / max(1, len(_nb2[i])) * 0.95 for i in range(len(_mv))]
ROBE.v = [p + m for p, m in zip(ROBE.v, _mv)]
# the front panels below the breast, where the hollow under the chest crumples them: drawn smooth, then let out forwards
_trunk = [sum(x for n, x in w.items() if n.startswith('arm')) < 0.5 for w in W_]
_soft = [smooth(1.4, 1.5, p.y) * smooth(1.76, 1.68, p.y) * smooth(0.03, 0.09, p.z) if t else 0 for p, t in zip(ROBE.v, _trunk)]
for _ in range(60): ROBE.v = [p.lerp(sum((ROBE.v[j] for j in (_rim[i] if i in _rim else _nb2[i])), Vector()) / len(_rim[i] if i in _rim else _nb2[i]), 0.5 * k) if k > 0 else p for i, (p, k) in enumerate(zip(ROBE.v, _soft))]
_out = []
for p, k in zip(ROBE.v, _soft):
    d = Vector((p.x * 2, 0, 1)).normalized(); hit = _all.bvh.ray_cast(p + d * 0.12, -d, 0.2)[0] if k > 0 else None; _out.append(max(0.0, 0.016 - (p - hit).dot(d)) * min(1, k * 2) if hit else 0.0)
for _ in range(5): _out = [max(o, sum(_out[j] for j in nb) / max(1, len(nb)) * 0.98) for o, nb in zip(_out, _nb2)]
for _ in range(6): _out = [(o + sum(_out[j] for j in nb) / max(1, len(nb))) / 2 for o, nb in zip(_out, _nb2)]
ROBE.v = [p + Vector((p.x * 2, 0, 1)).normalized() * min(o, 0.07) for p, o in zip(ROBE.v, _out)]
RSK = Skin(ROBE); R2, W2 = thicken(ROBE, W_, 0.012, 0.45); file('jedi__robe__robe__robe-outer', R2, W2, occlude=False, ao=0.8)
# ---- the cowl: cloth slumped over the shoulders, laid out by rays from a point inside the chest
CO = Vector((0, 1.80, -0.02))
def cowl(on, hem, lift, open_, folds, rows=11, n=48, top=58, tone=1.0):
    """hem(az): how far down it comes (degrees of elevation from CO); lift(az, t); open_: half the gap at the throat"""
    M = Mesh(); R = []
    for k in range(rows + 1):
        t = k / rows; ring = []
        for i in range(n + 1):
            az = lerp(open_, 360 - open_, i / n); a = math.radians(az); el = math.radians(lerp(top, hem(az), t)); d = Vector((math.sin(a) * math.cos(el), math.sin(el), math.cos(a) * math.cos(el)))
            hit, nn, _, _ = on.bvh.ray_cast(CO + d * 0.6, -d); ring.append(min((hit - CO).length, 0.12 / max(0.2, math.cos(el))) if hit and el > 0.75 else (hit - CO).length if hit else 0.12 / max(0.3, math.cos(el)))
        ok = [r for r in ring if r]; ring = [r or (sum(ok) / len(ok) if ok else 0.2) for r in ring]
        for _ in range(3): ring = [ring[i] if i in (0, n) else (ring[i - 1] + 2 * ring[i] + ring[i + 1]) / 4 for i in range(n + 1)]
        R.append(ring)
    for _ in range(3): R = [[(R[max(0, k - 1)][i] + 2 * R[k][i] + R[min(rows, k + 1)][i]) / 4 for i in range(n + 1)] for k in range(rows + 1)]
    ids_ = []
    for k in range(rows + 1):
        t = k / rows; row = []
        for i in range(n + 1):
            az = lerp(open_, 360 - open_, i / n); a = math.radians(az); el = math.radians(lerp(top, hem(az), t)); d = Vector((math.sin(a) * math.cos(el), math.sin(el), math.cos(a) * math.cos(el))); f = folds(az, t)
            row.append(M.vert(CO + d * (R[k][i] + lift(az, t) + f), tone * clamp(0.86 + f * 18, 0.7, 1.25)))
        ids_.append(row)
    for a, b in zip(ids_, ids_[1:]): M.bridge(a, b, closed=False)
    f = M.f[len(M.f) // 2]; c = (M.v[f[1]] - M.v[f[0]]).cross(M.v[f[2]] - M.v[f[0]])
    if c.dot(M.v[f[0]] - CO) < 0: M.f = [tuple(reversed(q)) for q in M.f]
    return M
def cowlw(p):
    """on the chest, the shoulders under it giving it only part of their swing"""
    w = weights_at(p); arm = {n: x * 0.45 for n, x in w.items() if n.startswith('arm')}; r = sum(arm.values()); out = {n: x for n, x in arm.items()}; out['chest'] = out.get('chest', 0) + (1 - r); return out
behind = lambda az: 0.5 - 0.5 * math.cos(math.radians(az))      # 0 at the throat, 1 behind
droop = lambda az, t: 0.013 * ridge(t * 15 - 3.2 * (1 - abs(math.sin(math.radians(az)))) + 0.7 * math.sin(math.radians(az * 3)), 1.7) * smooth(0, 0.15, t) * (1 - smooth(0.85, 1, t))
HEM = lambda az: lerp(8, 20, abs(math.sin(math.radians(az)))) - 24 * smooth(0.72, 1, behind(az))
shirt = Skin(TRUNK_, *[q['M'] for q in PIECES if '__tab' in q['name'] or '__band' in q['name'] or '__blade' in q['name'] or '__pec' in q['name']], Mesh() if False else TUNIC)
for on_, when, lf in ((shirt, '!robe-outer', 0.02), (RSK, 'robe-outer', 0.018)):
    C = cowl(on_, HEM, lambda az, t, lf=lf: lf + 0.02 * smooth(0.35, 0, t), 21, droop); W = [top4(cowlw(p)) for p in C.v]; C2, W2 = thicken(C, W, 0.012, 0.5)
    file(f'jedi__robe__cowl__head-hood__{when}', C2, W2, occlude=False)
# ---- hood down: the same cloth rolled round the neck and lying in heaped folds between the shoulder blades
heap = lambda az, t: 0.02 * ridge(t * 11 - 2.6 * (1 - abs(math.sin(math.radians(az)))) + 0.5 * math.sin(math.radians(az * 2)), 1.6) * smooth(0, 0.12, t) * (1 - smooth(0.86, 1, t)) * lerp(0.55, 1.25, behind(az))
D = cowl(RSK, lambda az: lerp(26, 27, abs(math.sin(math.radians(az)))) - 46 * smooth(0.66, 1, behind(az)), lambda az, t: 0.014 + 0.024 * smooth(0.4, 0, t) + 0.05 * smooth(0.6, 1, behind(az)) * bump(t, 0.5, 0.3), 27, heap, rows=13)
W = [top4(cowlw(p)) for p in D.v]; D2, W2 = thicken(D, W, 0.012, 0.5); file('jedi__robe__lying__robe-outer__!head-hood', D2, W2, occlude=False)

# ---- the hood up: arches of cloth from a deep brim back over the crown to a soft fall behind the neck
#        z of the arch's top, of its feet, half-width, top height
ARCH = [(0.196, 0.118, 0.120, 2.318), (0.214, 0.122, 0.130, 2.336), (0.204, 0.112, 0.141, 2.352), (0.16, 0.085, 0.155, 2.37), (0.09, 0.045, 0.165, 2.381), (0.01, 0.0, 0.168, 2.381),
        (-0.07, -0.045, 0.163, 2.366), (-0.135, -0.083, 0.148, 2.33), (-0.182, -0.115, 0.13, 2.268), (-0.208, -0.14, 0.106, 2.18), (-0.214, -0.158, 0.075, 2.09), (-0.205, -0.17, 0.002, 2.0)]
H_ = Mesh(); RR = []; n = 30
for k, (zt, zb, w, T) in enumerate(ARCH):
    s_ = k / (len(ARCH) - 1); row = []; yb = 1.965 - 0.045 * smooth(0.5, 0.85, s_)
    for i in range(n + 1):
        a = i / n * math.pi; c, q = math.cos(a), math.sin(a); X = math.copysign(abs(c) ** 0.72, c) * w; v = q ** 0.86; y = yb + (T - yb) * v
        f = 0.011 * ridge(s_ * 17 + 1.1 * math.sin(a * 2) + 3 * v, 1.8) * (1 - v) ** 0.7 * smooth(0, 0.2, s_) + 0.007 * ridge(s_ * 9 - v * 4, 2.2) * smooth(0.15, 0.4, s_)
        row.append(H_.vert((X * (1 + f * 5), y + f * v, lerp(zb, zt, v ** 0.8)), (1.3 if k == 1 else 1.0) * clamp(0.86 + f * 20, 0.7, 1.2)))
    RR.append(row)
for a, b in zip(RR, RR[1:]): H_.bridge(a, b, closed=False)
if (H_.v[RR[5][15]] - H_.v[RR[4][15]]).cross(H_.v[RR[4][16]] - H_.v[RR[4][15]]).y > 0: pass
f = H_.f[4 * n + n // 2]
if (H_.v[f[1]] - H_.v[f[0]]).cross(H_.v[f[2]] - H_.v[f[0]]).y < 0: H_.f = [tuple(reversed(q)) for q in H_.f]
H2, _ = thicken(H_, None, 0.013, 0.32)
file('jedi__robe__hood__head-hood', H2, [{'head': smooth(1.96, 2.1, p.y), 'chest': 1 - smooth(1.96, 2.1, p.y)} for p in H2.v], occlude=False, ao=0)
