# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE JEDI'S PRIZES: what his ranks bring to wear (src/data/rank-looks.js): the wayfarer's scarf, the shadow's veil and the
# battlemaster's shoulder guard. Writes hero-prizes-jedi.glb, which model/body.js loads beside hero-jedi.glb.
#   python tools/blender/prizes_jedi.py        (about 20 seconds; see README.md)
#
# It borrows everything jedi.py builds (his skin, the tunic, the armour, the robe), lays the new pieces on them and takes
# their shadow, and ships only the new ones. The scarf's tail is real cloth, hung by the game (model/jedi.js).
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from jedi import *
import jedi

BASE = list(PIECES)
def base(*tags): return [q['M'] for q in BASE if any(t in q['name'] for t in tags)]
SKIN = base('__skin__body')
NECK = Skin(*SKIN)
HD, CH = {'head': 1.0}, {'chest': 1.0}

# ================= THE SCARF: wound twice round the neck, a fold let down on the breast, knotted behind his left shoulder =================
def scarf():
    on = Skin(*SKIN, *base('__tunic__torso-tunic', '__inner', '__band', '__tab'))
    def out(y, a, cap):
        """how far out from the neck's own middle the cloth has to stand, at a height and an angle round it"""
        o = Vector((0, y, -0.018)); d = Vector((math.sin(a), 0, math.cos(a))); hit = on.bvh.ray_cast(o + d * 0.32, -d, 0.32)[0]
        return min(cap, (hit - o).length) if hit else 0.07
    def coil(name, y, wide, lift, cap, fat, turn, tone, w):
        """one turn of cloth: y(a) its middle, wide(a) its height, all round (a: 0 the front, + toward armR), folded lengthwise"""
        n, m = 60, 18; M = Mesh(); R = []
        rad = [max(out(y(i / n * math.tau) + k * wide(i / n * math.tau) * 0.4, i / n * math.tau, cap) for k in (-1, 0, 1)) for i in range(n)]
        for _ in range(5): rad = [(rad[i - 1] + 2 * rad[i] + rad[(i + 1) % n]) / 4 for i in range(n)]
        for i in range(n):
            a = i / n * math.tau; d = Vector((math.sin(a), 0, math.cos(a))); h = wide(a); ring = []
            for k in range(m):
                q = k / m * math.tau; up, away = math.cos(q), math.sin(q)
                fold = 0.0048 * ridge(up * 5.2 + a * turn + 0.9 * math.sin(a * 2 + 1), 1.5) + 0.0022 * math.sin(a * 11 + up * 5)
                r = rad[i] + lift + fat * (away * (1.0 if away > 0 else 0.55)) + (fold if away > 0 else 0) - 0.010 * max(0, up) * (1 if away > 0 else 0.4)
                ring.append(M.vert(Vector((0, y(a) + up * h * (1 + 0.06 * math.sin(a * 5 + 2)), -0.018)) + d * r, tone * clamp(0.80 + (fold * 62 if away > 0 else 0), 0.55, 1.25)))
            R.append(ring)
        for i in range(n): M.bridge(R[i], R[(i + 1) % n])
        piece(name, M.outward(), w, ink=0.9, ao=0.8)
    front = lambda a: 0.5 + 0.5 * math.cos(a)
    lo = lambda a: 1.968 - 0.100 * front(a) ** 1.4 - 0.004 * math.sin(a)
    coil('jedi__tabard__loop0__neck-scarf', lo, lambda a: 0.036 + 0.014 * front(a), 0.014, 0.120, 0.017, 1.0, 0.98, lambda p: {'chest': 1.0})
    hi = lambda a: 2.012 - 0.080 * front(a) ** 1.3 + 0.005 * math.sin(a)
    coil('jedi__tabard__loop1__neck-scarf', hi, lambda a: 0.030 + 0.008 * front(a), 0.010, 0.104, 0.0155, -1.0, 1.08, lambda p: {'chest': 0.72, 'head': 0.28})
    # the knot behind his left shoulder (the game's cloth tail leaves from under it: model/jedi.js scarfTail)
    a = math.pi + 0.50; c = Vector((math.sin(a) * 0.148, 1.962, -0.018 + math.cos(a) * 0.148)); d = Vector((math.sin(a), 0, math.cos(a))); s = Vector((math.cos(a), 0, -math.sin(a)))
    K_ = Mesh(); R = []
    for i in range(9):
        t = i / 8 * math.pi; ring = []
        for k in range(14):
            q = k / 14 * math.tau; r = 0.030 * math.sin(max(0.12, min(math.pi - 0.12, t))) * (1 + 0.16 * math.cos(q * 3 + t * 2)); ring.append(K_.vert(c + s * (-math.cos(t) * 0.036) + Vector((0, 1, 0)) * math.cos(q) * r * 1.15 + d * math.sin(q) * r, 1.0 + 0.14 * math.cos(q * 3 + t * 2)))
        R.append(ring)
    for x, y in zip(R, R[1:]): K_.bridge(x, y)
    K_.cap(R[0], True); K_.cap(R[-1]); piece('jedi__tabard__knot__neck-scarf', K_.outward(), CH, ink=0.8)

