# (part of jedi.py) THE CUSTOMIZER'S EXTRAS: scars, tattoos and horns, wrapped forearms, a sash for the plain tunic and
# the plate a Jedi general wore in the Clone Wars.

# ================= MARKINGS: thin films laid on the face =================
FACEN = _calm
def film(name, variant, mat, field, tone=1.0, lift=0.0007, split=3, box_=None):
    """a mark on his skin wherever field(p) > 0 (metres inside its edge; p on the sculpted face, x signed)"""
    V, N, W, F = list(SKIN.v), list(FACEN), [skin_w(o) if BP[o].y > 1.95 else None for o in ids], [f for f in SKIN.f if all(SKIN.v[i].y > 1.95 and (box_ is None or box_(SKIN.v[i])) for i in f)]
    for _ in range(split):
        mid = {}; G = []
        def half(a, b):
            k = (min(a, b), max(a, b))
            if k not in mid: mid[k] = len(V); V.append((V[a] + V[b]) / 2); N.append((N[a] + N[b]).normalized()); W.append(top4({n: (W[a].get(n, 0) + W[b].get(n, 0)) / 2 for n in {*W[a], *W[b]}}))
            return mid[k]
        near = lambda f: max(field(V[i]) for i in f) > -0.012
        for a, b, c in F:
            if near((a, b, c)): x, y, z = half(a, b), half(b, c), half(c, a); G += [(a, x, z), (x, b, y), (z, y, c), (x, y, z)]
        F = G
    fv = {i: field(V[i]) for f in F for i in f}; keep = [f for f in F if max(fv[i] for i in f) > 0]; id_ = sorted({i for f in keep for i in f}); at = {o: n for n, o in enumerate(id_)}; M = Mesh()
    for i in id_: g = fv[i]; M.vert(V[i] + N[i] * lerp(-0.0012, lift, smooth(-0.0012, 0.0004, g)), tone(V[i]) if callable(tone) else tone)
    M.f = [tuple(at[i] for i in f) for f in keep]
    file(f'jedi__{mat}__{name}film__marks-{variant}', M, [W[i] for i in id_], ink=0, occlude=False, ao=0, normals=[N[i] for i in id_])
def seg_d(p, a, b):
    """how far p (x, y) is from the line a-b, and how far along"""
    dx, dy = b[0] - a[0], b[1] - a[1]; t = clamp(((p.x - a[0]) * dx + (p.y - a[1]) * dy) / (dx * dx + dy * dy)); return math.hypot(p.x - a[0] - dx * t, p.y - a[1] - dy * t), t
def stroke(p, pts, w):
    """inside a tapered line drawn over the face"""
    best = -1
    for i in range(len(pts) - 1): d, t = seg_d(p, pts[i], pts[i + 1]); u = (i + t) / (len(pts) - 1); best = max(best, w * (0.35 + 0.65 * math.sin(math.pi * clamp(u, 0.02, 0.98)) ** 0.6) - d)
    return best
ahead = lambda p: p.z > 0.06
off_eye = lambda p, x: not (abs(p.x - 0.0405 * x) < 0.0225 and abs(p.y - 2.1275) < 0.0095)      # (never over the eye itself)
# Anakin's: down through the brow, past the outside of his right eye (the rig's +x), onto the cheek
SCAR = [(0.05, 2.176), (0.055, 2.155), (0.061, 2.135), (0.064, 2.115), (0.061, 2.098)]
film('scar', 'scar', 'skin', lambda p: stroke(p, SCAR, 0.0027) if ahead(p) and off_eye(p, 1) else -1, tone=0.5)
CLAWS = [[(-0.012, 2.196), (-0.028, 2.165), (-0.052, 2.1), (-0.058, 2.075)], [(-0.034, 2.198), (-0.05, 2.165), (-0.069, 2.11), (-0.072, 2.085)], [(0.01, 2.185), (-0.004, 2.15), (-0.022, 2.104), (-0.036, 2.06), (-0.038, 2.03)]]
film('claws', 'scars', 'skin', lambda p: max(stroke(p, c, 0.0027) for c in CLAWS) if ahead(p) and off_eye(p, -1) else -1, tone=0.5)
# a Mirialan's: rows of diamonds over the cheekbones, a line of them down the brow and three on the chin
def diamonds(p, pts, r): return max(r - (abs(p.x - x) * 1.25 + abs(p.y - y)) for x, y in pts)
MIR = [(s * x, y) for s in (-1, 1) for x, y in ((0.052, 2.094), (0.063, 2.099), (0.074, 2.106), (0.058, 2.083), (0.069, 2.088))] + [(0, 2.158), (0, 2.171), (0, 2.184)]
film('mirialan', 'mirialan', 'tattoo', lambda p: max(diamonds(p, MIR, 0.0052), diamonds(p, [(-0.012, 1.998), (0.0, 1.994), (0.012, 1.998)], 0.0045)) if ahead(p) else -1)
# a Zabrak's: bands that follow the bones of the face, and a crown of short horns
ZL = [([(0.006, 2.215), (0.008, 2.19), (0.012, 2.168)], 0.0042), ([(0.03, 2.22), (0.034, 2.195), (0.045, 2.172)], 0.0045), ([(0.06, 2.205), (0.068, 2.18), (0.076, 2.16)], 0.0045),
      ([(0.03, 2.108), (0.047, 2.1), (0.066, 2.1), (0.084, 2.112)], 0.0048), ([(0.04, 2.085), (0.054, 2.066), (0.06, 2.04), (0.058, 2.015)], 0.0045), ([(0.072, 2.08), (0.076, 2.05), (0.072, 2.02)], 0.004), ([(0.012, 2.014), (0.016, 2.0), (0.012, 1.982)], 0.0035)]
