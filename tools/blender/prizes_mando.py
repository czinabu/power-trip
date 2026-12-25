# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE MANDALORIAN'S PRIZES: what his ranks bring (src/data/rank-looks.js) and what the longer ladders add to the Beskar
# Forge (src/data/beskar-forge.js). Writes hero-prizes-mando.glb, which model/body.js loads beside hero-mando.glb.
#   python tools/blender/prizes_mando.py        (about 15 seconds; see README.md)
#
# It borrows every shape he is drawn on from mando.py (the bucket, the cuirass, the shoulders), builds those first so the
# new pieces lie on them and take their shadow, and ships only the new ones.
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mando import *
import mando

helmet(); cuirass(); pauldrons(); gauntlets(); cowl()
BASE = list(PIECES)
HD, CH = {'head': 1.0}, {'chest': 1.0}
rnd = random.Random(7)

# ================= FUR =================
# Hair in clumps: flat pointed tufts laid in rows like shingles, each row over the root of the next, dark at the root and
# pale at the tip. on(a, b) -> the hide under it: a across, b along the way the hair falls (metres), and its normal.
def fur(on, tufts, tone):
    M = Mesh()
    for a, b, L, w, lean, lift in tufts:
        rows = []; t0 = tone(a, b)
        for k, (t, wide, up) in enumerate(((0.0, 0.62, 0.0), (0.30, 1.0, 0.75), (0.68, 0.70, 1.0), (1.0, 0.0, 0.55))):
            p, n = on(a + lean * t, b + L * t); q, _ = on(a + lean * t + 0.01, b + L * t); side = (q - p); side = (side - n * side.dot(n)).normalized()
            h = lift * up; s = t0 * lerp(0.42, 1.22, t ** 0.8)
            if wide: rows.append(M.ring([p - side * w * wide / 2 + n * (h * 0.55), p + n * (h + w * 0.30 * wide), p + side * w * wide / 2 + n * (h * 0.55)], s))
            else: tip = M.vert(p + n * h, s * 1.05)
        for k in (1,):
            for r in rows: M.s[r[1]] *= 1.12
        for x, y in zip(rows, rows[1:]): M.f += [(x[0], x[1], y[1], y[0]), (x[1], x[2], y[2], y[1])]
        z = rows[-1]; M.f += [(z[0], z[1], tip), (z[1], z[2], tip)]
    return M
def hide(on, A, B, tone, lift=0.0):
    """the skin the hair grows from, closed under itself so no light comes through"""
    M = Mesh(); R = [M.ring([on(a, b)[0] + on(a, b)[1] * lift for a in A], tone * 0.42) for b in B]
    for x, y in zip(R, R[1:]): M.bridge(x, y, closed=False)
    return M
def turned(M, on):
    """every face looking out along the hide's own normal (on: a point's normal)"""
    out = []
    for f in M.f:
        P = [M.v[i] for i in f]; n = sum(((P[i] - P[0]).cross(P[i + 1] - P[0]) for i in range(1, len(P) - 1)), Vector()); out.append(f if n.dot(on(sum(P, Vector()) / len(P))) >= 0 else tuple(reversed(f)))
    M.f = out; return M

def ruff():
    """the Alverde's: a fur collar laid over both shoulders, drawn to a clasp on the breast"""
    rows = ((0.0, 1.968, 0.146, 0.146), (0.05, 1.966, 0.182, 0.170), (0.11, 1.936, 0.228, 0.190), (0.17, 1.884, 0.272, 0.208), (0.24, 1.812, 0.304, 0.222), (0.30, 1.752, 0.316, 0.226))
    col = lambda b, k: interp([(r[0], r[k]) for r in rows], b)
    def p_(a, b):
        w, d, y = col(b, 2), col(b, 3), col(b, 1); x, z = math.sin(a) * w, math.cos(a) * (d if math.cos(a) > 0 else d * 0.96)
        return Vector((x, y + 0.062 * (abs(x) / 0.30) ** 2 * smooth(0, 0.2, b) - 0.034 * bump(a, 0, 0.42) * smooth(0, 0.2, b), z))
    def on(a, b):
        p = p_(a, b); da, db = p_(a + 0.02, b) - p, p_(a, b + 0.01) - p; n = db.cross(da).normalized()
        return p, (n if n.dot(Vector((p.x, 0.12, p.z))) > 0 else -n)
    T = []
    for r, b in enumerate((0.225, 0.185, 0.145, 0.105, 0.065, 0.028, -0.004)):
        n = [52, 50, 46, 42, 38, 34, 30][r]
        for i in range(n):
            a = (i + (0.5 if r % 2 else 0) + rnd.uniform(-0.2, 0.2)) / n * math.tau - math.pi
            T.append((a, max(0, b + rnd.uniform(-0.008, 0.008)), rnd.uniform(0.066, 0.092), rnd.uniform(0.032, 0.044), rnd.uniform(-0.05, 0.05), rnd.uniform(0.014, 0.024)))
    M = fur(on, T, lambda a, b: 1.32 + 0.22 * noise.noise(Vector((math.sin(a) * 3, b * 14, math.cos(a) * 3))))
    M.join(hide(on, [i / 40 * math.tau - math.pi for i in range(41)], [0.0, 0.05, 0.1, 0.16, 0.22, 0.262], 1.0))
    turned(M, lambda p: Vector((p.x, 0.14 + (p.y - 1.86) * 0.4, p.z)))
    W = lambda p: {'chest': 1 - 0.35 * smooth(0.20, 0.32, abs(p.x)), ('armR' if p.x > 0 else 'armL') + '.shm': 0.35 * smooth(0.20, 0.32, abs(p.x))}
    piece('mando__fur__ruff__pelt-ruff', M, W, ink=0.5, ao=0.85)
    # its clasp: two studs and the chain between them
    for s, x in SIDES:
        q, n = on(0.17 * x, 0.265); D = loft([[(px, py, h) for px, py in oval(0, 0, r, r, 14, 2)] for h, r in ((-0.006, 0.020), (0.010, 0.022), (0.016, 0.018), (0.018, 0.009))], (0.6, 1.3, 1.05, 1.2))
        piece(f'mando__beskar__clasp{s}__pelt-ruff', D.moved(lambda v, q=q: Vector((q.x + v.x, q.y + v.y, q.z + 0.014 + v.z))).outward(), CH, ink=0.5)
    P = [Vector((lerp(-0.036, 0.036, t), on(0, 0.265)[0].y + 0.004 - 0.018 * math.sin(math.pi * t), on(0, 0.265)[0].z + 0.026)) for t in (i / 8 for i in range(9))]
    piece('mando__beskar__chain__pelt-ruff', tube(P, [0.0052 if i % 2 else 0.0032 for i in range(9)], 6, 1.05), CH, ink=0.3)

