# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE PHASE II BUCKET (run by armour.py): the helmet of the plain trooper, the captain and the ARC.
from kit import *

HY = 2.03   # the head joint; heights below are over it
ROWS = [  # height: front, side, back
    (-0.060, .146, .134, .178), (-0.030, .150, .134, .168), (0.010, .151, .131, .156), (0.050, .148, .128, .149), (0.10, .145, .127, .148), (0.16, .143, .130, .153), (0.22, .141, .132, .158),
    (0.270, .136, .129, .155), (0.310, .124, .119, .144), (0.345, .102, .099, .122), (0.372, .070, .070, .088), (0.388, .036, .037, .048), (0.394, 0, 0, 0)]
def bucket(press):
    # (run by the distance over the dome rather than the height, so the crown is as finely drawn as the face)
    t, at, rows = 0, [], []
    for i, (y, f, o, b) in enumerate(ROWS):
        if i: t += math.hypot(y - ROWS[i - 1][0], o - ROWS[i - 1][2])
        at.append((t, y)); rows.append((t, f, o, b, o))
    S = Tube((0, HY, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0), rows, 2.35, None, at); S.R = 0.14
    ys, ts = [y for _, y in at], [t for t, _ in at]; S.up = lambda y: float(np.interp(y, ys, ts)); S.hy = lambda t: np.interp(t, ts, ys)
    S.press = lambda d, t: press(d, S.hy(t)); return S

