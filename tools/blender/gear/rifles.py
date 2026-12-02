# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE LONG GUNS (weapons.js disruptor, carbine, dc15, repeater): all share one mount, the grip at the origin, the barrel
# running +z at about y 0.11, each gun's muzzle where weapons.js says (muzzle). The pistol grip keeps the old block's
# girth (0.05 wide, 0.06 deep, leaning 0.3 rad) so the hands close on it as before; the off hand's foregrip spots don't move.
import math
from kit import Gear, box, lathe, prism, torus, cut, merge, place

def pistol_grip(lean=0.3, w=0.05, d=0.062, h=0.13):
    pts = [(-d/2 - 0.006, -h/2), (d/2 + 0.002, -h/2), (d/2, h/2), (-d/2 + 0.004, h/2), (-d/2 - 0.004, 0.0)]
    gr = prism(pts, w, bev=0.006, segs=2)
    for i in range(3): cut(gr, lathe([(0.008, -0.04), (0.008, 0.04)], n=8, pos=(0, -0.04 + i * 0.028, d/2 + 0.006), rot=(0, 0, math.pi/2)))
    return place(gr, (0, 0, 0), (lean, 0, 0))

def dc15():
    """the DC-15's body (the modules, stock and finish stay their own parts: weapons.js)"""
    g = Gear('dc15')
    # the receiver: a long chamfered box, a fluted underside, the ejection port cut in the right flank
    rec = prism([(-0.09, 0.05), (0.25, 0.05), (0.26, 0.07), (0.25, 0.15), (-0.08, 0.15), (-0.095, 0.13)], 0.07, bev=0.008, segs=1, taper=0.9)
    cut(rec, box(0.03, 0.03, 0.09, pos=(0.035, 0.115, 0.12), bev=0.003))
    for i in range(3): cut(rec, box(0.09, 0.008, 0.05, pos=(0, 0.05, 0.02 + i * 0.07)))
    g(rec, 'gunMetal')
    # the top rail with its cross slots
    rail = box(0.05, 0.022, 0.3, pos=(0, 0.158, 0.08), bev=0.003)
    for i in range(7): cut(rail, box(0.06, 0.012, 0.012, pos=(0, 0.168, -0.04 + i * 0.04)))
    g(rail, 'gunDark')
    g(pistol_grip(), 'gunDark')
    # the trigger guard (a loop round the trigger) and the trigger
    g(place(torus(0.028, 0.005, n=14, m=6, arc=math.pi * 1.1), (0, 0.05, 0.05), (math.pi/2, 0, math.pi/2 + 0.2)), 'gunDark')
    g(place(box(0.008, 0.034, 0.01, bev=0.002), (0, 0.04, 0.045), (0.3, 0, 0)), 'gunMetal', False)
    # the power pack slotted into the left side: a ribbed block (its lit cell stays the build's own)
    pack = box(0.05, 0.062, 0.15, pos=(-0.055, 0.085, 0.1), bev=0.006)
    for i in range(4): cut(pack, box(0.02, 0.07, 0.008, pos=(-0.08, 0.085, 0.045 + i * 0.03)))
    g(pack, 'gunDark')
    # the barrel shroud: a long tube, a collar at each end, a row of vent slots along its top and flanks
    sh = lathe([(0.032, 0.25), (0.031, 0.69)], n=12, pos=(0, 0.11, 0), axis='z', phase=math.pi/12)
    for i in range(6):
        z = 0.32 + i * 0.055
        cut(sh, box(0.08, 0.014, 0.022, pos=(0, 0.14, z)), box(0.08, 0.014, 0.022, pos=(0, 0.08, z)))
    g(sh, 'gunDark')
    for z in (0.25, 0.665): g(lathe([(0.036, z), (0.036, z + 0.026)], n=12, pos=(0, 0.11, 0), axis='z', bev=0.003, phase=math.pi/12), 'gunMetal')
    # the barrel inside it, and the vents' inner glint (the barrel shows through the slots)
    g(lathe([(0.016, 0.26), (0.015, 0.95)], n=10, pos=(0, 0.11, 0), axis='z'), 'gunMetal')
    # the flash hider: a short slotted can at the muzzle
    fh = lathe([(0.022, 0.9), (0.024, 0.915), (0.024, 0.955), (0.018, 0.96)], n=10, pos=(0, 0.11, 0), axis='z', bev=0.002)
    for a in (0, math.pi/2): cut(fh, box(0.06, 0.007, 0.03, pos=(0, 0.11, 0.935), rot=(0, 0, a)))
    g(fh, 'gunDark')
    # the front sight on a ring clamp
    g(lathe([(0.02, 0.76), (0.02, 0.78)], n=10, pos=(0, 0.11, 0), axis='z'), 'gunDark')
    fs = prism([(-0.01, 0.125), (0.012, 0.125), (0.006, 0.16), (-0.006, 0.16)], 0.014, pos=(0, 0, 0.77), bev=0.002)
    cut(fs, box(0.005, 0.02, 0.04, pos=(0, 0.155, 0.77)))
    g(fs, 'gunDark')