def pelt():
    """the hunter's: a striped hide thrown over his weapon shoulder, its legs hanging down his back"""
    for arms, want in (('pauldrons+bare', 'arms-pauldrons'), ('heavy', 'arms-heavy')):
        V, F = [], []
        for q in BASE:
            tag = q['name'].split('__')[3]
            if tag == T or tag == want or tag == 'cape-half+full': k = len(V); V += q['M'].v; F += [tuple(i + k for i in f) for f in q['M'].f]
        bvh = BVHTree.FromPolygons(V, F)
        # the line of everything worn under it, front hem to back hem, at each distance out from the neck: pulled tight
        FAR = max(v.x for v in V if 1.80 < v.y < 1.92) - 0.016; U = [lerp(0.045, FAR, i / 16) for i in range(17)]; lines = []
        for u in U:
            pts = []
            c = Vector((u, 1.80, 0))
            for y in (1.62, 1.66, 1.70, 1.74, 1.78):
                h = bvh.ray_cast(Vector((u, y, 0.6)), Vector((0, 0, -1)), 0.6)[0]; pts.append(Vector((u, y, (h.z if h else 0.10))))
            for k in range(13):
                a = lerp(0.12, math.pi - 0.12, k / 12); d = Vector((0, math.sin(a), math.cos(a))); h = bvh.ray_cast(c + d * 0.6, -d, 0.52)[0]
                pts.append(h if h else c + d * 0.09)
            for y in (1.78, 1.74, 1.70, 1.66, 1.62, 1.58, 1.54, 1.50, 1.46):
                h = bvh.ray_cast(Vector((u, y, -0.6)), Vector((0, 0, 1)), 0.6)[0]; pts.append(Vector((u, y, (h.z if h else -0.10))))
            lines.append(pts)
        n = len(lines[0]); worn = [[p.copy() for p in L] for L in lines]
        for _ in range(5):   # (evened out across, so a strap or a rivet under it does not show, and never let in under what he wears)
            lines = [[lines[i][j] * 0.4 + (lines[max(0, i - 1)][j] + lines[min(16, i + 1)][j]) * 0.3 for j in range(n)] for i in range(17)]
            for i, u in enumerate(U):
                for j in range(n):
                    c = Vector((u, 1.70, -0.01)); q = Vector((u, lines[i][j].y, lines[i][j].z)); w = worn[i][j]; k = (w - c).length + 0.003
                    lines[i][j] = q if (q - c).length > k else c + (q - c).normalized() * k
        for L in lines:
            for _ in range(40):
                for j in range(1, n - 1):
                    m = (L[j - 1] + L[j + 1]) / 2; c = Vector((m.x, 1.70, -0.01)); d = L[j] - c
                    if (m - c).dot(d.normalized()) > d.length: L[j] = c + d.normalized() * (m - c).dot(d.normalized())
        # by the metre, from the top of the shoulder: s under 0 in front, over 0 behind
        run = []
        for L in lines:
            top = max(range(n), key=lambda j: L[j].y); at = [0.0] * n
            for j in range(top + 1, n): at[j] = at[j - 1] + (L[j] - L[j - 1]).length
            for j in range(top - 1, -1, -1): at[j] = at[j + 1] - (L[j] - L[j + 1]).length
            run.append(at)
        def base(u, s):
            f = clamp((u - U[0]) / (U[-1] - U[0])) * 16; i = min(15, int(f)); t = f - i; out = []
            for k in (i, i + 1):
                at, L = run[k], lines[k]; j = max(0, min(n - 2, next((m for m in range(n - 1) if at[m + 1] >= s), n - 2))); g = (s - at[j]) / max(1e-5, at[j + 1] - at[j]); out.append(L[j] + (L[j + 1] - L[j]) * g)
            p = out[0].lerp(out[1], t); p.x = u; return p
        def norm(u, s):
            p = base(u, s); a = base(u + 0.012, s) - base(u - 0.012, s); b = base(u, s + 0.012) - base(u, s - 0.012); q = a.cross(b).normalized()
            return q if q.dot(Vector((max(0, u - 0.2) * 2, p.y - 1.66, p.z))) > 0 else -q
        front = lambda u: 0.155 + 0.050 * bump(u, FAR - 0.05, 0.045) + 0.030 * bump(u, 0.12, 0.05) - 0.05 * bump(u, 0.04, 0.05)
        back = lambda u: 0.235 + 0.120 * bump(u, FAR - 0.04, 0.040) + 0.095 * bump(u, 0.115, 0.036) - 0.05 * bump(u, 0.04, 0.03)
        M = Mesh(); LIFT = 0.012
        for way, reach in ((1, back), (-1, front)):
            on = lambda u, b, way=way: (base(u, b * way) + norm(u, b * way) * LIFT, norm(u, b * way)); T_ = []
            r = 0; b = max(reach(u) for u in U)
            while b > -0.01:
                for i in range(12):
                    u = lerp(0.052, FAR, (i + (0.5 if r % 2 else 0) + rnd.uniform(-0.25, 0.25)) / 11.6)
                    if b > reach(u) - 0.045 or u > FAR + 0.004: continue
                    T_.append((u, max(0, b), rnd.uniform(0.062, 0.086), rnd.uniform(0.030, 0.042), rnd.uniform(-0.004, 0.010), rnd.uniform(0.010, 0.018)))
                b -= 0.034; r += 1
            stripe = lambda u, b: 0.95 * lerp(0.62, 1.16, smooth(-0.25, 0.25, math.sin((b * way) * 62 + 2.2 * math.sin(u * 14) + 1.3) + 0.35 * noise.noise(Vector((u * 16, b * 16, way)))))
            part = fur(on, T_, stripe); S_ = Mesh(); R = []
            for q in range(12): R.append(S_.ring([on(u, (reach(u) - 0.012) * q / 11)[0] for u in U], 0.42))
            for x, y in zip(R, R[1:]): S_.bridge(x, y, closed=False)
            part.join(S_)
            near = lambda p, way=way: Vector((max(0, p.x - 0.22) * 1.2, max(0, p.y - 1.76) * 1.6, way * -0.08 if p.y < 1.84 else p.z))
            turned(part, near); M.join(part)
        # its outer edge falls over the side of the shoulder
        def edge(sv, b):
            k = clamp((b - 0.02) / 0.05); p = base(min(FAR, FAR - 0.02 + b), sv) + norm(FAR, sv) * LIFT * (1 - k); return p + Vector((0.030 * k ** 0.6, -max(0, b - 0.02), 0)), Vector((lerp(0.3, 1, k), lerp(1, 0.15, k), 0)).normalized()
        T_ = [(lerp(-0.125, 0.185, (i + (r % 2) / 2) / 11) + rnd.uniform(-0.006, 0.006), 0.075 - r * 0.036, rnd.uniform(0.060, 0.080), rnd.uniform(0.032, 0.042), rnd.uniform(-0.006, 0.006), rnd.uniform(0.010, 0.016)) for r in range(3) for i in range(12)]
        side = fur(edge, T_, lambda sv, b: 0.95 * lerp(0.7, 1.1, 0.5 + 0.5 * math.sin(sv * 50))); side.join(hide(edge, [lerp(-0.120, 0.180, i / 12) for i in range(13)], [0.0, 0.02, 0.04, 0.065, 0.090, 0.112], 1.0, -0.004))
        turned(side, lambda p: Vector((1, 0.4, 0))); M.join(side)
        W = lambda p: {'chest': 1 - 0.55 * smooth(0.20, FAR, p.x), 'armR.shm': 0.55 * smooth(0.20, FAR, p.x)}
        piece(f'mando__fur__pelt__pelt-hunter&arms-{arms}', M, W, ink=0.5, ao=0.85)
    # the thong that ties it: over the breast and round under the other arm
    path, w = sling((0.150, 1.905, 0), (-0.190, 1.560, 0), 0.006)
    piece('mando__strap__thong__pelt-hunter', band(path, w, 0.011, 0.006), trunk_w, ink=0.5)
    p, o, al = path(math.pi * 0.42); tooth = lambda k: tube([(k * 0.016, 0.004, 0.008), (k * 0.019, -0.022, 0.014), (k * 0.014, -0.046, 0.012)], [0.0075, 0.006, 0.0012], 7, 1.1)
    for k in (-1, 0, 1): piece(f'mando__horn__tooth{k + 1}__pelt-hunter', seat(tooth(k), p, o, al).outward(), CH, ink=0.4)

