# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE TROOPER'S PRIZES: what the longer ladders of the ARMORY LOCKER bring him to wear (src/data/trooper-locker.js) and the
# command cloak of his ranks (src/data/rank-looks.js). Writes hero-prizes-trooper.glb, which model/body.js loads beside
# hero-trooper.glb.
#   python tools/blender/prizes_trooper.py        (about 15 seconds; see README.md and trooper/README.md)
#
# It borrows everything trooper/armour.py builds, lays the new pieces on it and takes its shadow, and ships only the new
# ones. A marking is painted twice, on the breast and on the back of the bucket, so it is seen from behind in play.
# ONLY=hand,lamps,... makes just those. The cloak's cloth is hung by the game (model/trooper.js).
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, 'trooper'))
import armour, kit
from armour import *

BASE = list(PIECES)
E = vars(armour); S, F, W = E['BUCKET'], E['CHESTFACE'], HEAD; u, m = S.up, S.metric()
q = lambda pts: [(d, u(y)) for d, y in pts]
X, Y, Z = V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1)
def right(M): M = M.copy(); M[:3, 0] *= np.sign(np.linalg.det(M[:3, :3])); return M      # (never a mirrored frame)

# ================= THE MARKINGS =================
def dome(pts, d0, y0, k=1.0, turn=0.0):
    """a drawing in metres laid on the bucket, its middle at d0 degrees round and y0 up"""
    c, s = math.cos(turn) * k, math.sin(turn) * k; return [(d0 + (a * c - b * s) / m[0], u(y0 + a * s + b * c)) for a, b in pts]
def breast(pts, k=1.0, o=(0.108, 1.745)): return [(-(o[0] - a * k), o[1] + b * k) for a, b in pts]
def painted(slotname, mat, piece, shapes, d0=180, y0=0.262, kb=1.5, kc=1.0, lift=0.0):
    """shapes [(outline, holes)] on the breast and, kb times the size, on the back of the bucket"""
    t = name(mat, piece, 'marking', slotname)
    for P, holes in shapes:
        if kc: film(t, F, breast(P, kc), CHEST, holes=[breast(h, kc) for h in holes], lift=0.0270 + lift, step=0.010)
        if kb: film(t, S, dome(P, d0, y0, kb), W, holes=[dome(h, d0, y0, kb) for h in holes], lift=0.0136 + lift, step=0.010)
round_ = lambda r, n=20, x=0, y=0: [(x + r * math.cos(i / n * math.tau), y + r * math.sin(i / n * math.tau)) for i in range(n)]
def bar(x, y, ang, length, wide, n=7):
    """a stroke with round ends: from (x, y), `ang` degrees off straight up"""
    a = math.radians(ang); d, s = (math.sin(a), math.cos(a)), (math.cos(a), -math.sin(a)); r = wide / 2; out = []
    for i in range(n + 1): t = math.pi * i / n; out.append((x + d[0] * (length + r * math.sin(t)) + s[0] * r * math.cos(t), y + d[1] * (length + r * math.sin(t)) + s[1] * r * math.cos(t)))
    for i in range(n + 1): t = math.pi * i / n; out.append((x - d[0] * r * math.sin(t) - s[0] * r * math.cos(t), y - d[1] * r * math.sin(t) - s[1] * r * math.cos(t)))
    return out
def arm_ring(s, a, b, mat, piece, v, lift):
    B, L = E['tube'](f'arm{s}', 'sh', E['BICEP'], 2.25); film(name(mat, f'{piece}{s}', 'marking', v), B, ring([(0, a * L), (180, a * L)], [(0, b * L), (180, b * L)]), limb_share(f'arm{s}.sh', 0.62), lift=lift, step=0.016, closed=True)

def hand():      # the relief columns' mark: the open hand of the last one he pulled out
    palm = rounded([(-.017, -.032), (.012, -.032), (.0215, -.014), (.0205, .006), (-.0195, .008), (-.0225, -.010)], 0.007)
    painted('hand', 'mark', 'hand', [(palm, [])] + [(bar(*b), []) for b in ((-.0158, .013, -9, .024, .0092), (-.0052, .015, -2, .031, .0096), (.0056, .014, 5, .028, .0092), (.0158, .010, 14, .020, .0082), (-.0235, -.010, -46, .021, .0098))], kb=1.55, kc=1.12)
def campaign():  # a bar for every front: ribbons on the breast, and down the back of the bucket
    for j in range(3):
        for i in range(3):
            x, y, c = -.036 + i * .0255, .020 - j * .0135, (i + j) % 3
            film(name(('mark', 'grey', 'mark')[c], f'ribbon{c}', 'marking', 'campaign'), F, breast([(x, y), (x + .023, y), (x + .023, y + .0110), (x, y + .0110)], 1.05), CHEST, lift=0.0270, step=0.012)
            if c == 2: film(name('grey', 'ribbon3', 'marking', 'campaign'), F, breast([(x + .008, y), (x + .015, y), (x + .015, y + .0110), (x + .008, y + .0110)], 1.05), CHEST, lift=0.0278, step=0.012)
    for i in range(5):
        w = .050 - i * .004; y = .330 - i * .034; film(name('mark', 'fronts', 'marking', 'campaign'), S, rounded(dome([(-w, 0), (w, 0), (w, .019), (-w, .019)], 180, y), 0.003, m=m), W, lift=0.0136, step=0.012)
