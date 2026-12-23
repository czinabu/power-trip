# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE DROIDS, modelled straight onto the NPC's own joints (npc.py NPC: arms hanging, feet on the ground) for npc.glb: 'b1',
# the skinny battle droid with a long bill of a head, and 'magna', the cloaked guard with a skull of a face. Every plate
# rides one joint (they are machines: nothing bends but the hoses). droids(NPC) -> [(set, colour key, name, part, Mesh, weights)]
import math
from kitlib import *
import kitlib

def ell(y, cx, cz, w, d, n=14, e=2.6, back=None): return [Vector((x, y, z)) for x, z in oval(cx, cz, w, d, n, e, back)]
def stack(rows, cx=0.0, n=14, e=2.6):
    """a body turned on the upright: rows (height, half-width, half-depth[, depth behind[, middle z]])"""
    return loft([ell(r[0], cx, r[4] if len(r) > 4 else 0.0, r[1], r[2], n, e, r[3] if len(r) > 3 else None) for r in rows])
def nose(rows, n=12, e=2.6):
    """a body turned on the way forward: rows (z, middle height, half-width, half-height)"""
    return loft([[Vector((x, y + h, z)) for x, h in oval(0, 0, w, t, n, e)] for z, y, w, t in rows])
def disc(c, r, wide, n=14, bevel=.006):
    """a joint's drum, its axle across"""
    return loft([[Vector((c[0] + x, c[1] + math.cos(i / n * math.tau) * q, c[2] + math.sin(i / n * math.tau) * q)) for i in range(n)] for x, q in ((-wide, r - bevel), (-wide + bevel, r), (wide - bevel, r), (wide, r - bevel))])
def rod(a, b, r0, r1=None, n=8): return tube([a, b], [r0, r1 if r1 is not None else r0], n)
def ribs(a, b, r, k, n=10):
    """a ribbed hose from a to b"""
    a, b = Vector(a), Vector(b); path, rad = [], []
    for i in range(k * 2 + 1): path.append(a.lerp(b, i / (k * 2))); rad.append(r if i % 2 else r * .74)
    return tube(path, rad, n)