def helmets(E):
    name, HEAD = E['name'], E['HEAD']; W = HEAD; ALL = ('arc', 'phase2', 'captain'); H = 'helmet'
    ab = np.abs
    def press(d, y):
        a = ab(d)
        out = 0.013 * smooth(40, 24, a) * smooth(0.10, 0.03, y)                                  # the jaw juts under the visor
        out -= 0.009 * smooth(23, 28, a) * smooth(66, 60, a) * smooth(0.035, 0.045, y) * smooth(0.128, 0.116, y)   # the hollow cheeks
        out += 0.010 * smooth(76, 60, a) * bump(y - 0.247, 0.018)                                  # the brow over the visor
        out += 0.008 * smooth(66, 76, a) * smooth(120, 108, a) * smooth(0.02, 0.06, y) * smooth(0.30, 0.24, y)     # the ear column
        out -= 0.005 * smooth(118, 126, a) * bump(y - 0.045, 0.006)                                # the line round the nape
        return out
    S = bucket(press); u = S.up; q = lambda pts: [(d, u(y)) for d, y in pts]; m = S.metric(); E['BUCKET'] = S
    # THE VISOR: a wide lens whose ends sweep down over the cheeks, a narrow drop to the mouth
    half = [(0, .070), (4.6, .070), (6.6, .150), (13, .163), (38, .158), (52, .132), (62, .126), (65, .165), (60, .203), (44, .224), (0, .231)]
    visor = rounded(q(mirror(half)), 0.006, m=m); grow = lambda k, p: [(d + k * (1 if d > .1 else -1 if d < -.1 else 0), y + k * .0028 * (1 if y > .18 else -1)) for d, y in p]
    rim = [(-180, -.052), (-140, -.050), (-108, -.030), (-84, -.012), (-58, -.022), (-34, -.046), (-16, -.054), (0, -.054)]; rim = rim + [(-d, y) for d, y in rim[-2::-1]]
    top = S.rows[-1, 0]
    plate(name('plate', 'shell', H, *ALL), S, ring([(0, top), (180, top)], q(rim)), W, holes=[visor], lift=0.0, thick=0.012, bevel=0.0035, step=0.0125, line=0.45, closed=True)
    lens = S.with_(press=lambda d, t: 0 * d)
    plate(name('visor', 'lens', H, *ALL), lens, q(mirror(grow(2.4, half))), W, lift=0.0, thick=0.003, bevel=0, step=0.016, line=0)
    # a comic-book glint across the lens
    for a, b in ((18, 26), (29, 32)): film(name('grey', 'glint', H, *ALL), lens, q([(a - 5, .168), (b - 5, .168), (b, .216), (a, .216)]), W, lift=0.0036, shade=2.0)
    film(name('grey', 'visorrim', H, 'phase2'), S, rounded(q(mirror(grow(1.8, half))), 0.007, m=m), W, holes=[visor], lift=0.0126, step=0.012)
    # the brow plate: the hard ledge over the lens
    brow = [(0, .238), (44, .232), (62, .211), (68, .176), (74, .176), (72, .226), (52, .256), (24, .268), (0, .270)]
    plate(name('plate', 'brow', H, *ALL), S, rounded(q(mirror(brow)), 0.006, m=m), W, lift=0.010, thick=0.010, bevel=0.0035, step=0.013, line=0.3)
    # THE MOUTH: a downturned vent, three teeth a side
    frown = [(0, .046), (12, .040), (26, .004), (30, -.012), (22, -.016), (13, .010), (0, .022)]
    film(name('grey', 'frown', H, *ALL), S, rounded(q(mirror(frown)), 0.004, m=m), W, lift=0.0128, step=0.01, shade=0.6)
    for d in (7, 14, 21):
        y = {7: .033, 14: .024, 21: .002}[d]
        for k in (1, -1): box(name('plate', 'teeth', H, *ALL), seat(S, k * d, u(y), 0.011, spin=-k * (0.15 + d * .014)), (0.0055, 0.026, 0.006), W, line=0, bevel=0.0015)
    for k in (1, -1):
        # the two breathers on the chin, and the six slots along each jaw
        M = seat(S, k * 19, u(-.030), 0.006)
        disc(name('plate', 'breathers', H, *ALL), M, [(0.021, 0), (0.0215, 0.012), (0.019, 0.016), (0.014, 0.016)], W, seg=18, line=0.24)
        disc(name('grey', 'breathercores', H, *ALL), shift(M, z=0.0145), [(0.0145, 0), (0.0145, 0.0025), (0.006, 0.0035)], W, seg=14, line=0, shade=0.8)
        for i in range(6): film(name('grey', 'jawslots', H, *ALL), S, rounded(q([(k * (34 + i * 5), -.016 + i * .001), (k * (36.4 + i * 5), -.016 + i * .001), (k * (36.4 + i * 5), .022 + i * .001), (k * (34 + i * 5), .022 + i * .001)]), 0.002, m=m), W, lift=0.0128, step=0.014)
        # the cheek: its rim drawn round, a small fitting set in it
        cheek = [(k * 27, .044), (k * 27, .118), (k * 38, .126), (k * 61, .108), (k * 61, .044)]
        film(name('grey', 'cheeklines', H, *ALL), S, stroke(S, q(cheek + cheek[:1]), 0.0036, taper=False), W, lift=0.0128, step=0.01)
        box(name('grey', 'cheekvents', H, *ALL), seat(S, k * 44, u(.070), 0.012), (0.030, 0.007, 0.004), W, line=0, bevel=0.001); box(name('grey', 'cheekvents', H, *ALL), seat(S, k * 44, u(.086), 0.012), (0.030, 0.007, 0.004), W, line=0, bevel=0.001)
        film(name('mark', 'cheeks', H, 'arc'), S, rounded(q([(k * 30, .050), (k * 30, .113), (k * 38, .119), (k * 58, .103), (k * 58, .050)]), 0.004, m=m), W, lift=0.0124, step=0.012)
        # the ear: a stepped cap, a slot over and under it
        M = seat(S, k * 90, u(.13), 0.010)
        disc(name('grey', 'earcaps', H, *ALL), M, [(0.038, 0), (0.038, 0.008), (0.032, 0.013), (0.022, 0.013), (0.020, 0.008)], W, seg=20, line=0.28, shade=1.5)
        disc(name('plate', 'earcores', H, *ALL), shift(M, z=0.007), [(0.018, 0), (0.018, 0.007), (0.014, 0.010)], W, seg=14, line=0)
        for y in (.052, .208): film(name('grey', 'earslots', H, *ALL), S, rounded(q([(k * 82, y), (k * 98, y), (k * 98, y + .010), (k * 82, y + .010)]), 0.003, m=m), W, lift=0.0128)
        # three louvres behind each ear, and the line where the skirt is joined on
        for i in range(3): film(name('grey', 'louvres', H, *ALL), S, rounded(q([(k * 126, .085 + i * .022), (k * 156, .085 + i * .022), (k * 154, .095 + i * .022), (k * 128, .095 + i * .022)]), 0.003, m=m), W, lift=0.0128)
        film(name('grey', 'napeline', H, *ALL), S, stroke(S, q([(k * 122, .045), (k * 150, .045), (k * 180, .045)]), 0.0045), W, lift=0.0134)
    # THE FIN over the crown, from the brow to the back: low on every bucket, tall on an ARC's
    def fin(h):
        ang = [(0, y) for y in np.linspace(.285, .3935, 9)] + [(180, y) for y in np.linspace(.3935, .27, 9)]
        base = S([(d, u(y)) for d, y in ang], 0.006); tip = [S([(d, u(y))], 0.012 + h * math.sin(math.pi * min(1, (i + 0.6) / 17.4)) ** 0.7)[0] for i, (d, y) in enumerate(ang)]
        return [(p[2], p[1]) for p in base] + [(p[2], p[1]) for p in tip[::-1]]
    Z = frame(V3(0, 0, 0), V3(0, 0, 1), V3(0, 1, 0), V3(1, 0, 0))
    slab(name('plate', 'fin', H, 'phase2', 'captain'), Z, fin(0.010), 0.016, W, bevel=0.003, line=0.3)
    slab(name('mark', 'crest', H, 'arc'), Z, fin(0.030), 0.018, W, bevel=0.004, line=0.36)
    # ---- the ranks' gear and paint ----
    # the rangefinder on its stalk over the left ear
    e = S([[-90, u(.13)]], 0.022)[0]; R = frame(e, V3(0, 0, 1), V3(0, 1, 0), V3(-1, 0, 0)); V = ('arc', 'captain')
    disc(name('grey', 'hinge', H, *V), R, [(0.020, 0), (0.020, 0.010), (0.015, 0.014)], W, seg=16, line=0.24, shade=1.6)
    slab(name('grey', 'stalk', H, *V), shift(R, z=0.008), [(-.010, -.004), (.010, -.004), (.007, .16), (.007, .275), (-.007, .275), (-.007, .16)], 0.010, W, line=0.24, shade=1.4)
    box(name('grey', 'finder', H, *V), shift(R, 0.018, 0.268, -0.004), (0.078, 0.028, 0.024), W, top=0.92, line=0.26, shade=1.4)
    box(name('mark', 'findertip', H, *V), shift(R, 0.052, 0.268, -0.002), (0.010, 0.024, 0.020), W, line=0, bevel=0.002)
    # the legion paint round the T, for both; the captain's jaig eyes; the ARC's stripe up over the crown
    film(name('mark', 'visorpaint', H, *V), S, rounded(q(mirror(grow(5.0, [(d, y) for d, y in half if y < .20 or d > 50] + [(44, .222), (0, .229)]))), 0.007, m=m), W, holes=[visor], lift=0.0126, step=0.011)
    film(name('mark', 'browpaint', H, 'captain'), S, rounded(q(mirror([(0, .245), (40, .240), (57, .221), (64, .196), (68, .196), (66, .222), (48, .249), (22, .261), (0, .263)])), 0.004, m=m), W, lift=0.0212, step=0.012)
    for k in (1, -1):
        jaig = [(k * 7, .284), (k * 20, .276), (k * 36, .283), (k * 46, .312), (k * 33, .300), (k * 21, .297), (k * 12, .312)]
        film(name('mark', 'jaig', H, 'captain'), S, q(jaig), W, lift=0.0128, step=0.012); film(name('mark', 'jaig', H, 'captain'), S, q([(k * 1.5, .287), (k * 5, .295), (k * 1.5, .312)]), W, lift=0.0128, step=0.012)
        film(name('mark', 'crownstripe', H, 'arc'), S, q([(k * 9, .276), (k * 24, .274), (k * 27, .31), (k * 32, .34), (k * 13, .34), (k * 10, .31)]), W, lift=0.0128, step=0.012)