def scars():     # where a blade nearly had him: two burns across the breast, one over the bucket, one round the arm
    def burn(surf, pts, wide, w, lift, tag):
        film(name('grey', f'burn{tag}', 'marking', 'scars'), surf, stroke(surf, pts, wide), w, lift=lift, step=0.010, shade=0.55); film(name('strap', f'char{tag}', 'marking', 'scars'), surf, stroke(surf, pts, wide * 0.34), w, lift=lift + 0.0009, step=0.010, shade=0.30)
    burn(F, [(-.160, 1.840), (-.100, 1.775), (-.020, 1.700)], .021, CHEST, 0.0272, 'a'); burn(F, [(-.155, 1.775), (-.110, 1.735), (-.060, 1.700)], .014, CHEST, 0.0272, 'b')
    burn(S, dome([(-.095, .080), (-.030, .020), (.060, -.085)], 188, .262), .023, W, 0.0138, 'c'); burn(S, dome([(-.060, .075), (.000, .020), (.050, -.020)], 172, .262), .013, W, 0.0138, 'd')
    B, L = E['tube']('armR', 'sh', E['BICEP'], 2.25); burn(B, [(40, .50 * L), (100, .60 * L), (165, .74 * L)], .018, limb_share('armR.sh', 0.62), 0.0166, 'e')
def vessel():    # the eye that looked out of the Vessel
    lens = lambda w, h, n=16: [(math.cos(i / n * math.pi) * w, math.sin(i / n * math.pi) * h) for i in range(n + 1)] + [(-math.cos(i / n * math.pi) * w, -math.sin(i / n * math.pi) * h) for i in range(1, n)]
    lash = lambda x, y, a, l: [(x - .0055, y), (x + .0055, y), (x + math.tan(math.radians(a)) * l, y + l)]
    rays = [(lash(x, .0200 - abs(x) * .28, a, l), []) for x, a, l in ((-.026, -40, .017), (0, 0, .026), (.026, 40, .017))]; rays += [([(a, -b) for a, b in P], []) for P, _ in rays]
    painted('vessel', 'mark', 'eye', [(lens(.050, .0235), [lens(.038, .0145)])] + rays, kb=1.5, kc=1.0)
    painted('vessel', 'glow', 'iris', [(lens(.0050, .0165)[:17] + lens(.0050, .0165)[17:], [])], kb=1.5, kc=1.0, lift=0.0006)
    painted('vessel', 'mark', 'pupil', [(round_(.0032, 10, x), []) for x in (-.018, .018)], kb=1.5, kc=1.0)
def memorial():  # black for the ones whose tags he carries: round the bucket and round both arms
    film(name('strap', 'mourning', 'marking', 'memorial'), S, ring(q([(0, .322), (180, .300)]), q([(0, .286), (180, .262)])), W, lift=0.0140, step=0.014, closed=True, shade=0.5)
    for y0, y1 in ((.330, .308), (.278, .254)): film(name('mark', 'mourninglines', 'marking', 'memorial'), S, ring(q([(0, y0), (180, y1)]), q([(0, y0 - .005), (180, y1 - .005)])), W, lift=0.0140, step=0.014, closed=True)
    for s, x in SIDES:
        arm_ring(s, .50, .70, 'strap', 'armband', 'memorial', 0.0164)
        for a in (.475, .715): arm_ring(s, a, a + .014, 'mark', f'armline{int(a * 100)}', 'memorial', 0.0164)
def unbroken():  # the squad's own: eight that came back, round the star they went out under
    star = [(math.sin(i * math.pi / 5) * (.0195 if i % 2 == 0 else .0085), math.cos(i * math.pi / 5) * (.0195 if i % 2 == 0 else .0085)) for i in range(10)]
    painted('unbroken', 'mark', 'ring', [(star, [])] + [(round_(.0072, 14, .0365 * math.sin(i * math.pi / 4), .0365 * math.cos(i * math.pi / 4)), []) for i in range(8)], kb=1.5, kc=1.0)

# ================= WHAT CLIPS TO THE BUCKET =================
H = 'hgear'
def lamps():     # a work lamp at each temple, looking where he looks
    for k in (1, -1):
        M = seat(S, k * 74, u(.292), 0.010); box(name('grey', 'lplate', H, 'lamps'), M, (0.046, 0.058, 0.014), W, top=0.86, bevel=0.004, line=0.26, shade=1.3)
        o = shift(M, 0, 0.004, 0.034)[:3, 3]; T = right(frame(o - Z * 0.036, X, Y, Z))
        disc(name('grey', 'lcan', H, 'lamps'), T, [(0.014, 0), (0.021, 0.006), (0.024, 0.016), (0.024, 0.060), (0.029, 0.066), (0.029, 0.080), (0.0245, 0.080), (0.0225, 0.070)], W, seg=18, line=0.30, shade=1.35)
        disc(name('glow', 'llens', H, 'lamps'), shift(T, z=0.067), [(0.0225, 0), (0.0225, 0.004), (0.012, 0.0075)], W, seg=16, line=0)
        disc(name('mark', 'lring', H, 'lamps'), shift(T, z=0.040), [(0.0242, 0), (0.0252, 0.001), (0.0252, 0.009), (0.0242, 0.010)], W, seg=18, line=0.10)
        for z in (0.014, 0.022, 0.030): disc(name('grey', 'lfins', H, 'lamps'), shift(T, z=z), [(0.024, 0), (0.0268, 0.001), (0.0268, 0.004), (0.024, 0.005)], W, seg=16, line=0.10, shade=1.1)
