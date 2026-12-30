# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE NPCS' OUTFITS: the heroes' own armour (hero-trooper.glb, hero-mando.glb) cut down for a crowd and refitted onto the
# trooper body every NPC is built on (src/enemies/mesh.js), as src/enemies/npc.glb.
#   python3 tools/blender/npc.py        (needs the bpy module; about twenty seconds)
# For each SET below it takes the pieces named, thins them (`keep`: the share of triangles kept, the flattest go first),
# lays the paint films back on the thinned plates, drops the bodysuit nobody can see under the armour, moves everything
# from the hero rig's joints to the NPC's, and files it as set__colour key__piece__part.
#   colour key   a material of the NPC kit (src/enemies/kit.js NPC_MATERIALS: armor and armor2 are the unit's own colours)
#   part         what the game asks for by name (src/enemies/outfit.js): 'base' always, the rest are options
# Rerun it after changing a hero's outfit that is listed here.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kitlib import *
from imperial import buckets
from droid import droids
from boss import bosses
from mathutils.geometry import barycentric_transform
from mathutils import Matrix
OUT = os.path.join(HERE, '../../src/enemies/npc.glb')

# ---------- the NPC's joints, arms hanging straight (src/enemies/mesh.js LEG_E, WAIST; the widths: outfit.js) ----------
SHX, HIPX = 0.29, 0.125
NPC = {'body': (0, 0, 0), 'chest': (0, 1.06, 0), 'head': (0, 1.96, 0)}
for s, x in SIDES:
    NPC.update({f'thigh{s}': (x * HIPX, 0.94, 0), f'shin{s}': (x * HIPX, 0.46, 0), f'foot{s}': (x * HIPX, 0.10, 0),
                f'arm{s}': (x * SHX, 1.74, 0), f'fore{s}': (x * SHX, 1.33, 0), f'hand{s}': (x * SHX, 0.95, 0)})
NPC = {k: Vector(v) for k, v in NPC.items()}
GIRTH = {'arm': 1.1, 'fore': 1.1, 'hand': 1.1, 'thigh': 0.93, 'shin': 0.93, 'foot': 1.0}      # (the legs under the trunk's scale: at it, the plates read bulky)
LEGS = {'clone': 0.92, 'imp': 0.88}                # a set's legs, times that again (the clones' thigh and shin plates are deep shells)
TRIM = [1.0]
WIDE, DEEP = 1.12, 1.08          # the trunk, across and front to back
HEAD = 1.0

# each hero joint: the NPC joints that carry it, and by how much (the helper joints share a bend: deform.py)
def carriers(j):
    if j in ('hips', 'torso'): return {'body': 1} if j == 'hips' else {'chest': 1}
    if j in ('chest', 'head'): return {j: 1}
    if j in ('jaw', 'browL', 'browR', 'lidL', 'lidR'): return {'head': 1}
    s, k = j[3], j[4:].lstrip('.')
    if j.startswith('leg'): return {'hip': {f'thigh{s}': 1}, 'hpm': {f'thigh{s}': .5, 'body': .5}, 'knee': {f'shin{s}': 1}, 'knm': {f'thigh{s}': .5, f'shin{s}': .5}, 'ank': {f'foot{s}': 1}}[k]
    if k in ('sh', 'up1', 'up2'): return {f'arm{s}': 1}
    if k == 'shm': return {'chest': .5, f'arm{s}': .5}
    if k == 'elm': return {f'arm{s}': .5, f'fore{s}': .5}
    if k in ('el', 'tw1', 'tw2'): return {f'fore{s}': 1}
    return {f'hand{s}': 1}

def fitter(n):
    """where NPC joint n puts a point of the hero at rest"""
    J = lambda a: JOINT[a] if a in JOINT else JOINT[a.replace('.', '')]
    if n in ('body', 'chest'):
        def trunk(p):       # (one map for both, so the waist never steps: hips 1.06 -> 0.94, shoulders 1.87 -> 1.74, neck 2.03 -> 1.96)
            y = p.y - 0.12 if p.y < 1.25 else lerp(1.13, 1.74, (p.y - 1.25) / 0.62) if p.y < 1.87 else 1.74 + (p.y - 1.87) * 1.3
            return Vector((p.x * WIDE, y, p.z * DEEP))
        return trunk
    if n == 'head': return lambda p: NPC['head'] + (p - J('head')) * HEAD + Vector((0, -0.02, 0))
    part, s = n[:-1], n[-1]
    a, b = {'thigh': ('hip', 'knee'), 'shin': ('knee', 'ank'), 'foot': ('ank', None), 'arm': ('sh', 'el'), 'fore': ('el', 'wr'), 'hand': ('wr', None)}[part]
    limb = 'leg' if part in ('thigh', 'shin', 'foot') else 'arm'
    A = J(f'{limb}{s}.{a}')
    nxt = {'thigh': 'shin', 'shin': 'foot', 'arm': 'fore', 'fore': 'hand'}.get(part)
    d = (J(f'{limb}{s}.{b}') - A) if b else (J(f'arm{s}.wr') - J(f'arm{s}.el') if part == 'hand' else Vector((0, -1, 0)))
    turn = d.normalized().rotation_difference(Vector((0, -1, 0))).to_matrix()
    along = (NPC[n] - NPC[nxt + s]).length / d.length if nxt else (NPC[n].y / A.y if part == 'foot' else 1.1)
    def f(p):
        q = turn @ (p - A); g = GIRTH[part] * (TRIM[0] if part in ('thigh', 'shin') else 1)
        return NPC[n] + Vector((q.x * g, q.y * along, q.z * g))
    return f
FIT = {n: fitter(n) for n in NPC}
def refit(p, w):
    acc = {}
    for j, x in w.items():
        for n, k in carriers(j).items(): acc[n] = acc.get(n, 0) + x * k
    acc = top4(acc)
    return sum((FIT[n](p) * x for n, x in acc.items()), Vector()), acc

# ---------- the giant ----------
# The brute (set 'heavy') is a real man, only far bigger: a very big man's build on joints of his own (src/enemies/mesh.js
# GIANT, which must agree), not a trooper's frame let out sideways. Longer legs under a shorter trunk, a waist nearly as thick
# as the ribs, heavy thighs and arms, sloping shoulders. A point the trooper's fit has placed is carried on from there.
LIFT = .155          # (the chest, the arms and the head stand this much higher than a trooper's)
GIANT = {'body': (0, 0, 0), 'chest': (0, 1.19 + LIFT, 0), 'head': (0, 1.96 + LIFT, 0)}
for s, x in SIDES:
    GIANT.update({f'thigh{s}': (x * .15, 1.2, 0), f'shin{s}': (x * .15, .65, 0), f'foot{s}': (x * .15, .115, 0),
                  f'arm{s}': (x * .345, 1.74 + LIFT, 0), f'fore{s}': (x * .345, 1.33 + LIFT, 0), f'hand{s}': (x * .345, .95 + LIFT, 0)})
GIANT = {k: Vector(v) for k, v in GIANT.items()}
def through(knots):
    def f(y):
        if y <= knots[0][0]: return knots[0][1]
        for (a, p), (b, q) in zip(knots, knots[1:]):
            if y <= b: return lerp(p, q, smooth(a, b, y))
        return knots[-1][1]
    return f
RISE = lambda y: y + .26 if y < .94 else lerp(1.20, 1.74 + LIFT, (y - .94) / .80) if y < 1.74 else y + LIFT
MORE = 1.055         # (he is drawn .945 the size: mesh.js GIANT size. His breadth is kept)
ACROSS = through([(.80, 1.22), (1.00, 1.36), (1.18, 1.42), (1.45, 1.26), (1.74, 1.12), (1.88, 1.25)])
DEEPER = through([(.80, 1.20), (1.00, 1.30), (1.18, 1.38), (1.45, 1.26), (1.70, 1.16), (1.88, 1.25)])
hill = lambda x, m, h: math.exp(-((x - m) / h) ** 2)
# flesh and cloth: how much thicker, by how far down the bone (t) and which side of it (f forward, o away from the body: -1..1)
# · and the plates over it. The arms are bare, so their muscles are drawn: shoulder, biceps, triceps, the forearm under the elbow
half = lambda x: .5 + .5 * x
STOUT = {'arm': (lambda t, f, o: 1.28 + .24 * smooth(.2, -.05, t) + .20 * hill(t, .16, .16) * half(o) + .24 * hill(t, .62, .17) * half(f) + .18 * hill(t, .48, .19) * half(-f) - .10 * hill(t, .40, .07) * half(o) - .12 * hill(t, 1.0, .10), .91),
         'fore': (lambda t, f, o: 1.20 + .28 * hill(t, .26, .20) * half(o) + .14 * hill(t, .24, .2) - .10 * hill(t, 0, .08), .93), 'hand': (lambda t, f, o: 1.2, 1.2),
         'thigh': (lambda t, f, o: 1.36 - .16 * smooth(.5, 1, t), 1.14), 'shin': (lambda t, f, o: 1.20 + .12 * hill(t, .3, .2), 1.13), 'foot': (lambda t, f, o: 1.18, 1.18)}