# ================= THE WARRIOR'S STRIPE =================
def crown_at(u, v):
    """over the crown, brow (0) to nape (2), u metres aside"""
    a = min(v, 2 - v); y = 2.2655 + (YT - 2.2655) * math.sin(clamp(a) * math.pi / 2); r = helmet_r(0.0 if v <= 1 else math.pi, y); z = (r if v <= 1 else -r) - 0.002
    dz = math.sqrt(max(0.0, 1 - (abs(u) / 0.16) ** 2.4)); return Vector((u, 2.24 + (y - 2.24) * dz ** 0.55, z * dz ** 0.55)), Vector((u * 1.2, y - 2.24, z)).normalized()
def stripe():
    for tag, v0, cols in (('tvisor+clean', 0.05, None), ('owl', 0.62, (-0.036, -0.018, 0.0, 0.018, 0.036)), ('crest', 0.05, 'pair')):
        for part in ((-1, 1) if cols == 'pair' else (0,)):
            S_ = Mesh(); R = []
            if tag != 'owl':   # (down over the brow's own band, to the visor)
                for y in (2.2335, 2.245, 2.2595, 2.2665):
                    X = [part * q for q in (0.021, 0.028, 0.035, 0.042)] if cols == 'pair' else [-0.037, -0.028, -0.011, -0.0084, -0.0046, 0.0046, 0.0084, 0.011, 0.028, 0.037]
                    R.append(S_.ring([shell(u / 0.176, y)[0] + shell(u / 0.176, y)[1] * 0.0030 for u in X], 1.05))
            for k in range(41):
                v = lerp(v0, 1.90, k / 40); e = smooth(0.42, 0.60, v) * (1 - smooth(1.84, 1.93, v)); w, h = lerp(0.010, 0.019, e), lerp(0.0, 0.010, e)
                if cols == 'pair': X = [(part * q, 0) for q in (0.021, 0.028, 0.035, 0.042)]
                elif cols: X = [(q, 0) for q in cols]
                else: X = [(-0.037, 0), (-0.028, 0), (-w - 0.001, 0), (-w * 0.82, h * 0.8), (-w * 0.45, h), (w * 0.45, h), (w * 0.82, h * 0.8), (w + 0.001, 0), (0.028, 0), (0.037, 0)]
                R.append(S_.ring([crown_at(u, v)[0] + (crown_at(u, v)[1] if not q else crown_at(0, v)[1]) * (q + 0.0034) for u, q in X], 1.05))
            for a, b in zip(R, R[1:]): S_.bridge(a, b, closed=False)
            piece(f'mando__accent__warstripe{part + 1}__helmpaint-stripe&helmet-{tag}', face_out(S_), HD, ink=0, occlude=False, ao=0.5)

