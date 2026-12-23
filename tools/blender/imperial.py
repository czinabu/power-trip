# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE IMPERIAL BUCKETS, modelled for the crowd with the trooper's armour kit (trooper/kit.py) and handed to npc.py, which fits
# them to the NPC's head and files them in the set 'imp': the stormtrooper's, the scout's, the shoretrooper's and the purge
# trooper's. (The jet trooper wears the Phase I bucket and the heavy the commando's: npc.py takes those from the hero file.)
# Heights are over the hero's head joint, angles in degrees round from the front, as trooper/helmets.py.
import os, sys, math
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'trooper'))
import kit
from kit import Tube, V3, mirror, ring, rounded, smooth, bump, plate, film, stroke, seat, shift, box, disc, slab, frame, rigid

HY, W = 2.03, rigid(('head', 1))
SLIM, RIM = (0.88, 0.97, 0.92), V3(0, HY - 0.055, 0)
ab = np.abs

def dome(rows, press, n=2.35):
    """a bucket: rows (height, front, side, back), run by the distance over the dome so the crown is as even as the face"""
    t, at, R = 0, [], []
    for i, (y, f, o, b) in enumerate(rows):
        if i: t += math.hypot(y - rows[i - 1][0], o - rows[i - 1][2])
        at.append((t, y)); R.append((t, f, o, b, o))
    S = Tube((0, HY, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0), R, n, None, at); S.R = 0.14
    ys, ts = [y for _, y in at], [t for t, _ in at]
    S.up = lambda y: float(np.interp(y, ys, ts)); S.press = lambda d, t: press(d, np.interp(t, ts, ys)); S.top = S.rows[-1, 0]
    return S
ZY = frame(V3(0, 0, 0), V3(0, 0, 1), V3(0, 1, 0), V3(1, 0, 0))     # a slab in the middle plane: x forward, y up
def blade(name, S, front, back, tall, width, crown):
    """a crest over the crown, from a height on the brow over the top to one on the nape"""
    ang = [(0, y) for y in np.linspace(front, crown, 8)] + [(180, y) for y in np.linspace(crown, back, 8)]
    lo = [S([(d, S.up(y))], 0.004)[0] for d, y in ang]; hi = [S([(d, S.up(y))], 0.010 + tall * math.sin(math.pi * min(1, (i + .6) / 15.6) ** .8) ** .7)[0] for i, (d, y) in enumerate(ang)]
    slab(name, ZY, [(p[2], p[1]) for p in lo] + [(p[2], p[1]) for p in hi[::-1]], width, W, bevel=0.004)
def shell(name, S, rim, holes):
    q = [(d, S.up(y)) for d, y in rim]; q = q + [(-d, y) for d, y in q[-2::-1]]
    plate(name, S, ring([(0, S.top), (180, S.top)], q), W, holes=holes, lift=0.0, thick=0.012, bevel=0.0035, step=0.016, closed=True)

