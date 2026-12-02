# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE DARKSABER's hilt (weapons.js darksaber): the fist at y 0, the blade leaving the top at y 0.12 (its blade, edge and
# glow stay the build's own). Roles: 'black' (the hilt's near-black steel), 'plum' (its dark-violet fittings).
import math
from kit import Gear, box, lathe, prism, torus, cut, place

def darksaber():
    g = Gear('darksaber')
    # the grip: a long octagonal tube, its flats cut with a column of short ridges, a waist above the hand
    t = lathe([(0.034, -0.14), (0.036, -0.12), (0.035, 0.07), (0.031, 0.085), (0.031, 0.095), (0.036, 0.1)], n=8, phase=math.pi/8)
    for i in range(6):   # a ring groove every few centimetres down the grip
        cut(t, torus(0.036, 0.0045, n=8, m=4, pos=(0, -0.1 + i * 0.028, 0), rot=(0, math.pi/8, 0)))
    g(t, 'black')
    # the emitter: a flat, angular head with a swept spur on the blade's back edge
    head = prism([(-0.042, 0.095), (0.042, 0.095), (0.046, 0.12), (0.03, 0.14), (-0.03, 0.14), (-0.046, 0.12)], 0.064, axis='z', bev=0.004)
    g(head, 'black')
    g(prism([(-0.02, 0.12), (0.0, 0.12), (-0.055, 0.17), (-0.06, 0.165)], 0.012, axis='z', bev=0.002), 'black')
    # violet fittings: a collar at the waist and the activator
    g(lathe([(0.038, 0.072), (0.038, 0.084)], n=8, phase=math.pi/8, bev=0.002), 'plum')
    g(box(0.018, 0.03, 0.012, pos=(0, 0.04, 0.037), bev=0.003), 'plum', False)
    # the pommel: a stepped cap and a squared block
    g(lathe([(0.036, -0.14), (0.04, -0.15), (0.034, -0.16)], n=8, phase=math.pi/8, bev=0.002), 'black')
    g(box(0.056, 0.04, 0.056, pos=(0, -0.175, 0), bev=0.006), 'plum')

ALL = [darksaber]