def giant(n, q, soft):
    """the trooper's point q, carried by joint n, on the giant (soft: flesh or cloth, None: the belt, cinched)"""
    if n in ('body', 'chest'):
        g = .94 if soft is None else 1
        up = .055 * hill(abs(q.x), .15, .10) * smooth(1.66, 1.80, q.y) * (1 - smooth(1.86, 1.93, q.y))      # (the slope from the neck to the shoulder)
        return Vector((q.x * g * MORE * ACROSS(q.y), RISE(q.y) + up, q.z * g * MORE * DEEPER(q.y) + .012 * hill(q.y, 1.22, .16) * smooth(0, .1, q.z)))
    if n == 'head': return q + Vector((0, LIFT, 0))
    part, s = n[:-1], n[-1]; o = q - NPC[n]; nxt = {'thigh': 'shin', 'shin': 'foot', 'arm': 'fore', 'fore': 'hand'}.get(part)
    t = -o.y / (NPC[n] - NPC[nxt + s]).length if nxt else 0
    r = math.hypot(o.x, o.z) or 1; g = STOUT[part][0](t, o.z / r, o.x / r * (1 if s == 'R' else -1)) if soft else STOUT[part][1]
    g *= MORE
    # down the thigh and the shin: as made about the joint above, so the knee's plate keeps its shape, and stretched further on
    a = (GIANT[n].y - GIANT[nxt + s].y) / (NPC[n].y - NPC[nxt + s].y) if part in ('thigh', 'shin') else 1.15
    tall = 1 if part in ('arm', 'fore', 'hand') else 1.12 + (a - 1.12) * min(1, max(0, t)) if part in ('thigh', 'shin') else a
    return GIANT[n] + Vector((o.x * g, o.y * tall - (.022 if part == 'arm' and not soft else 0), o.z * g))      # (the shoulder plates sit down on him)
def regiant(p, w, soft):
    _, acc = refit(p, w)
    return sum((giant(n, FIT[n](p), soft) * x for n, x in acc.items()), Vector()), {'G_' + n: x for n, x in acc.items()}

