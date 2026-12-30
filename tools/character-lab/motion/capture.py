"""REAL MOTION on candidate C: clips of the Carnegie Mellon motion capture database, which "may be copied, modified, or redistributed without
permission" (mocap.cs.cmu.edu/faqs.php). The file is DeepMind's copy, fitted to one skeleton: https://storage.googleapis.com/dm_control/cmu_2020_dfe3e9e0.h5
and that skeleton's own description, humanoid_CMU_V2020.xml, is in the PyPI package dm_control. Neither is kept here."""
import xml.etree.ElementTree as ET
import numpy as np
from rig_c import *
DT = .03

# where each part of the skeleton is in the file: it leaves out one hip bone and has one more part on the head
AT = dict(zip('root lfemur ltibia lfoot ltoes rhipjoint rfemur rtibia rfoot rtoes lowerback upperback thorax lowerneck upperneck head _ lclavicle lhumerus lradius lwrist lhand lfingers lthumb rclavicle rhumerus rradius rwrist rhand rfingers rthumb'.split(), range(31)), lhipjoint=5)

class Source:
    """The capture skeleton with every joint at zero stands with its arms straight out and its legs a little apart; a clip is how far each part has turned from that."""
    def __init__(s, h5, xml):
        import h5py
        s.f = h5py.File(h5, 'r'); s.names, par, pos, quat, s.kids = [], [], [], [], {}
        def walk(b, p):
            i = len(s.names); s.names.append(b.get('name')); par.append(p); pos.append([float(x) for x in b.get('pos', '0 0 0').split()]); quat.append([float(x) for x in b.get('quat', '1 0 0 0').split()])
            for c in b.findall('body'): walk(c, i)
        walk(ET.parse(xml).getroot().find('worldbody').find('body'), -1); n = len(s.names); quat = unit(np.array(quat)); s.Q0 = np.zeros((n, 4)); s.X0 = np.zeros((n, 3)); s.Q0[0] = [1, 0, 0, 0]
        for i in range(1, n): s.Q0[i] = qmul(s.Q0[par[i]], quat[i]); s.X0[i] = s.X0[par[i]] + qrot(s.Q0[par[i]], np.array(pos[i]))
        s.up = qaxis([1, 0, 0], np.pi / 2); s.Q0 = qmul(s.up, s.Q0); s.X0 = qrot(s.up, s.X0); s.i = {n: i for i, n in enumerate(s.names)}
    def clip(s, name):
        """turns from the zero stance (frames, parts, 4), places (frames, parts, 3)"""
        w = s.f['CMU_' + name]['walkers']['walker_0']; n = w['position'].shape[1]; o = [AT[x] for x in s.names]; q = w['body_quaternions'][:].T.reshape(n, 31, 4)[:, o]; return unit(qmul(q, qinv(s.Q0)[None])), w['body_positions'][:].T.reshape(n, 31, 3)[:, o]
    def dir(s, a, b): return unit(s.X0[s.i[b]] - s.X0[s.i[a]])
    def hinge(s, n): return qrot(s.Q0[s.i[n]], np.array([1., 0, 0]))

frame = lambda d, h: (lambda d, h: np.stack([d, h, np.cross(d, h)], 1))(unit(d), unit(h - unit(d) * (h @ unit(d))))
KNEE_OUT = 9      # degrees his kneecaps look outward in the modelling pose

def stance(r, s):
    """How each of his bones must turn from the modelling pose to stand like the capture skeleton at zero."""
    T = {}
    for S, m, l in (('.L', 1, 'l'), ('.R', -1, 'r')):
        k = np.array([np.cos(np.radians(KNEE_OUT)), np.sin(np.radians(KNEE_OUT)) * m, 0]); hk = s.hinge(l + 'tibia')
        T['thigh' + S] = frame(s.dir(l + 'femur', l + 'tibia'), hk) @ frame(r.axis('thigh' + S), k).T; T['shin' + S] = frame(s.dir(l + 'tibia', l + 'foot'), hk) @ frame(r.axis('shin' + S), k).T
        f = r.tail['foot' + S] - r.head['foot' + S]; f = np.array([f[0], f[1], 0]); T['foot' + S] = T['toes' + S] = frame(np.array([0, -1., 0]), np.array([0, 0, 1.])) @ frame(f, np.array([0, 0, 1.])).T
        e = np.cross(r.axis('upperarm' + S), r.axis('forearm' + S)); he = s.hinge(l + 'radius'); a, b = s.dir(l + 'humerus', l + 'radius'), s.dir(l + 'radius', l + 'wrist')
        if (np.cross(he, a) @ [0, -1, 0]) < 0: he = -he                 # both folding the forearm forward
        T['upperarm' + S] = frame(a, he) @ frame(r.axis('upperarm' + S), e).T; T['forearm' + S] = frame(b, he) @ frame(r.axis('forearm' + S), e).T
        T['hand' + S] = frame(np.array([m, 0., 0]), np.array([0, 1., 0])) @ frame(r.axis('hand' + S), r.head['pinky1' + S] - r.head['index1' + S]).T       # palm down, thumb ahead
    return {n: qfrom(M) for n, M in T.items()}

PART = {'hips': 'root', 'spine': 'upperback', 'chest': 'thorax', 'neck': 'lowerneck', 'head': 'head'}
for S, l in (('.L', 'l'), ('.R', 'r')): PART |= {'clavicle' + S: l + 'clavicle', 'upperarm' + S: l + 'humerus', 'forearm' + S: l + 'radius', 'hand' + S: l + 'hand', 'thigh' + S: l + 'femur', 'shin' + S: l + 'tibia', 'foot' + S: l + 'foot', 'toes' + S: l + 'toes'}

def onto(r, s, D, B):
    """A clip's turns D and places B put on him: his own lengths, his own height. Gives every bone's turn in the world, and the hips' path."""
    T = stance(r, s); R = {}
    for n, p in PART.items(): R[n] = qmul(D[:, s.i[p]], np.broadcast_to(T[n], (len(D), 4))) if n in T else D[:, s.i[p]]
    leg = lambda a, b, c: np.linalg.norm(a - b) + np.linalg.norm(b - c); mine = leg(r.head['thigh.L'], r.head['shin.L'], r.head['foot.L']); its = np.mean([leg(B[:, s.i[l + 'femur']][0], B[:, s.i[l + 'tibia']][0], B[:, s.i[l + 'foot']][0]) for l in 'lr'])
    k = mine / its; mid = (B[:, s.i['lfemur']] + B[:, s.i['rfemur']]) / 2 * k; off = r.head['hips'] - (r.head['thigh.L'] + r.head['thigh.R']) / 2
    return R, mid + qrot(R['hips'], off), k