film('zabrak', 'zabrak', 'tattoo', lambda p: max(stroke(Vector((abs(p.x), p.y, 0)), c, w) for c, w in ZL) if p.z > 0.03 and off_eye(p, 1) and off_eye(p, -1) else -1)
HO = Mesh()
for az, y, L in [(0, 2.232, 0.034), (24, 2.24, 0.03), (-24, 2.24, 0.03), (52, 2.236, 0.034), (-52, 2.236, 0.034), (86, 2.226, 0.032), (-86, 2.226, 0.032), (122, 2.222, 0.03), (-122, 2.222, 0.03), (160, 2.222, 0.03), (-160, 2.222, 0.03), (0, 2.262, 0.03)]:
    b = scalp(az, y, -0.006); n = (b - Vector((0, 2.17, 0))).normalized(); n = (n + Vector((0, 0.45, 0))).normalized()
    HO.join(tube([b, b + n * 0.012, b + n * (0.012 + L * 0.35), b + n * (0.012 + L * 0.72)], [0.0135, 0.0115, 0.0075, 0.0014], n=7, tone=1.0))
HO.s = [0.75 + 0.5 * smooth(0.0, 0.035, (p - Vector((0, 2.17, 0))).length - 0.115) for p in HO.v]
file('jedi__horn__horns__marks-zabrak', HO, weight={'head': 1}, ink=0.6, occlude=False, ao=0.3)

# ================= WRAPPED FOREARMS: a strip of cloth wound from the wrist to under the sleeve =================
for s, x in SIDES:
    A = K.ARM[s]; T0, T1, TURNS = 0.965, 0.4, 6.5
    lap = lambda a, t: 0.0055 * (1 - ((t - T1) / (T0 - T1) * TURNS + a / math.tau * x) % 1.0)      # (each turn laid over the last: a step that climbs round the arm)
    rows = [(0.395, 0.0)] + [(lerp(T1, T0, k / 40), 0.0125) for k in range(41)] + [(0.972, 0.001)]
    M = sleeve(A, rows, n=22, even=0.25, wave=lap, tones=[0.6] + [1.0] * 41 + [0.6]); M.s = [q * (0.62 if ((A.coords(p)[0] - T1) / (T0 - T1) * TURNS + A.coords(p)[1] / math.tau * x) % 1.0 > 0.86 else 1.0) for q, p in zip(M.s, M.v)]
    file(f'jedi__tabard__wrap{s}__arms-wraps', M, weight=armw, ink=0.6)

# ================= A SASH for the plain tunic: one band from his left shoulder to the right hip, front and back =================
SH = [(-0.02, 1.24, 0.16), (0.03, 1.4, 0.17), (-0.05, 1.6, 0.19), (-0.13, 1.82, 0.14), (-0.165, 1.93, 0.0), (-0.12, 1.84, -0.13), (-0.02, 1.6, -0.16), (0.05, 1.4, -0.14), (0.08, 1.24, -0.12)]
file('jedi__leather__sash__torso-plain', strap(TS, SH, 0.021, thick=0.011, lift=0.02, cols=4, tone=1.35, ease=10), ink=0.6)
c, nn = TS.near(Vector((-0.045, 1.585, 0.2))); file('jedi__trim__sashbuckle__torso-plain', box((0, 0, 0), (0.05, 0.06, 0.014), 0.005).moved(lambda p: c + nn * (0.036 + p.z) + Vector((p.x * 0.9 + p.y * -0.42, p.y * 0.9 + p.x * 0.42, 0))), weight='plate', ink=0.4)