# ---------- the sets ----------
# (piece name, colour key, share kept[, part]) : a name ending in * takes L and R. film: a mark laid on the plates
SETS = {
    'clone': ('hero-trooper.glb', 'phase2', [
        ('shell', 'armor', .19, 'helmet'), ('brow', 'armor', .4, 'helmet'), ('breathers', 'armor', .5, 'helmet'), ('earcaps', 'black', .45, 'helmet'),
        ('fin', 'cloth', 1, 'helmet'), ('visorrimfilm', 'black', .8, 'helmet'), ('frownfilm', 'black', 1, 'helmet'), ('teethfilm', 'armor', 1, 'helmet'), ('jawslotsfilm', 'black', .6, 'helmet'), ('breathercoresfilm', 'black', .5, 'helmet'),
        ('chest', 'armor', .32), ('back', 'armor', .28), ('belly', 'armor', .3), ('belt', 'armor', .34), ('cod', 'armor', .3), ('seat', 'armor', .3), ('kidney', 'armor', .3),
        ('backpanel', 'armor', .4), ('strap', 'armor', .4), ('hipbox', 'armor2', 1), ('detonator', 'armor2', .6), ('chestlinesfilm', 'black', 1), ('bellylinesfilm', 'black', .6),
        ('bell*', 'cloth', .3), ('bicep*', 'armor', .3), ('gauntlet*', 'armor', .3),
        ('thigh*', 'armor', .28), ('knee*', 'armor', .32), ('greave*', 'armor', .28), ('shaft*', 'armor', .3), ('instep*', 'armor', .4), ('shoe*', 'armor', .32), ('sole*', 'black', .5),
        # the options: a sergeant's or captain's pauldron, a veteran's stripes, a comms pack
        ('pauldron@arms-captain', 'cloth', .4, 'pauldron'), ('stripesfilm', 'cloth', .7, 'stripes'), ('armbands*film', 'cloth', .6, 'stripes'), ('jaigfilm', 'cloth', 1, 'veteran'), ('browpaintfilm', 'cloth', 1, 'veteran'),
        ('rbox', 'armor2', 1, 'radio'), ('rface', 'black', 1, 'radio'), ('rwhip', 'metal', 1, 'radio'), ('rband', 'cloth', 1, 'radio'), ('rtip', 'cloth', .6, 'radio'),
        ('crest', 'cloth', .8, 'crest'), ('finder', 'black', 1, 'finder'), ('stalk', 'metal', 1, 'finder'), ('hinge', 'black', 1, 'finder'), ('chevronsfilm', 'cloth', 1, 'chevrons'),
        ('lensfilm', 'visor', .5, 'helmet'),
    ], .11),
    'mando': ('hero-mando.glb', 'tvisor', [
        ('bucket', 'armor', .36, 'helmet'), ('ear*', 'armor2', .5, 'helmet'), ('nape', 'armor2', .5, 'helmet'), ('stalk', 'metal', .4, 'helmet'), ('stalkjoint', 'armor2', .4, 'helmet'), ('glass', 'visor', .6, 'helmet'), ('keel', 'armor2', .5, 'helmet'),
        ('pec*', 'armor', .5), ('back', 'armor', .4), ('belly', 'armor2', .5), ('kidney', 'armor2', .4), ('panel', 'armor2', .5), ('heart', 'cloth', .5), ('lip*', 'armor2', .8), ('spine', 'armor2', .4),
        ('belt', 'leather', .4), ('buckle', 'metal', .4), ('sling', 'leather', .35), ('apron', 'leather', .6), ('pouch0', 'leather', .5), ('pouch1', 'leather', .5), ('pouch2', 'leather', .5), ('pouch3', 'leather', .5), ('pouch4', 'leather', .5),
        ('bell*', 'armor', .32), ('bellrim*', 'armor2', .6), ('gauntlet*', 'armor2', .4), ('gplate*', 'armor', .7), ('knuckle*', 'armor', .5), ('screen', 'cloth', .4), ('tube1', 'metal', .5), ('tube-1', 'metal', .5),
        ('cuisse*', 'armor', .5), ('cuisseridge*', 'armor2', .5), ('cop*', 'armor', .5), ('greave*', 'armor2', .4), ('boot*', 'boot', .5), ('toe*', 'metal', 1), ('sole*', 'black', .6), ('instep*', 'boot', .5), ('tieL0', 'leather', .4), ('tieR0', 'leather', .4), ('holster', 'leather', .5), ('drop', 'leather', .5),
        ('mando:body', 'suit', .16), ('neck', 'suit', .5),
    ], 0),
    # THE IMPERIALS: the trooper's plate again, thinner still (they come by the dozen), under buckets of their own (imperial.py)
    'imp': ('hero-trooper.glb', 'phase2', [
        ('chest', 'armor', .2), ('back', 'armor', .16), ('belly', 'armor2', .2), ('belt', 'armor2', .22), ('cod', 'armor', .22), ('seat', 'armor', .2), ('kidney', 'armor2', .2),
        ('backpanel', 'armor2', .4), ('hipbox', 'black', 1), ('detonator', 'metal', .5), ('chestlinesfilm', 'black', 1),
        ('bell*', 'armor', .2), ('bicep*', 'armor', .2), ('gauntlet*', 'armor', .2),
        ('thigh*', 'armor', .19), ('knee*', 'armor2', .22), ('greave*', 'armor', .19), ('shaft*', 'armor', .2), ('instep*', 'armor', .3), ('shoe*', 'armor', .22), ('sole*', 'black', .4),
        ('pauldron@arms-captain', 'mark', .4, 'pauldron'), ('stripesfilm', 'mark', .7, 'stripes'), ('armbands*film', 'mark', .6, 'stripes'),
        ('rbox', 'armor2', 1, 'radio'), ('rface', 'black', 1, 'radio'), ('rwhip', 'metal', 1, 'radio'), ('rband', 'mark', 1, 'radio'), ('rtip', 'mark', .6, 'radio'),
        ('stshell', 'armor', .5, 'storm'), ('stlensfilm', 'visor', .6, 'storm'), ('stglowfilm', 'visor', 1, 'storm'), ('stlinesfilm', 'black', .6, 'storm'), ('stmouthfilm', 'black', .6, 'storm'), ('stteeth', 'armor', .5, 'storm'), ('stmics', 'black', .5, 'storm'), ('stears', 'armor2', .5, 'storm'), ('stbrow', 'black', .4, 'storm'),
        ('stflashfilm', 'mark', 1, 'stormflash'), ('stpeak', 'armor2', .4, 'stormpeak'),
        ('scshell', 'armor', .5, 'scout'), ('sclensfilm', 'visor', .6, 'scout'), ('scglowfilm', 'visor', 1, 'scout'), ('schood', 'armor', .4, 'scout'), ('sccheek', 'armor2', .4, 'scout'), ('sclinesfilm', 'black', .6, 'scout'), ('scears', 'armor2', .5, 'scout'), ('scmics', 'black', .5, 'scout'), ('scflashfilm', 'mark', 1, 'scoutflash'),
        ('srshell', 'armor', .5, 'riot'), ('srlensfilm', 'visor', .6, 'riot'), ('srglowfilm', 'visor', 1, 'riot'), ('srbrim', 'armor2', .4, 'riotbrim'), ('srmouthfilm', 'black', .6, 'riot'), ('srteeth', 'armor', .5, 'riot'), ('srmics', 'black', .5, 'riot'), ('srears', 'armor2', .5, 'riot'), ('srlinesfilm', 'black', .6, 'riot'), ('srflashfilm', 'mark', 1, 'riotflash'),
        ('pushell', 'armor', .5, 'purge'), ('pulensfilm', 'visor', .6, 'purge'), ('pujaw', 'armor2', .4, 'purge'), ('pulinesfilm', 'black', .6, 'purge'), ('puears', 'black', .5, 'purge'), ('puflashfilm', 'mark', 1, 'purgeflash'), ('pucrest', 'armor2', 1, 'purgecrest'), ('pufins', 'armor2', 1, 'purgefins'),
        ('p1shell', 'armor', .3, 'jet'), ('p1brow', 'armor2', .4, 'jet'), ('p1ears', 'armor2', .4, 'jet'), ('p1lensfilm', 'visor', .5, 'jet'), ('p1rimfilm', 'armor2', .8, 'jet'), ('p1slotsfilm', 'black', .7, 'jet'), ('p1linesfilm', 'black', .7, 'jet'), ('p1fin', 'armor2', .5, 'jetfin'),
    ], .06),
    # the brute, a giant of a man (GIANT above): the commando's breastplate, shoulders and gauntlets strapped over bare arms, cloth
    # trousers and work boots. His chest and shoulders are what is plated; his back and his legs mostly are not
    'heavy': ('hero-trooper.glb', 'commando', [
        ('kchest', 'armor', .5), ('kbelly', 'armor2', .3), ('krib', 'armor2', .3), ('kwedge', 'armor2', .4), ('harness', 'leather', 1),
        ('belt', 'leather', .3), ('trousers', 'kitcloth', .3),
        ('kbell*', 'armor', .3), ('kbellband*', 'armor2', .4), ('kgauntlet*', 'armor', .25), ('kforeplate*', 'armor2', .5),
        ('kknee*', 'armor2', .3), ('kshin*', 'armor', .25), ('greave*', 'boot', .19), ('shaft*', 'boot', .2), ('instep*', 'boot', .3), ('shoe*', 'boot', .22), ('ktoe*', 'metal', .4), ('sole*', 'black', .4),
        ('pauldron@arms-captain', 'mark', .4, 'pauldron'), ('stripesfilm', 'mark', .7, 'stripes'),
        ('kshell', 'armor', .24, 'helmet'), ('kbrow', 'armor2', .4, 'helmet'), ('kjaw', 'armor2', .4, 'helmet'), ('kchin', 'black', .4, 'helmet'), ('kbreather', 'black', .4, 'helmet'), ('kear', 'armor2', .4, 'helmet'), ('kvisorfilm', 'visor', .5, 'helmet'), ('kvisorrimfilm', 'black', .8, 'helmet'), ('kventsfilm', 'black', .8, 'helmet'),
    ], .11),
    # the officer: a uniform cut from the hero's own body (uniform() below), over the trooper's boots
    'officer': ('hero-trooper.glb', 'phase2', [
        ('tunic', 'armor', .2), ('skirt', 'armor', 1), ('collar', 'armor2', 1), ('closurefilm', 'armor2', 1), ('belt', 'black', .7), ('buckle', 'metal', .8), ('breeches', 'armor2', .22), ('topboot', 'glove', .25), ('bootcuff', 'glove', 1), ('instep*', 'glove', .3), ('shoe*', 'glove', .22), ('sole*', 'glove', .4),
    ], 0),
    # the saber cast: the Jedi's own clothes (enemies/saberist.js picks the parts for a look)
    'robe': ('hero-jedi.glb', 'tunic', [
        ('throat', 'skin', .2), ('tunic', 'armor', .17), ('innerL', 'suit', .5), ('innerR', 'suit', .5), ('obi', 'armor2', .35), ('belt', 'leather', .7), ('strap', 'trim', .7), ('buckle', 'metal', .8), ('buckle2', 'metal', .8), ('capsule0', 'metal', 1), ('capsule1', 'metal', 1), ('capsule2', 'metal', 1), ('pouchL', 'leather', .5), ('pouchB', 'leather', .5, 'backpouch'),
        ('trousers', 'suit', .16), ('shaft*', 'boot', .4), ('foot*', 'boot', .5), ('heel*', 'glove', 1), ('tread*', 'glove', 1), ('lstrap*0', 'leather', .5), ('lstrap*1', 'leather', .5), ('bracer*', 'glove', .5),
        ('bandL', 'armor', .5, 'bands'), ('bandR', 'armor', .5, 'bands'), ('tab*', 'armor2', .35, 'tabard'), ('tail*', 'armor2', 1, 'tabard'),
        ('skirtmid', 'armor', 1, 'mid'), ('skirtlong', 'armor', 1, 'long'), ('skirtshort', 'armor', 1, 'short'),
        ('robe', 'cloth', .13, 'outer'), ('robeskirt', 'cloth', 1, 'outer'), ('lying', 'cloth', .6, 'lying'), ('cowl', 'cloth', .4, 'cowl'), ('hood', 'cloth', .5, 'hood'),
        ('shortcape', 'cloth', 1, 'mantle'), ('shortcapehemfilm', 'trim', 1, 'mantle'), ('stand', 'armor2', 1, 'collar'),
        ('pec*', 'armor2', .4, 'plates'), ('ribs', 'armor2', .4, 'ribs'), ('ribsin', 'black', .3, 'ribs'), ('blade*', 'armor2', .4, 'plates'), ('spine', 'armor2', .4, 'plates'), ('bell*', 'armor2', .5, 'bells'), ('lame*', 'armor2', .5, 'bells'), ('lame*1', 'armor2', .5, 'bells'), ('guard*', 'armor2', .5, 'plates'),
        # what holds the plates on, and (for the few who wear them in close-up) their borders and the Order's crest (jedi_detail.py)
        ('harness*', 'leather', .8, 'plates'), ('girth*', 'leather', .8, 'plates'), ('harnessbuckle*', 'trim', .3, 'plates'),
        ('plate0film', 'armor2', .55, 'edges'), ('plate3film', 'armor2', .35, 'edges'), ('plate2film', 'trim', .7, 'edges'), ('plate1', 'armor2', .3, 'edges'),
    ], 0),
}
def ov(y, wd, d, cz=0.0, n=26, e=2.3):
    """a rounded-square ring round the upright"""
    out = []
    for i in range(n): a = i / n * math.tau; c, s = math.cos(a), math.sin(a); out.append(Vector((math.copysign(abs(c) ** (2 / e), c) * wd, y, cz + math.copysign(abs(s) ** (2 / e), s) * d)))
    return out