def droids(NPC):
    out = []
    def add(set_, key, name, M, w, part='base'): out.append((set_, key, name, part, M, w))
    waist = lambda p: top4({'body': 1 - smooth(1.0, 1.16, p.y), 'chest': smooth(1.0, 1.16, p.y)})
    neck = lambda p: top4({'chest': 1 - smooth(1.86, 1.98, p.y), 'head': smooth(1.86, 1.98, p.y)})
    # ---------- the battle droid ----------
    b = lambda *a, **k: add('b1', *a, **k)
    b('armor2', 'pelvis', stack([(.86, .045, .05), (.90, .115, .072), (.98, .125, .078), (1.02, .085, .062)]), {'body': 1})
    b('armor', 'cod', box((0, .915, .072), (.085, .11, .03), .008, taper=.6), {'body': 1})
    b('metal', 'spine', ribs((0, 1.0, -.01), (0, 1.32, -.015), .034, 6), waist)
    for x in (-1, 1): b('metal', 'piston' + 'LR'[x > 0], rod((x * .055, 1.0, .02), (x * .075, 1.33, .03), .010), waist)
    # the trunk: a keel of a chest, wide at the shoulder, cut away under it, a ridge down the front
    b('armor', 'trunk', stack([(1.27, .062, .058, .05), (1.33, .105, .082, .07), (1.46, .158, .108, .085), (1.62, .198, .116, .092), (1.72, .206, .102, .09), (1.785, .168, .076, .076), (1.80, .10, .055, .06)], n=18, e=3.0), {'chest': 1})
    b('armor2', 'keel', loft([[Vector((x * w, y, z + (.014 if abs(x) < .5 else 0))) for x in (-1, -.4, .4, 1)] + [Vector((w * .8, y, z - .03)), Vector((-w * .8, y, z - .03))] for y, w, z in ((1.30, .018, .076), (1.46, .030, .112), (1.62, .036, .120), (1.74, .030, .104))]), {'chest': 1})
    for x in (-1, 1):
        for i in range(3): b('black', 'vent', box((x * .115, 1.60 - i * .032, .107 - i * .002), (.070, .013, .016), .003, turn=x * .16), {'chest': 1})
    b('armor2', 'collar', stack([(1.775, .125, .085), (1.80, .13, .088), (1.825, .085, .066)]), {'chest': 1})
    b('armor2', 'pack', box((0, 1.56, -.165), (.235, .36, .13), .020, taper=.82), {'chest': 1})
    b('armor', 'packlid', box((0, 1.585, -.236), (.165, .24, .022), .008, taper=.85), {'chest': 1})
    for x in (-1, 1): b('metal', 'packtube', rod((x * .135, 1.42, -.165), (x * .135, 1.70, -.165), .020), {'chest': 1})
    b('black', 'packport', box((0, 1.745, -.165), (.10, .022, .07), .006), {'chest': 1})
    b('metal', 'neck', ribs((0, 1.80, .0), (0, 2.03, .035), .024, 5), neck)
    b('metal', 'neckrod', rod((0, 1.80, -.045), (0, 2.02, -.02), .010), neck)
    for s, x in SIDES:
        A, F, H, T, S, O = f'arm{s}', f'fore{s}', f'hand{s}', f'thigh{s}', f'shin{s}', f'foot{s}'; ax, lx = x * .29, x * .125
        b('metal', 'yoke' + s, rod((x * .16, 1.735, 0), (x * .27, 1.74, 0), .028), {'chest': 1})
        b('armor2', 'shoulder' + s, disc((ax, 1.74, 0), .062, .040, 16), {A: 1})
        b('armor', 'cap' + s, stack([(1.725, .058, .070), (1.79, .055, .064), (1.822, .036, .042), (1.83, .012, .016)], cx=ax + x * .012), {A: 1})
        b('armor', 'upper' + s, stack([(1.37, .022, .028), (1.40, .028, .034), (1.62, .032, .038), (1.70, .026, .030)], cx=ax), {A: 1}, 'arm' + s)
        b('metal', 'elbow' + s, disc((ax, 1.33, 0), .038, .034), {F: 1}, 'arm' + s)
        b('armor', 'fore' + s, stack([(.975, .024, .028), (.99, .034, .038), (1.16, .040, .046), (1.27, .032, .036), (1.30, .020, .024)], cx=ax), {F: 1}, 'arm' + s)
        b('metal', 'wrist' + s, rod((ax, .985, 0), (ax, .925, 0), .018), {H: 1}, 'arm' + s)
        b('armor2', 'palm' + s, box((ax, .905, .004), (.042, .062, .072), .010, taper=.85), {H: 1}, 'arm' + s)
        for i, z in enumerate((-.022, .006, .032)): b('metal', f'finger{i}{s}', tube([(ax, .885, z), (ax - x * .004, .835, z + .003), (ax - x * .020, .795, z + .006)], [.0105, .0095, .006], 6), {H: 1}, 'arm' + s)
        b('metal', 'thumb' + s, tube([(ax - x * .010, .915, .036), (ax - x * .024, .875, .052), (ax - x * .030, .845, .050)], [.0105, .0095, .006], 6), {H: 1}, 'arm' + s)
        b('metal', 'hip' + s, disc((lx, .94, 0), .050, .034), {T: 1})
        b('armor', 'thigh' + s, stack([(.50, .024, .032), (.53, .032, .042), (.74, .040, .052), (.86, .036, .046), (.90, .022, .030)], cx=lx), {T: 1})
        b('metal', 'knee' + s, disc((lx, .46, 0), .048, .038), {S: 1})
        b('armor2', 'kneecap' + s, box((lx, .462, .046), (.056, .085, .022), .010, taper=.7), {S: 1})
        b('armor', 'shin' + s, stack([(.12, .024, .030), (.15, .036, .044), (.32, .044, .058, .044), (.40, .036, .046), (.43, .022, .028)], cx=lx), {S: 1})
        b('metal', 'ankle' + s, disc((lx, .10, 0), .034, .030), {O: 1})
        b('armor2', 'foot' + s, loft([[Vector((lx + q * w, y, z)) for q, y in ((-1, .012), (1, .012), (.86, h), (-.86, h))] for z, w, h in ((-.085, .034, .035), (-.05, .044, .060), (.03, .048, .078), (.12, .056, .046), (.19, .050, .030), (.205, .044, .022))]), {O: 1})
    # the head: a skull at the back of a long bill that droops forward (its joint at 1.96, bent down in the code)
    h = {'head': 1}
    b('armor', 'skull', nose([(-.105, 2.105, .020, .026), (-.095, 2.105, .044, .050), (-.045, 2.105, .066, .076), (.02, 2.095, .070, .080), (.075, 2.075, .060, .064), (.15, 2.035, .047, .046), (.24, 1.985, .036, .033), (.305, 1.950, .029, .024), (.318, 1.942, .018, .014)], n=16), h, 'head')
    b('armor2', 'jaw', nose([(-.02, 2.022, .034, .016), (.05, 2.012, .042, .020), (.14, 1.978, .036, .016), (.25, 1.935, .024, .010)]), h, 'head')
    b('black', 'gill', box((0, 1.962, .276), (.040, .012, .050), .003), h, 'head')
    for x in (-1, 1):
        b('black', 'socket', disc((x * .062, 2.098, .062), .025, .012, 12), h, 'head')
        b('metal', 'eardrum', disc((x * .066, 2.10, -.035), .030, .010, 12), h, 'head')
    b('armor2', 'nape', stack([(2.01, .034, .036), (2.05, .046, .048)]), h, 'head')
    # ---------- the guard ----------
    m = lambda *a, **k: add('magna', *a, **k)
    m('metal', 'spine', ribs((0, .98, -.015), (0, 1.34, -.02), .050, 6, 12), waist)
    for x in (-1, 1):
        m('metal', 'piston' + 'LR'[x > 0], rod((x * .085, .98, .045), (x * .115, 1.34, .055), .014), waist)
        m('black', 'hose' + 'LR'[x > 0], ribs((x * .11, 1.00, -.04), (x * .13, 1.33, -.05), .020, 7, 8), waist)
    m('armor2', 'pelvis', stack([(.85, .06, .065), (.89, .145, .098), (.99, .160, .108), (1.03, .120, .088)], n=16), {'body': 1})
    m('leather', 'belt', stack([(.985, .170, .118), (.995, .174, .122), (1.03, .174, .122), (1.04, .168, .116)], n=18), {'body': 1})
    m('metal', 'buckle', box((0, 1.012, .125), (.075, .055, .022), .008), {'body': 1})
    m('armor', 'cod', box((0, .90, .096), (.10, .14, .032), .012, taper=.55), {'body': 1})
    m('armor', 'cuirass', stack([(1.30, .110, .085, .080), (1.35, .165, .118, .10), (1.48, .218, .150, .122), (1.62, .252, .158, .13), (1.73, .248, .134, .12), (1.80, .180, .098, .10), (1.83, .11, .075, .08)], n=22, e=2.8), {'chest': 1})
    for x in (-1, 1):   # two breastplates over it, and the ribs under them
        M = loft([[Vector((x * (.016 + w * (i / 5)), y, z - .055 * (i / 5) ** 2.2 + .010 * math.sin(i / 5 * math.pi))) for i in range(6)] + [Vector((x * (.016 + w), y, z - .075)), Vector((x * .016, y, z - .03))] for y, w, z in ((1.49, .095, .156), (1.515, .165, .170), (1.62, .205, .182), (1.71, .196, .166), (1.75, .14, .142))])
        m('armor', 'breast' + 'LR'[x > 0], M, {'chest': 1})
        for i in range(3): m('armor2', 'rib', tube([(x * .02, 1.45 - i * .045, .148 - i * .017), (x * .10, 1.455 - i * .045, .132 - i * .016), (x * (.165 - i * .02), 1.47 - i * .045, .085 - i * .01)], .013, 6), {'chest': 1})
    m('black', 'core', disc((0, 1.655, .160), .024, .020, 12), {'chest': 1})
    m('armor2', 'spineguard', box((0, 1.58, -.13), (.13, .36, .05), .016, taper=.7), {'chest': 1})
    m('armor2', 'gorget', stack([(1.79, .165, .125), (1.82, .160, .122), (1.88, .105, .095), (1.89, .094, .084)], n=18), {'chest': 1})
    m('metal', 'neck', ribs((0, 1.84, -.005), (0, 2.0, .0), .042, 4, 10), neck)
    for s, x in SIDES:
        A, F, H, T, S, O = f'arm{s}', f'fore{s}', f'hand{s}', f'thigh{s}', f'shin{s}', f'foot{s}'; ax, lx = x * .29, x * .125
        m('metal', 'yoke' + s, rod((x * .2, 1.735, 0), (x * .27, 1.74, 0), .040, n=10), {'chest': 1})
        m('armor', 'pauldron' + s, stack([(1.665, .092, .104), (1.68, .098, .110), (1.75, .092, .104), (1.81, .068, .078), (1.845, .034, .042), (1.85, .012, .016)], cx=ax + x * .016, n=16), {A: 1})
        m('armor2', 'lame' + s, stack([(1.625, .080, .090), (1.64, .086, .096), (1.70, .080, .090)], cx=ax + x * .018, n=16), {A: 1})
        m('metal', 'upper' + s, stack([(1.36, .030, .034), (1.42, .036, .040), (1.60, .042, .046), (1.70, .034, .038)], cx=ax), {A: 1})
        m('armor2', 'elbow' + s, disc((ax, 1.33, 0), .050, .044, 14), {F: 1})
        m('armor', 'fore' + s, stack([(.985, .036, .040), (1.0, .047, .052), (1.16, .058, .064), (1.26, .048, .054), (1.29, .032, .036)], cx=ax), {F: 1})
        m('black', 'cuff' + s, stack([(.95, .032, .036), (.99, .036, .040)], cx=ax), {F: 1})
        m('metal', 'hip' + s, disc((lx, .94, 0), .066, .046), {T: 1})
        m('metal', 'thighbone' + s, rod((lx, .92, -.01), (lx, .48, -.005), .036, .030, 10), {T: 1})
        m('armor', 'thigh' + s, stack([(.555, .040, .044, .02), (.57, .054, .064, .03), (.74, .074, .086, .045), (.86, .068, .076, .04), (.875, .054, .060, .03)], cx=lx + x * .004, n=16), {T: 1})
        m('metal', 'knee' + s, disc((lx, .46, 0), .056, .048), {S: 1})
        m('armor2', 'kneecap' + s, box((lx, .466, .058), (.080, .115, .026), .013, taper=.65), {S: 1})
        m('armor', 'shin' + s, stack([(.13, .040, .046), (.145, .054, .062), (.22, .054, .062), (.34, .068, .082, .062), (.41, .054, .066), (.43, .036, .044)], cx=lx, n=16), {S: 1})
        m('metal', 'strut' + s, rod((lx, .40, -.062), (lx, .12, -.050), .012), {S: 1})
        m('metal', 'ankle' + s, disc((lx, .10, 0), .042, .038), {O: 1})
        for i, (ox, ang) in enumerate(((-.034, -.20), (0, 0), (.034, .20))):   # three broad toes and a heel
            d = Vector((math.sin(ang), 0, math.cos(ang))); n_ = Vector((d.z, 0, -d.x)); p0 = Vector((lx + ox, 0, .02))
            m('armor2', f'toe{i}{s}', loft([[p0 + d * t + n_ * q * w + Vector((0, y, 0)) for q, y in ((-1, .010), (1, .010), (.7, hh), (-.7, hh))] for t, w, hh in ((-.02, .020, .080), (.05, .024, .070), (.13, .022, .044), (.18, .014, .020))]), {O: 1})
        m('armor2', 'heel' + s, box((lx, .045, -.058), (.062, .070, .070), .014), {O: 1})
    # the face: a bare brow over two deep sockets, sunken cheeks, a slotted grille of a mouth
    m('armor', 'skull', stack([(1.985, .040, .070, .040, .012), (2.02, .058, .094, .066, .004), (2.07, .070, .098, .088), (2.12, .084, .092, .104), (2.165, .096, .106, .114), (2.21, .099, .108, .118), (2.255, .092, .098, .112), (2.295, .070, .074, .088), (2.318, .036, .040, .048), (2.322, .010, .012, .014)], n=20), {'head': 1})
    m('armor2', 'brow', tube([(-.092, 2.158, .052), (-.050, 2.176, .102), (0, 2.166, .116), (.050, 2.176, .102), (.092, 2.158, .052)], .0125, 8), {'head': 1})
    m('armor2', 'jaw', stack([(1.968, .030, .050, .020, .034), (1.978, .040, .064, .030, .030), (2.03, .046, .070, .040, .030), (2.045, .040, .066, .030, .028)], n=16), {'head': 1})
    for x in (-1, 1):
        m('black', 'socket', loft([[Vector((x * .043 + math.cos(i / 10 * math.tau) * r * 1.25, 2.133 + math.sin(i / 10 * math.tau) * r, z)) for i in range(10)] for z, r in ((.072, .023), (.103, .023))]), {'head': 1})
        m('metal', 'cheek', tube([(x * .086, 2.12, .040), (x * .072, 2.07, .074), (x * .044, 2.035, .090)], .0095, 6), {'head': 1})
        m('metal', 'temple', disc((x * .098, 2.165, -.01), .030, .010, 12), {'head': 1})
    for i in range(5): m('black', 'grille', box(((i - 2) * .0135, 2.012, .100 - abs(i - 2) * .004), (.006, .040, .010), .001, seg=1), {'head': 1})
    m('mark', 'stripe', tube([(0, 2.19, .112), (0, 2.262, .098), (0, 2.312, .050), (0, 2.326, 0), (0, 2.30, -.070)], .006, 6, rx=.022), {'head': 1}, 'stripe')
    # the wrap he wears over it: cloth round the crown and down the nape, open at the face, and lying in a roll at the neck
    def wrap(top):
        R = []
        for y, w, d, dz, gap in ((1.90, .165, .150, -.012, 40), (1.945, .148, .140, -.014, 42), (2.02, .118, .124, -.016, 48), (2.10, .116, .128, -.014, 52), (2.18, .122, .134, -.010, 52), (2.25, .114, .124, -.012, 44), (2.31, .080, .088, -.018, 30), (2.342, .030, .036, -.022, 12)):
            R.append([Vector((math.sin(a) * w * (1 + .035 * math.cos(a * 7 + y * 9)), y, dz + math.cos(a) * d)) for a in (math.radians(gap + (360 - 2 * gap) * i / 22) for i in range(23))])
        inn = [[p + (Vector((0, p.y, -.012)) - p).normalized() * .012 for p in r] for r in R]
        M = Mesh(); a = [M.ring(r) for r in R]; b_ = [M.ring(r, .55) for r in inn]
        for g, q in ((a, 0), (b_, 1)):
            for u, v in zip(g, g[1:]): M.bridge(*((u, v) if not q else (v, u)), closed=False)
        for u, v in zip(range(len(a) - 1), range(1, len(a))):
            for e in (0, -1): M.f.append((a[u][e], b_[u][e], b_[v][e], a[v][e]) if e == 0 else (b_[u][e], a[u][e], a[v][e], b_[v][e]))
        M.bridge(b_[0], a[0], closed=False); return M.outward()
    m('cloth', 'wrap', wrap(0), lambda p: top4({'chest': 1 - smooth(1.92, 2.0, p.y), 'head': smooth(1.92, 2.0, p.y)}), 'wrap')
    m('cloth', 'scarf', stack([(1.80, .175, .150), (1.82, .200, .172), (1.865, .192, .164), (1.90, .150, .132), (1.905, .115, .104)], n=20), {'chest': 1}, 'scarf')
    # a guard of rank's sash, lying on the cuirass from shoulder to hip
    front = [(1.30, .110, .085), (1.35, .165, .118), (1.48, .218, .176), (1.62, .252, .192), (1.73, .248, .178), (1.80, .180, .115), (1.84, .165, .09)]
    def on(x, y):   # how far forward the armour stands there
        i = max(1, next((i for i, r in enumerate(front) if r[0] >= y), len(front) - 1)); a, b_ = front[i - 1], front[i]; t = min(1, max(0, (y - a[0]) / (b_[0] - a[0]))); w, d = a[1] + (b_[1] - a[1]) * t, a[2] + (b_[2] - a[2]) * t
        return d * max(0, 1 - min(1, abs(x) / w) ** 2.8) ** (1 / 2.8)
    rows = []
    for i in range(15):
        t = i / 14; mid = Vector((.175 - .345 * t, 1.835 - .50 * t, 0)); side = Vector((.50, -.345, 0)).normalized() * .048
        rows.append([Vector((q.x, q.y, on(q.x, q.y) + h)) for q, h in ((mid + side * u, h) for u, h in ((-1, .006), (-.95, .016), (0, .020), (.95, .016), (1, .006), (0, -.02)))])
    m('mark', 'sash', loft(rows), {'chest': 1}, 'sash')
    m('mark', 'tabard', loft([[Vector((x * w, y, z + h)) for x, h in ((-1, 0), (0, .008), (1, 0), (1, -.012), (0, -.004), (-1, -.012))] for y, w, z in ((.992, .078, .142), (.90, .080, .150), (.72, .084, .154), (.60, .086, .152), (.565, .050, .151))]), {'body': 1}, 'sash')
    # the same light and shadow the heroes' armour is painted with
    done = []
    for set_ in ('b1', 'magna'):
        kitlib.PIECES[:] = [dict(M=q[4], occlude=q[3] not in ('wrap', 'scarf'), ao=1.0) for q in out if q[0] == set_]; kitlib.bake_shadow(reach=.09, rays=20)
    kitlib.PIECES[:] = []
    for set_, key, name, part, M, w in out: done.append((f'{set_}__{key}__{name}__{part}', M.v, M.f, [w if isinstance(w, dict) else w(p) for p in M.v], M.s))
    return done