# (this is the first of them, the general's; the others are armour_jedi.py's, a file of their own)
# ================= CLONE WARS ARMOUR: a breastplate and a back plate over the tunic, shoulder bells, forearm guards =================
def shell(outline, at, **kw): return plate(outline, at, back=True, **kw).outward()
FM, BM = face_map(1, 0.3), face_map(-1, 0.3)
RIBS = [(0.0, 1.588), (0.085, 1.578), (0.152, 1.594), (0.15, 1.548), (0.095, 1.5), (0.0, 1.486)]
PEC = [(0.004, 1.795), (0.055, 1.835), (0.115, 1.885), (0.165, 1.875), (0.192, 1.8), (0.196, 1.69), (0.168, 1.618), (0.088, 1.598), (0.004, 1.612)]
BLADE = [(0.02, 1.9), (0.13, 1.905), (0.18, 1.82), (0.188, 1.7), (0.13, 1.64), (0.02, 1.68)]
SPINE = [(0.0, 1.655), (0.012, 1.655), (0.1, 1.62), (0.13, 1.6), (0.1, 1.535), (0.0, 1.52)]
sym = lambda h: h + [(-x, y) for x, y in reversed(h) if x > 0]
# two breast plates meeting at a keel, a rib plate under them; two shoulder-blade plates and a spine plate behind
for s, x in SIDES:
    flip = (lambda o: o) if x > 0 else mirror
    file(f'jedi__clonewar__pec{s}__torso-armour__plate-general', shell(flip(PEC), FM, lift=0.03, thick=0.022, bevel=0.01, crown=0.016, ds=0.024, r=0.016), ink=0.9)
    file(f'jedi__clonewar__blade{s}__torso-armour__plate-general&!robe-outer', shell(flip(BLADE), BM, lift=0.03, thick=0.02, bevel=0.01, crown=0.013, ds=0.026, r=0.018), ink=0.9)
file('jedi__clonewar__ribs__torso-armour__plate-general&!robe-outer', shell(sym(RIBS), FM, lift=0.026, thick=0.018, bevel=0.008, crown=0.006, ds=0.024, r=0.012), ink=0.9)
file('jedi__clonewar__ribsin__torso-armour__plate-general&robe-outer', shell(sym([(x * 0.66, y) for x, y in RIBS]), FM, lift=0.026, thick=0.018, bevel=0.008, crown=0.006, ds=0.024, r=0.012), ink=0.9)
file('jedi__clonewar__spine__torso-armour__plate-general&!robe-outer', shell(sym(SPINE), BM, lift=0.026, thick=0.018, bevel=0.008, crown=0.006, ds=0.026, r=0.012), ink=0.9)
def shoulder_map(s, x, rx=0.120, ry=0.102, rz=0.122, dx=-0.044, dy=-0.004):
    """a dome over the point of the shoulder, close on the sleeve: u round it (0 straight out), v up over it (metres)"""
    c = JOINT[f'arm{s}.sh'] + Vector((dx * x, dy, 0)); R = 0.115
    def f(u, v):
        a, e = u / R, v / R; d = Vector((math.cos(a) * math.cos(e) * x, math.sin(e), math.sin(a) * math.cos(e))) if e >= 0 else Vector((math.cos(a) * x * (1 - 0.1 * e * e), e * 0.98, math.sin(a) * (1 - 0.1 * e * e)))
        return c + Vector((d.x * rx, d.y * ry, d.z * rz)), Vector((d.x / rx, max(0, d.y) / ry, d.z / rz)).normalized()
    return f
BELL = [(-0.112, -0.062, 0.03), (0.0, -0.082, 0.05), (0.112, -0.062, 0.03), (0.138, 0.02, 0.04), (0.108, 0.142, 0.05), (-0.108, 0.142, 0.05), (-0.138, 0.02, 0.04)]
LAMES = [[(-0.1, -0.122, 0.02), (0.0, -0.142, 0.05), (0.1, -0.122, 0.02), (0.106, -0.05), (-0.106, -0.05)], [(-0.086, -0.172, 0.02), (0.0, -0.19, 0.05), (0.086, -0.172, 0.02), (0.092, -0.11), (-0.092, -0.11)]]
GUARD = [(-0.055, 0.125), (0.0, 0.108), (0.055, 0.125), (0.047, 0.262), (0.0, 0.28), (-0.047, 0.262)]
# (they ride the joint that takes half the arm's swing, so they stay over the shoulder however high he reaches)
for s, x in SIDES:
    aw = {f'arm{s}.up1': 0.4, f'arm{s}.shm': 0.6}
    file(f'jedi__clonewar__bell{s}__torso-armour__plate-general&!robe-outer', shell(BELL, shoulder_map(s, x), lift=0.004, thick=0.017, bevel=0.009, crown=0.003, ds=0.019), weight=aw, ink=1.0)
    for k, (o, g) in enumerate(zip(LAMES, (0.116, 0.112))):
        file(f'jedi__clonewar__lame{s}{k or ""}__torso-armour__plate-general&!robe-outer', shell(o, shoulder_map(s, x, g, 0.1, g + 0.004, -0.03), lift=0.0, thick=0.013, bevel=0.006, crown=0.001, ds=0.022, r=0.014), weight={f'arm{s}.up1': 0.7, f'arm{s}.shm': 0.3}, ink=0.8)
    A = K.ARM[s]; am = A.map(centre=math.pi / 2, R=0.07, even=lambda t, a: 0.066 - 0.012 * t)
    file(f'jedi__clonewar__guard{s}__torso-armour__plate-general&!robe-outer', shell(GUARD, am, lift=0.01, thick=0.014, bevel=0.007, crown=0.004, ds=0.02, r=0.012), weight='plate', ink=0.8)