def disruptor():
    """a long sniper's disruptor: a sleek receiver tapering into a hex barrel, two forward prongs (the lit prong glow is
    the build's own, at z 0.92), a scope over the receiver (its lens the build's own, at its rear z 0.055)"""
    g = Gear('disruptor')
    rec = prism([(-0.23, 0.02), (-0.08, 0.02), (-0.06, 0.05), (0.36, 0.06), (0.42, 0.09), (0.42, 0.135), (0.3, 0.15),
                 (-0.06, 0.15), (-0.22, 0.12)], 0.064, bev=0.007, taper=0.88)
    for i in range(5): cut(rec, box(0.08, 0.01, 0.03, pos=(0, 0.06, 0.12 + i * 0.045)))   # a finned belly
    cut(rec, box(0.02, 0.022, 0.16, pos=(0.032, 0.11, 0.18), bev=0.002))                  # the right flank's channel
    g(rec, 'gunMetal')
    # the butt: a dark pad and a cheek rest
    g(prism([(-0.25, 0.015), (-0.2, 0.015), (-0.2, 0.125), (-0.25, 0.12)], 0.07, bev=0.005), 'gunDark')
    g(box(0.05, 0.02, 0.12, pos=(0, 0.16, -0.14), bev=0.004), 'gunDark')
    g(pistol_grip(), 'gunDark')
    g(place(torus(0.028, 0.005, n=14, m=6, arc=math.pi * 1.1), (0, 0.05, 0.05), (math.pi/2, 0, math.pi/2 + 0.2)), 'gunDark')
    # the hex barrel with three collars, out to the prongs
    g(lathe([(0.026, 0.4), (0.024, 0.8), (0.022, 0.84)], n=6, pos=(0, 0.11, 0), axis='z', phase=math.pi/6), 'gunMetal')
    for z in (0.46, 0.6, 0.74): g(lathe([(0.031, z), (0.031, z + 0.02)], n=6, pos=(0, 0.11, 0), axis='z', phase=math.pi/6, bev=0.002), 'gunDark')
    # the prongs: two swept blades either side of the muzzle
    for sx in (-1, 1):
        pr = prism([(0.0, -0.016), (0.1, -0.008), (0.17, 0.0), (0.1, 0.012), (0.0, 0.016)], 0.01, bev=0.002)
        g(place(pr, (0.03 * sx, 0.11, 0.8), (0, -0.1 * sx, 0)), 'gunMetal')
    g(lathe([(0.03, 0.8), (0.034, 0.82), (0.03, 0.84)], n=8, pos=(0, 0.11, 0), axis='z'), 'gunDark')
    # the scope: a long tube with a bell at each end, on two rings
    g(lathe([(0.032, 0.05), (0.036, 0.065), (0.026, 0.09), (0.026, 0.23), (0.034, 0.255), (0.034, 0.27)], n=12, pos=(0, 0.185, 0), axis='z', bev=0.002), 'gunDark')
    for z in (0.11, 0.2): g(box(0.02, 0.04, 0.018, pos=(0, 0.16, z), bev=0.003), 'gunMetal')
    g(lathe([(0.024, 0.268), (0.024, 0.272)], n=12, pos=(0, 0.185, 0), axis='z'), 'gunMetal', False)

