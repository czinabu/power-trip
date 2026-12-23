# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE BOSSES' OWN PLATES, worn over a hero's armour (npc.glb set 'boss'; enemies/mesh.js commander, magistrate):
# 'warlord', the Iron Magistrate's cuirass, stacked pauldrons, tassets and crown over the Mandalorian's beskar; 'rig', 'kama'
# and 'halfcape', the Marshal's signal pack, hip cloths and shoulder cape over the clone's plate. bosses(NPC) -> as droid.py droids
import math
from kitlib import *
import kitlib
from droid import ell, stack, rod, disc

def shell(rows, a0, a1, n=14, th=.014, pleat=None):
    """a curved sheet standing round an upright: rows (height, middle x, middle z, half-width, half-depth), from angle a0
    to a1 (degrees: 0 is forward, 90 is +x). pleat(angle, row) -> how far a fold stands out, as a share"""
    def ring(r, i_, inset):
        y, cx, cz, w, d = r
        return [Vector((cx + math.sin(a) * (w * (1 + (pleat(a, i_) if pleat else 0)) - inset), y, cz + math.cos(a) * (d * (1 + (pleat(a, i_) if pleat else 0)) - inset))) for a in (math.radians(a0 + (a1 - a0) * i / n) for i in range(n + 1))]
    M = Mesh(); A = [M.ring(ring(r, i, 0)) for i, r in enumerate(rows)]; B = [M.ring(ring(r, i, th), .7) for i, r in enumerate(rows)]
    for u, v in zip(range(len(rows) - 1), range(1, len(rows))):
        M.bridge(A[u], A[v], closed=False); M.bridge(B[v], B[u], closed=False)
        M.f.append((A[u][0], A[v][0], B[v][0], B[u][0])); M.f.append((B[u][-1], B[v][-1], A[v][-1], A[u][-1]))
    M.bridge(B[0], A[0], closed=False); M.bridge(A[-1], B[-1], closed=False)
    return M.outward()
def emblem(pts, c, th, tilt=0.0):
    """a flat badge: points (x, y) from its middle c, standing th out of the plate it is on"""
    R = lambda s, z: [Vector((c[0] + x * s, c[1] + y * s, c[2] + z - y * s * tilt)) for x, y in pts]
    return loft([R(1, 0), R(1, th * .6), R(.9, th)])