def storm():
    """the stormtrooper: two scowling lenses under a black brow, a snout with a toothed frown, a flared nape"""
    rows = [(-.062, .140, .136, .176), (-.030, .147, .137, .168), (.010, .150, .135, .158), (.050, .149, .132, .152), (.10, .146, .131, .152), (.16, .144, .134, .157), (.22, .143, .136, .160),
            (.270, .138, .132, .156), (.310, .126, .121, .145), (.345, .104, .101, .123), (.372, .071, .070, .088), (.388, .036, .036, .047), (.394, 0, 0, 0)]
    def press(d, y):
        a = ab(d); out = .020 * smooth(34, 14, a) * smooth(.118, .070, y) * smooth(-.075, -.02, y)      # the snout
        out -= .010 * smooth(24, 32, a) * smooth(70, 58, a) * smooth(.03, .05, y) * smooth(.125, .11, y)  # the hollow cheeks
        out += .011 * smooth(82, 60, a) * bump(y - .232, .014)                                            # the brow
        out += .009 * smooth(70, 78, a) * smooth(112, 104, a) * smooth(.03, .06, y) * smooth(.26, .20, y)  # the ear column
        return out + .007 * smooth(100, 130, a) * smooth(0, -.05, y)                                        # the nape's flare
    S = dome(rows, press); q = lambda p: [(d, S.up(y)) for d, y in p]; m = S.metric()
    eye = [(7, .168), (15, .144), (32, .136), (47, .148), (53, .172), (47, .194), (24, .206), (8, .200)]
    eyes = [rounded(q([(k * d, y) for d, y in eye]), .006, m=m) for k in (1, -1)]
    shell('stshell', S, [(-180, -.056), (-120, -.050), (-92, -.030), (-66, -.026), (-44, -.044), (-20, -.056), (0, -.056)], eyes)
    flat = S.with_(press=lambda d, t: 0 * d)
    for k in (1, -1):
        film('stlens', flat, q([(k * d, y) for d, y in [(4, .164), (13, .138), (32, .130), (49, .142), (57, .172), (49, .200), (24, .212), (5, .206)]]), W, lift=.003, step=.014)
        film('stglow', flat, q([(k * d, y) for d, y in [(12, .158), (20, .152), (44, .176), (47, .186), (40, .188), (14, .176)]]), W, lift=.0062, step=.010)   # the scowl lit in it
        film('stlines', S, rounded(q([(k * d, y) for d, y in [(20, .118), (38, .112), (46, .098), (34, .088), (22, .098)]]), .003, m=m), W, lift=.0128, step=.012)   # the tear under each eye
        for i in range(3): film('stlines', S, q([(k * (60 + i * 4.5), .066), (k * (62.4 + i * 4.5), .066), (k * (62.4 + i * 4.5), .112), (k * (60 + i * 4.5), .112)]), W, lift=.0128, step=.02)   # the tube stripes
        M = seat(S, k * 21, S.up(-.022), .006); disc('stmics', M, [(.017, 0), (.0175, .014), (.013, .020), (.008, .020)], W, seg=12)
        M = seat(S, k * 90, S.up(.125), .010); disc('stears', M, [(.036, 0), (.036, .010), (.028, .016), (.012, .016)], W, seg=14)
        film('stlines', S, stroke(S, q([(k * 112, .052), (k * 146, .040), (k * 180, .040)]), .007), W, lift=.0134)
        film('stflash', S, q([(k * 30, .056), (k * 54, .062), (k * 54, .080), (k * 30, .076)]), W, lift=.0128, step=.014); film('stflash', S, q([(k * 30, .030), (k * 54, .038), (k * 54, .054), (k * 30, .048)]), W, lift=.0128, step=.014)
        for d, y in ((7, .030), (14, .024), (21, .010)): box('stteeth', seat(S, k * d, S.up(y), .011, spin=-k * .3), (.0055, .020, .006), W, bevel=0)
    film('stmouth', S, rounded(q(mirror([(0, .050), (14, .046), (27, .012), (30, -.010), (21, -.008), (12, .008), (0, .012)])), .004, m=m), W, lift=.0128, step=.012)
    plate('stbrow', S, rounded(q(mirror([(0, .216), (40, .216), (66, .200), (72, .212), (58, .238), (30, .244), (0, .244)])), .005, m=m), W, lift=.010, thick=.008, bevel=.003, step=.016)
    # a field officer's sun visor over the lenses
    plate('stpeak', S, rounded(q(mirror([(0, .226), (40, .222), (74, .206), (76, .232), (44, .256), (0, .260)])), .006, m=m), W, lift=.018, thick=.022, bevel=.005, step=.018)

def scout():
    """the biker scout: a snub dome, a deep hood jutting over one wide lens, and a long ribbed snout"""
    rows = [(-.050, .128, .126, .160), (-.020, .136, .128, .156), (.03, .140, .128, .150), (.08, .140, .128, .148), (.14, .140, .130, .152), (.20, .142, .133, .156), (.26, .139, .130, .154),
            (.305, .126, .118, .143), (.338, .102, .098, .121), (.363, .070, .068, .087), (.378, .035, .035, .046), (.384, 0, 0, 0)]
    def press(d, y):
        a = ab(d); out = .040 * smooth(33, 17, a) * smooth(.135, .085, y) * smooth(-.07, -.03, y)        # the snout
        out -= .012 * smooth(72, 62, a) * smooth(.118, .130, y) * smooth(.220, .208, y)                  # the lens, sunk in
        return out + .008 * smooth(66, 78, a) * smooth(118, 104, a) * smooth(.02, .05, y) * smooth(.24, .18, y)
    S = dome(rows, press); q = lambda p: [(d, S.up(y)) for d, y in p]; m = S.metric()
    shell('scshell', S, [(-180, -.042), (-120, -.038), (-90, -.018), (-60, -.010), (-36, -.034), (-18, -.046), (0, -.046)], [])
    film('sclens', S, rounded(q(mirror([(0, .132), (26, .132), (58, .140), (66, .156), (64, .200), (0, .206)])), .006, m=m), W, lift=.0132, step=.012)
    film('scglow', S, rounded(q(mirror([(0, .158), (30, .158), (56, .168), (54, .184), (30, .178), (0, .178)])), .003, m=m), W, lift=.0165, step=.012)
    hood = [(0, .200), (52, .196), (72, .168), (80, .150), (90, .170), (84, .222), (54, .256), (22, .266), (0, .266)]
    plate('schood', S, rounded(q(mirror(hood)), .008, m=m), W, lift=.010, thick=.026, bevel=.006, step=.016)
    plate('sccheek', S, rounded(q(mirror([(0, .100), (22, .104), (30, .126), (60, .124), (72, .140), (76, .118), (54, .092), (30, .080), (0, .076)])), .005, m=m), W, lift=.008, thick=.010, bevel=.003, step=.016)
    for i in range(3): film('sclines', S, rounded(q(mirror([(0, .058 - i * .024), (17 - i * 2, .056 - i * .024), (17 - i * 2, .046 - i * .024), (0, .048 - i * .024)])), .002, m=m), W, lift=.0128, step=.014)
    for k in (1, -1):
        disc('scears', seat(S, k * 92, S.up(.105), .010), [(.032, 0), (.032, .012), (.024, .018), (.010, .018)], W, seg=14)
        disc('scmics', seat(S, k * 40, S.up(.030), .008), [(.020, 0), (.020, .016), (.014, .020)], W, seg=12)
        film('sclines', S, stroke(S, q([(k * 112, .060), (k * 146, .050), (k * 180, .050)]), .007), W, lift=.0134)
        film('scflash', S, q([(k * 100, .20), (k * 128, .20), (k * 128, .222), (k * 100, .222)]), W, lift=.0128); film('scflash', S, q([(k * 100, .165), (k * 128, .165), (k * 128, .187), (k * 100, .187)]), W, lift=.0128)