def bands(rings, w):
    """rings joined into a sleeve of cloth, its outside out"""
    n = len(rings[0]); V = [p for r in rings for p in r]; F = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(rings) - 1) for i in range(n)]
    c = sum(rings[0] + rings[1], Vector()) / (2 * n); a, b, d = (V[i] for i in F[0][:3])
    if (b - a).cross(d - a).dot((a + d) / 2 - c) < 0: F = [f[::-1] for f in F]
    return [dict(tag='', v=V, f=F, w=[w(p) for p in V], s=[1.0] * len(V))]
def hang(top, length, a0, a1, wd, d, flare, cz=.014, folds=0, deep=.03, C=30, R=7, front=.85, back=.55, thick=.010, out=0.0, taper=0.0, point=0.0):
    """cloth hung from the belt, from a0 to a1 degrees round (0 the front, 90 his right): it flares as it falls, folds, and each
    side goes with its own thigh, more in front than behind. The game has no cloth to spare for a crowd, so this is skinned"""
    V, W, S = [], [], []
    for layer in (0, 1):
        for j in range(R + 1):
            v = j / R
            for i in range(C + 1):
                u = i / C; mid = (a0 + a1) / 2; a = math.radians(mid + (a0 + (a1 - a0) * u - mid) * (1 - taper * v)); sx, cx = math.sin(a), math.cos(a); e = 2 / 2.3
                f = math.cos(math.radians(a0 + (a1 - a0) * u) * folds) if folds else 0; g = 1 + flare * v + deep / wd * f * v
                k = out - layer * thick
                V.append(Vector((math.copysign(abs(sx) ** e, sx) * (wd * g + k), top - length * v - point * v * (1 - abs(2 * u - 1)), cz + math.copysign(abs(cx) ** e, cx) * (d * g + k))))
                r = smooth(-.45, .45, sx); m = smooth(0, .55, v) * lerp(back, front, (cx + 1) / 2)
                W.append(top4({'hips': 1 - m, 'legR.hip': m * r, 'legL.hip': m * (1 - r)})); S.append(1.0 + .22 * f * min(1, v * 1.4) if not layer else .55)
    n = (R + 1) * (C + 1); F = []; q = lambda l, j, i: l * n + j * (C + 1) + i
    for j in range(R):
        for i in range(C):
            F += [(q(0, j, i), q(0, j + 1, i), q(0, j + 1, i + 1), q(0, j, i + 1)), (q(1, j, i), q(1, j, i + 1), q(1, j + 1, i + 1), q(1, j + 1, i))]
    for i in range(C): F.append((q(0, R, i), q(1, R, i), q(1, R, i + 1), q(0, R, i + 1)))
    for j in range(R): F += [(q(0, j, 0), q(1, j, 0), q(1, j + 1, 0), q(0, j + 1, 0)), (q(0, j, C), q(0, j + 1, C), q(1, j + 1, C), q(1, j, C))]
    return dict(tag='', v=V, f=F, w=W, s=S)

def uniform():
    """cloth over the body: a fitted tunic to the hips with a flared skirt, breeches full at the thigh, high boots"""
    N = [Vector() for _ in SP]
    for f in BF:
        n = (SP[f[1]] - SP[f[0]]).cross(SP[f[2]] - SP[f[0]])
        for i in f: N[i] += n
    N = [n.normalized() if n.length > 1e-12 else Vector((0, 1, 0)) for n in N]
    def cloth(ok, off):
        f = [t for t in BF if all(ok(i) for i in t)]; used = sorted({i for t in f for i in t}); at = {i: k for k, i in enumerate(used)}
        return [dict(tag='', v=[SP[i] + N[i] * off(SP[i]) for i in used], f=[tuple(at[i] for i in t) for t in f], w=[BW[i] for i in used], s=[1.0] * len(used))]
    arm = lambda r: r[:5] == 'upper' or r[:4] == 'fore'
    got = {'tunic': cloth(lambda i: arm(BR[i]) or (BR[i] in ('torso', 'chest', 'hips') and 1.12 < BP[i].y < 1.97), lambda p: .013 + .007 * bump(p.y, 1.62, .16)),
           'breeches': cloth(lambda i: BR[i][:5] == 'thigh' or BR[i] == 'hips' or (BR[i][:4] == 'shin' and BP[i].y > .46), lambda p: .014 + .040 * bump(p.y, .82, .13) * smooth(.06, .15, abs(p.x))),
           'topboot': cloth(lambda i: BR[i][:4] == 'shin' or (BR[i][:4] == 'foot' and BP[i].y > .07) or (BR[i][:5] == 'thigh' and BP[i].y < .62), lambda p: .017),
           'skirt': [hang(1.24, .27, -180, 180, .176, .142, .24, folds=0, front=.5, back=.4, C=32, R=4)],
           'collar': bands([ov(1.925, .104, .094, .000), ov(1.95, .096, .092, .002), ov(2.012, .086, .088, .006), ov(2.012, .078, .080, .006), ov(1.96, .078, .080, .004)], lambda p: {'chest': 1})}
    got['bootcuff'] = []
    for sd, x in SIDES:
        q = bands([[Vector((v.x + x * .105, v.y, v.z)) for v in ov(y, r, r * 1.06, -.004, 18, 2.0)] for y, r in ((.555, .076), (.590, .092), (.655, .096), (.660, .080), (.60, .072))], lambda p, k=f'leg{sd}.knee': {k: 1})[0]
        got['bootcuff'] = [q] if not got['bootcuff'] else [dict(tag='', v=got['bootcuff'][0]['v'] + q['v'], f=got['bootcuff'][0]['f'] + [tuple(i + len(got['bootcuff'][0]['v']) for i in f) for f in q['f']], w=got['bootcuff'][0]['w'] + q['w'], s=got['bootcuff'][0]['s'] + q['s'])]
    bvh = BVHTree.FromPolygons(got['tunic'][0]['v'], got['tunic'][0]['f']); V = []
    for j in range(13):                  # the closure, off-centre, down the tunic's front
        y = 1.285 + .62 * j / 12
        for x in (.042, .056):
            hit = bvh.ray_cast(Vector((x, y, .5)), Vector((0, 0, -1)))[0]; V.append((hit or Vector((x, y, .12))) + Vector((0, 0, .003)))
    got['closurefilm'] = [dict(tag='', v=V, f=[(j * 2, j * 2 + 1, j * 2 + 3, j * 2 + 2) for j in range(12)], w=[{'chest': 1} if p.y > 1.5 else {'torso': 1} for p in V], s=[1.0] * len(V))]
    j = load('hero-jedi.glb'); got['belt'] = j['belt'][:1]; got['buckle'] = j['buckle'][:1]
    return got