def carbine():
    """a compact pulse carbine: boxy receiver, a shrouded barrel, a power cell under the grip (its lit band the build's
    own), a folding skeleton stock, a reflex sight"""
    g = Gear('carbine')
    rec = prism([(-0.07, 0.045), (0.3, 0.045), (0.31, 0.06), (0.3, 0.155), (0.02, 0.155), (-0.07, 0.14)], 0.07, bev=0.007, taper=0.9)
    cut(rec, box(0.03, 0.03, 0.1, pos=(0.035, 0.115, 0.14), bev=0.003))
    for i in range(3): cut(rec, box(0.012, 0.04, 0.012, pos=(-0.035, 0.1, 0.18 + i * 0.03)))
    g(rec, 'gunMetal')
    # the shroud: an octagonal tube with slots cut through its top
    sh = lathe([(0.037, 0.29), (0.036, 0.57), (0.03, 0.59)], n=8, pos=(0, 0.11, 0), axis='z', phase=math.pi/8)
    for i in range(3): cut(sh, box(0.09, 0.016, 0.034, pos=(0, 0.148, 0.36 + i * 0.07)))
    g(sh, 'gunDark')
    g(lathe([(0.018, 0.56), (0.017, 0.7), (0.022, 0.705), (0.022, 0.73), (0.014, 0.73)], n=8, pos=(0, 0.11, 0), axis='z', bev=0.001), 'gunMetal')
    # the power cell, slanted forward under the receiver
    g(place(box(0.05, 0.13, 0.07, bev=0.006), (0, -0.02, 0.2), (-0.12, 0, 0)), 'gunDark')
    g(pistol_grip(), 'gunDark')
    g(place(torus(0.028, 0.005, n=14, m=6, arc=math.pi * 1.1), (0, 0.05, 0.05), (math.pi/2, 0, math.pi/2 + 0.2)), 'gunDark')
    # the skeleton stock: two struts back to a butt plate
    for y, r in ((0.12, 0.05), (0.05, -0.12)): g(place(box(0.022, 0.022, 0.28, bev=0.004), (0, y, -0.2), (r, 0, 0)), 'gunDark')
    g(prism([(-0.36, 0.0), (-0.32, 0.0), (-0.32, 0.15), (-0.36, 0.15)], 0.05, bev=0.006), 'gunDark')
    # the reflex sight: a hooded frame on a base
    rs = box(0.04, 0.05, 0.08, pos=(0, 0.185, 0.08), bev=0.004)
    cut(rs, box(0.028, 0.03, 0.1, pos=(0, 0.19, 0.08)))
    g(rs, 'gunDark')
    g(box(0.074, 0.02, 0.06, pos=(0, 0.1, -0.02), bev=0.003), 'accent', False)

def repeater():
    """the heavy repeater's body (the spinning barrel cluster is its own gear, repeater-barrels, in the spinner)"""
    g = Gear('repeater')
    rec = prism([(-0.11, 0.03), (0.31, 0.03), (0.33, 0.06), (0.33, 0.15), (0.3, 0.17), (-0.08, 0.17), (-0.11, 0.15)], 0.09, bev=0.009, taper=0.9)
    for sx in (-1, 1):
        for i in range(4): cut(rec, box(0.016, 0.07, 0.012, pos=(0.045 * sx, 0.1, -0.04 + i * 0.03)))   # cooling slots
    g(rec, 'gunMetal')
    # the heat-sink fins at its nose
    for i in range(4): g(box(0.12, 0.012, 0.04, pos=(0, 0.1 + (i - 1.5) * 0.032, 0.35), bev=0.002), 'gunDark', False)
    g(prism([(-0.3, 0.03), (-0.1, 0.04), (-0.1, 0.13), (-0.3, 0.12)], 0.06, bev=0.007), 'gunDark')   # the short butt
    # the drum cell (its lit core the build's own) with end caps
    g(lathe([(0.062, -0.08), (0.062, 0.08)], n=14, pos=(0, -0.04, 0.16), rot=(0, 0, math.pi/2), bev=0.004), 'gunDark')
    # the carry handle on two posts
    g(box(0.03, 0.03, 0.24, pos=(0, 0.225, 0.1), bev=0.006), 'gunDark')
    for z in (0.0, 0.2): g(box(0.03, 0.06, 0.03, pos=(0, 0.19, z), bev=0.004), 'gunDark')
    g(pistol_grip(), 'gunDark')
    g(box(0.094, 0.02, 0.08, pos=(0, 0.18, -0.06), bev=0.003), 'accent', False)

