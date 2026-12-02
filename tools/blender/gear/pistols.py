# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE SIDEARMS (weapons.js pistol): three looks on one mount. The grip point is the origin; the barrel runs +z at about
# y 0.115 and the muzzle sits near z 0.4 (mando/weapons.js MUZZLES and the lit emitter weapons.js keeps). The grip keeps
# the old block's girth (0.046 wide, 0.06 deep, leaning back 0.34 rad) so the fingers close on it as before.
import math
from kit import Gear, box, lathe, prism, torus, cut, merge, mirror_x, bevel, place

GRIP_LEAN = 0.34

def grip_shape(w=0.046, d=0.062, h=0.16, flare=0.012, swell=0.004):
    """a hand-filling grip seen from the side: a palm swell at the back, a straight front strap, a flared heel"""
    pts = [(-d/2 - flare*0.6, -h/2), (d/2 + 0.002, -h/2), (d/2, -h*0.1), (d/2 - 0.002, h/2),
           (-d/2 + 0.004, h/2), (-d/2 - swell, h*0.05), (-d/2 - swell*0.5, -h*0.3)]
    return prism(pts, w, bev=0.006, segs=2)

def blaster():
    g = Gear('pistol-blaster')
    # the wooden grip: palm swell, finger grooves cut across its front strap, a steel butt cap
    gr = grip_shape()
    for i in range(3):
        cut(gr, lathe([(0.009, -0.04), (0.009, 0.04)], n=8, pos=(0, -0.045 + i * 0.032, 0.039), rot=(0, 0, math.pi/2)))
    place(gr, (0, -0.02, 0), (GRIP_LEAN, 0, 0))
    g(gr, 'wood')
    g(place(box(0.05, 0.016, 0.07, bev=0.004), (0, -0.098, -0.03), (GRIP_LEAN, 0, 0)), 'steel')
    # checkered panel inlays on both flanks of the grip
    for sx in (-1, 1):
        g(place(box(0.004, 0.08, 0.036, bev=0.001), (0.024 * sx, -0.025, -0.004), (GRIP_LEAN, 0, 0)), 'gunDark', False)
    # the frame: a side profile with a swept trigger housing, chamfered hard
    frame = prism([(-0.05, 0.05), (0.18, 0.05), (0.19, 0.072), (0.17, 0.12), (-0.04, 0.12), (-0.06, 0.1)], 0.05, bev=0.006)
    cut(frame, box(0.06, 0.012, 0.05, pos=(0, 0.06, 0.12)))   # a groove under the dust cover
    g(frame, 'gunDark')
    # the slide over it, its rear stepped down and its flanks slotted
    slide = prism([(-0.02, 0.118), (0.175, 0.118), (0.18, 0.15), (0.16, 0.163), (0.0, 0.163), (-0.025, 0.145)], 0.058, bev=0.006, taper=0.92)
    for i in range(4): cut(slide, box(0.08, 0.026, 0.008, pos=(0, 0.14, 0.03 + i * 0.022)))
    g(slide, 'gunMetal')
    # the barrel: a long tube with two cooling collars, out of the frame to the muzzle sleeve
    g(lathe([(0.02, 0.08), (0.02, 0.3), (0.018, 0.34)], n=12, pos=(0, 0.115, 0), axis='z'), 'gunDark')
    for z in (0.2, 0.25): g(lathe([(0.026, z), (0.026, z + 0.016)], n=12, pos=(0, 0.115, 0), axis='z', bev=0.002), 'gunMetal')
    # the silver muzzle sleeve, flared, its bore dark
    sl = lathe([(0.03, 0.285), (0.031, 0.35), (0.036, 0.37), (0.036, 0.392), (0.02, 0.392)], n=14, pos=(0, 0.115, 0), axis='z', bev=0.002)
    cut(sl, *[box(0.08, 0.008, 0.03, pos=(0, 0.115, 0.32), rot=(0, 0, a)) for a in (0, math.pi/2)])
    g(sl, 'steel')
    g(lathe([(0.015, 0.36), (0.015, 0.394)], n=10, pos=(0, 0.115, 0), axis='z'), 'gunDark', False)
    # the brass rails down both flanks, and the rear sight with its notch
    for sx in (-1, 1): g(box(0.008, 0.012, 0.26, pos=(0.03 * sx, 0.095, 0.08), bev=0.002), 'brass', False)
    rs = box(0.03, 0.034, 0.03, pos=(0, 0.175, 0.0), bev=0.004)
    cut(rs, box(0.01, 0.02, 0.05, pos=(0, 0.19, 0.0)))
    g(rs, 'gunDark')
    g(box(0.008, 0.024, 0.016, pos=(0, 0.172, 0.165), bev=0.002), 'gunDark', False)   # the front sight
    # the round trigger loop and the trigger
    g(torus(0.03, 0.0065, n=16, m=6, pos=(0, 0.032, 0.06), rot=(0, 0, math.pi/2)), 'brass')
    g(place(box(0.008, 0.04, 0.012, bev=0.002), (0, 0.04, 0.055), (0.35, 0, 0)), 'steel', False)
    # a power cell along the left flank of the frame, the blaster's tell-tale
    g(lathe([(0.012, -0.02), (0.012, 0.1)], n=8, pos=(-0.03, 0.088, 0.02), axis='z', bev=0.002), 'gunMetal')

