# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE ARMORY LOCKER'S LOOKS (run by armour.py): the markings painted on the plates, what clips to the bucket and what he
# carries on his back (src/data/trooper-locker.js), and the full-legion paint.
from kit import *

def options(E):
    name, TRUNK, CHEST, HIPS, W, S, tube, bells = (E[k] for k in ('name', 'TRUNK', 'CHEST', 'HIPS', 'HEAD', 'BUCKET', 'tube', 'BELLS')); u = S.up; m = S.metric()
    q = lambda pts: [(d, u(y)) for d, y in pts]
    F = E['CHESTFACE']; LEFT = -1   # (his left breast is at -x)
    # ---- a line over the crown, front to back, at x across the head: how the stripes run ----
    D = np.linspace(0, 90, 181)
    def over(c, y0=.284, y1=.10):
        front, back = [], []
        for y in np.linspace(y0, .386, 14): x = np.abs(S(np.stack([D, np.full(181, u(y))], 1))[:, 0]); front += [(float(np.interp(c, x, D)), y)] if x[-1] > c * 1.02 else []
        for y in np.linspace(y1, .386, 26): x = np.abs(S(np.stack([180 - D, np.full(181, u(y))], 1))[:, 0]); back += [(180 - float(np.interp(c, x, D)), y)] if x[-1] > c * 1.02 else []
        return front + back[::-1]
    def crown(nm, a, b, lift=0.0132):
        for k in (1, -1): film(nm, S, q([(k * d, y) for d, y in over(b)] + [(k * d, y) for d, y in over(a)[::-1]]), W, lift=lift, step=0.012)
    crown(name('mark', 'stripes', 'marking', 'stripes'), 0.046, 0.066)
    for s, x in E['SIDES']:   # and a double band round each bicep and each thigh
        B, L = tube(f'arm{s}', 'sh', E['BICEP'], 2.25); w = limb_share(f'arm{s}.sh', 0.62)
        for t in (.52, .60): film(name('mark', f'armbands{s}', 'marking', 'stripes'), B, ring([(0, t * L), (180, t * L)], [(0, (t + .045) * L), (180, (t + .045) * L)]), w, lift=0.0162, step=0.016, closed=True)
    # the tally: four strokes and one across, then two more. The crest: a shield between swept wings. The Marshal's chevrons
    c = lambda pts, k=1.0, o=(0.108, 1.745): [(LEFT * (o[0] - a * k), o[1] + b * k) for a, b in pts]
    P = lambda nm, pts, lift=0.0268: film(nm, F, pts, CHEST, lift=lift, step=0.012)
    t = name('mark', 'tally', 'marking', 'tally')
    for i in range(4): P(t, c([(-.046 + i * .015, -.026), (-.039 + i * .015, -.027), (-.038 + i * .015, .026), (-.045 + i * .015, .027)]))
    P(t, c([(-.056, -.018), (-.053, -.024), (.018, .014), (.015, .020)]), 0.0276)
    for i in range(2): P(t, c([(.028 + i * .015, -.026), (.035 + i * .015, -.027), (.036 + i * .015, .026), (.029 + i * .015, .027)]))
    g = name('mark', 'sigil', 'marking', 'sigil'); P(g, c([(0, .032), (.014, .026), (.013, -.008), (0, -.030), (-.013, -.008), (-.014, .026)]))
    for k in (1, -1): 
        for i in range(3): P(g, c([(k * .018, .018 - i * .014), (k * (.056 - i * .010), .030 - i * .013), (k * (.050 - i * .010), .018 - i * .013), (k * .018, .008 - i * .014)]))
    v = name('mark', 'chevrons', 'marking', 'chevrons')
    for i in range(3): P(v, c([(0, .030 - i * .020), (.038, .010 - i * .020), (.038, -.002 - i * .020), (0, .018 - i * .020), (-.038, -.002 - i * .020), (-.038, .010 - i * .020)]))
    for s, x in E['SIDES']:
        B, L = tube(f'arm{s}', 'sh', E['BICEP'], 2.25)
        for i in range(3): film(name('mark', f'rankbars{s}', 'marking', 'chevrons'), B, [(d, (t + .55 + i * .065) * L) for d, t in ((62, .03), (90, 0), (118, .03), (118, .06), (90, .03), (62, .06))], limb_share(f'arm{s}.sh', 0.62), lift=0.0166, step=0.012)
    # ================= the bucket's gear =================
    H = 'hgear'
    for k in (1, -1):
        # the sun visor's hinges; the brim itself is one curved plate standing off the brow
        disc(name('grey', 'brimpin', H, 'visor'), seat(S, k * 74, u(.246), 0.012), [(0.015, 0), (0.015, 0.012), (0.011, 0.015)], W, seg=14, line=0.18, shade=1.4)
        # the Marshal's array: a rangefinder each side
        M = seat(S, k * 90, u(.20), 0.014); R = frame(M[:3, 3], V3(0, 0, 1), V3(0, 1, 0), V3(k, 0, 0)); R[:3, 0] *= np.sign(np.linalg.det(R[:3, :3]))
        fw = 1 if R[2, 0] > 0 else -1
        disc(name('grey', 'chinge', H, 'command'), R, [(0.022, 0), (0.022, 0.012), (0.016, 0.016)], W, seg=16, line=0.24, shade=1.5)
        slab(name('grey', 'cstalk', H, 'command'), shift(R, z=0.010), [(-.009, 0), (.009, 0), (.007, .20), (-.007, .20)], 0.012, W, line=0.24, shade=1.3)
        box(name('grey', 'cfinder', H, 'command'), shift(R, fw * 0.014, 0.205, -0.004), (0.075, 0.032, 0.030), W, top=0.9, line=0.28, shade=1.3)
        box(name('glow', 'cfinderlit', H, 'command'), frame(shift(R, fw * 0.050, 0.205, 0.010)[:3, 3], V3(k, 0, 0), V3(0, k, 0), V3(0, 0, 1)), (0.020, 0.018, 0.006), W, line=0, bevel=0)
    R = 0.172; brim = Tube((0, 2.03, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0), [(0.200, .222, .190, .19, .19), (0.225, .205, .178, .17, .178), (0.252, .172, .153, .16, .153)], 2.5)
    plate(name('plate', 'brim', H, 'visor'), brim, rounded([(-74, .250), (-74, .226), (-48, .206), (0, .200), (48, .206), (74, .226), (74, .250)], 0.008, m=brim.metric()), W, lift=0, thick=0.008, bevel=0.003, step=0.016, line=0.36)
    film(name('mark', 'brimedge', H, 'visor'), brim, [(-70, .234), (-46, .214), (0, .208), (46, .214), (70, .234), (70, .241), (46, .221), (0, .215), (-46, .221), (-70, .241)], W, lift=0.0086, step=0.014)
    plate(name('grey', 'cbar', H, 'command'), S, rounded(q([(-38, .278), (38, .278), (36, .304), (-36, .304)]), 0.005, m=m), W, lift=0.012, thick=0.013, bevel=0.004, step=0.014, line=0.24, shade=1.2)
    film(name('glow', 'cbarlit', H, 'command'), S, q([(-30, .287), (30, .287), (30, .295), (-30, .295)]), W, lift=0.0256)
    # the macrobinoculars: an arm from a hinge over the right ear, swung round in front of the eyes
    M = seat(S, 90, u(.236), 0.012); disc(name('grey', 'mhinge', H, 'macro'), M, [(0.024, 0), (0.024, 0.010), (0.018, 0.014)], W, seg=16, line=0.24, shade=1.5)
    band(name('grey', 'marm', H, 'macro'), [(.155, 2.266, 0), (.158, 2.262, .07), (.146, 2.254, .13), (.118, 2.246, .168), (.09, 2.24, .182)], 0.018, 0.009, W, (0, 1, 0), line=0.22, shade=1.3)
    b = frame(V3(.030, 2.236, .176), V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1))
    box(name('grey', 'mbody', H, 'macro'), b, (0.128, 0.050, 0.044), W, top=0.92, bevel=0.007, line=0.3, shade=1.4); box(name('mark', 'mbodymark', H, 'macro'), shift(b, 0, 0.021, 0.010), (0.060, 0.012, 0.026), W, line=0, bevel=0.002)
    for x in (-0.034, 0.034):
        disc(name('grey', 'mbarrels', H, 'macro'), shift(b, x, -0.002, 0.042), [(0.021, 0), (0.021, 0.014), (0.017, 0.016), (0.015, 0.010)], W, seg=16, line=0.2); disc(name('glow', 'mlens', H, 'macro'), shift(b, x, -0.002, 0.051), [(0.0148, 0), (0.0148, 0.002)], W, seg=14, line=0)
    # the comms antenna: a set clipped behind the left ear, its whip raked back
    M = seat(S, -132, u(.20), 0.010); box(name('grey', 'abox', H, 'antenna'), M, (0.060, 0.084, 0.032), W, top=0.9, bevel=0.006, line=0.28, shade=1.3); box(name('mark', 'aboxmark', H, 'antenna'), shift(M, 0, 0.022, 0.031), (0.036, 0.012, 0.003), W, line=0, bevel=0)
    o = shift(M, 0, 0.030, 0.018)[:3, 3]; d = unit(V3(-0.10, 1, -0.32)); fx = unit(np.cross(d, V3(0, 0, 1))); T = frame(o, fx, np.cross(d, fx), d)
    disc(name('grey', 'awhip', H, 'antenna'), T, [(0.009, 0), (0.009, 0.05), (0.0045, 0.055), (0.0028, 0.42)], W, seg=8, line=0.16, shade=1.2); disc(name('mark', 'atip', H, 'antenna'), shift(T, z=0.415), [(0.004, 0), (0.008, 0.006), (0.008, 0.018), (0.004, 0.024)], W, seg=10, line=0.1)
    # the painted fin: a tall comb over the crown, three slots cut dark into it
    ang = [(0, y) for y in np.linspace(.268, .3935, 12)] + [(180, y) for y in np.linspace(.3935, .14, 16)]
    base = [S([(d, u(y))], 0.008)[0] for d, y in ang]; tip = [S([(d, u(y))], 0.016 + 0.062 * math.sin(math.pi * min(1, (i + .5) / 27.5) ** .75) ** .6)[0] for i, (d, y) in enumerate(ang)]
    Z = frame(V3(0, 0, 0), V3(0, 0, 1), V3(0, 1, 0), V3(1, 0, 0)); slab(name('mark', 'comb', H, 'mohawk'), Z, [(p[2], p[1]) for p in base] + [(p[2], p[1]) for p in tip[::-1]], 0.022, W, bevel=0.005, line=0.4)
    # ================= the packs =================
    def packs():
        P = frame(V3(0, 1.735, -0.168), V3(-1, 0, 0), V3(0, 1, 0), V3(0, 0, -1)); B = 'backpack'; w = CHEST
        # the radio: a tall set with a dial face, a handset on its side, a whip antenna
        box(name('grey', 'rbox', B, 'radio'), P, (0.215, 0.320, 0.105), w, top=0.94, bevel=0.010, line=0.42, shade=1.5); box(name('mark', 'rband', B, 'radio'), shift(P, 0, 0.115, 0.004), (0.219, 0.030, 0.105), w, top=0.95, bevel=0.003, line=0.12)
        box(name('plate', 'rface', B, 'radio'), shift(P, 0, -0.015, 0.102), (0.165, 0.190, 0.010), w, top=0.96, line=0.24)
        for x, y, r in ((-.045, .035, .021), (.015, .035, .021), (.056, .045, .010)): disc(name('grey', 'rdials', B, 'radio'), shift(P, x, y, 0.111), [(r, 0), (r, 0.010), (r * .8, 0.013)], w, seg=16, line=0.12, shade=1.4)
        box(name('glow', 'rlit', B, 'radio'), shift(P, -0.035, -0.015, 0.111), (0.070, 0.018, 0.003), w, line=0, bevel=0)
        for i in range(5): box(name('grey', 'rgrille', B, 'radio'), shift(P, 0, -0.050 - i * 0.012, 0.111), (0.125, 0.005, 0.003), w, line=0, bevel=0)
        box(name('grey', 'rhandset', B, 'radio'), shift(P, 0.118, -0.02, 0.03), (0.030, 0.150, 0.040), w, bevel=0.008, line=0.26, shade=1.1)
        T = frame(shift(P, -0.085, 0.15, 0.055)[:3, 3], V3(1, 0, 0), V3(0, 0, -1), V3(0, 1, 0)); T[:3, 1] *= np.sign(np.linalg.det(T[:3, :3]))
        disc(name('grey', 'rwhip', B, 'radio'), T, [(0.014, 0), (0.014, 0.05), (0.007, 0.06), (0.0035, 0.66)], w, seg=8, line=0.18); disc(name('mark', 'rtip', B, 'radio'), shift(T, z=0.655), [(0.005, 0), (0.010, 0.008), (0.010, 0.022), (0.005, 0.03)], w, seg=10, line=0.12)
        # the heavy pack: a stuffed ruck under a rolled blanket, straps drawn tight, a canister either side
        box(name('plate', 'hbox', B, 'heavy'), P, (0.265, 0.300, 0.130), w, top=0.90, bevel=0.022, line=0.45); box(name('plate', 'hpocket', B, 'heavy'), shift(P, 0, -0.050, 0.122), (0.170, 0.140, 0.036), w, top=0.86, bevel=0.012, line=0.32); box(name('plate', 'hflap', B, 'heavy'), shift(P, 0, 0.010, 0.128), (0.180, 0.045, 0.038), w, top=0.9, bevel=0.007, line=0.24)
        R = frame(V3(-0.17, 1.925, -0.235), V3(0, 0, -1), V3(0, 1, 0), V3(1, 0, 0)); R[:3, 0] *= np.sign(np.linalg.det(R[:3, :3]))
        disc(name('cloth', 'hroll', B, 'heavy'), R, [(0.030, -0.004), (0.050, 0), (0.054, 0.02), (0.050, 0.075), (0.055, 0.11), (0.055, 0.23), (0.050, 0.265), (0.054, 0.32), (0.050, 0.34), (0.030, 0.344)], w, seg=18, line=0.4)
        for z in (0.070, 0.260): disc(name('strap', 'hrollstraps', B, 'heavy'), shift(R, z=z), [(0.0535, 0), (0.055, 0.001), (0.055, 0.013), (0.0535, 0.014)], w, seg=18, line=0.12)
        for x in (-0.082, 0.082): box(name('grey', 'hstraps', B, 'heavy'), shift(P, x, 0.0, 0.002), (0.022, 0.305, 0.134), w, top=0.92, bevel=0.003, line=0.12)
        for k in (1, -1):
            C = frame(V3(k * 0.166, 1.615, -0.225), V3(1, 0, 0), V3(0, 0, -1), V3(0, 1, 0)); C[:3, 1] *= np.sign(np.linalg.det(C[:3, :3]))
            disc(name('grey', 'hcans', B, 'heavy'), C, [(0.022, 0), (0.033, 0.010), (0.033, 0.170), (0.022, 0.185), (0.012, 0.186), (0.012, 0.202)], w, seg=16, line=0.32, shade=1.5); disc(name('mark', 'hcanbands', B, 'heavy'), shift(C, z=0.12), [(0.0335, 0), (0.034, 0.001), (0.034, 0.021), (0.0335, 0.022)], w, seg=16, line=0)
    packs()
    # ================= FULL LEGION PAINT: the plates between the bands painted too, as a legion's veterans wear them =================
    V = 'full'; Y = 'livery'
    P(name('mark', 'lchest', Y, V), [(-.152, 1.705), (-.040, 1.642), (0, 1.636), (.040, 1.642), (.152, 1.705), (.152, 1.655), (.05, 1.609), (0, 1.604), (-.05, 1.609), (-.152, 1.655)], 0.0270)
    for s, x in E['SIDES']:
        BL, bw, _, _ = bells[s]; film(name('mark', f'lbell{s}', Y, V), BL, rounded([(-6, .118), (45, .134), (90, .140), (135, .134), (186, .118), (186, .160), (135, .188), (90, .200), (45, .188), (-6, .160)], 0.006, m=BL.metric()), bw, lift=0.0212, step=0.014)
        TH, L = tube(f'leg{s}', 'hip', E['THIGH']); film(name('mark', f'lthigh{s}', Y, V), TH, rounded([(d, t * L) for d, t in [(34, .24), (60, .17), (100, .15), (100, .72), (66, .76), (44, .58)]], 0.008, m=TH.metric()), rigid((f'leg{s}.hip', 1)), lift=0.0238, step=0.018)
        G, L = tube(f'arm{s}', 'el', E['FORE'], 2.35); w = limb_share(f'arm{s}.el', .6)
        for a, b in ((.46, .69), (.73, .77)): film(name('mark', f'lfore{s}', Y, V), G, ring([(0, a * L), (180, a * L)], [(0, b * L), (180, b * L)]), w, lift=0.0172, step=0.016, closed=True)
        SH, L = tube(f'leg{s}', 'knee', E['SHIN'])
        for a, b in ((.56, .74), (.775, .81)): film(name('mark', f'lshin{s}', Y, V), SH, ring([(0, a * L), (180, a * L)], [(0, b * L), (180, b * L)]), rigid((f'leg{s}.knee', 1)), lift=0.0218, step=0.016, closed=True)