def phase1(E):
    """the PHASE I bucket: the first issue. A tall fin from brow to nape, a plain T across the face, cheeks that swell out
       round the drop and a flared skirt"""
    name, W = E['name'], E['HEAD']; V, H = 'phase1', 'helmet'; ab = np.abs
    def press(d, y):
        a = ab(d); out = 0.015 * smooth(9, 17, a) * smooth(64, 46, a) * smooth(-0.03, 0.03, y) * smooth(0.150, 0.118, y)   # the cheeks
        out += 0.010 * smooth(-0.005, -0.045, y) * smooth(30, 70, a)                                                        # the skirt's flare
        out += 0.007 * smooth(80, 64, a) * bump(y - 0.238, 0.018); return out
    S = bucket(press); u = S.up; q = lambda pts: [(d, u(y)) for d, y in pts]; m = S.metric(); top = S.rows[-1, 0]
    half = [(0, .016), (4.8, .016), (5.6, .140), (11, .154), (40, .150), (62, .140), (69, .152), (70, .190), (60, .206), (30, .214), (0, .215)]
    visor = rounded(q(mirror(half)), 0.005, m=m); grow = lambda k: [(d + k * (1 if d > .1 else 0), y + k * .0026 * (1 if y > .17 else -1)) for d, y in half]
    r = [(-180, -.052), (-140, -.052), (-108, -.046), (-84, -.040), (-58, -.040), (-34, -.046), (-16, -.050), (0, -.050)]; r = r + [(-d, y) for d, y in r[-2::-1]]
    plate(name('plate', 'p1shell', H, V), S, ring([(0, top), (180, top)], q(r)), W, holes=[visor], lift=0.0, thick=0.012, bevel=0.0035, step=0.0135, line=0.45, closed=True)
    lens = S.with_(press=lambda d, t: 0 * d); plate(name('visor', 'p1lens', H, V), lens, q(mirror(grow(2.4))), W, lift=0.0, thick=0.003, bevel=0, step=0.016, line=0)
    for a, b in ((18, 26), (29, 32)): film(name('grey', 'p1glint', H, V), lens, q([(a - 5, .160), (b - 5, .160), (b, .204), (a, .204)]), W, lift=0.0036, shade=2.0)
    # the legion colour round the T, and the brow band over it
    film(name('mark', 'p1rim', H, V), S, rounded(q(mirror(grow(4.0))), 0.006, m=m), W, holes=[visor], lift=0.0126, step=0.012)
    plate(name('plate', 'p1brow', H, V), S, rounded(q(mirror([(0, .224), (32, .223), (62, .214), (78, .196), (80, .224), (60, .248), (30, .256), (0, .257)])), 0.006, m=m), W, lift=0.010, thick=0.010, bevel=0.0035, step=0.014, line=0.3)
    for k in (1, -1):
        film(name('grey', 'p1lines', H, V), S, stroke(S, q([(k * 60, .128), (k * 52, .06), (k * 42, -.004), (k * 30, -.040)]), 0.0048), W, lift=0.0128, step=0.01)
        for i in range(4): film(name('grey', 'p1slots', H, V), S, stroke(S, q([(k * 15, .050 - i * .017), (k * (35 - i * 2), .048 - i * .017)]), 0.0065, taper=False), W, lift=0.0128, step=0.012)
        M = seat(S, k * 90, u(.13), 0.010); disc(name('plate', 'p1ears', H, V), M, [(0.040, 0), (0.040, 0.010), (0.034, 0.015), (0.020, 0.015), (0.018, 0.009)], W, seg=20, line=0.3); disc(name('grey', 'p1earcores', H, V), shift(M, z=0.008), [(0.017, 0), (0.017, 0.006), (0.012, 0.009)], W, seg=14, line=0)
        for y in (.052, .208): film(name('grey', 'p1slots', H, V), S, rounded(q([(k * 82, y), (k * 98, y), (k * 98, y + .010), (k * 82, y + .010)]), 0.003, m=m), W, lift=0.0128)
        film(name('grey', 'p1lines', H, V), S, stroke(S, q([(k * 104, .022), (k * 140, .012), (k * 180, .012)]), 0.0048), W, lift=0.0132)
    ang = [(0, y) for y in np.linspace(.262, .3935, 12)] + [(180, y) for y in np.linspace(.3935, .07, 18)]
    base = [S([(d, u(y))], 0.006)[0] for d, y in ang]; tip = [S([(d, u(y))], 0.014 + 0.036 * math.sin(math.pi * min(1, (i + .5) / 29.5) ** .7) ** .6)[0] for i, (d, y) in enumerate(ang)]
    slab(name('plate', 'p1fin', H, V), frame(V3(0, 0, 0), V3(0, 0, 1), V3(0, 1, 0), V3(1, 0, 0)), [(p[2], p[1]) for p in base] + [(p[2], p[1]) for p in tip[::-1]], 0.015, W, bevel=0.004, line=0.4)