def goggles():   # pushed up on the brow, for sand and for sparks
    strap_ = lambda y0, y1, lift, mat, nm, sh=1.0: plate(name(mat, nm, H, 'goggles'), S, ring(q([(0, y0 + .020), (90, y0 + .006), (180, y0 - .024)]), q([(0, y1 + .020), (90, y1 + .006), (180, y1 - .024)])), W, lift=lift, thick=0.007, bevel=0.002, step=0.016, line=0.26, closed=True, shade=sh)
    strap_(.312, .280, 0.012, 'strap', 'gstrap', 1.5)
    for k in (1, -1):
        M = seat(S, k * 21, u(.318), 0.014)
        disc(name('grey', 'gcup', H, 'goggles'), M, [(0.040, -0.006), (0.042, 0.010), (0.038, 0.026), (0.033, 0.030), (0.029, 0.026)], W, seg=22, line=0.34, shade=1.5)
        disc(name('mark', 'gring', H, 'goggles'), M, [(0.0425, 0.010), (0.0435, 0.012), (0.0425, 0.018), (0.0405, 0.020)], W, seg=22, line=0.10)
        disc(name('visor', 'glens', H, 'goggles'), shift(M, z=0.0205), [(0.030, 0), (0.030, 0.003), (0.018, 0.0065)], W, seg=20, line=0)
        film(name('plate', 'gglint', H, 'goggles'), S, dome([(-.013, .004), (-.004, .015), (.001, .015), (-.010, .001)], k * 21, .318), W, lift=0.0425, step=0.02)
        for d in (56, 100, 140): M2 = seat(S, k * d, u(.302 - d * .00012), 0.018); box(name('grey', 'gclips', H, 'goggles'), M2, (0.012, 0.038, 0.007), W, bevel=0.002, line=0.12, shade=1.5)
    box(name('grey', 'gbridge', H, 'goggles'), seat(S, 0, u(.320), 0.020), (0.026, 0.016, 0.012), W, bevel=0.003, line=0.2, shade=1.4)
def siege():     # plate over the plate: bolted on for the long nights
    bolts = lambda pts, lift: [disc(name('grey', 'sbolts', H, 'siege'), seat(S, d, u(y), lift), [(0.0085, 0), (0.0085, 0.004), (0.0055, 0.0065)], W, seg=8, line=0.10, shade=1.5) for d, y in pts]
    plate(name('plate', 'sbrow', H, 'siege'), S, rounded(q([(-50, .268), (-20, .280), (20, .280), (50, .268), (56, .312), (34, .346), (-34, .346), (-56, .312)]), 0.008, m=m), W, lift=0.014, thick=0.020, bevel=0.006, step=0.014, line=0.42)
    film(name('mark', 'sbrowband', H, 'siege'), S, q([(-46, .292), (46, .292), (47, .306), (-47, .306)]), W, lift=0.0352, step=0.012); bolts([(-46, .324), (46, .324), (-26, .336), (26, .336)], 0.0335)
    for k in (1, -1):
        out = [(k * 66, .285), (k * 72, .330), (k * 112, .322), (k * 124, .250), (k * 118, .110), (k * 92, .070), (k * 70, .120)]
        plate(name('plate', f'sside{"R" if k > 0 else "L"}', H, 'siege'), S, rounded(q(out), 0.010, m=m), W, lift=0.013, thick=0.018, bevel=0.006, step=0.014, line=0.42); bolts([(k * 74, .300), (k * 114, .296), (k * 112, .124), (k * 80, .118)], 0.0305)
        for i in range(3): film(name('grey', 'svents', H, 'siege'), S, q([(k * 82, .218 - i * .026), (k * 108, .218 - i * .026), (k * 108, .206 - i * .026), (k * 82, .206 - i * .026)]), W, lift=0.0322, step=0.012)
    plate(name('plate', 'sneck', H, 'siege'), S, rounded(q([(138, .205), (222, .205), (228, .095), (214, .045), (146, .045), (132, .095)]), 0.010, m=m), W, lift=0.013, thick=0.018, bevel=0.006, step=0.014, line=0.42); bolts([(146, .182), (214, .182), (150, .066), (210, .066)], 0.0305)
    film(name('mark', 'sneckband', H, 'siege'), S, q([(150, .132), (210, .132), (210, .118), (150, .118)]), W, lift=0.0322, step=0.012)