def repeater_barrels():
    """the three barrels and their clamps, in the spinner's own frame (it sits at y 0.1, z 0.36 and turns about z)"""
    g = Gear('repeater-barrels')
    for i in range(3):
        a = i * math.pi * 2 / 3
        g(lathe([(0.016, 0.0), (0.015, 0.5), (0.018, 0.505), (0.018, 0.52), (0.01, 0.52)], n=8, pos=(math.cos(a) * 0.032, math.sin(a) * 0.032, 0), axis='z'), 'gunMetal')
    for z in (0.05, 0.42): g(lathe([(0.055, z - 0.02), (0.055, z + 0.02)], n=8, axis='z', phase=math.pi/8, bev=0.003), 'gunDark')
    g(lathe([(0.012, 0.0), (0.012, 0.44)], n=6, axis='z'), 'gunDark', False)


# ---------- THE DC-15's MODULES AND STOCKS (weapons.js dc15: mods, dc15Stock). Lit parts stay the build's own. ----------
def dc15_burst():
    """the regular rifle's short scope, offset left on the top rail, on two rings"""
    g = Gear('dc15-burst')
    g(lathe([(0.02, 0.03), (0.022, 0.04), (0.019, 0.06), (0.019, 0.18), (0.025, 0.2), (0.026, 0.215), (0.022, 0.216)], n=12, pos=(-0.02, 0.19, 0), axis='z', bev=0.001), 'gunDark')
    g(lathe([(0.023, 0.1), (0.023, 0.13)], n=12, pos=(-0.02, 0.19, 0), axis='z'), 'gunDark')   # its turret collar
    g(box(0.014, 0.02, 0.016, pos=(-0.02, 0.215, 0.115), bev=0.002), 'gunDark', False)
    for z in (0.07, 0.17): g(box(0.022, 0.03, 0.02, pos=(-0.012, 0.168, z), bev=0.003), 'gunDark', False)

def dc15_butt():
    """the issued butt: a short block, cut to a stepped heel"""
    g = Gear('dc15-butt')
    g(prism([(-0.25, 0.02), (-0.15, 0.03), (-0.15, 0.115), (-0.25, 0.12), (-0.26, 0.07)], 0.04, bev=0.006), 'gunDark')

def dc15_sling():
    g = Gear('dc15-sling')
    g(place(box(0.006, 0.012, 0.52, bev=0.0), (0.034, 0.03, 0.04), (0.03, 0, 0)), 'leather', False)
    g(box(0.034, 0.012, 0.012, pos=(0.02, 0.03, -0.2), bev=0.0), 'leather', False)

def dc15_auto():
    """the Auto Barrel: a finned heat sink over the barrel, the drum cell (its charge rings lit by the build), a
    foregrip, an open reflex sight, the skeletal stock"""
    g = Gear('dc15-auto')
    g(lathe([(0.045, 0.63), (0.045, 0.89), (0.038, 0.9)], n=10, pos=(0, 0.11, 0), axis='z', bev=0.003), 'gunMetal')
    for i in range(5): g(lathe([(0.06, 0.656 + i * 0.05), (0.06, 0.668 + i * 0.05)], n=10, pos=(0, 0.11, 0), axis='z', bev=0.002), 'gunDark', False)
    dr = lathe([(0.065, -0.045), (0.065, 0.045)], n=14, pos=(0, -0.01, 0.2), rot=(0, 0, math.pi/2), bev=0.005)
    g(dr, 'gunDark')
    g(lathe([(0.03, -0.05), (0.03, 0.05)], n=10, pos=(0, -0.01, 0.2), rot=(0, 0, math.pi/2)), 'gunMetal', False)   # its hub
    g(place(prism([(-0.02, 0.0), (0.02, 0.0), (0.018, -0.1), (-0.014, -0.1)], 0.03, bev=0.005), (0, 0.08, 0.5), (-0.25, 0, 0)), 'gunDark')
    g(box(0.05, 0.016, 0.06, pos=(0, 0.17, 0.1), bev=0.003), 'gunDark')
    fr = box(0.05, 0.05, 0.01, pos=(0, 0.195, 0.12), bev=0.002); cut(fr, box(0.036, 0.036, 0.03, pos=(0, 0.198, 0.12)))
    g(fr, 'gunDark')
    # the skeletal stock: two struts and a butt plate with a rubber pad
    g(prism([(-0.34, -0.015), (-0.3, -0.015), (-0.3, 0.115), (-0.34, 0.115)], 0.04, bev=0.006), 'gunDark')
    for y, r in ((0.1, 0.06), (0.0, -0.1)): g(place(box(0.022, 0.022, 0.24, bev=0.004), (0, y, -0.2), (r, 0, 0)), 'gunDark')