def shore():
    """the shoretrooper: a broad brim right round the brow, one slim lens under it, a small grim mouth"""
    rows = [(-.062, .140, .134, .172), (-.030, .147, .135, .164), (.010, .149, .133, .155), (.060, .147, .131, .151), (.12, .145, .132, .154), (.18, .143, .135, .159), (.23, .142, .135, .159),
            (.275, .136, .130, .154), (.315, .122, .118, .141), (.348, .100, .097, .118), (.374, .068, .067, .084), (.389, .034, .034, .045), (.395, 0, 0, 0)]
    def press(d, y):
        a = ab(d); out = .017 * smooth(36, 16, a) * smooth(.120, .080, y) * smooth(-.075, -.02, y)
        out -= .010 * smooth(74, 64, a) * smooth(.124, .134, y) * smooth(.205, .196, y)
        return out + .009 * smooth(70, 80, a) * smooth(112, 102, a) * smooth(.02, .05, y) * smooth(.21, .16, y)
    S = dome(rows, press); q = lambda p: [(d, S.up(y)) for d, y in p]; m = S.metric()
    shell('srshell', S, [(-180, -.056), (-120, -.050), (-92, -.034), (-62, -.030), (-40, -.046), (-18, -.056), (0, -.056)], [])
    film('srlens', S, rounded(q(mirror([(0, .138), (10, .138), (30, .146), (62, .146), (68, .160), (64, .194), (0, .194)])), .005, m=m), W, lift=.0132, step=.012)
    film('srglow', S, rounded(q(mirror([(0, .158), (34, .160), (58, .166), (56, .180), (34, .176), (0, .174)])), .003, m=m), W, lift=.0165, step=.012)
    B = S.with_(press=lambda d, t: 0 * d)
    plate('srbrim', B, ring(q([(0, .232), (60, .228), (110, .200), (180, .176)]), q([(0, .204), (60, .200), (110, .172), (180, .146)])), W, lift=.012, thick=.034, bevel=.006, step=.020, closed=True)
    film('srmouth', S, rounded(q(mirror([(0, .044), (12, .042), (25, .014), (27, -.004), (18, -.002), (10, .012), (0, .014)])), .004, m=m), W, lift=.0128, step=.012)
    for k in (1, -1):
        for d, y in ((6, .029), (13, .024)): box('srteeth', seat(S, k * d, S.up(y), .011, spin=-k * .3), (.0055, .018, .006), W, bevel=0)
        disc('srmics', seat(S, k * 20, S.up(-.026), .006), [(.017, 0), (.0175, .014), (.013, .019)], W, seg=12)
        disc('srears', seat(S, k * 90, S.up(.100), .010), [(.034, 0), (.034, .010), (.026, .016), (.012, .016)], W, seg=14)
        for i in range(3): film('srlines', S, q([(k * (46 + i * 5), .060), (k * (48.6 + i * 5), .060), (k * (48.6 + i * 5), .106), (k * (46 + i * 5), .106)]), W, lift=.0128, step=.02)
        film('srflash', S, q([(k * 74, .262), (k * 26, .276), (k * 26, .296), (k * 74, .282)]), W, lift=.0128, step=.014)