def tagchain():  # the tags he brought home, hung on a chain round the bucket
    y = lambda d: .296 - .030 * abs(((d + 180) % 360) - 180) / 180 - .010 * abs(math.sin(math.radians(d) * 2.5))
    n = 56
    for i in range(n):
        d = i * 360 / n; M = seat(S, d, u(y(d)), 0.0135, spin=(math.pi / 2 if i % 2 else 0))
        disc(name('grey', 'tlinks', H, 'tagchain'), M, [(0.0048, 0), (0.0085, 0.0010), (0.0085, 0.0050), (0.0048, 0.0060)] if i % 2 == 0 else [(0.0040, 0.0010), (0.0065, 0.0020), (0.0065, 0.0070), (0.0040, 0.0080)], W, seg=8, line=0.10, shade=2.0)
    tag = rounded([(-.0125, -.046), (.0125, -.046), (.0125, -.004), (.006, .004), (-.006, .004), (-.0125, -.004)], 0.004)
    for i, (d, t, dy) in enumerate(((112, .10, 0), (138, -.14, -.004), (158, .08, 0), (178, -.05, -.006), (199, .13, -.001), (222, -.10, -.005), (248, .06, 0))):
        M = seat(S, d, u(y(d) - .006 + dy), 0.0175 + (i % 2) * 0.004, spin=t); slab(name('mark' if i == 3 else 'grey', f'tag{"m" if i == 3 else "s"}', H, 'tagchain'), M, tag, 0.0036, W, bevel=0.001, line=0.22, shade=None if i == 3 else 2.0)
        for j in range(3): box(name('strap', 'tagtext', H, 'tagchain'), shift(M, 0, -.016 - j * .008, 0.0018), (0.016 - j * .003, 0.0026, 0.0006), W, line=0, bevel=0, shade=0.7)

# ================= WHAT HE CARRIES =================
P = frame(V3(0, 1.735, -0.168), V3(-1, 0, 0), Y, -Z); B, w = 'backpack', CHEST
def upright(M, x, y, z, lean=0.0, tip=0.0):
    """a frame whose z runs up the pack: for tubes that stand in it. lean: over to one side, tip: out from his back"""
    d = unit(M[:3, 1] * math.cos(lean) + M[:3, 0] * math.sin(lean) + M[:3, 2] * math.sin(tip)); a = unit(np.cross(d, M[:3, 2])); return right(frame(shift(M, x, y, z)[:3, 3], a, np.cross(d, a), d))
def assault():   # low, hard and quick: nothing on it that can catch on a door
    V = 'assault'
    slab(name('plate', 'abody', B, V), shift(P, z=0.044), rounded([(-.112, -.120), (.112, -.120), (.128, -.060), (.128, .080), (.086, .138), (-.086, .138), (-.128, .080), (-.128, -.060)], 0.012), 0.088, w, bevel=0.012, line=0.45)
    slab(name('plate', 'aridge', B, V), shift(P, 0, 0.004, 0.096), rounded([(-.062, -.108), (.062, -.108), (.078, .020), (.050, .112), (-.050, .112), (-.078, .020)], 0.010), 0.024, w, bevel=0.007, line=0.34)
    slab(name('mark', 'aspine', B, V), shift(P, 0, 0.030, 0.1105), rounded([(-.014, -.090), (.014, -.090), (.020, .068), (-.020, .068)], 0.004), 0.007, w, bevel=0.002, line=0.16)
    for k in (1, -1):
        for i in range(3): box(name('grey', 'avents', B, V), shift(P, k * 0.098, 0.056 - i * 0.022, 0.0875), (0.040, 0.012, 0.004), w, line=0, bevel=0)
        T = upright(P, k * 0.142, -0.115, 0.048); disc(name('grey', 'atubes', B, V), T, [(0.012, 0), (0.021, 0.008), (0.021, 0.050), (0.024, 0.054), (0.024, 0.070), (0.021, 0.074), (0.021, 0.190), (0.014, 0.204)], w, seg=16, line=0.30, shade=1.4)
        disc(name('mark', 'atubebands', B, V), shift(T, z=0.120), [(0.0212, 0), (0.0222, 0.001), (0.0222, 0.012), (0.0212, 0.013)], w, seg=16, line=0.08)
        box(name('glow', 'alights', B, V), shift(P, k * 0.050, -0.086, 0.107), (0.020, 0.010, 0.004), w, line=0, bevel=0)
    band(name('grey', 'ahandle', B, V), [shift(P, x, y, 0.045)[:3, 3] for x, y in ((-.052, .132), (-.048, .160), (-.030, .172), (.030, .172), (.048, .160), (.052, .132))], 0.020, 0.010, w, (0, 0, 1), line=0.28, shade=1.3)