def duals():
    """the Mando's pair: polished steel, a long fluted barrel with brass inlays, an open skeleton grip"""
    g = Gear('pistol-duals')
    # the open grip: a looped frame (its middle cut through), a flared steel heel
    gr = grip_shape(w=0.044, d=0.068, h=0.16, flare=0.006)
    cut(gr, prism([(-0.014, -0.055), (0.014, -0.055), (0.012, 0.05), (-0.012, 0.05)], 0.1))
    place(gr, (0, -0.02, 0), (GRIP_LEAN, 0, 0))
    g(gr, 'gunMetal')
    g(place(prism([(-0.05, -0.012), (0.035, -0.012), (0.03, 0.012), (-0.04, 0.012)], 0.062, bev=0.004), (0, -0.1, -0.0), (GRIP_LEAN, 0, 0)), 'steel')
    # the body: a sculpted housing that sweeps down into the grip, a cooling cut along each flank
    body = prism([(-0.06, 0.04), (0.1, 0.04), (0.12, 0.07), (0.1, 0.105), (-0.04, 0.115), (-0.07, 0.095)], 0.05, bev=0.006, taper=0.9)
    for sx in (-1, 1): cut(body, box(0.012, 0.014, 0.1, pos=(0.025 * sx, 0.075, 0.03), bev=0.002))
    g(body, 'gunMetal')
    # the long barrel, fluted (six grooves), from the body to the flared muzzle
    b = lathe([(0.025, 0.0), (0.0245, 0.25), (0.023, 0.36)], n=12, pos=(0, 0.115, 0), axis='z')
    for i in range(6):
        a = i * math.pi / 3
        cut(b, box(0.008, 0.008, 0.16, pos=(math.sin(a) * 0.026, 0.115 + math.cos(a) * 0.026, 0.25), rot=(0, 0, -a)))
    g(b, 'steel')
    for z in (0.12, 0.2): g(lathe([(0.0265, z), (0.0265, z + 0.04)], n=12, pos=(0, 0.115, 0), axis='z', bev=0.002), 'brass', False)
    g(lathe([(0.024, 0.34), (0.032, 0.385), (0.036, 0.4), (0.02, 0.4)], n=12, pos=(0, 0.115, 0), axis='z', bev=0.002), 'steel')
    # the ribbed rear cap behind the body
    for i in range(3): g(lathe([(0.033, -0.035 - i * 0.014), (0.033, -0.027 - i * 0.014)], n=12, pos=(0, 0.115, 0), axis='z', bev=0.001), 'gunDark', False)
    g(lathe([(0.022, -0.08), (0.026, -0.072), (0.026, 0.0)], n=12, pos=(0, 0.115, 0), axis='z'), 'gunDark')
    # the trigger spur and a low blade sight
    g(place(prism([(-0.008, -0.02), (0.008, -0.02), (0.012, 0.02), (0.0, 0.02)], 0.01, bev=0.002), (0, 0.048, 0.05), (0.2, 0, 0)), 'steel', False)
    g(prism([(0.3, 0.14), (0.35, 0.14), (0.35, 0.152), (0.32, 0.152)], 0.006), 'gunDark', False)