# ================= THE VEIL: cloth from the bridge of the nose down into the collar, tied behind =================
def veil():
    n, m = 64, 15; M = Mesh(); R = []
    side = lambda a: abs((a + math.pi) % math.tau - math.pi)      # 0 at the nose, pi behind
    top = lambda a: interp([(0, 2.1095), (0.16, 2.1060), (0.42, 2.0960), (0.85, 2.0960), (1.35, 2.0860), (2.0, 2.0700), (math.pi, 2.0560)], side(a))
    low = lambda a: interp([(0, 1.905), (0.5, 1.918), (1.0, 1.948), (1.6, 1.968), (2.2, 1.990), (math.pi, 2.004)], side(a))
    ax = Vector((0, 0, 0.015))
    G = []
    for k in range(m):
        v = k / (m - 1); row = []
        for i in range(n):
            a = i / n * math.tau; y = lerp(low(a), top(a), v); o = Vector((0, y, ax.z)); d = Vector((math.sin(a), 0, math.cos(a)))
            hit = NECK.bvh.ray_cast(o + d * 0.4, -d, 0.4)[0]; row.append((hit - o).length if hit else 0.07)
        G.append(row)
    bare = [r[:] for r in G]
    for _ in range(4):      # pulled tight: it spans the hollows beside the nose and under the jaw, and lies on the rest
        for k in range(m):
            r = G[k]; G[k] = [max(r[i], (r[i - 3] + r[(i + 3) % n]) / 2 * 0.995, (r[i - 1] + r[(i + 1) % n]) / 2) for i in range(n)]
    for _ in range(3):
        for k in range(1, m - 1): G[k] = [max(G[k][i], (G[k - 1][i] + G[k + 1][i]) / 2) for i in range(n)]
    for _ in range(3): G = [[(G[max(0, k - 1)][i] + G[min(m - 1, k + 1)][i] + G[k][i - 1] + G[k][(i + 1) % n] + 4 * G[k][i]) / 8 for i in range(n)] for k in range(m)]
    # under the jaw it falls straight to the collar and does not follow the throat in
    for i in range(n):
        f = 0.5 + 0.5 * math.cos(i / n * math.tau); chin = max(range(m), key=lambda k: G[k][i] if lerp(low(0), top(0), k / (m - 1)) < 2.02 else 0)
        for k in range(chin): G[k][i] = max(G[k][i], lerp(G[chin][i] * 0.80, G[chin][i], k / max(1, chin)) * lerp(0, 1, smooth(0.35, 0.9, f)))
    for k in range(m):
        v = k / (m - 1); row = []
        for i in range(n):
            a = i / n * math.tau; s = side(a); y = lerp(low(a), top(a), v); d = Vector((math.sin(a), 0, math.cos(a)))
            # folds: drawn from the bridge of the nose back to the knot, and slack ones under the chin
            f = 0.0040 * ridge((y - 2.06 + s * 0.045) * 210 + 0.8 * math.sin(a * 3), 1.7) * smooth(0.25, 0.7, s) * smooth(0.02, 0.2, v) * (1 - smooth(0.88, 1, v))
            f += 0.0060 * ridge((y - 1.94) * 150 + 2.2 * math.cos(a * 1.5) + 0.6, 1.5) * smooth(0.42, 0.25, v) * (1 - smooth(1.2, 2.2, s))
            r = max(G[k][i], bare[k][i]) + 0.0075 + f; hem = k in (0, m - 1)
            row.append(M.vert(Vector((0, y, ax.z)) + d * r, (1.22 if hem else 0.95) * clamp(0.88 + f * 60, 0.7, 1.2)))
        R.append(row)
    for a, b in zip(R, R[1:]): M.bridge(a, b)
    W = [{'head': 1.0} if p.y > 1.985 else {'head': 0.55 + 0.45 * smooth(1.93, 1.985, p.y), 'chest': 0.45 - 0.45 * smooth(1.93, 1.985, p.y)} for p in M.v]
    M.outward(); O, W2 = thicken(M, W, 0.0035, 0.5); file('jedi__robe__veil__neck-veil', O, W2, ink=0.7, ao=0.7)
    # the knot behind, and its two short ends
    c = Vector((0, 2.030, 0)); hit = NECK.bvh.ray_cast(c + Vector((0, 0, -0.4)), Vector((0, 0, 1)), 0.4)[0]; z = hit.z - 0.018
    K_ = loft([[(x + math.cos(q / 10 * math.tau) * r * 0.6, c.y + math.sin(q / 10 * math.tau) * r, z + 0.4 * math.cos(q / 10 * math.tau) * r) for q in range(10)] for x, r in ((-0.022, 0.008), (-0.013, 0.016), (0, 0.0185), (0.013, 0.016), (0.022, 0.008))], (0.8, 1.1, 1.2, 1.1, 0.8))
    piece('jedi__robe__veilknot__neck-veil', K_.outward(), HD, ink=0.5)
    for s, L, sw in ((-1, 0.135, 0.030), (1, 0.105, 0.040)):
        T_ = Mesh(); rows = []
        for i in range(7):
            t = i / 6; w = lerp(0.012, 0.024, t); y = c.y - 0.008 - t * L; x = s * (0.008 + sw * t); zz = z - 0.010 - 0.022 * math.sin(t * 2.4) - 0.012 * t
            rows.append(T_.ring([(x - w, y + 0.006 * s * t, zz), (x, y, zz - 0.006), (x + w, y - 0.006 * s * t, zz)], 0.9 + 0.25 * (i % 2)))
        for a, b in zip(rows, rows[1:]): T_.bridge(a, b, closed=False)
        O, W2 = thicken(T_, [HD if p.y > 1.98 else {'head': 0.6, 'chest': 0.4} for p in T_.v], 0.004, 0.6); file(f'jedi__robe__veilend{s}__neck-veil', O, W2, ink=0.4)