def expedition():   # a month of food, a blanket, rope and a lamp
    V = 'expedition'
    slab(name('plate', 'esack', B, V), shift(P, z=0.070), rounded([(-.118, -.165), (.118, -.165), (.136, -.040), (.128, .150), (.090, .196), (-.090, .196), (-.128, .150), (-.136, -.040)], 0.022), 0.140, w, bevel=0.020, line=0.46, shade=0.50)
    slab(name('plate', 'elid', B, V), shift(P, 0, 0.158, 0.088), rounded([(-.132, -.030), (.132, -.030), (.126, .044), (.070, .062), (-.070, .062), (-.126, .044)], 0.014), 0.150, w, bevel=0.014, line=0.40, shade=0.64)
    box(name('plate', 'epocket', B, V), shift(P, 0, -0.082, 0.136), (0.150, 0.120, 0.040), w, top=0.88, bevel=0.012, line=0.34, shade=0.60); box(name('mark', 'epatch', B, V), shift(P, 0, -0.074, 0.1765), (0.052, 0.040, 0.003), w, line=0.08, bevel=0.001)
    for x in (-0.070, 0.070):
        band(name('strap', 'estraps', B, V), [shift(P, x, y, z)[:3, 3] for y, z in ((.215, .06), (.222, .13), (.200, .166), (.120, .168), (.060, .146), (-.020, .146), (-.150, .146))], 0.020, 0.005, w, (1, 0, 0), line=0.12, shade=1.4)
        box(name('grey', 'ebuckles', B, V), shift(P, x, 0.090, 0.156), (0.030, 0.022, 0.010), w, bevel=0.003, line=0.14, shade=2.0)
    R = right(frame(shift(P, 0.165, -0.196, 0.066)[:3, 3], Y, Z, X))      # the blanket, under it
    disc(name('mark', 'eroll', B, V), R, [(0.022, -0.004), (0.046, 0), (0.050, 0.012), (0.047, 0.075), (0.051, 0.10), (0.051, 0.23), (0.047, 0.255), (0.050, 0.318), (0.046, 0.330), (0.022, 0.334)], w, seg=18, line=0.40, shade=0.80)
    for z in (0.080, 0.246): disc(name('strap', 'erollstraps', B, V), shift(R, z=z), [(0.0495, 0), (0.0535, 0.001), (0.0535, 0.013), (0.0495, 0.014)], w, seg=18, line=0.10, shade=1.4)
    C = right(frame(shift(P, 0.142, 0.020, 0.074)[:3, 3], Y, Z, X if P[0, 0] > 0 else -X))      # a coil of rope on one side
    for i in range(3): disc(name('strap', 'erope', B, V), shift(C, z=i * 0.013), [(0.034, 0), (0.044, -0.002), (0.052, 0.0065), (0.044, 0.015), (0.034, 0.013)], w, seg=20, line=0.16, shade=(2.6, 2.2, 2.6)[i])
    T = upright(P, -0.158, -0.060, 0.074)      # the lamp on the other
    disc(name('grey', 'elampcap', B, V), T, [(0.020, 0), (0.026, 0.004), (0.026, 0.014), (0.020, 0.018)], w, seg=14, line=0.24, shade=1.6); disc(name('glow', 'elamp', B, V), shift(T, z=0.018), [(0.019, 0), (0.021, 0.006), (0.021, 0.040), (0.019, 0.046)], w, seg=14, line=0.10)
    disc(name('grey', 'elamptop', B, V), shift(T, z=0.064), [(0.024, 0), (0.026, 0.004), (0.016, 0.016), (0.006, 0.020), (0.006, 0.030)], w, seg=14, line=0.24, shade=1.6)
    for a in range(4): t = a * math.pi / 2 + 0.4; box(name('grey', 'elampbars', B, V), shift(T, 0.0225 * math.cos(t), 0.0225 * math.sin(t), 0.016), (0.004, 0.004, 0.050), w, line=0, bevel=0, shade=1.6)
def hilt(M, kind, V, tag):
    """a lightsaber's hilt standing on its frame's z, 0.27 long: five makes of them"""
    steel = lambda nm, prof, sh=2.0, ln=0.24: disc(name('grey', f'{nm}{tag}', B, V), M, prof, w, seg=14, line=ln, shade=sh)
    dark = lambda nm, prof, ln=0.12: disc(name('strap', f'{nm}{tag}', B, V), M, prof, w, seg=14, line=ln, shade=1.0)
    hue = lambda nm, prof: disc(name('mark', f'{nm}{tag}', B, V), M, prof, w, seg=14, line=0.10)
    if kind == 0: steel('hbody', [(0.011, 0), (0.016, 0.004), (0.016, 0.020), (0.0135, 0.026), (0.0135, 0.175), (0.017, 0.185), (0.017, 0.215), (0.012, 0.225), (0.012, 0.242), (0.0185, 0.252), (0.0185, 0.268), (0.010, 0.268)]); [dark(f'hgrip{i}', [(0.0135, z), (0.0165, z + .002), (0.0165, z + .010), (0.0135, z + .012)]) for i, z in enumerate((.040, .062, .084, .106, .128))]; hue('hband', [(0.0168, .190), (0.0182, .192), (0.0182, .206), (0.0168, .208)])
    if kind == 1: steel('hbody', [(0.012, 0), (0.0175, 0.006), (0.0175, 0.050), (0.0150, 0.056), (0.0150, 0.200), (0.0195, 0.206), (0.0195, 0.262), (0.011, 0.262)], 1.5); dark('hgrip', [(0.0150, .070), (0.0172, .074), (0.0172, .180), (0.0150, .184)]); hue('hband', [(0.0190, .222), (0.0208, .224), (0.0208, .236), (0.0190, .238)])
    if kind == 2: steel('hbody', [(0.006, -.006), (0.019, 0.010), (0.012, 0.030), (0.0125, 0.150), (0.0165, 0.160), (0.0125, 0.170), (0.0125, 0.215), (0.0200, 0.240), (0.0175, 0.266), (0.010, 0.266)], 2.2); hue('hgrip', [(0.0125, .045), (0.0145, .049), (0.0145, .138), (0.0125, .142)])
    if kind == 3:
        dark('hbody', [(0.011, 0), (0.0160, 0.004), (0.0160, 0.210), (0.0185, 0.216), (0.0185, 0.250), (0.011, 0.250)], 0.24); [steel(f'hring{i}', [(0.0160, z), (0.0185, z + .002), (0.0185, z + .010), (0.0160, z + .012)], 2.2, 0.10) for i, z in enumerate((.020, .070, .120, .170))]
        for k in (1, -1): T = right(frame(shift(M, k * 0.014, 0, 0.226)[:3, 3], M[:3, 2], M[:3, 1], M[:3, 0] * k)); disc(name('grey', f'hquillon{tag}', B, V), T, [(0.0095, 0), (0.0095, 0.026), (0.0065, 0.030)], w, seg=10, line=0.18, shade=2.0)
    if kind == 4: steel('hbody', [(0.013, 0), (0.0155, 0.004), (0.0155, 0.045), (0.0115, 0.055), (0.0115, 0.110), (0.0155, 0.120), (0.0155, 0.190), (0.0130, 0.198), (0.0130, 0.236), (0.0165, 0.242), (0.0165, 0.270), (0.009, 0.270)], 2.2); dark('hgrip', [(0.0155, .012), (0.0168, .014), (0.0168, .038), (0.0155, .040)]); hue('hband', [(0.0155, .130), (0.0170, .133), (0.0170, .178), (0.0155, .181)])