def dc15_marksman():
    """the Marksman: a long barrel to a boxy brake, a scope slung under the barrel (its lens lit by the build), a
    short open sight on top, the finned stock with a cheek rest"""
    g = Gear('dc15-marksman')
    g(box(0.03, 0.04, 0.05, pos=(-0.01, 0.185, 0.1), bev=0.004), 'gunDark')
    g(box(0.012, 0.03, 0.02, pos=(-0.01, 0.21, 0.1), bev=0.002), 'gunMetal', False)
    g(lathe([(0.03, 0.44), (0.028, 0.46), (0.028, 0.63), (0.036, 0.65), (0.036, 0.686), (0.03, 0.688)], n=12, pos=(0, 0.03, 0), axis='z', bev=0.001), 'gunDark')
    g(box(0.03, 0.05, 0.04, pos=(0, 0.07, 0.5), bev=0.004), 'gunMetal')
    g(lathe([(0.014, 0.95), (0.013, 1.15)], n=8, pos=(0, 0.11, 0), axis='z'), 'gunMetal')
    br = prism([(1.13, 0.085), (1.21, 0.088), (1.215, 0.11), (1.21, 0.132), (1.13, 0.135)], 0.06, bev=0.004)
    for i in range(3): cut(br, box(0.08, 0.026, 0.01, pos=(0, 0.11, 1.15 + i * 0.022)))
    g(br, 'gunDark')
    g(prism([(-0.38, 0.03), (-0.16, 0.04), (-0.16, 0.14), (-0.38, 0.135)], 0.036, bev=0.006), 'gunDark')
    g(box(0.045, 0.05, 0.14, pos=(0, 0.15, -0.24), bev=0.008), 'gunMetal')
    g(place(prism([(-0.065, -0.075), (0.065, -0.075), (0.04, 0.075), (-0.065, 0.075)], 0.012, bev=0.003), (0, 0.18, -0.4), (-0.45, 0, 0)), 'gunMetal')

def dc15_stock_full():
    g = Gear('dc15-stock-full')
    g(prism([(-0.34, 0.0), (-0.07, 0.06), (-0.07, 0.135), (-0.34, 0.13), (-0.35, 0.065)], 0.048, bev=0.007, taper=0.9), 'gunDark')
    g(box(0.05, 0.135, 0.03, pos=(0, 0.065, -0.355), bev=0.005), 'gunMetal')

def dc15_stock_folded():
    g = Gear('dc15-stock-folded')
    for y in (0.11, 0.05): g(box(0.018, 0.018, 0.26, pos=(0.052, y, 0.04), bev=0.004), 'gunDark')
    g(box(0.03, 0.1, 0.03, pos=(0.056, 0.08, 0.18), bev=0.005), 'gunDark')
    g(lathe([(0.016, -0.018), (0.016, 0.018)], n=10, pos=(0.045, 0.08, -0.09), rot=(0, 0, math.pi/2), bev=0.002), 'gunMetal')

ALL = [dc15, disruptor, carbine, repeater, repeater_barrels,
       dc15_burst, dc15_butt, dc15_sling, dc15_auto, dc15_marksman, dc15_stock_full, dc15_stock_folded]