# ================= THE SHOULDER GUARD: three lames of boiled leather rimmed in metal, on his left arm (the rig's -x), strapped across the breast =================
def guard():
    U = K.UPPER['L']; sh = 0.082
    for when, tag, R, laid in (('torso-tunic+plain__!robe-outer', 'a', 0.112, ('__tunic__torso-tunic', '__band', '__tab')), ('torso-armour__!robe-outer', 'b', 0.142, ('__tunic__torso-tunic', '__band', '__pec', '__blade')), ('__robe-outer', 'c', 0.150, ('__robe__robe-outer', '__band', '__pec', '__lying'))):
        slot = 'guard-battle' + ('&' + when if not when.startswith('__') else when)
        def shell_at(r0, drop=1.0):
            return U.map(centre=math.pi / 2, R=r0, even=lambda t, a: r0 * math.sqrt(max(0.10, 1 - (t * UL / (sh * drop)) ** 2)) if t < 0 else r0)
        def lame(name, half, up, down, r0, lift, lean, w):
            """a curved plate across the arm: half its width (metres round), from up to down it, its lower edge drawn to a point"""
            mp = shell_at(r0)
            o = [(-half, up + 0.030), (-half * 0.62, up - 0.012), (0, up - 0.024), (half * 0.62, up - 0.012), (half, up + 0.030), (half * 0.96, down - 0.030), (half * 0.5, down - 0.004), (0, down + 0.016), (-half * 0.5, down - 0.004), (-half * 0.96, down - 0.030)]
            file(f'jedi__leather__{name}{tag}__{slot}', shell(o, mp, lift=lift, thick=0.015, bevel=0.007, crown=0.008, ds=0.022, r=0.016, tone=2.1), weight=w, ink=1.0)
            # its rim: a metal bead run along the lower edge
            pts = []
            for i in range(17):
                x = lerp(-half * 0.93, half * 0.93, i / 16); y = interp([(-half, down - 0.034), (-half * 0.5, down - 0.010), (0, down + 0.008), (half * 0.5, down - 0.010), (half, down - 0.034)], x); p, q = mp(x, y); pts.append(Vector(p) + Vector(q) * (lift + 0.016))
            file(f'jedi__trim__{name}rim{tag}__{slot}', tube(pts, 0.0062, 6, 1.1), weight=w, ink=0.4)
            for x in (-half * 0.70, half * 0.70):
                p, q = mp(x, up + 0.034); p, q = Vector(p), Vector(q); a_ = q.orthogonal().normalized(); b_ = q.cross(a_)
                S_ = loft([[p + q * (lift + 0.014 + h) + (a_ * math.cos(k / 10 * math.tau) + b_ * math.sin(k / 10 * math.tau)) * r for k in range(10)] for h, r in ((0, 0.0095), (0.005, 0.0090), (0.008, 0.005))], (0.8, 1.25, 1.35)); piece(f'jedi__trim__{name}stud{"L" if x < 0 else "R"}{tag}__{slot}', S_.outward(), w, ink=0.25)
        up3, up2, up1 = {'armL.sh': 1.0}, {'armL.sh': 0.85, 'chest': 0.15}, {'armL.sh': 0.55, 'chest': 0.45}
        lame('low', 0.108, 0.158, 0.236, R - 0.012, 0.006, 0, up3)
        lame('mid', 0.120, 0.092, 0.176, R - 0.004, 0.010, 0, up2)
        lame('cop', 0.142, -0.030, 0.112, R + 0.004, 0.014, 0, up1)
        # the order's mark on the top plate: a metal boss with four points
        mp = shell_at(R + 0.004); star = [(math.sin(i * math.pi / 4) * (0.030 if i % 2 == 0 else 0.011), 0.040 + math.cos(i * math.pi / 4) * (0.036 if i % 2 == 0 else 0.012)) for i in range(8)]
        file(f'jedi__trim__star{tag}__{slot}', shell(star, mp, lift=0.032, thick=0.008, bevel=0.003, crown=0.004, ds=0.014, r=0.002), weight=up1, ink=0.4)
        # the strap: from the plate's front edge down across the breast, under the other arm and up the back
        on = Skin(*base(*laid)); y0 = 1.90
        path = [(-0.170, 1.885, 0.090), (-0.105, 1.800, 0.165), (0.0, 1.690, 0.200), (0.100, 1.590, 0.185), (0.178, 1.530, 0.060), (0.150, 1.560, -0.110), (0.030, 1.680, -0.180), (-0.085, 1.790, -0.165), (-0.165, 1.880, -0.085)]
        S1 = strap(on, path, 0.021, thick=0.011, lift=0.006 if tag != 'a' else 0.012, cols=4, tone=1.55, ease=22)
        W = [CH if p.y > 1.62 else {'chest': 0.7, 'torso': 0.3} for p in S1.v]; file(f'jedi__leather__gstrap{tag}__{slot}', S1, W, ink=0.6)
        c, nn = Skin(S1).near(Vector((0.004, 1.690, 0.26))); u = Vector((0.68, -0.73, 0)); u = (u - nn * u.dot(nn)).normalized(); v = nn.cross(u)
        file(f'jedi__trim__gbuckle{tag}__{slot}', box((0, 0, 0), (0.040, 0.056, 0.012), 0.005, 1.1).moved(lambda p: c + nn * (0.004 + p.z) + u * p.x + v * p.y), weight=CH, ink=0.4)

ONLY = os.environ.get('ONLY', '')
for fn in (scarf, veil, guard):
    if not ONLY or fn.__name__ in ONLY.split(','): fn()

NEW = PIECES[len(BASE):]
bake_shadow(reach=0.08, rays=22, floor=0.58, only=NEW)
PIECES[:] = NEW
export(os.environ.get('OUT') or os.path.join(MODEL, 'hero-prizes-jedi.glb'))