def trophy():    # the hilts of the ones who came for him
    V = 'trophy'
    slab(name('plate', 'tbase', B, V), shift(P, 0, -0.050, 0.030), rounded([(-.090, -.110), (.090, -.110), (.120, -.040), (.112, .070), (.060, .108), (-.060, .108), (-.112, .070), (-.120, -.040)], 0.012), 0.060, w, bevel=0.010, line=0.44)
    disc(name('grey', 'thub', B, V), shift(P, 0, -0.075, 0.060), [(0.058, 0), (0.058, 0.016), (0.048, 0.022), (0.030, 0.022)], w, seg=24, line=0.30, shade=1.3); disc(name('mark', 'tboss', B, V), shift(P, 0, -0.075, 0.080), [(0.034, 0), (0.034, 0.006), (0.024, 0.011)], w, seg=20, line=0.14)
    fan = (-56, -28, 0, 28, 56)
    for i, a in enumerate(fan):
        r = math.radians(a); M = upright(P, math.sin(r) * 0.074, -0.075 + math.cos(r) * 0.074, 0.074, lean=r, tip=0.10); hilt(M, (2, 0, 3, 1, 4)[i], V, 'abcde'[i])
        c = shift(M, 0, 0, 0.066); disc(name('grey', 'tclips', B, V), c, [(0.0165, 0), (0.0215, 0.001), (0.0215, 0.013), (0.0165, 0.014)], w, seg=14, line=0.18, shade=1.1)
    arc = [shift(P, math.sin(math.radians(a)) * 0.146, -0.075 + math.cos(math.radians(a)) * 0.146, 0.060)[:3, 3] for a in np.linspace(-72, 72, 19)]
    band(name('grey', 'trail', B, V), arc, 0.020, 0.014, w, P[:3, 2], line=0.30, shade=1.3)
def ammo():      # what the caches held, racked where he can reach it
    V = 'ammo'
    box(name('plate', 'mbase', B, V), P, (0.250, 0.250, 0.050), w, top=0.94, bevel=0.010, line=0.44)
    for i in range(6):
        x = -0.1025 + i * 0.041; T = upright(P, x, -0.150 + 0.012 * (i % 2), 0.076)
        disc(name('grey', 'mshells', B, V), T, [(0.012, 0), (0.0185, 0.004), (0.0185, 0.018), (0.0165, 0.022), (0.0165, 0.262)], w, seg=14, line=0.28, shade=(1.8, 1.4)[i % 2]); disc(name('mark', 'mtips', B, V), shift(T, z=0.262), [(0.0185, 0), (0.0185, 0.010), (0.0150, 0.034), (0.0080, 0.056), (0.0030, 0.064)], w, seg=14, line=0.26)
    for y in (-0.082, 0.050):
        box(name('grey', 'mbars', B, V), shift(P, 0, y, 0.094), (0.262, 0.026, 0.012), w, bevel=0.003, line=0.28, shade=1.1); [box(name('mark', 'mlugs', B, V), shift(P, k * 0.112, y, 0.105), (0.018, 0.018, 0.005), w, bevel=0.002, line=0.08) for k in (1, -1)]
    # a drum of blaster cells low on one side, a grenade can on the other
    R = right(frame(shift(P, 0.150, -0.070, 0.050)[:3, 3], Y, Z, X if P[0, 0] > 0 else -X)); disc(name('plate', 'mdrum', B, V), shift(R, z=-0.026), [(0.040, 0), (0.052, 0.005), (0.052, 0.047), (0.040, 0.052)], w, seg=20, line=0.36); disc(name('mark', 'mdrumface', B, V), shift(R, z=0.026), [(0.026, 0), (0.026, 0.003), (0.012, 0.005)], w, seg=16, line=0.10)
    T = upright(P, -0.152, -0.110, 0.050); disc(name('grey', 'mcan', B, V), T, [(0.020, 0), (0.028, 0.005), (0.028, 0.105), (0.020, 0.112), (0.009, 0.113), (0.009, 0.126)], w, seg=16, line=0.30, shade=1.5); disc(name('mark', 'mcanband', B, V), shift(T, z=0.070), [(0.0282, 0), (0.0292, 0.001), (0.0292, 0.014), (0.0282, 0.015)], w, seg=16, line=0.08)