def purge():
    """the purge trooper: a tall narrow helm keeled down the face, one burning slit swept up at its ends, dark jaw plates"""
    rows = [(-.066, .134, .124, .166), (-.030, .144, .127, .160), (.010, .149, .127, .152), (.060, .150, .126, .150), (.12, .147, .127, .154), (.18, .145, .129, .160), (.24, .142, .129, .163),
            (.300, .135, .122, .158), (.345, .120, .108, .145), (.380, .097, .086, .122), (.405, .066, .058, .088), (.420, .034, .030, .047), (.426, 0, 0, 0)]
    def press(d, y):
        a = ab(d); keel = smooth(46, 0, a); out = .016 * keel ** 1.5 * smooth(.30, .10, y)                 # the keel
        out -= .012 * smooth(72, 62, a) * bump(y - (.166 + .034 * (a / 60) ** 1.4), .022)                  # the slit, sunk in
        out += .012 * smooth(88, 66, a) * bump(y - (.222 + .030 * (a / 60) ** 1.4), .017)                  # the brow over it
        return out + .008 * smooth(74, 84, a) * smooth(116, 104, a) * smooth(.0, .04, y) * smooth(.24, .16, y)
    S = dome(rows, press, 2.15); q = lambda p: [(d, S.up(y)) for d, y in p]; m = S.metric(); v = lambda d: .034 * (d / 60) ** 1.4
    shell('pushell', S, [(-180, -.060), (-120, -.054), (-90, -.036), (-58, -.044), (-30, -.060), (0, -.066)], [])
    slit = [(d, .154 + v(d)) for d in (0, 14, 28, 42, 56)] + [(66, .190), (60, .214)] + [(d, .180 + v(d)) for d in (48, 34, 18, 0)]
    film('pulens', S, rounded(q(mirror(slit)), .004, m=m), W, lift=.0132, step=.011)
    jaw = [(0, .130), (24, .140), (50, .166), (70, .176), (70, .060), (52, .012), (34, -.040), (16, -.056), (0, -.058)]
    plate('pujaw', S, rounded(q([(d, y) for d, y in [(3.5, .126)] + jaw[1:-1] + [(3.5, -.056)]]), .006, m=m), W, lift=.009, thick=.010, bevel=.0035, step=.016)
    plate('pujaw', S, rounded(q([(-d, y) for d, y in [(3.5, .126)] + jaw[1:-1] + [(3.5, -.056)]]), .006, m=m), W, lift=.009, thick=.010, bevel=.0035, step=.016)
    blade('pucrest', S, .275, .16, .034, .022, .4255)
    for k in (1, -1):
        for i in range(3): film('pulines', S, stroke(S, q([(k * (16 + i * 7), .078 - i * .004), (k * (22 + i * 7), .006 + i * .010)]), .0070, taper=False), W, lift=.0205, step=.014)   # the vents
        disc('puears', seat(S, k * 94, S.up(.100), .010), [(.034, 0), (.034, .012), (.024, .018), (.010, .018)], W, seg=8)
        film('pulines', S, stroke(S, q([(k * 112, .040), (k * 146, .024), (k * 180, .024)]), .007), W, lift=.0134)
        film('puflash', S, q([(k * 20, .262), (k * 34, .272), (k * 40, .340), (k * 26, .340)]), W, lift=.0128, step=.014)
        # a second pattern: swept fins either side of the crown
        e = [S([(k * 58, S.up(y))], .004)[0] for y in np.linspace(.27, .36, 5)] + [S([(k * 130, S.up(y))], .004)[0] for y in np.linspace(.34, .20, 5)]
        c = sum(e) / len(e); fr = frame(V3(c[0], 0, 0), V3(0, 0, 1), V3(0, 1, 0), V3(1, 0, 0))
        slab('pufins', fr, [(.085, .285 + HY), (.055, .345 + HY), (-.06, .425 + HY), (-.17, .435 + HY), (-.145, .33 + HY), (-.10, .22 + HY)], .016, W, bevel=.004)

def buckets():
    """{piece: [as npc.py load() gives a piece]}"""
    kit.PIECES.clear(); storm(); scout(); shore(); purge(); got = {}
    from mathutils import Vector
    for p in kit.PIECES:
        v = RIM + (p.v - RIM) * SLIM; one = dict(v=[Vector(x) for x in v], f=[tuple(f) for f in p.f], s=[float(x) * 2 for x in p.shade])
        name = p.name + ('film' if p.film else '')
        q = got.setdefault(name, [dict(tag='', v=[], f=[], w=[], s=[])])[0]; k = len(q['v'])
        q['v'] += one['v']; q['f'] += [tuple(i + k for i in f) for f in one['f']]; q['s'] += one['s']; q['w'] += [{'head': 1}] * len(one['v'])
    kit.PIECES.clear(); return got