# ================= THE RALLY BANNER'S POLE (its cloth is real cloth: model/mando.js) =================
def banner():
    foot, top = Vector((-0.208, 1.575, -0.150)), Vector((-0.262, 2.640, -0.232)); at = lambda t: foot.lerp(top, t)
    piece('mando__beskar2__pole__banner-war', tube([at(i / 14) for i in range(15)], [0.0100 if i in (0, 1, 13) else 0.0078 for i in range(15)], 10, 1.0), CH, ink=0.6)
    piece('mando__beskar__spear__banner-war', loft([[(top.x + px, top.y + y, top.z + pz) for px, pz in oval(0, 0, w, d, 8, 2)] for y, w, d in ((-0.012, 0.013, 0.013), (0.004, 0.013, 0.013), (0.010, 0.008, 0.008), (0.022, 0.021, 0.006), (0.072, 0.0012, 0.0012))], (0.8, 1.2, 0.8, 1.2, 1.3)), CH, ink=0.6)
    arm = at(0.935); end = arm + Vector((-0.262, 0.004, -0.010))
    piece('mando__beskar2__yard__banner-war', tube([arm + Vector((0.022, 0, 0)), arm, arm.lerp(end, 0.5), end], [0.0072, 0.0066, 0.0062, 0.0066], 8, 1.0), CH, ink=0.5)
    for k, q in enumerate((arm, end)): piece(f'mando__beskar__knob{k}__banner-war', box(q, (0.026, 0.026, 0.026), 0.008, 1.1), CH, ink=0.45)
    for k, t in enumerate((0.055, 0.215)): piece(f'mando__strap__clamp{k}__banner-war', box(at(t) + Vector((0.004, 0, 0.012)), (0.040, 0.034, 0.044), 0.007, 1.0), CH, ink=0.5)

# ================= SIGNETS =================
def sym(half): return half + [(-x, y) for x, y in reversed(half) if abs(x) > 1e-6]
def lens(w, h, n=12): return [(math.cos(i / n * math.pi) * w, math.sin(i / n * math.pi) * h) for i in range(n + 1)] + [(-math.cos(i / n * math.pi) * w, -math.sin(i / n * math.pi) * h) for i in range(1, n)]
MARKS = dict(
    # a loth-wolf's face: tall ears, a ruff at the cheeks, a long muzzle
    lothwolf=[('accent', sym([(0, .034), (.013, .037), (.030, .078), (.046, .036), (.064, .022), (.050, .004), (.056, -.018), (.034, -.026), (.021, -.056), (0, -.070)])),
              ('suit', [(.011, .006), (.034, .020), (.029, .003)]), ('suit', [(-.011, .006), (-.034, .020), (-.029, .003)]), ('suit', [(-.009, -.046), (.009, -.046), (0, -.059)])],
    # a krayt dragon's skull: a crown of horns, a narrow snout
    krayt=[('accent', sym([(0, .046), (.010, .082), (.019, .044), (.036, .072), (.038, .034), (.064, .048), (.054, .016), (.078, .006), (.050, -.008), (.034, -.018), (.022, -.050), (.011, -.074), (0, -.066)])),
           ('suit', [(.010, .002), (.031, .016), (.028, -.004), (.016, -.010)]), ('suit', [(-.010, .002), (-.031, .016), (-.028, -.004), (-.016, -.010)]), ('suit', [(.003, -.040), (.009, -.036), (.007, -.052)]), ('suit', [(-.003, -.040), (-.009, -.036), (-.007, -.052)])],
    # the eye that opens in a gate: a slit pupil, lashes of light over and under
    voideye=[('accent', sym([(0, .078), (.011, .040), (.027, .062), (.031, .032), (.054, .036), (.050, .018), (.080, 0), (.050, -.018), (.054, -.036), (.031, -.032), (.027, -.062), (.011, -.040), (0, -.078)])),
             ('suit', lens(.054, .025)), ('accent2', [(0, .024), (.010, 0), (0, -.024), (-.010, 0)])],
    # the mark of the fallen: an old helmet, split down one side
    fallen=[('accent', sym([(0, .074), (.028, .069), (.049, .048), (.056, .012), (.054, -.062), (.032, -.070), (.020, -.058), (0, -.058)])),
            ('suit', [(-.043, .016), (.043, .016), (.043, -.002), (.010, -.006), (.010, -.050), (-.010, -.050), (-.010, -.006), (-.043, -.002)]), ('suit', [(.024, .080), (.014, .050), (.025, .044), (.016, .014), (.023, .014), (.033, .048), (.022, .054), (.031, .078)])])