def medic():     # bacta, bandages and a folded litter
    V = 'medic'
    box(name('plate', 'dcase', B, V), P, (0.236, 0.270, 0.100), w, top=0.92, bevel=0.018, line=0.46); box(name('grey', 'dseam', B, V), shift(P, 0, 0.060, 0.050), (0.232, 0.006, 0.0512), w, line=0, bevel=0, top=0.945)
    for x in (-0.062, 0.062): box(name('grey', 'dlatches', B, V), shift(P, x, 0.058, 0.100), (0.026, 0.034, 0.008), w, bevel=0.003, line=0.16, shade=1.6)
    # the sign: a heartbeat on a disc (no cross: that one belongs to real medics)
    disc(name('mark', 'dsign', B, V), shift(P, 0, -0.045, 0.099), [(0.054, 0), (0.054, 0.004), (0.051, 0.006)], w, seg=28, line=0.14)
    beat = [(-.040, -.004), (-.022, -.004), (-.014, .012), (-.003, -.030), (.008, .032), (.016, -.004), (.040, -.004)]; t = 0.0044
    up = [(x, y + t) for x, y in beat]; dn = [(x, y - t) for x, y in beat]
    for (a, b), (c, d) in zip(zip(up, dn), list(zip(up, dn))[1:]): slab(name('plate', 'dbeat', B, V), shift(P, 0, -0.045, 0.106), [b, d, c, a], 0.005, w, bevel=0, line=0)
    for k in (1, -1):
        T = upright(P, k * 0.144, -0.125, 0.050); disc(name('grey', 'dcaps', B, V), T, [(0.020, 0), (0.027, 0.004), (0.027, 0.022), (0.023, 0.026)], w, seg=16, line=0.24, shade=1.5); disc(name('glow', 'dbacta', B, V), shift(T, z=0.026), [(0.0225, 0), (0.0235, 0.004), (0.0235, 0.112), (0.0225, 0.116)], w, seg=16, line=0.12)
        disc(name('grey', 'dcaps2', B, V), shift(T, z=0.142), [(0.023, 0), (0.027, 0.004), (0.027, 0.020), (0.016, 0.028), (0.008, 0.029), (0.008, 0.040)], w, seg=16, line=0.24, shade=1.5); disc(name('grey', 'dcage', B, V), shift(T, z=0.078), [(0.0236, 0), (0.0256, 0.001), (0.0256, 0.007), (0.0236, 0.008)], w, seg=16, line=0.08, shade=1.5)
    R = right(frame(V3(-0.19, 1.905, -0.215), Z, Y, X))      # the litter: canvas rolled on its two poles
    disc(name('plate', 'dlitter', B, V), shift(R, z=0.030), [(0.026, 0), (0.038, 0.002), (0.040, 0.06), (0.037, 0.16), (0.040, 0.26), (0.038, 0.318), (0.026, 0.320)], w, seg=16, line=0.36, shade=0.70)
    for d in (-0.014, 0.016): disc(name('grey', 'dpoles', B, V), shift(R, d, d * 0.4), [(0.0085, -0.010), (0.0095, -0.006), (0.0095, 0.386), (0.0085, 0.390)], w, seg=10, line=0.20, shade=1.7)
    for z in (0.075, 0.290): disc(name('strap', 'dlitterstraps', B, V), shift(R, z=z), [(0.0385, 0), (0.0425, 0.001), (0.0425, 0.013), (0.0385, 0.014)], w, seg=16, line=0.10, shade=1.4)