def robes():
    """what the Jedi's own clothes leave to the game's cloth, cut as skinned skirts; and the skin at his open collar"""
    j = load('hero-jedi.glb'); got = {}
    q = j['body'][0]; keep = [f for f in q['f'] if all(q['v'][i].y > 1.68 and q['v'][i].y < 1.99 and q['v'][i].z > -.10 and abs(q['v'][i].x) < .12 for i in f)]; used = sorted({i for f in keep for i in f}); at = {i: k for k, i in enumerate(used)}
    def up(p):      # (the neck goes where the NPC's sits, just inside the head's own: undone here from what the chest's fit will do to it)
        h = Vector((p.x * .97, p.y - JOINT['head'].y + NPC['head'].y + .045, (p.z - .02) * .97 + .008)); k = smooth(1.885, 1.955, p.y); y = lerp(1.74 + (p.y - 1.87) * 1.3, h.y, k) if p.y > 1.87 else None
        return p if y is None else Vector((lerp(p.x, h.x / WIDE, k), 1.87 + (y - 1.74) / 1.3, lerp(p.z, h.z / DEEP, k)))
    got['throat'] = [dict(tag='', v=[up(q['v'][i]) for i in used], f=[tuple(at[i] for i in f) for f in keep], w=[{'chest': 1}] * len(used), s=[q['s'][i] for i in used])]
    got['skirtmid'] = [hang(1.24, .56, 6, 354, .176, .146, .42, folds=9, deep=.016, C=36, R=5)]
    got['skirtlong'] = [hang(1.24, .84, 7, 353, .176, .146, .62, folds=9, deep=.024, C=36, R=6)]
    got['skirtshort'] = [hang(1.24, .36, 8, 352, .178, .148, .34, folds=7, deep=.012, C=28, R=4)]
    got['robeskirt'] = [hang(1.27, 1.01, 44, 316, .274, .266, .40, folds=8, deep=.030, C=36, R=7, front=.6, back=.35)]      # (its top just inside the robe body's hem: jedi_robe.py HEMY)
    for s, x in SIDES: got['tail' + s] = [hang(1.25, .60, x * 9, x * 37, .176, .146, .42, C=6, out=.028, taper=.2, point=.02), hang(1.25, .74, x * 171, x * 143, .176, .146, .42, C=6, out=.028, taper=.2, point=.02)]
    for s in 'LR':
        a, b = got['tail' + s]
        if s == 'R': b['f'] = [f[::-1] for f in b['f']]
        else: a['f'] = [f[::-1] for f in a['f']]
        k = len(a['v']); got['tail' + s] = [dict(tag='', v=a['v'] + b['v'], f=a['f'] + [tuple(i + k for i in f) for f in b['f']], w=a['w'] + b['w'], s=a['s'] + b['s'])]
    share = lambda p: top4({'chest': 1 - .55 * smooth(.16, .32, abs(p.x)), 'arm%s.sh' % ('R' if p.x > 0 else 'L'): .55 * smooth(.16, .32, abs(p.x))})
    got['shortcape'] = bands([ov(1.965, .100, .098, -.004, 34), ov(1.93, .165, .125, -.004, 34), ov(1.87, .275, .160, 0, 34), ov(1.78, .345, .195, .004, 34), ov(1.66, .372, .222, .006, 34), ov(1.55, .380, .234, .006, 34), ov(1.548, .368, .222, .006, 34), ov(1.68, .356, .206, .006, 34)], share)
    got['shortcapehemfilm'] = bands([ov(1.585, .381, .235, .006, 34), ov(1.553, .384, .238, .006, 34)], share)
    got['stand'] = bands([ov(1.925, .106, .096, .000), ov(1.95, .098, .094, .002), ov(2.020, .092, .090, .004), ov(2.020, .084, .082, .004), ov(1.96, .080, .080, .004)], lambda p: {'chest': 1})
    got['hood'] = [{**j['hood'][0], 'v': [p + Vector((0, .055, 0)) for p in j['hood'][0]['v']]}]
    got['cowl'] = [{**j['cowl'][0], 'v': [p + Vector((0, .055 * smooth(1.80, 1.89, p.y) * smooth(.23, .15, abs(p.x)), 0)) for p in j['cowl'][0]['v']]}]      # (its neck up with the hood, its hem where it lay)
    return got
def harness():
    """the straps a brute's breastplate hangs from: over each shoulder and crossed on his back, laid on the body itself"""
    F = [f for f in BF if all(BR[i] in ('hips', 'torso', 'chest') or BR[i][:5] == 'upper' for i in f)]; bvh = BVHTree.FromPolygons(BP, F); V, Q, n = [], [], 26
    def skin(p, d):
        hit = bvh.ray_cast(p + d * .6, -d)[0]; return hit if hit is not None else p
    for x in (-1, 1):
        for i in range(n + 1):
            t = i / n; y = 1.80 if t < .3 else lerp(1.80, 1.27, (t - .3) / .7); a = lerp(.35, math.pi, min(1, t / .3)); at = x * (.135 if t < .3 else lerp(.135, -.155, (t - .3) / .7))
            d = Vector((0, max(0, math.sin(a)), math.cos(a))).normalized() if t < .3 else Vector((0, 0, -1)); o = Vector((at, y, 0)); k = len(V)
            for e, up in ((-1, .002), (-1, .011), (1, .011), (1, .002)): V.append(skin(o + Vector((e * .026 * (1 if t < .3 else .9), 0, 0)), d) + d * up)
            if i:
                for j in range(3): Q.append((k - 4 + j, k - 3 + j, k + 1 + j, k + j))
    m = len(V); out = []
    for f in Q:
        N_ = (V[f[1]] - V[f[0]]).cross(V[f[2]] - V[f[0]]); mid = sum((V[i] for i in f), Vector()) / 4
        out.append(f if N_.dot(mid - Vector((mid.x, 1.6, 0))) >= 0 else f[::-1])
    return [dict(tag='', v=V, f=out, w=[{'chest': 1} if p.y > 1.5 else {'torso': 1} for p in V], s=[1.0] * m)]
SLOT_OK = {'tunic': ('tunic', 'boots', 'sleeves', 'outer', 'armour', 'hood'), 'commando': ('commando',), 'phase2': ('phase2',), 'tvisor': ('tvisor', 'pauldrons', 'cuirass', 'armored', 'standard')}

def load(file):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(MODEL, file)); got = {}
    for o in set(bpy.data.objects) - before:
        if o.type != 'MESH' or '__' not in o.name: continue
        n = o.name.split('__'); g = [v.name for v in o.vertex_groups]; c = o.data.color_attributes[0].data if o.data.color_attributes else None
        shade = [1.0] * len(o.data.vertices)
        if c:
            if len(c) == len(shade): shade = [x.color[0] * 2 for x in c]
            else:
                for l, x in zip(o.data.loops, c): shade[l.vertex_index] = x.color[0] * 2
        nr = o.data.attributes.get('_NRM')
        got.setdefault(n[2], []).append(dict(n=[Vector(x.vector) for x in nr.data] if nr else None, tag=n[3] if len(n) > 3 else '', v=[TH(o.matrix_world @ v.co) for v in o.data.vertices], f=[tuple(p.vertices) for p in o.data.polygons],
            w=[{g[x.group]: x.weight for x in v.groups if x.weight > 1e-4} for v in o.data.vertices], s=shade))
    for o in set(bpy.data.objects) - before: bpy.data.objects.remove(o)
    return got

def thin(q, keep, guard=None):
    """fewer triangles, the weights and the paint carried along. guard(p): 0..1, how much a point is to be left alone"""
    me = bpy.data.meshes.new('t'); me.from_pydata([B(p) for p in q['v']], [], q['f']); ob = bpy.data.objects.new('t', me); scene.collection.objects.link(ob)
    bm = bmesh.new(); bm.from_mesh(me)
    lay = bm.verts.layers.float_color.new('shade')
    bm.verts.ensure_lookup_table()
    for v, s in zip(bm.verts, q['s']): v[lay] = (s / 2, 0, 0, 1)
    bm.to_mesh(me); bm.free(); G = {}
    for i, w in enumerate(q['w']):
        for n, x in w.items():
            if n not in G: G[n] = ob.vertex_groups.new(name=n)
            G[n].add([i], x, 'REPLACE')
    # (welded first: the file keeps a vertex for every seam of the paint, and a seam would tear as it thins)
    m = ob.modifiers.new('w', 'WELD'); m.merge_threshold = 1e-4
    if keep < 1:
        d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = keep; d.use_collapse_triangulate = True
        if guard:
            g = ob.vertex_groups.new(name='!give'); d.vertex_group = '!give'; d.vertex_group_factor = 1.5
            for i, p in enumerate(q['v']): g.add([i], 1 - guard(p), 'REPLACE')
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); em = ev.to_mesh(); names = [g.name for g in ob.vertex_groups]
    c = em.color_attributes['shade'].data
    r = dict(tag=q['tag'], v=[TH(v.co) for v in em.vertices], f=[tuple(p.vertices) for p in em.polygons], s=[x.color[0] * 2 for x in c],
             w=[top4({names[x.group]: x.weight for x in v.groups if x.weight > 1e-4 and names[x.group] != '!give'} or {'chest': 1}) for v in em.vertices])
    ev.to_mesh_clear(); bpy.data.objects.remove(ob); return r

def seen(q, plates):
    """the bodysuit's faces that show past the armour (and a margin round them, for when he bends)"""
    bvh = BVHTree.FromPolygons(*plates); P = q['v']; N = [Vector() for _ in P]
    for f in q['f']:
        n = (P[f[1]] - P[f[0]]).cross(P[f[2]] - P[f[0]])
        for i in f: N[i] += n
    show = {i for i, p in enumerate(P) if bvh.ray_cast(p - N[i].normalized() * 0.004, N[i].normalized(), 0.05)[0] is None}
    for _ in range(3): show |= {i for f in q['f'] if any(j in show for j in f) for i in f}
    f = [t for t in q['f'] if all(i in show for i in t)]; used = sorted({i for t in f for i in t}); at = {i: k for k, i in enumerate(used)}
    return dict(tag='', v=[P[i] for i in used], f=[tuple(at[i] for i in t) for t in f], w=[q['w'][i] for i in used], s=[q['s'][i] for i in used])