def dc17():
    """the trooper's DC-17: a boxy slab slide with a side window and slats, a straight grip, a lit-blue emitter"""
    g = Gear('pistol-dc17')
    gr = grip_shape(w=0.05, d=0.062, h=0.15, flare=0.0, swell=0.002)
    for i in range(5): cut(gr, box(0.06, 0.005, 0.016, pos=(0, -0.05 + i * 0.022, -0.033)))   # the backstrap's grooves
    place(gr, (0, -0.02, 0), (GRIP_LEAN, 0, 0))
    g(gr, 'gunDark')
    g(place(box(0.058, 0.022, 0.072, bev=0.004), (0, -0.1, -0.03), (GRIP_LEAN, 0, 0)), 'accent')   # the magazine base
    # the slab slide: square-shouldered, its nose stepped, a recessed window and three slanted slats each side
    sl = prism([(-0.02, 0.06), (0.255, 0.06), (0.255, 0.115), (0.24, 0.14), (0.0, 0.14), (-0.02, 0.125)], 0.052, bev=0.005)
    for sx in (-1, 1):
        cut(sl, box(0.012, 0.024, 0.09, pos=(0.027 * sx, 0.112, 0.08), bev=0.002))
        for i in range(3): cut(sl, place(box(0.012, 0.05, 0.01), (0.027 * sx, 0.098, 0.17 + i * 0.03), (0.5, 0, 0)))
    g(sl, 'gunMetal')
    # the lower rail with its slots
    rl = box(0.06, 0.016, 0.3, pos=(0, 0.052, 0.13), bev=0.003)
    for i in range(5): cut(rl, box(0.07, 0.01, 0.012, pos=(0, 0.046, 0.06 + i * 0.04)))
    g(rl, 'gunDark')
    # the barrel stub with a collar, the rear rod and its disc
    g(lathe([(0.018, 0.25), (0.017, 0.33), (0.02, 0.335), (0.02, 0.355), (0.012, 0.355)], n=10, pos=(0, 0.105, 0), axis='z', bev=0.001), 'gunMetal')
    g(lathe([(0.015, -0.06), (0.015, -0.02)], n=8, pos=(0, 0.105, 0), axis='z'), 'gunDark')
    g(lathe([(0.03, -0.078), (0.032, -0.07), (0.032, -0.062), (0.03, -0.056)], n=14, pos=(0, 0.105, 0), axis='z', bev=0.002), 'gunMetal')
    # the ribbed top plate and a notch sight
    tp = box(0.04, 0.012, 0.18, pos=(0, 0.146, 0.1), bev=0.002)
    for i in range(6): cut(tp, box(0.05, 0.008, 0.008, pos=(0, 0.152, 0.03 + i * 0.026)))
    g(tp, 'gunDark')
    rs = box(0.03, 0.02, 0.016, pos=(0, 0.158, 0.0), bev=0.002); cut(rs, box(0.008, 0.02, 0.03, pos=(0, 0.168, 0.0)))
    g(rs, 'gunDark')
    # the trigger in its guard
    g(place(torus(0.026, 0.005, n=14, m=6, arc=math.pi * 1.1), (0, 0.04, 0.055), (math.pi/2, 0, math.pi/2 + 0.2)), 'gunDark')
    g(place(box(0.008, 0.03, 0.01, bev=0.002), (0, 0.04, 0.05), (0.3, 0, 0)), 'gunMetal', False)

ALL = [blaster, duals, dc17]