# ================= THE COMMAND CLOAK: its rolled collar, the strap round the front and the clasps (the cloth itself hangs in the game) =================
def cloak():
    V, slot = 'command', 'cloak'; vs, fs = [], []
    for p in BASE:      # laid over every chest he can wear
        if p.name.split('__')[3].split('-')[0] == 'torso' and not p.film and 'kpack' not in p.name and 'kcell' not in p.name: k = len(vs); vs += [tuple(x) for x in p.v]; fs += [tuple(i + k for i in f) for f in p.f]
    tree = BVHTree.FromPolygons(vs + [tuple(x) for x in BODY[0]], fs + [tuple(i + len(vs) for i in f) for f in BODY[1]])
    def on(pt, out, lift):
        n = unit(np.array(out, float)); o = np.array(pt, float) + n * 0.16; h = tree.ray_cast(Vector(o), Vector(-n), 0.30)[0]; return (np.array(h) if h is not None else np.array(pt, float)) + n * lift, n
    # the collar: the cloak's edge rolled over itself, from the nape out behind his left shoulder
    path = [on(p, d, 0.012) for p, d in (((.075, 1.925, -.100), (.25, .60, -.75)), ((.035, 1.925, -.108), (.1, .55, -.83)), ((-.020, 1.925, -.112), (0, .5, -.86)), ((-.080, 1.925, -.112), (0, .5, -.86)), ((-.135, 1.920, -.112), (-.05, .55, -.83)), ((-.185, 1.908, -.110), (-.2, .6, -.77)), ((-.225, 1.888, -.104), (-.4, .6, -.7)))]
    pts = [p for p, _ in path]; nrm = [n for _, n in path]; n_ = 26; T = np.linspace(0, 1, n_); K = np.linspace(0, 1, len(pts)); sm = lambda a: np.stack([np.interp(T, K, np.array(a)[:, i]) for i in range(3)], 1)
    C, N = sm(pts), sm(nrm)
    for _ in range(4): C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4
    bm = bmesh.new(); lay = bm.verts.layers.float.new('shade'); rows = []; m_ = 12
    for i in range(n_):
        d = unit(C[min(n_ - 1, i + 1)] - C[max(0, i - 1)]); o = unit(N[i] - d * (N[i] @ d)); a = np.cross(d, o); t = T[i]; r = 0.0245 * (0.35 + 0.65 * math.sin(math.pi * min(1, max(0, t * 0.96 + 0.02))) ** 0.45); row = []
        for j in range(m_):
            q_ = j / m_ * math.tau; f = 1 + 0.13 * math.sin(q_ * 2 + t * 9) + 0.07 * math.sin(q_ * 3 - t * 15); v = bm.verts.new(C[i] + (o * math.cos(q_) * 0.95 + a * math.sin(q_) * 1.35) * r * f); v[lay] = 0.5 * (0.80 + 0.42 * (f - 0.88) / 0.24); row.append(v)
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for j in range(m_): k = (j + 1) % m_; bm.faces.new((a[j], a[k], b[k], b[j]))
    bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    kit._emit(name('cloth', 'croll', slot, V), bm, CHEST, None, 0.40)
    # the strap: from the collar over his right shoulder, across the breast, and up over the left to meet it again
    way = [((.070, 1.930, -.096), (.2, .7, -.7)), ((.105, 1.945, -.050), (.25, .95, -.2)), ((.125, 1.940, .010), (.3, .95, .1)), ((.128, 1.915, .070), (.3, .7, .65)), ((.105, 1.880, .125), (.15, .45, .88)), ((.055, 1.845, .160), (.05, .3, .95)), ((0, 1.832, .172), (0, .25, .97)),
           ((-.055, 1.845, .160), (-.05, .3, .95)), ((-.105, 1.880, .125), (-.15, .45, .88)), ((-.140, 1.915, .070), (-.3, .7, .65)), ((-.158, 1.935, .010), (-.35, .93, .1)), ((-.170, 1.930, -.050), (-.35, .9, -.25)), ((-.180, 1.905, -.100), (-.2, .65, -.72))]
    pts = [on(p, d, 0.004) for p, d in way]; n_ = 44; T = np.linspace(0, 1, n_); K = np.linspace(0, 1, len(pts)); sm = lambda i0: np.stack([np.interp(T, K, np.array([p[i0] for p in pts])[:, i]) for i in range(3)], 1); C, N = sm(0), sm(1); low = C.copy()
    for _ in range(5):
        C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4; under = np.einsum('ij,ij->i', C - low, N); C += N * np.maximum(0, -under)[:, None]
    bm = bmesh.new(); rows = []
    for i in range(n_):
        d = unit(C[min(n_ - 1, i + 1)] - C[max(0, i - 1)]); o = unit(N[i] - d * (N[i] @ d)); a = np.cross(d, o) * 0.011; rows.append([bm.verts.new(C[i] + x) for x in (-a, a, a + o * 0.006, -a + o * 0.006)])
    for a, b in zip(rows, rows[1:]):
        for j in range(4): k = (j + 1) % 4; bm.faces.new((a[j], a[k], b[k], b[j]))
    bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); solid(name('strap', 'cstrap', slot, V), bm, np.eye(4), CHEST, line=0.22, shade=1.5, bevel=0.0015)
    for x in (-1, 1):      # a round clasp either side of the breastbone, the legion's colour in the middle of it
        i = int(n_ * (0.5 - x * 0.135)); d = unit(C[i + 1] - C[i - 1]); o = unit(N[i] - d * (N[i] @ d)); M = right(frame(C[i] + o * 0.004, d, np.cross(o, d), o))
        disc(name('grey', 'cclasp', slot, V), M, [(0.021, 0), (0.023, 0.004), (0.021, 0.009), (0.016, 0.010)], CHEST, seg=20, line=0.28, shade=2.0); disc(name('mark', 'cclaspface', slot, V), shift(M, z=0.0095), [(0.0145, 0), (0.0145, 0.002), (0.0080, 0.005)], CHEST, seg=16, line=0.10)

ONLY = os.environ.get('ONLY', '')
for fn in (hand, campaign, scars, vessel, memorial, unbroken, lamps, goggles, siege, tagchain, assault, expedition, trophy, ammo, medic, cloak):
    if not ONLY or fn.__name__ in ONLY.split(','): fn()

NEW = PIECES[len(BASE):]
slim(PIECES)
if not os.environ.get('FAST'):      # its own creases, look by look: what is worn together shades each other, and the plates under it
    looks = {}
    for p in NEW: looks.setdefault(p.name.split('__')[3], []).append(p)
    under = [p for p in BASE if 'phase2' in p.name.split('__')[3] and p.name.split('__')[3].split('-')[0] in ('torso', 'helmet', 'arms')]
    occlude([([p for p in ps if not p.film], ps + under) for ps in looks.values()], ([], []), reach=0.05, deep=0.55)
PIECES[:] = NEW
out = os.environ.get('OUT') or os.path.join(ROOT, 'src/player/model/hero-prizes-trooper.glb')
tris = finish(rig, out); pack(out)
by = {}
for n, t in tris.items(): by[n.split('__')[3]] = by.get(n.split('__')[3], 0) + t
print(by)