THIN = 0.7   # every keep share below 1, off the helmet, times this: the whole set's budget in one number
DONE = []
for name, (file, look, wanted, suit) in SETS.items():
    src = load(file); src.update(buckets() if name == 'imp' else uniform() if name == 'officer' else robes() if name == 'robe' else {'trousers': load('hero-jedi.glb')['trousers'], 'harness': harness()} if name == 'heavy' else {}); made = []; ok = SLOT_OK[look]; TRIM[0] = LEGS.get(name, 1.0)
    if name == 'robe':      # (a Jedi's tabard lies where the rib plates would: their borders and bolts are left off)
        rib = BVHTree.FromPolygons(src['ribs'][0]['v'], src['ribs'][0]['f']); q = src['plate3film'][0]
        q['f'] = [f for f in q['f'] if (rib.find_nearest(sum((q['v'][i] for i in f), Vector()) / len(f))[3] or 0) > .012]
    def pick(n):
        n, _, want = n.partition('@'); c = src.get(n.split(':')[-1])
        if not c: raise SystemExit(f'{file} has no piece {n}')
        if want: return next(q for q in c if want in q['tag'])
        return next((q for q in c if any(v in q['tag'] for v in ok)), c[0])
    for n, key, keep, *part in wanted:
        for s in ('L', 'R') if '*' in n else ('',):
            made.append((n.replace('*', s).split('@')[0].split(':')[-1], key, (part or ['base'])[0], thin(pick(n.replace('*', s)), keep * (THIN if keep < 1 and not part and name not in ('officer', 'robe') else 1))))
    solid = [q for m, k, p, q in made if 'film' not in m and k not in ('suit', 'skin') and p in ('base', 'helmet')]
    V, F = [], []
    for q in solid: k = len(V); V += q['v']; F += [tuple(i + k for i in f) for f in q['f']]
    if suit:      # the shared body under a set that has no suit of its own: no head, hands or feet
        keepv = [r[:4] not in ('hand', 'foot') and r != 'head' for r in BR]
        b = dict(tag='', v=[p.copy() for p in BP], f=[f for f in BF if all(keepv[i] for i in f)], w=BW, s=[1.0] * len(BP))
        if name == 'heavy':      # (a sleeveless shirt, and his own arms out of it)
            bare = [r[:5] == 'upper' or r[:4] == 'fore' for r in BR]
            for m, k, want, share in (('arms', 'skin', True, .5), ('suit', 'suit', False, .22)):
                f = [t for t in b['f'] if all(bare[i] for i in t) == want and (want or min(b['v'][i].y for i in t) > 1.21)]; used = sorted({i for t in f for i in t}); at = {i: c for c, i in enumerate(used)}
                part = dict(tag='', v=[b['v'][i] for i in used], f=[tuple(at[i] for i in t) for t in f], w=[b['w'][i] for i in used], s=[1.0] * len(used))
                made.append((m, k, 'base', thin(seen(part, (V, F)), share)))
        else: made.append(('suit', 'suit', 'base', thin(seen(b, (V, F)), suit * 2)))
    made = [(m, k, p, thin(seen(q, (V, F)), 1)) if m == 'body' else (m, k, p, q) for m, k, p, q in made]
    def over(part):      # what a mark of this part lies on: its own plates, or the body's
        V, F = [], []; own = [q for m, k, p, q in made if p == part and 'film' not in m and k != 'suit'] if part != 'base' else []
        for q in own or solid: k = len(V); V += q['v']; F += [tuple(i + k for i in f) for f in q['f']]
        return BVHTree.FromPolygons(V, F)
    bvhs = {}
    for m, key, part, q in made:
        on = next((p for p in ('storm', 'scout', 'riot', 'purge') if part.startswith(p)), part) if name == 'imp' else part if part == 'base' else 'base'
        bvh = bvhs.get(on) or bvhs.setdefault(on, over(on))
        if 'film' in m or m == 'glass':   # (paint: back onto the thinned plate, a little proud of it)
            for i, p in enumerate(q['v']):
                hit, nn, _, d = bvh.find_nearest(p)
                if hit is not None and d < 0.02:
                    o = p - hit; nn = nn if nn.dot(o) >= 0 or d < 0.004 else -nn
                    lift = max((p - hit).dot(nn), 0.0035 if key != 'visor' else 0.003); q['v'][i] = p + nn * (lift - (p - hit).dot(nn))
        fitted = [regiant(p, w, None if m == 'belt' else m in ('suit', 'arms', 'trousers')) if name == 'heavy' else refit(p, w) for p, w in zip(q['v'], q['w'])]
        if m == 'throat':   # (the closed neck of those who don't go open at the throat: a touch wider, over the head's own neck)
            high = [(Vector((p.x * (1 + .14 * smooth(1.74, 1.82, p.y)), p.y, -.012 + (p.z + .012) * (1 + .14 * smooth(1.74, 1.82, p.y)))), w) for p, w in fitted]
            DONE.append((f'{name}__suit__gorget__gorget', [p for p, _ in high], q['f'], [w for _, w in high], q['s']))
        if m == 'throat':   # (a bare head sits down between the shoulders, enemies/mesh.js SIT: the neck under it stops at the collar, and leaves the head's own neck standing out of it)
            for i, (p, w) in enumerate(fitted):
                t = smooth(1.79, 1.96, p.y); c = Vector((0, p.y, -.012)); p = c + (p - c) * (1 - .24 * t); p.y = p.y if p.y < 1.79 else 1.79 + (p.y - 1.79) * .4; fitted[i] = (p, {'chest': 1} if t > 0 else w)
        if name == 'officer' and m == 'collar':   # (room for the neck in it, and its foot down inside the tunic's neck)
            low = min(p.y for p, _ in fitted)
            fitted = [(Vector((p.x * (1.12 + .2 * (p.y < low + .012)), p.y - .05 * (p.y < low + .012), p.z * (1.14 + .2 * (p.y < low + .012)) + .004)), w) for p, w in fitted]
        if m == 'suit': q['f'] = [f for f in q['f'] if max(fitted[i][0].y for i in f) < 1.95 + (LIFT if name == 'heavy' else 0)]   # (the neck ends in the collar: its jaw line would stand out of a bare face)
        DONE.append((f'{name}__{key}__{m}__{part}', [p for p, _ in fitted], q['f'], [w for _, w in fitted], q['s']))
    n = {}
    for (nm, v, f, w, s) in DONE:
        if nm.startswith(name + '__'): k = nm.split('__')[3]; n[k] = n.get(k, 0) + sum(len(x) - 2 for x in f)
    print('SET', name, n)

# ---------- the heads ----------
# The Jedi's face (jedi_head.py) and hair (jedi_hair.py), as 'man' and as 'woman': the same head with a finer jaw, chin,
# nose and brow and fuller lips. Parts: face, eye (its white), iris, brow, and one per hairstyle, beard and mark. A chin on
# 'jaw' and lids on 'lids' (drawn shut; enemies/upper.js faceLife squashes them open).
LIFT = Vector((0, 0.045, -0.012))      # the hero's head joint sits higher in the neck than the NPC's
EYE, EYE_R = Vector((0.0405, 2.1275, 0.1115)), 0.0205
onto = lambda p: NPC['head'] + (p - JOINT['head']) + LIFT
NPC['jaw'] = onto(Vector((0, 2.09, 0.03))); NPC['lids'] = onto(Vector((0, EYE.y + EYE_R * 0.95, EYE.z)))
ease = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(max(0.0, min(1.0, (x - a) / (b - a))))
def near(p, c, r): return max(0.0, 1 - math.sqrt(sum(((q - w) / s) ** 2 for q, w, s in zip((abs(p.x), p.y, p.z), c, r))))
def womanly(p):
    q = p.copy(); low = 1 - ease(2.02, 2.11, p.y); neck = 1 - ease(1.93, 1.98, p.y)
    q.x *= 1 - 0.18 * low - 0.04 * neck; q.z -= 0.006 * near(p, (0, 1.985, 0.138), (0.05, 0.03, 0.05)); q.y += 0.007 * near(p, (0, 1.97, 0.12), (0.06, 0.045, 0.07))
    n = min(1, 1.6 * near(p, (0, 2.088, 0.155), (0.03, 0.045, 0.045))); q.x *= 1 - 0.22 * n; q.z -= 0.005 * n
    q.z -= 0.006 * min(1, 1.5 * near(p, (0.03, 2.153, 0.143), (0.06, 0.017, 0.035)))      # the brow ridge, flatter
    q.z += 0.003 * min(1, 1.6 * near(p, (0, 2.034, 0.15), (0.03, 0.017, 0.03)))
    return q