def signets():
    for arms, at, off, dy, k in mando.SEATS:
        for name, parts in MARKS.items():
            for i, (mat, P) in enumerate(parts):
                decal(f'mando__{mat.rstrip("2")}__pz{i}{arms}__signet-{name}&arms-{arms}', [(u * k, v * k + dy, 0.0012) for u, v in P], at, mando.SEAT_W, off + 0.002 + 0.0011 * i, ds=0.014, r=0.0012)

# ================= ON THE HELMET =================
def antlers():
    for s, x in SIDES:
        beam = lambda t: Vector((x * (0.108 + 0.165 * math.sin(min(1.0, t) * 1.7)), 2.300 + 0.315 * t ** 1.05, 0.012 - 0.095 * math.sin(t * 1.9)))
        R = lambda t: lerp(0.0225, 0.0072, t); n = 16
        A = tube([beam(i / n) for i in range(n + 1)], [R(i / n) + (0.004 if i == 1 else 0) if i < n else 0.0015 for i in range(n + 1)], 9)
        A.s = [lerp(0.62, 1.28, (i // 9) / n) * (1.06 if i % 9 in (1, 4, 7) else 0.94) for i in range(len(A.v))]
        for t, d, L in ((0.20, (0.10, 0.42, 0.90), 0.135), (0.50, (0.62, 0.72, 0.30), 0.120), (0.74, (-0.34, 0.86, 0.36), 0.095)):
            o = beam(t); d = Vector((d[0] * x, d[1], d[2])).normalized(); up = Vector((0, 1, 0))
            pts = [o + d * L * q + up * (0.030 * q * q) for q in (0, 0.2, 0.45, 0.72, 1.0)]; r0 = R(t) * 0.86
            Q = tube(pts, [r0, r0 * 0.9, r0 * 0.72, r0 * 0.5, 0.0012], 7); Q.s = [lerp(0.85, 1.34, (i // 7) / 4) for i in range(len(Q.v))]; A.join(Q)
        piece(f'mando__horn__antler{s}__helmod-antlers', A, HD, ink=0.6)
        piece(f'mando__beskar__antroot{s}__helmod-antlers', tube([(x * 0.092, 2.284, 0.016), (x * 0.118, 2.316, 0.012)], [0.029, 0.026], 14, 1.05), HD, ink=0.5)

def ramhorns():
    for s, x in SIDES:
        n = 46; P, rr, tn = [], [], []
        for i in range(n + 1):
            t = i / n; a = math.radians(58) + t * math.tau * 1.16; r = lerp(0.108, 0.050, t ** 0.9)
            P.append(Vector((x * (0.100 + 0.048 * smooth(0, 0.2, t) + 0.105 * t), 2.232 + r * math.sin(a) * 1.02, -0.030 + r * math.cos(a) * 1.05)))
            ridge = 0.5 + 0.5 * math.cos(t * math.tau * 15); rr.append(lerp(0.0430, 0.0040, t ** 1.15) * (1 + 0.10 * ridge)); tn.append(lerp(0.62, 1.22, t) * lerp(0.72, 1.12, ridge))
        H_ = tube(P, rr, 11); H_.s = [tn[i // 11] for i in range(len(H_.v))]
        piece(f'mando__horn__ram{s}__helmod-ramhorns', H_, HD, ink=0.6)
        piece(f'mando__beskar__ramroot{s}__helmod-ramhorns', tube([(x * 0.082, 2.314, 0.030), (x * 0.116, 2.326, 0.024)], [0.050, 0.046], 16, 1.05), HD, ink=0.5)

def transverse():
    """a crest set across the bucket from ear to ear, as an old commander's"""
    def side_at(v):
        a = min(v, 2 - v); y = 2.262 + (YT - 2.262) * math.sin(clamp(a) * math.pi / 2); r = helmet_r(math.pi / 2, y); g = 1 if v <= 1 else -1
        return Vector((r * g, y, -0.012)), Vector((r * g * 1.05, (y - 2.255) * 1.05, 0)).normalized()
    K, B_ = Mesh(), Mesh(); R, Q = [], []; n = 60
    for k in range(n + 1):
        v = lerp(0.16, 1.84, k / n); p, o = side_at(v); f = fold(k * math.pi / 4 + 0.3); e = math.sin(math.pi * k / n) ** 0.35
        h = (0.074 + 0.040 * math.sin(math.pi * k / n)) * lerp(0.55, 1, e) + 0.007 * f; w = 0.0175 + 0.005 * f
        R.append(K.ring([p + o * t + Vector((0, 0, q * w)) for q, t in ((-0.75, 0.008), (-0.95, h * 0.35), (-1.0, h * 0.8), (-0.45, h), (0.45, h), (1.0, h * 0.8), (0.95, h * 0.35), (0.75, 0.008))]))
        for i, q in zip(R[-1], (0.48, 0.78, 1.05, 1.3, 1.3, 1.05, 0.78, 0.48)): K.s[i] = q * lerp(0.66, 1.14, f)
        Q.append(B_.ring([p + o * t + Vector((0, 0, q)) for q, t in ((-0.027, -0.004), (-0.027, 0.009), (-0.022, 0.014), (0.022, 0.014), (0.027, 0.009), (0.027, -0.004))]))
        for i, q in zip(Q[-1], (0.6, 1.25, 1.1, 1.1, 1.25, 0.6)): B_.s[i] = q
    for a, b in zip(R, R[1:]): K.bridge(a, b, closed=False)
    for a, b in zip(Q, Q[1:]): B_.bridge(a, b, closed=False)
    K.cap(R[0], True); K.cap(R[-1]); B_.cap(Q[0], True); B_.cap(Q[-1])
    piece('mando__accent__brush__helmod-transverse', K.outward(), HD, ink=0.6)
    piece('mando__beskar2__rail__helmod-transverse', B_.outward(), HD, ink=0.5)

# ================= ON THE CHEST =================
def seat_on(M, p, z, up=Vector((0, 1, 0))):
    """a block modelled at the origin (y up, z out) set at p facing z"""
    z = z.normalized(); x = up.cross(z).normalized(); y = z.cross(x); return M.moved(lambda q: p + x * q.x + y * q.y + z * q.z)
def lathe_z(prof, tones, n=16): return loft([[(px, py, h) for px, py in oval(0, 0, r, r, n, 2)] for h, r in prof], tones)
def pucks():
    """the guild's bounty pucks, worn on a cord over the breast and hung along the belt behind"""
    B_ = 'chest-pucks'
    def hang(p, z, W, k, big=1.0):
        rim = seat_on(lathe_z(((0, 0.020 * big), (0.004, 0.0265 * big), (0.012, 0.0265 * big), (0.015, 0.022 * big), (0.0135, 0.0165 * big), (0.0125, 0.015 * big)), (0.5, 0.95, 1.25, 1.1, 0.6, 0.5)), p, z).outward(); piece(f'mando__beskar2__puck{k}__{B_}', rim, W, ink=0.5)
        piece(f'mando__accent__puckeye{k}__{B_}', seat_on(lathe_z(((0.012, 0.0145 * big), (0.0155, 0.012 * big), (0.0165, 0.005 * big)), (0.9, 1.35, 1.5)), p, z).outward(), W, ink=0, occlude=False)
    line = []
    for i in range(25):
        u = lerp(-0.150, 0.150, i / 24); p, n = barrel(u, 1.846 - 0.092 * (1 - (u / 0.150) ** 2)); line.append(p + n * 0.034)
    piece(f'mando__strap__cord__{B_}', tube(line, 0.0042, 6, 0.9), CH, ink=0.4)
    for i, u in enumerate((-0.112, -0.058, 0.0, 0.058, 0.112)):
        p, n = barrel(u, 1.846 - 0.092 * (1 - (u / 0.150) ** 2) - 0.024); hang(p + n * 0.032, n, CH, i, 1.12 if i == 2 else 1.0)
    for i, a in enumerate((1.92, 2.28, 2.80, -2.80, -2.28, -1.92)):
        d = Vector((math.sin(a), 0, math.cos(a))); q = on_belt(a, 1.150, 0.040); hang(q, d, {'hips': 1.0}, 5 + i, 1.15)
        piece(f'mando__strap__pucktag{i}__{B_}', box(q + Vector((0, 0.044, 0)) - d * 0.006, (0.012, 0.050, 0.007), 0.003, 0.9, turn=a), {'hips': 1.0}, ink=0.3)

def cells(path, W_, first, n=18, skip=()):
    M = Mesh()
    for i in range(n):
        a = (i + first) / n * math.tau; p, o, al = path(a)
        if abs(math.cos(a)) > 0.93 or any(abs(((a - z + math.pi) % math.tau) - math.pi) < 0.17 for z in skip): continue
        c = loft([[(px, y, pz + 0.014) for px, pz in oval(0, 0, rr, rr, 8, 2)] for y, rr in ((-0.026, 0.007), (-0.022, 0.0125), (0.016, 0.0125), (0.024, 0.008))], (0.8, 1, 1, 1.35))
        c.moved(lambda q: Vector((q.y, q.x, q.z))); M.join(seat(c, p, o, al))
    return M.outward()
def crossed():
    """two bandoliers, crossed on the breast and between the shoulders, a cell in every loop"""
    B_ = 'chest-crossed'
    for k, x in enumerate((-1, 1)):
        path, w = sling((0.115 * x, 1.905, 0), (-0.165 * x, 1.330, 0), 0.004 + 0.010 * k)
        piece(f'mando__strap__belt{k}__{B_}', band(path, w, 0.026, 0.009), trunk_w, ink=0.6)
        # (none where the two cross: one strap lies flat on the other)
        mid = [i / 256 * math.tau for i in range(256)]; near = [min(mid[a:b], key=lambda a_: abs(path(a_)[0].x)) for a, b in ((0, 128), (128, 256))]
        piece(f'mando__beskar2__cells{k}__{B_}', cells(path, trunk_w, 0.5 * k, skip=near), trunk_w, ink=0.45)
    p = barrel(0, 1.62)[0]; piece(f'mando__beskar__ring__{B_}', seat_on(lathe_z(((0.030, 0.026), (0.040, 0.030), (0.046, 0.026), (0.047, 0.014)), (0.7, 1.25, 1.1, 0.8)), p, Vector((0, 0, 1))).outward(), CH, ink=0.5)

def ingots():
    """a belt of beskar ingots over the waist: every one of them brought home"""
    B_ = 'chest-ingots'; V, F = [], []
    for q in BASE:
        if q['name'].split('__')[3] == T and not any(w in q['name'] for w in ('pouch', 'flap', 'stud', 'cell', 'buckle')): k = len(V); V += q['M'].v; F += [tuple(i + k for i in f) for f in q['M'].f]
    bvh = BVHTree.FromPolygons(V, F); y0 = lambda a: 1.330 + 0.018 * math.cos(a); n = 56; rr = []
    for i in range(n):
        a = i / n * math.tau; d = Vector((math.sin(a), 0, math.cos(a))); best = 0.12
        for q in (-0.026, 0, 0.026):
            h = bvh.ray_cast(Vector((0, y0(a) + q, 0)) + d * 0.6, -d, 0.55)[0]
            if h: best = max(best, Vector((h.x, 0, h.z)).length)
            h = TRUNK.cast(Vector((0, y0(a) + q, 0)) + d * 0.6, -d)[0]; best = max(best, Vector((h.x, 0, h.z)).length + 0.024)   # (the padded suit)
        rr.append(best)
    for _ in range(30): rr = [max(rr[i], (rr[i - 1] + rr[(i + 1) % n]) / 2) for i in range(n)]
    rad = lambda a: lerp(rr[int(a / math.tau * n) % n], rr[(int(a / math.tau * n) + 1) % n], (a / math.tau * n) % 1)
    M = Mesh(); R = []
    for q, o, s in ((-0.025, 0.000, 0.5), (-0.025, 0.007, 0.9), (-0.021, 0.010, 1.2), (0.021, 0.010, 1.2), (0.025, 0.007, 0.9), (0.025, 0.000, 0.5)): R.append(M.ring([Vector((math.sin(a) * (rad(a) + o), y0(a) + q, math.cos(a) * (rad(a) + o))) for a in (i / n * math.tau for i in range(n))], s))
    for a, b in zip(R, R[1:]): M.bridge(a, b)
    W = lambda p: {'torso': 0.75, 'hips': 0.25}
    piece(f'mando__strap__girdle__{B_}', face_out(M), W, ink=0.5)
    bars, bands = Mesh(), Mesh()
    for i in range(16):
        a = (i + 0.5) / 16 * math.tau; d = Vector((math.sin(a), 0, math.cos(a))); o = Vector((d.x * (rad(a) + 0.009), y0(a), d.z * (rad(a) + 0.009)))
        bar = loft([[(px, y, pz + 0.001) for px, pz in ((-w, 0), (-w * 0.8, dd), (w * 0.8, dd), (w, 0))] for y, w, dd in ((-0.0335, 0.0145, 0.012), (-0.0315, 0.0165, 0.0165), (0.0315, 0.0165, 0.0165), (0.0335, 0.0145, 0.012))], (0.85, 1.25, 1.0, 1.3))
        bars.join(seat_on(bar, o, d)); bands.join(seat_on(box((0, 0, 0.0095), (0.0385, 0.011, 0.0205), 0.003, 0.9), o, d))
    piece(f'mando__beskar__bars__{B_}', bars.outward(), W, ink=0.45)
    piece(f'mando__strap__loops__{B_}', bands.outward(), W, ink=0.25)

# ================= ON THE WRIST =================
def vambraces():
    for s, x in SIDES:
        L = ARM[s]; W = {f'arm{s}.tw2': 0.5, f'arm{s}.tw1': 0.5}
        rad = lambda t, a: max(L.radius(clamp(t, 0.1, 0.9), a) + 0.009, lerp(0.074, 0.060, smooth(0.25, 0.95, t)) * (abs(math.cos(a)) ** 3.2 + abs(math.sin(a)) ** 3.2) ** (-1 / 3.2) * 0.95)
        put = lambda M, t, a, lift: place(M, L, t, a, lift, rad(t, a))
        cyl = lambda prof, tones, n=14: loft([[(px, y, pz) for px, pz in oval(0, 0, r, r, n, 2)] for y, r in prof], tones)
        across = lambda M: M.moved(lambda q: Vector((q.y, q.x, q.z)))   # (a drum that lies across the arm)
        if x < 0:
            # the grapple: a drum of line between two cheeks, and the claw it throws, folded over the wrist
            V = 'vambrace-grapple'
            piece(f'mando__beskar2__bed__{V}', put(box((0, 0, 0.004), (0.050, 0.150, 0.016), 0.005), 0.56, 1.45, 0.010), W, ink=0.5)
            drum = across(cyl([(-0.017, 0.012)] + [(lerp(-0.016, 0.016, k / 12), 0.0235 if k % 2 else 0.0258) for k in range(13)] + [(0.017, 0.012)], [0.6] + [0.62 if k % 2 else 1.15 for k in range(13)] + [0.6], 16)).moved(lambda q: q + Vector((0, 0.030, 0.034)))
            piece(f'mando__strap__line__{V}', put(drum, 0.56, 1.45, 0.012), W, ink=0.4)
            for k in (-1, 1): piece(f'mando__beskar__cheek{k + 1}__{V}', put(across(cyl(((-0.0035, 0.024), (-0.002, 0.0305), (0.002, 0.0305), (0.0035, 0.024)), (0.8, 1.2, 1.2, 0.9), 16)).moved(lambda q, k=k: q + Vector((k * 0.0205, 0.030, 0.034))), 0.56, 1.45, 0.012), W, ink=0.45)
            piece(f'mando__accent__hub__{V}', put(across(cyl(((-0.026, 0.006), (-0.025, 0.009), (0.025, 0.009), (0.026, 0.006)), (1, 1.2, 1.2, 1), 10)).moved(lambda q: q + Vector((0, 0.030, 0.034))), 0.56, 1.45, 0.012), W, ink=0.3)
            claw = cyl(((-0.030, 0.010), (-0.028, 0.0125), (0.012, 0.0115), (0.020, 0.006)), (0.8, 1.2, 1.0, 0.8), 10)
            for k in range(3):
                a = k / 3 * math.tau + math.pi / 2; c, z = math.cos(a), math.sin(a)
                claw.join(tube([(c * 0.008, -0.026, z * 0.008), (c * 0.024, -0.050, z * 0.024), (c * 0.026, -0.068, z * 0.026), (c * 0.014, -0.084, z * 0.014)], [0.0052, 0.0046, 0.0036, 0.0010], 6, 1.2))
            piece(f'mando__beskar__claw__{V}', put(claw.moved(lambda q: q + Vector((0, -0.026, 0.026))).outward(), 0.56, 1.45, 0.012), W, ink=0.5)
            # the shield: a round projector, five petals about a lit eye
            V = 'vambrace-shield'
            piece(f'mando__beskar2__dish__{V}', put(lathe_z(((0, 0.036), (0.008, 0.0435), (0.014, 0.0425), (0.0165, 0.036), (0.0145, 0.030), (0.010, 0.024)), (0.6, 0.95, 1.3, 1.1, 0.7, 0.5), 22), 0.52, 1.45, 0.010).outward(), W, ink=0.6)
            pet = Mesh()
            for k in range(5):
                a = k / 5 * math.tau + math.pi / 2; q = loft([[(px, py, h) for px, py in ((-w, y0_), (w, y0_), (w * 0.62, y1_), (-w * 0.62, y1_))] for h, w, y0_, y1_ in ((0.012, 0.0125, 0.0115, 0.0345), (0.0205, 0.0115, 0.0125, 0.0335), (0.0225, 0.009, 0.015, 0.031))], (0.6, 1.2, 1.05))
                ca, sa = math.cos(a - math.pi / 2), math.sin(a - math.pi / 2); pet.join(q.moved(lambda v, ca=ca, sa=sa: Vector((v.x * ca - v.y * sa, v.x * sa + v.y * ca, v.z))))
            piece(f'mando__beskar__petals__{V}', put(pet.outward(), 0.52, 1.45, 0.010), W, ink=0.35)
            piece(f'mando__accent__eye__{V}', put(lathe_z(((0.012, 0.0105), (0.021, 0.0095), (0.0245, 0.0055)), (1.0, 1.4, 1.6), 14), 0.52, 1.45, 0.010).outward(), W, ink=0.25)
        else:
            # the dart rack: two ranks of six in a sprung tray, points to the wrist
            V = 'vambrace-darts'
            piece(f'mando__beskar2__tray__{V}', put(box((0, 0, 0.006), (0.078, 0.108, 0.018), 0.005), 0.52, 1.45, 0.010), W, ink=0.6)
            piece(f'mando__beskar__bar__{V}', put(box((0, 0.006, 0.026), (0.086, 0.014, 0.010), 0.003, 1.1), 0.52, 1.45, 0.010), W, ink=0.4)
            shaft, tip = Mesh(), Mesh()
            for r in range(2):
                for i in range(6):
                    o = Vector(((i - 2.5) * 0.0125 + (0.006 if r else 0), 0.014 - r * 0.010, 0.0185 + r * 0.0095))
                    shaft.join(cyl(((-0.046, 0.0034), (0.030, 0.0034), (0.036, 0.0046), (0.052, 0.0046)), (1.0, 1.0, 1.2, 0.8), 6).moved(lambda q, o=o: q + o)); tip.join(cyl(((-0.074, 0.0005), (-0.052, 0.0046), (-0.045, 0.0036)), (1.5, 1.2, 0.9), 6).moved(lambda q, o=o: q + o))
            piece(f'mando__beskar__shafts__{V}', put(shaft.outward(), 0.52, 1.45, 0.010), W, ink=0.2); piece(f'mando__accent__points__{V}', put(tip.outward(), 0.52, 1.45, 0.010), W, ink=0.2)

ONLY = os.environ.get('ONLY', '')
for f in (ruff, pelt, stripe, banner, signets, antlers, ramhorns, transverse, pucks, crossed, ingots, vambraces):
    if not ONLY or f.__name__ in ONLY.split(','): f()
fit_head()

# each prize takes the shadow of what is always there and of itself, never of another prize
MINE = PIECES[len(BASE):]; ALWAYS = {'torso', 'legs', 'cape', ''}
for q in BASE:
    tag = q['name'].split('__')[3]
    if tag not in (ARMS, HELM, HELMS, 'arms-pauldrons') and tag.split('-')[0] not in ALWAYS: q['occlude'] = False
for q in MINE: q['cast'], q['occlude'] = q['occlude'], False
for tag in sorted({q['name'].split('__')[3] for q in MINE}):
    of = [q for q in MINE if q['name'].split('__')[3] == tag]
    for q in of: q['occlude'] = q['cast']
    bake_shadow(only=of)
    for q in of: q['occlude'] = False
PIECES[:] = MINE
export(os.path.abspath(sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(MODEL, 'hero-prizes-mando.glb')))