def bosses(NPC):
    out = []
    def add(part, key, name, M, w): out.append(('boss', key, name, part, M, w))
    W = lambda *a: add('warlord', *a)
    chest, head = {'chest': 1}, {'head': 1}
    C = [(1.335, .188, .200, .170), (1.35, .200, .214, .182), (1.42, .226, .234, .198), (1.52, .256, .248, .212), (1.64, .276, .250, .216), (1.74, .258, .224, .204), (1.80, .205, .182, .176), (1.825, .165, .150, .155)]
    W('armor', 'cuirass', stack(C, n=26, e=2.7), chest)
    W('gold', 'rim', stack([(1.322, .196, .208, .176), (1.33, .206, .219, .186), (1.356, .210, .224, .190), (1.364, .202, .216, .183)], n=26, e=2.7), chest)
    W('armor2', 'keel', loft([[Vector((x * w, y, z + (.013 if abs(x) < .5 else -.012))) for x in (-1, -.35, .35, 1)] + [Vector((w * .8, y, z - .05)), Vector((-w * .8, y, z - .05))] for y, w, z in ((1.375, .030, .226), (1.46, .040, .243), (1.56, .046, .252), (1.70, .075, .240), (1.755, .090, .216))]), chest)
    skull = [(0, .070), (.030, .062), (.044, .036), (.078, .050), (.098, .018), (.092, -.040), (.076, .004), (.050, .006), (.034, -.016), (.028, -.060), (.012, -.082)]
    W('gold', 'sigil', emblem([p for p in skull] + [(-x, y) for x, y in skull[:0:-1]], (0, 1.62, .262), .012), chest)
    for x in (-1, 1): W('black', 'sigileye', emblem([(-.009, -.009), (.009, -.004), (.010, .010), (-.008, .006)], (x * .019, 1.632, .2735), .003), chest)
    W('armor2', 'collar', shell([(1.795, 0, -.005, .215, .185), (1.86, 0, -.008, .196, .190), (1.935, 0, -.010, .204, .208), (1.985, 0, -.014, .216, .226)], 32, 328, 26, .020), chest)
    W('gold', 'collarrim', shell([(1.975, 0, -.014, .219, .229), (1.992, 0, -.014, .222, .232)], 32, 328, 26, .026), chest)
    for s, x in SIDES:
        A, T = f'arm{s}', f'thigh{s}'; arm, hip = {A: .75, 'chest': .25}, {T: .45, 'body': .55}; a, b = (12, 168) if x > 0 else (192, 348)
        # three lames down the shoulder, each tucked under the one above, gold at the edge of the top one
        for i, (y, w, d, key) in enumerate(((1.575, .150, .165, 'armor2'), (1.665, .158, .180, 'armor2'))):
            W(key, f'lame{i}{s}', shell([(y, x * .285, 0, w, d), (y + .012, x * .285, 0, w + .004, d + .004), (y + .075, x * .283, 0, w - .008, d - .010), (y + .12, x * .278, 0, w - .040, d - .040)], a - 14, b + 14, 16, .016), arm)
        W('armor', 'bell' + s, stack([(1.745, .178, .200), (1.755, .184, .206), (1.81, .172, .192), (1.862, .138, .154), (1.895, .086, .100), (1.905, .030, .040)], cx=x * .262, n=20), arm)
        W('gold', 'bellrim' + s, stack([(1.738, .182, .204), (1.746, .191, .213), (1.768, .191, .213), (1.776, .183, .205)], cx=x * .262, n=20), arm)
        W('armor2', 'neckguard' + s, shell([(1.86, x * .20, -.005, .030, .130), (1.93, x * .212, -.010, .034, .118), (1.968, x * .218, -.014, .032, .086)], a, b, 10, .014), {'chest': .7, A: .3})
        W('armor', 'tasset' + s, shell([(1.065, x * .06, .0, .178, .185), (.96, x * .066, .004, .200, .205), (.82, x * .076, .010, .204, .212), (.725, x * .080, .012, .190, .204)], *((8, 84) if x > 0 else (276, 352)), 10, .018), hip)
        W('gold', 'tassetrim' + s, shell([(.748, x * .080, .012, .198, .212), (.715, x * .080, .012, .193, .207)], *((6, 86) if x > 0 else (274, 354)), 10, .026), hip)
        W('armor2', 'sidetasset' + s, shell([(1.06, x * .07, -.01, .170, .160), (.94, x * .085, -.012, .188, .170), (.80, x * .095, -.015, .186, .168)], *((88, 150) if x > 0 else (210, 272)), 8, .016), hip)
    # the crown: a band of gold round the brow, short beskar blades standing off it, and a fin of gold over the skull
    W('gold', 'band', shell([(2.196, 0, .002, .141, .172), (2.202, 0, .002, .146, .177), (2.226, 0, .002, .143, .174), (2.232, 0, .002, .137, .168)], -180, 180, 28, .020), head)
    for i in range(9):
        a = math.radians((i - 4) * 21); h = (.120, .100, .094, .080, .066)[abs(i - 4)]; c = Vector((math.sin(a) * .140, 2.216, .002 + math.cos(a) * .171)); t = Vector((math.cos(a), 0, -math.sin(a))); n_ = Vector((math.sin(a), 0, math.cos(a)))
        W('gold' if i == 4 else 'armor2', f'blade{i}', loft([[c + n_ * (k * .5 + o * .006) + t * (q * w) + Vector((0, k * h / .02 * .5, 0)) for q, o in ((-1, 0), (0, 1.2), (1, 0), (0, -.8))] for k, w in ((0, .013), (.008, .017), (.022, .012), (.040, .0015))]), head)
    arc = [(2.250, .150, .010), (2.318, .118, .040), (2.352, .052, .056), (2.352, -.030, .066), (2.318, -.102, .070), (2.235, -.152, .062), (2.130, -.166, .036)]
    R = []
    for i, (y, z, h) in enumerate(arc):
        v = Vector((0, y - 2.17, z)).normalized(); b_, t_ = Vector((0, y, z)) - v * .03, Vector((0, y, z)) + v * h
        R.append([b_ + Vector((-.013, 0, 0)), b_ + Vector((.013, 0, 0)), t_ + Vector((.005, 0, 0)), t_ + Vector((-.005, 0, 0))])
    W('gold', 'fin', loft(R), head)
    # ---------- the Marshal ----------
    G = lambda *a: add('rig', *a)
    G('armor2', 'case', box((0, 1.60, -.272), (.27, .30, .115), .022, taper=.9), chest)
    G('armor', 'lid', box((0, 1.60, -.334), (.19, .21, .020), .008, taper=.9), chest)
    G('gold', 'strip', box((0, 1.728, -.318), (.21, .022, .030), .006), chest)
    for x in (-1, 1): G('metal', 'cell', rod((x * .152, 1.50, -.268), (x * .152, 1.70, -.268), .026, n=10), chest); G('black', 'clip', box((x * .150, 1.60, -.268), (.062, .026, .062), .006), chest)
    for i in range(3): G('black', 'vent', box((0, 1.645 - i * .024, -.345), (.11, .010, .010), .002), chest)
    G('metal', 'mast', rod((.115, 1.73, -.272), (.145, 2.32, -.335), .0095, .0050), chest); G('black', 'mastfoot', rod((.114, 1.72, -.271), (.118, 1.80, -.279), .020, .015), chest)
    for s, x in SIDES:
        hip = {f'thigh{s}': .4, 'body': .6}; span = (34, 128) if x > 0 else (232, 326); fold = lambda a, i: .030 * i * math.cos(a * 11) / 3
        add('kama', 'armor2', 'flap' + s, shell([(1.105, x * .02, .0, .222, .182), (.98, x * .03, .0, .240, .205), (.80, x * .045, .0, .262, .232), (.62, x * .06, .0, .280, .255)], *span, 14, .014, fold), hip)
        add('kama', 'gold', 'hem' + s, shell([(.665, x * .056, .0, .2795, .2555), (.612, x * .061, .0, .285, .260)], *span, 14, .020, lambda a, i: .030 * math.cos(a * 11)), hip)
    add('halfcape', 'rag', 'halfcape', shell([(1.862, -.175, -.02, .120, .130), (1.79, -.175, -.03, .175, .195), (1.62, -.19, -.04, .225, .240), (1.42, -.19, -.05, .244, .270), (1.22, -.18, -.06, .252, .292), (1.13, -.18, -.06, .256, .298)], 150, 250, 20, .012, lambda a, i: .05 * min(1, i / 2) * math.cos(a * 10)), chest)
    done = []
    for part in ('warlord', 'rig', 'kama', 'halfcape'):
        kitlib.PIECES[:] = [dict(M=q[4], occlude=True, ao=1.0) for q in out if q[3] == part]; kitlib.bake_shadow(reach=.09, rays=20)
    kitlib.PIECES[:] = []
    for set_, key, name, part, M, w in out: done.append((f'{set_}__{key}__{name}__{part}', M.v, M.f, [w] * len(M.v), M.s))
    return done