def guard(p):
    return min(1, 1.7 * max(near(p, (0.0405, 2.1275, 0.13), (0.034, 0.02, 0.04)), 0.8 * near(p, (0, 2.034, 0.15), (0.042, 0.024, 0.05)), 0.5 * near(p, (0, 2.08, 0.155), (0.034, 0.045, 0.05)), 0.45 * near(p, (0.1, 2.11, 0.01), (0.03, 0.05, 0.05)),
        0.3 * ease(0.0, 0.06, p.z) * ease(1.95, 1.975, p.y), 0.12 * ease(2.12, 2.2, p.y)))      # (the front of the face, where the edge of the shade runs)
def cut(q, want):
    f = [t for t in q['f'] if want(sum((q['v'][i] for i in t), Vector()) / len(t))]; used = sorted({i for t in f for i in t}); at = {i: k for k, i in enumerate(used)}
    return dict(tag=q['tag'], v=[q['v'][i] for i in used], f=[tuple(at[i] for i in t) for t in f], w=[q['w'][i] for i in used], s=[q['s'][i] for i in used])
def cap(x, r, tilt, rings, n=12):
    """a cap of the eyeball round the way he looks: rings [(angle, shade)] out from the middle"""
    c = Vector((EYE.x * x, EYE.y, EYE.z)); ax = Vector((0.03 * x, tilt, 1)).normalized(); u = ax.orthogonal().normalized(); v = ax.cross(u)
    V, F, S = [c + ax * r], [], [rings[0][1]]
    for k, (a, t) in enumerate(rings):
        V += [c + (ax * math.cos(a) + (u * math.cos(i / n * math.tau) + v * math.sin(i / n * math.tau)) * math.sin(a)) * r for i in range(n)]; S += [t] * n
        for i in range(n):
            a0, a1 = 1 + k * n + i, 1 + k * n + (i + 1) % n
            F += [(0, a0, a1)] if not k else [(a0 - n, a0, a1), (a0 - n, a1, a1 - n)]
    return dict(tag='', v=V, f=F, w=[{'head': 1}] * len(V), s=S)
def lid(x):
    c = Vector((EYE.x * x, EYE.y, EYE.z)); r = EYE_R + 0.0014; V, F, S = [], [], []; R, C = 4, 8
    for j in range(R + 1):
        el = lerp(1.15, -0.32, j / R)
        for i in range(C + 1): a = lerp(-1.1, 1.1, i / C); V.append(c + Vector((math.sin(a) * math.cos(el), math.sin(el), math.cos(a) * math.cos(el))) * r); S.append(0.2 if j == R else 0.94)
    for j in range(R):
        for i in range(C): a = j * (C + 1) + i; F += [(a, a + C + 1, a + C + 2), (a, a + C + 2, a + 1)]
    return dict(tag='', v=V, f=F, w=[{'lids': 1}] * len(V), s=S)
#        hero piece, colour key, share kept, part
HAIR = [('crop', 'hair', .16, 'crop'), ('capfilm', 'hair', .3, 'buzz'), ('swept', 'hair', .19, 'swept'), ('long', 'hair', .17, 'long'), ('waves', 'hair', .17, 'waves'), ('drawn', 'hair', .2, 'drawn'),
        ('coils', 'hair', .24, 'coils'), ('locs', 'hair', .15, 'locs'), ('full', 'beard', .42, 'full'), ('shadefilm', 'stubble', .5, 'full'), ('goatee', 'beard', .2, 'goatee'), ('lip', 'beard', .25, 'moustache'), ('stubblefilm', 'stubble', .55, 'stubble'),
        ('scarfilm', 'scar', .3, 'scar'), ('zabrakfilm', 'tattoo', .3, 'zabrak'), ('mirialanfilm', 'tattoo', .4, 'mirialan'), ('horns', 'horn', .5, 'horns')]
src = load('hero-jedi.glb')
skull = cut(src['body'][0], lambda p: p.y > 1.875 and abs(p.x) < 0.125 and (p.y > 1.97 or abs(p.x) < 0.07))
skull = thin(skull, 3200 / len(skull['f']), guard)
# (the triangles left are cut along the lips' outline, as the hero's is painted (jedi_head.py face_paint), or the lips end in their ragged edge)
def inlip(p):
    x = abs(p.x); return min(p.y - (2.016 + 0.0165 * ease(0.008, 0.033, x) ** 1.4), 2.049 - 0.0125 * ease(0.007, 0.033, x) - p.y, 0.032 - x) if p.z > 0.108 else -1
def outline(q):
    V, F, W, S, new = q['v'], [], q['w'], q['s'], {}; D = [inlip(p) for p in V]; D = [0 if abs(d) < 0.0003 else d for d in D]
    def at(i, j):
        k = (min(i, j), max(i, j))
        if k not in new:
            t = D[k[0]] / (D[k[0]] - D[k[1]]); a, b = k; new[k] = len(V); V.append(V[a].lerp(V[b], t)); S.append(lerp(S[a], S[b], t)); D.append(0)
            W.append(top4({n: lerp(W[a].get(n, 0), W[b].get(n, 0), t) for n in {*W[a], *W[b]}}))
        return new[k]
    for f in q['f']:
        d = [D[i] for i in f]
        if len(f) != 3 or min(d) >= 0 or max(d) <= 0 or min(d) < -0.5: F.append(f); continue
        ring = []
        for i, j in zip(f, (*f[1:], f[0])):
            ring.append(i)
            if D[i] * D[j] < 0: ring.append(at(i, j))
        for want in (1, -1):
            r = [i for i in ring if D[i] * want >= 0]; F += [(r[0], r[n], r[n + 1]) for n in range(1, len(r) - 1)]
    q['f'] = F; return q
skull = outline(skull)
# (the dark of the mouth hangs from the backs of the lips, as the hero's does: jedi_head.py)
maw = src['maw'][0]
headBvh = BVHTree.FromPolygons(skull['v'], skull['f'])
# (the thinned face is lit as the hero's own is: its normals are read off his calm ones, or every triangle left would show)
calmN, calmBvh, CALM = src['body'][0]['n'], BVHTree.FromPolygons(src['body'][0]['v'], src['body'][0]['f']), {}
def calm(p, shape):
    hit, _, f, _ = calmBvh.find_nearest(p); t = src['body'][0]['f'][f]; P = [src['body'][0]['v'][i] for i in t[:3]]
    n = barycentric_transform(hit, *P, *(calmN[i] for i in t[:3])).normalized(); a = n.orthogonal().normalized(); b = n.cross(a); e = 0.004
    m = (shape(p + a * e) - shape(p - a * e)).cross(shape(p + b * e) - shape(p - b * e))      # (turned as the shape turns the skin)
    return tuple((m if m.dot(n) > 0 else -m).normalized())
# (no ink in the folds of the lids: at this size it reads as marks under the eyes)
quiet = lambda p: near(p, (0.043, 2.118, 0.115), (0.046, 0.036, 0.06)) > 0
QUIET = {}
made = [('body', 'skin', 'face', cut(skull, lambda p: inlip(p) <= 0)), ('lips', 'lip', 'face', cut(skull, lambda p: inlip(p) > 0)),
        ('maw', 'black', 'face', dict(maw, s=[.12] * len(maw['v'])))]
for s, x in SIDES:
    made += [('eye' + s, 'eyew', 'eye', cap(x, EYE_R - 0.0004, -0.02, [(0.45, 1.0), (1.2, 0.72)])),
             ('iris' + s, 'iris', 'iris', cap(x, EYE_R + 0.0004, -0.02, [(0.2, 0.12), (0.22, 1.7), (0.4, 1.5), (0.46, 0.4)])),
             ('lid' + s, 'skin', 'face', lid(x)), ('brow' + s, 'hair', 'brow', thin(src['brow' + s][0], .3))]
