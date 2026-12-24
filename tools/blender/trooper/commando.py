# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE COMMANDO'S KATARN PLATE (run by armour.py): heavier shells laid over the same Phase II base, a domed helmet with a
# lit gull-wing visor, and the field pack. Squad colour in small places only.
from kit import *
from helmets import bucket

def commando(E):
    name, TRUNK, CHEST, HIPS, TORSO, W, tube, bell = (E[k] for k in ('name', 'TRUNK', 'CHEST', 'HIPS', 'TORSO', 'HEAD', 'tube', 'BELLS')); V = 'commando'
    # ================= the trunk =================
    F, K = Face(TRUNK), Face(TRUNK, back=True); T = 'torso'
    F.press = lambda x, y: 0.013 * smooth(-0.007, 0.007, y - 1.69) * smooth(1.915, 1.86, y)   # (level with the Phase II pecs, so the locker's markings lie on it)
    base = rounded(mirror([(0, 1.612), (0.07, 1.612), (0.084, 1.560), (0.155, 1.560), (0.19, 1.64), (0.194, 1.76), (0.182, 1.825), (0.15, 1.90), (0.122, 1.94), (0.085, 1.918), (0.05, 1.884), (0, 1.874)]), 0.010)
    plate(name('plate', 'kchest', T, V), F, base, CHEST, lift=0.010, thick=0.016, bevel=0.006, step=0.015, line=0.45)
    F.press = lambda x, y: 0.013 * smooth(-0.03, 0.03, y - 1.69) * smooth(1.915, 1.86, y)
    wedge = rounded(mirror([(0, 1.628), (0.034, 1.655), (0.058, 1.765), (0.100, 1.862), (0.084, 1.898), (0.046, 1.872), (0, 1.862)]), 0.008)
    plate(name('plate', 'kwedge', T, V), F, wedge, CHEST, lift=0.026, thick=0.014, bevel=0.005, step=0.015, line=0.34)
    box(name('grey', 'kkeel', T, V), seat(F, 0, 1.79, 0.037), (0.026, 0.090, 0.010), CHEST, top=0.8, line=0.2)
    box(name('mark', 'kkeeltab', T, V), seat(F, 0, 1.715, 0.037), (0.022, 0.022, 0.008), CHEST, top=0.85, line=0.14)
    for x in (1, -1):
        plate(name('plate', 'krib', T, V), F, rounded([(x * .098, 1.585), (x * .148, 1.585), (x * .176, 1.65), (x * .176, 1.672), (x * .098, 1.672)], 0.008), CHEST, lift=0.024, thick=0.009, bevel=0.004, step=0.016, line=0.26)
        for y in (1.612, 1.632, 1.652): film(name('grey', 'kriblines', T, V), F, stroke(F, [(x * .112, y), (x * (.142 + (y - 1.612) * .3), y)], 0.0055, taper=False), CHEST, lift=0.034)
        band(name('plate', 'kstrap', T, V), [(x * .112, 1.90, .118), (x * .112, 1.95, .082), (x * .112, 1.98, .03), (x * .112, 1.98, -.03), (x * .112, 1.96, -.085), (x * .112, 1.90, -.13)], 0.075, 0.016, CHEST, (1, 0, 0), line=0.34)
    B = Face(TRUNK)
    for x in (1, -1):   # four hard plates over the belly
        plate(name('plate', 'kbelly', T, V), B, rounded([(x * .008, 1.512), (x * .066, 1.512), (x * .066, 1.575), (x * .008, 1.575)], 0.008), TORSO, lift=0.017, thick=0.011, step=0.016, line=0.24)
        plate(name('plate', 'kbelly', T, V), B, rounded([(x * .010, 1.355), (x * .100, 1.36), (x * .112, 1.42), (x * .112, 1.488), (x * .010, 1.488)], 0.012), TORSO, lift=0.017, thick=0.012, step=0.016, line=0.26)
        film(name('grey', 'kbellylines', T, V), B, stroke(B, [(x * .03, 1.425), (x * .092, 1.425)], 0.006, taper=False), TORSO, lift=0.0302)
    box(name('mark', 'kbuckle', T, V), seat(TRUNK, 0, 1.249, 0.027), (0.078, 0.060, 0.016), HIPS, top=0.85, line=0.26)
    box(name('grey', 'kbucklecore', T, V), seat(TRUNK, 0, 1.249, 0.042), (0.044, 0.026, 0.004), HIPS, line=0)
    # ---- the field pack: a hard frame, a canted lid, a cell either side and a lit status panel ----
    ALONE = '__backpack-standard'      # (whatever else the locker straps on his back goes on in its place)
    P = frame(V3(0, 1.735, -0.165), V3(-1, 0, 0), V3(0, 1, 0), V3(0, 0, -1)); w = CHEST
    box(name('plate', 'kpack', T, V) + ALONE, P, (0.30, 0.36, 0.115), w, top=0.92, bevel=0.012, line=0.45)
    lid = frame(V3(0, 1.93, -0.170), V3(-1, 0, 0), unit(V3(0, 1, 0.45)), unit(V3(0, 0.45, -1))); box(name('plate', 'kpack', T, V) + ALONE, lid, (0.25, 0.10, 0.085), w, top=0.9, bevel=0.010, line=0.4)
    box(name('plate', 'kpackplate', T, V) + ALONE, shift(P, 0, 0.03, 0.112), (0.19, 0.24, 0.014), w, top=0.94, bevel=0.004, line=0.24)
    box(name('grey', 'kpackpanel', T, V) + ALONE, shift(P, -0.035, 0.085, 0.124), (0.095, 0.085, 0.008), w, line=0.14)
    box(name('glow', 'kpacklight', T, V) + ALONE, shift(P, -0.055, 0.095, 0.131), (0.036, 0.036, 0.004), w, line=0, bevel=0)
    for i in range(3): box(name('glow', 'kpacklight', T, V) + ALONE, shift(P, -0.012, 0.112 - i * 0.017, 0.131), (0.022, 0.008, 0.004), w, line=0, bevel=0)
    for i in range(4): box(name('grey', 'kpackvents', T, V) + ALONE, shift(P, 0, -0.015 - i * 0.018, 0.124), (0.13, 0.008, 0.004), w, line=0, bevel=0)
    box(name('mark', 'kpackmark', T, V) + ALONE, shift(P, 0.065, 0.085, 0.124), (0.034, 0.085, 0.004), w, line=0, bevel=0.001)
    box(name('grey', 'kpackbase', T, V) + ALONE, shift(P, 0, -0.185, 0.004), (0.26, 0.045, 0.10), w, bevel=0.008, line=0.32)
    for x in (1, -1):
        C = frame(V3(x * 0.178, 1.60, -0.215), V3(1, 0, 0), V3(0, 0, -1), V3(0, 1, 0)); C[:3, 1] *= -1 if np.linalg.det(C[:3, :3]) < 0 else 1
        disc(name('plate', 'kcells', T, V) + ALONE, C, [(0.026, 0), (0.036, 0.008), (0.036, 0.20), (0.026, 0.21)], w, seg=16, line=0.34)
        for z in (0.03, 0.165): disc(name('grey', 'kcellbands', T, V) + ALONE, shift(C, z=z), [(0.0365, 0), (0.037, 0.001), (0.037, 0.011), (0.0365, 0.012)], w, seg=16, line=0)
    # ================= the arms =================
    A = 'arms'
    for s, x in E['SIDES']:
        BL, bw, rows, at = bell[s]; arm = f'arm{s}'
        S = Tube(BL.o, BL.ax, BL.fr, BL.sd, [(t, *(np.array(r) * (1.13 if t > .03 else 1) + (0.004 if t > .03 else 0))) for t, *r in rows] + [(.33, .108, .100, .112, .08)], 2.7, lambda d, t: -0.005 * bump(t - 0.19, 0.004), at + [(.33, .20)])
        out = [(-34, .10), (-28, .19), (0, .235), (45, .262), (90, .272), (135, .262), (180, .235), (208, .19), (214, .10), (180, .036), (90, .006), (0, .036)]
        plate(name('plate', f'kbell{s}', A, V), S, rounded(out, 0.018, m=S.metric()), bw, lift=0.008, thick=0.016, bevel=0.006, step=0.016, line=0.46)
        plate(name('plate', f'kbellband{s}', A, V), S, rounded([(66, .055), (114, .055), (118, .262), (62, .262)], 0.008, m=S.metric()), bw, lift=0.022, thick=0.010, bevel=0.004, step=0.015, line=0.28)
        for i in range(3): film(name('grey', f'kbelllines{s}', A, V), S, stroke(S, [(74, .205 + i * .015), (106, .218 + i * .015)], 0.0055, taper=False), bw, lift=0.0325)
        box(name('grey', f'kbellbuckle{s}', A, V), seat(S, 90, .150, 0.030), (0.030, 0.034, 0.007), bw, line=0.12)
        film(name('grey', f'kbellrim{s}', A, V), S, stroke(S, [(-20, .172), (30, .186), (60, .19)], 0.005) , bw, lift=0.0245); film(name('grey', f'kbellrim{s}', A, V), S, stroke(S, [(120, .19), (150, .186), (200, .172)], 0.005), bw, lift=0.0245)
        G, L = tube(arm, 'el', [(-0.04, .062, .060, .064, .060), (0.12, .070, .070, .070, .064), (0.30, .068, .072, .072, .064), (0.50, .061, .068, .070, .056), (0.72, .053, .060, .065, .048), (0.88, .053, .058, .064, .046), (0.96, .055, .060, .066, .048)], n=2.7)
        m = lambda pts: [(d, t * L) for d, t in pts]; w = limb_share(f'{arm}.el', 0.6)
        plate(name('plate', f'kgauntlet{s}', A, V), G, ring(m([(-180, .06), (-100, .16), (0, .24), (60, .15), (120, .02), (150, -.01), (180, .06)]), m([(0, .92), (90, .95), (180, .94)])), w, lift=0.004, thick=0.014, bevel=0.005, step=0.017, line=0.42, closed=True)
        film(name('grey', f'kcuff{s}', A, V), G, ring(m([(0, .80), (180, .80)]), m([(0, .835), (180, .835)])), w, lift=0.0185, closed=True)
        plate(name('plate', f'kforeplate{s}', A, V), G, rounded(m([(52, .24), (128, .20), (122, .74), (58, .74)]), 0.010, m=G.metric()), w, lift=0.018, thick=0.012, bevel=0.005, step=0.016, line=0.28)
        M = seat(G, 90, .47 * L, 0.029)
        if s == 'L':   # the lit wrist readout; on the right the blade housing
            box(name('grey', 'kreadout', A, V), M, (0.046, 0.092, 0.006), w, line=0.12); box(name('glow', 'kreadoutlit', A, V), shift(M, 0, 0.012, 0.005), (0.032, 0.046, 0.003), w, line=0, bevel=0)
            for i in range(3): box(name('mark', 'kreadoutkeys', A, V), shift(M, (i - 1) * 0.011, -0.028, 0.005), (0.008, 0.010, 0.003), w, line=0, bevel=0)
        else:
            box(name('grey', 'kblade', A, V), M, (0.034, 0.120, 0.016), w, top=0.8, line=0.22); box(name('plate', 'kbladetip', A, V), shift(M, 0, -0.068, 0.003), (0.020, 0.030, 0.008), w, top=0.6, line=0.12)
    # ================= the legs =================
    Lg = 'legs'
    for s, x in E['SIDES']:
        leg = f'leg{s}'; TH, L = tube(leg, 'hip', [(0.02, .126, .066, .102, .080), (0.12, .131, .073, .098, .088), (0.25, .134, .079, .086, .096), (0.40, .134, .081, .078, .098), (0.55, .125, .079, .073, .094), (0.70, .108, .073, .070, .086), (0.82, .092, .066, .068, .076)])
        m = lambda pts, L=L: [(d, t * L) for d, t in pts]; w = rigid((f'{leg}.hip', 1))
        plate(name('plate', f'kthigh{s}', Lg, V), TH, rounded(m([(18, .20), (60, .13), (118, .13), (122, .62), (92, .70), (40, .66), (22, .56)]), 0.014, m=TH.metric()), w, lift=0.024, thick=0.014, bevel=0.005, step=0.018, line=0.36)
        for i in range(3): film(name('grey', f'kthighlines{s}', Lg, V), TH, stroke(TH, m([(56, .56 - i * .035), (100, .575 - i * .035)]), 0.0055, taper=False), w, lift=0.0385)
        o = E['J'][f'{leg}.knee']
        KN = Tube(o, (0, -1, 0), (0, 0, 1), (x, 0, 0), [(-0.105, .074, .064, .06, .062), (-0.03, .088, .074, .06, .070), (0.03, .088, .076, .06, .072), (0.10, .074, .070, .06, .066)], 2.5, lambda d, y: 0.014 * bump(y, 0.07) * bump(d, 50))
        plate(name('plate', f'kknee{s}', Lg, V), KN, rounded([(-40, -.092), (40, -.092), (62, -.045), (66, .035), (44, .082), (20, .096), (-20, .096), (-44, .082), (-66, .035), (-62, -.045)], 0.016, m=KN.metric()), rigid((f'{leg}.knm', 1)), lift=0.012, thick=0.016, bevel=0.006, step=0.016, line=0.42)
        film(name('grey', f'kkneeline{s}', Lg, V), KN, stroke(KN, [(-50, .044), (0, .056), (50, .044)], 0.008, taper=False), rigid((f'{leg}.knm', 1)), lift=0.0285)
        SH, L2 = tube(leg, 'knee', [(0.06, .066, .068, .088, .060), (0.18, .067, .078, .103, .061), (0.32, .061, .083, .107, .061), (0.48, .055, .078, .095, .057), (0.64, .050, .069, .080, .051), (0.80, .050, .062, .071, .046), (0.90, .056, .064, .074, .048)])
        plate(name('plate', f'kshin{s}', Lg, V), SH, rounded([(d, t * L2) for d, t in [(-44, .30), (44, .30), (40, .74), (22, .84), (-22, .84), (-40, .74)]], 0.012, m=SH.metric()), rigid((f'{leg}.knee', 1)), lift=0.021, thick=0.014, bevel=0.005, step=0.018, line=0.36)
        film(name('mark', f'kshinmark{s}', Lg, V), SH, [(d, t * L2) for d, t in [(-15, .36), (15, .36), (12, .44), (-12, .44)]], rigid((f'{leg}.knee', 1)), lift=0.0356)
        a = E['J'][f'{leg}.ank']; plate(name('grey', f'ktoe{s}', Lg, V), Tube((a[0] + 0.004 * x, 0.046, 0), (0, 0, 1), (0, 1, 0), (x, 0, 0), [(0.10, .045, .064, .040, .056), (0.155, .036, .060, .040, .052), (0.195, .025, .047, .037, .042), (0.214, .012, .028, .030, .026), (0.219, .004, .01, .01, .01)], 2.9), [(-100, .150), (100, .150), (100, .2185), (-100, .2185)], rigid((f'{leg}.ank', 1)), lift=0.006, thick=0.006, bevel=0.002, step=0.014, line=0.26)
    # ================= the helmet: rounder below, a jutting jaw guard, the lit visor sweeping up at its ends =================
    ab = np.abs; H = 'helmet'
    def press(d, y):
        a = ab(d); out = 0.010 * smooth(112, 96, a) * smooth(0.0, 0.03, y) * smooth(0.27, 0.22, y)
        out += 0.018 * smooth(54, 30, a) * smooth(0.09, 0.045, y) * smooth(-0.075, -0.03, y) + 0.012 * smooth(60, 44, a) * bump(y - 0.262, 0.016) - 0.006 * smooth(70, 63, a) * smooth(36, 42, a) * smooth(.05, .06, y) * smooth(.135, .125, y)
        return out
    S = bucket(press); u = S.up; q = lambda pts: [(d, u(y)) for d, y in pts]; m = S.metric(); top = S.rows[-1, 0]
    half = [(0, .062), (5.4, .062), (8, .138), (20, .150), (42, .162), (62, .202), (68, .238), (58, .240), (38, .216), (16, .206), (0, .206)]
    visor = rounded(q(mirror(half)), 0.005, m=m); grow = lambda k: [(d + k * (1 if d > .1 else 0), y + k * .0026 * (1 if y > .203 or (d > 55 and y > .22) else -1)) for d, y in half]
    r = [(-180, -.052), (-140, -.050), (-108, -.034), (-84, -.022), (-58, -.030), (-34, -.052), (-16, -.062), (0, -.062)]; r = r + [(-d, y) for d, y in r[-2::-1]]
    plate(name('plate', 'kshell', H, V), S, ring([(0, top), (180, top)], q(r)), W, holes=[visor], lift=0.0, thick=0.012, bevel=0.0035, step=0.013, line=0.46, closed=True)
    lens = S.with_(press=lambda d, t: 0 * d); film(name('glow', 'kvisor', H, V), lens, q(mirror(grow(2.4))), W, lift=0.003, step=0.016)
    film(name('grey', 'kvisorrim', H, V), S, rounded(q(mirror(grow(2.0))), 0.006, m=m), W, holes=[visor], lift=0.0126, step=0.012)
    plate(name('plate', 'kbrow', H, V), S, rounded(q(mirror([(0, .216), (16, .216), (38, .226), (56, .251), (70, .249), (76, .262), (60, .284), (30, .280), (0, .278)])), 0.006, m=m), W, lift=0.010, thick=0.011, bevel=0.004, step=0.014, line=0.3)
    plate(name('mark', 'kbrowmark', H, V), S, rounded(q(mirror([(0, .236), (14, .236), (18, .262), (0, .264)])), 0.004, m=m), W, lift=0.021, thick=0.004, bevel=0.0015, step=0.014, line=0.12)
    jaw = [(0, .052), (12, .052), (26, .040), (40, .004), (38, -.040), (18, -.056), (0, -.056)]
    plate(name('plate', 'kjaw', H, V), S, rounded(q(mirror(jaw)), 0.008, m=m), W, lift=0.010, thick=0.012, bevel=0.005, step=0.013, line=0.34)
    film(name('grey', 'kmouth', H, V), S, rounded(q(mirror([(0, .030), (14, .026), (22, .010), (18, .002), (0, .010)])), 0.003, m=m), W, lift=0.0226, step=0.012)
    box(name('grey', 'kchin', H, V), seat(S, 0, u(-.028), 0.020), (0.030, 0.022, 0.010), W, top=0.8, line=0.18)
    for k in (1, -1):
        M = seat(S, k * 25, u(-.022), 0.018); disc(name('grey', 'kbreather', H, V), M, [(0.017, 0), (0.0175, 0.011), (0.015, 0.014), (0.010, 0.014), (0.009, 0.008)], W, seg=16, line=0.2, shade=1.4)
        for i in range(3): film(name('grey', 'kcheek', H, V), S, stroke(S, q([(k * 46, .068 + i * .020), (k * 66, .072 + i * .020)]), 0.0075, taper=False), W, lift=0.0128)
        E2 = seat(S, k * 92, u(.12), 0.008)
        box(name('plate', 'kear', H, V), E2, (0.070, 0.120, 0.018), W, top=0.88, bevel=0.007, line=0.34)
        disc(name('grey', 'klamp', H, V), shift(E2, 0, 0.026, 0.016), [(0.022, 0), (0.022, 0.012), (0.018, 0.015), (0.015, 0.010)], W, seg=16, line=0.2, shade=1.3); disc(name('glow', 'klamplit', H, V), shift(E2, 0, 0.026, 0.0255), [(0.0145, 0), (0.0145, 0.002)], W, seg=14, line=0)
        for i in range(3): box(name('grey', 'kearslots', H, V), shift(E2, 0, -0.014 - i * 0.013, 0.0165), (0.038, 0.006, 0.003), W, line=0, bevel=0)
        for i in range(3): film(name('grey', 'kvents', H, V), S, rounded(q([(k * (122 + i * 11), .035), (k * (128 + i * 11), .035), (k * (128 + i * 11), .115), (k * (122 + i * 11), .115)]), 0.003, m=m), W, lift=0.0128)
    film(name('grey', 'kband', H, V), S, q([(118, .150), (242, .150), (242, .168), (118, .168)]), W, lift=0.0128)