made += [(n, key, part, thin(src[n][0], keep)) for n, key, keep, part in HAIR]
for m, key, part, q in made:
    if 'film' in m:
        for i, p in enumerate(q['v']):
            hit, nn, _, d = headBvh.find_nearest(p)
            if hit is not None and d < 0.02:
                nn = nn if nn.dot(p - hit) >= 0 or d < 0.006 else -nn; up = 0.005 if part == 'buzz' else 0.0019 if key == 'stubble' else 0.0014; q['v'][i] = p + nn * (max((p - hit).dot(nn), up) - (p - hit).dot(nn))
    elif key == 'hair' and m[:4] != 'brow':      # (the thinned scalp must not show through the thinned hair)
        for i, p in enumerate(q['v']):
            hit, nn, _, d = headBvh.find_nearest(p)
            if hit is not None and d < 0.03 and p.y > 2.12 and (p - hit).dot(nn) < 0.0075: q['v'][i] = p + nn * (0.0075 - (p - hit).dot(nn))
    elif m == 'full':      # (and the thinned cheek must not show through the beard: its rim just under the skin, the rest clear of it)
        seen = {}
        for t in q['f']:
            for i, a in enumerate(t): e = frozenset((a, t[(i + 1) % len(t)])); seen[e] = seen.get(e, 0) + 1
        rim = {i for e, n in seen.items() if n == 1 for i in e}
        for i, p in enumerate(q['v']):
            hit, nn, _, d = headBvh.find_nearest(p)
            if hit is None or d > 0.02: continue
            nn = nn if nn.dot(p - hit) >= 0 or d < 0.006 else -nn; up = (p - hit).dot(nn); q['v'][i] = p + nn * ((-0.0012 if i in rim else max(up, 0.0024)) - up)
for name, shape in (('man', lambda p: p), ('woman', womanly)):
    for m, key, part, q in made:
        if name == 'woman' and key in ('beard', 'stubble'): continue
        v = [shape(p) for p in q['v']]
        if m[:4] == 'brow' and name == 'woman': mid = sum(v, Vector()) / len(v); v = [Vector((p.x, mid.y + 0.003 + (p.y - mid.y) * 0.72, p.z + 0.001)) for p in v]
        # (the corners of the mouth stay shut as the jaw drops, so it opens round, not as a letterbox)
        hold = lambda p: 1 - ease(.006, .030, abs(p.x)) * ease(1.998, 2.026, p.y) * ease(.085, .11, p.z)
        W = [(lambda j: top4({'jaw': j, 'head': 1 - j}) if j > 0.01 else ({'lids': 1} if 'lids' in w else {'head': 1}))(w.get('jaw', 0) * hold(p)) for w, p in zip(q['w'], q['v'])]
        if m in ('body', 'lips'): CALM[f'{name}__{key}__{m}__{part}'] = [calm(p, shape) for p in q['v']]
        if m == 'body': QUIET[f'{name}__{key}__{m}__{part}'] = [quiet(p) for p in q['v']]
        DONE.append((f'{name}__{key}__{m}__{part}', [onto(p) for p in v], q['f'], W, q['s']))
    n = {}
    for (nm, v, f, w, s) in DONE:
        if nm.startswith(name + '__'): k = nm.split('__')[3]; n[k] = n.get(k, 0) + sum(len(x) - 2 for x in f)
    print('SET', name, n)

# ---------- a free hand ----------
# The hero's own hand, its fingers half closed (the folds and hinges are src/player/model/body.js bodyHands and jedi.js
# LOOSE / CLOSED.fist, here baked): the set 'hand', parts L and R, for an arm that holds nothing (mesh.js dress)
def hand(s, x, k=.42):
    LOOSE = ([[0, .16, .22], [.08, .32, .2], [.16, .42, .26], [.22, .48, .3], [.26, .46, .3]], [0, -.06, 0, .13, .26], (.1, .25, .4))
    FIST = ([[0, .73, 1.12], [1.3, 1.6, .8], [1.38, 1.6, .85], [1.42, 1.62, .85], [1.42, 1.6, .8]], [0, -.05, 0, .09, .16], (-.82, -.77, .58))
    at = lambda f, j: JOINT[f'arm{s}.f{f}.{j}']; wr = JOINT[f'arm{s}.wr']
    n = (at(5, 1) - at(2, 1)).normalized().cross((at(3, 1) - wr).normalized()).normalized()
    if n.x * -x < 0: n = -n
    M = {}
    for f in range(1, 6):
        P = Matrix.Identity(4)
        for j in (1, 2, 3):
            p = at(f, j); d = (at(f, j + 1) - p if j < 3 else p - at(f, 2)).normalized()
            to = ((at(3, 1) - p).normalized() + n).normalized() if f == 1 and j == 1 else n
            R = Matrix.Rotation(lerp(LOOSE[0][f - 1][j - 1], FIST[0][f - 1][j - 1], k), 4, d.cross(to).normalized())
            if j == 1:
                if f > 1: R = Matrix.Rotation(lerp(LOOSE[1][f - 1], FIST[1][f - 1], k) * x, 4, n) @ R
                else: t = Vector((lerp(LOOSE[2][0], FIST[2][0], k), lerp(LOOSE[2][1], FIST[2][1], k) * x, lerp(LOOSE[2][2], FIST[2][2], k) * x)); R = Matrix.Rotation(t.length, 4, t.normalized()) @ R
            P = P @ Matrix.Translation(p) @ R @ Matrix.Translation(-p); M[f'arm{s}.f{f}.{j}'] = P
    q = src['body'][0]; mine = [sum(a for b, a in w.items() if b == f'arm{s}.wr' or b[:6] == f'arm{s}.f') > .3 for w in q['w']]
    q = dict(q, v=[sum((a * (M[b] @ p if b in M else p) for b, a in w.items()), Vector()) / sum(w.values()) for p, w in zip(q['v'], q['w'])])
    f = [t for t in q['f'] if all(mine[i] for i in t)]; used = sorted({i for t in f for i in t}); idx = {i: c for c, i in enumerate(used)}
    q = thin(dict(tag='', v=[q['v'][i] for i in used], f=[tuple(idx[i] for i in t) for t in f], w=[{f'arm{s}.wr': 1}] * len(used), s=[q['s'][i] for i in used]), HAND / max(1, len(f)))
    DONE.append((f'hand__glove__hand{s}__{s}', [FIT[f'hand{s}'](p) for p in q['v']], q['f'], [{f'hand{s}': 1}] * len(q['v']), q['s']))
    print('SET hand', s, len(f), '->', len(q['f']))
HAND = 420
for s, x in SIDES: hand(s, x)
OWN = droids(NPC) + bosses(NPC); DONE += OWN   # modelled for the NPCs from nothing (droid.py, boss.py)
for k in ('b1', 'magna', 'boss'): print('SET', k, sum(len(f) - 2 for nm, v, F, w, sh in OWN if nm.startswith(k + '__') for f in F))

# ---------- out ----------
arm = bpy.data.armatures.new('npc'); ao = bpy.data.objects.new('npc', arm); scene.collection.objects.link(ao)
bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
for n, p in [*NPC.items(), *(('G_' + n, p) for n, p in GIANT.items())]: b = arm.edit_bones.new(n); b.head = B(p); b.tail = B(p + Vector((0, 0.05, 0)))
bpy.ops.object.mode_set(mode='OBJECT'); objs = []
for nm, v, f, w, s in DONE:
    me = bpy.data.meshes.new(nm); me.from_pydata([B(p) for p in v], [], f)
    c = me.color_attributes.new('shade', 'FLOAT_COLOR', 'POINT')
    for x, k, no in zip(c.data, s, QUIET.get(nm) or [False] * len(s)): x.color = (clamp(k / 2), 0 if no else 0.5, 0.5, 1)
    if nm in CALM:
        for x, n in zip(me.attributes.new('_NRM', 'FLOAT_VECTOR', 'POINT').data, CALM[nm]): x.vector = n
    me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0
    ob = bpy.data.objects.new(nm, me); scene.collection.objects.link(ob); G = {}
    for i, ww in enumerate(w):
        for n, x in ww.items():
            if n not in G: G[n] = ob.vertex_groups.new(name=n)
            G[n].add([i], x, 'REPLACE')
    ob.parent = ao; ob.modifiers.new('rig', 'ARMATURE').object = ao; objs.append(ob)
for o in scene.objects: o.select_set(o in objs or o is ao)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_normals=False, export_texcoords=False, export_vertex_color='ACTIVE',
                          export_materials='NONE', export_skins=True, export_animations=False, export_yup=True, export_attributes=True)
pack(OUT)
print('NPC', len(objs), 'pieces', sum(len(x[2]) for x in DONE), 'faces ->', os.path.getsize(OUT) // 1024, 'KB')
