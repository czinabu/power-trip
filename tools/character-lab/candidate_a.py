"""CANDIDATE A: MakeHuman's man, shaped only by MakeHuman's own morphs (base mesh and targets: CC0). No carving, no painted shadows,
no joints forced anywhere.
python -I candidate_a.py <folder with base.npz and targets.npz> <out.blend> [sliders.json] [morph=weight ...]
muscle and weight are MakeHuman's own sliders (0..1, .5 the average man), ideal its 'ideal proportions'; anything else is a target's name."""
import bpy, sys, os, json
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pose
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
src, out = args[:2]; H = 1.85
PICK = {'muscle': 1.0, 'weight': .5, 'ideal': 0.}      # chosen by measuring and looking: see README.md
if any(a.endswith('.json') for a in args[2:]): PICK.update(json.load(open([a for a in args[2:] if a.endswith('.json')][0])))
for a in [x for x in args[2:] if '=' in x]: k, v = a.rsplit('=', 1); PICK[k] = float(v)

def man(pick):
    b = np.load(f'{src}/base.npz'); T = np.load(f'{src}/targets.npz'); V = b['coord'].astype(float)
    txt, at = b['fgstr'].tobytes().decode(), list(b['fgidx']) + [None]; names = [txt[at[i]:at[i + 1]] for i in range(len(at) - 1)]
    def t(p, w):
        if w: V[T[f'targets/{p}.index']] += T[f'targets/{p}.vector'].astype(float) / 1000 * w
    for r in ('african', 'asian', 'caucasian'): t(f'macrodetails/{r}-male-young', 1 / 3)
    share = lambda x: dict(min=max(0, 1 - 2 * x), average=1 - abs(2 * x - 1), max=max(0, 2 * x - 1))
    for m, a in share(pick['muscle']).items():
        for w, c in share(pick['weight']).items():
            t(f'macrodetails/universal-male-young-{m}muscle-{w}weight', a * c)
            t(f'macrodetails/proportions/male-young-{m}muscle-{w}weight-idealproportions', a * c * pick['ideal'])
    for k, w in pick.items():
        if k not in ('muscle', 'weight', 'ideal'):
            for x in ([k.replace('/l-', '/l-'), k.replace('/l-', '/r-')] if '/l-' in k else [k]): t(x, w)
    F, G, uv, fuv = b['fvert'].astype(int), b['group'].astype(int), b['texco'].astype(float), b['fuvs'].astype(int)
    V = V[:, [0, 2, 1]] * [1, -1, 1]; body = np.unique(F[G == names.index('body')])
    lo, k = V[body, 2].min(), H / np.ptp(V[body, 2]); V = (V - [0, 0, lo]) * k
    J = {n[6:]: V[np.unique(F[G == i])].mean(0) for i, n in enumerate(names) if n.startswith('joint-')}
    return V, F, G, names, uv, fuv, J

def piece(name, V, F, uv=None, fuv=None):
    used = np.unique(F); mp = -np.ones(len(V), int); mp[used] = range(len(used))
    me = bpy.data.meshes.new(name); me.from_pydata(V[used].tolist(), [], mp[F].tolist()); me.shade_smooth()
    if uv is not None: me.uv_layers.new(name='UVMap').data.foreach_set('uv', uv[fuv].reshape(-1))
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

def joints(V, F, M):
    """Where MakeHuman itself puts the joints, by our names, with three marks for measuring."""
    mid = lambda n: np.array([0, M[n][1], M[n][2]])
    J = dict(hips=mid('pelvis'), spine=mid('spine-3'), chest=mid('spine-2'), neck=mid('neck'), head=mid('head'), crown=np.array([0, M['head'][1], H]),
             clavicle=M['l-clavicle'], shoulder=M['l-shoulder'], elbow=M['l-elbow'], wrist=M['l-hand'], hip=M['l-upper-leg'], knee=M['l-knee'], ankle=M['l-ankle'], ball=M['l-foot-1'], toe=M['l-toe-2-4'])
    for i, g in enumerate(('thumb', 'index', 'middle', 'ring', 'pinky')):
        for k in (1, 2, 3, 4): J[f'{g}{k}'] = M[f'l-finger-{i + 1}-{k}']
    B = V[np.unique(F)]; mitte = B[abs(B[:, 0]) < .004]
    fr = mitte[mitte[:, 1] < M['head'][1]]; chin = fr[(fr[:, 2] > M['neck'][2]) & (fr[:, 2] < M['mouth'][2])]; chin = chin[np.argmin(chin[:, 2] + chin[:, 1] * .8)]
    cr = mitte[(mitte[:, 2] > .6) & (mitte[:, 2] < 1.1)]; J.update(chin=chin, crotch=cr[np.argmin(cr[:, 2])], pit=np.array([0, M['l-clavicle'][1], M['l-clavicle'][2]]))
    return J

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    V, F, G, names, uv, fuv, M = man(PICK); of = lambda n: G == names.index(n)
    body = piece('body', V, F[of('body')], uv, fuv[of('body')]); eyes = [piece(f'eye.{s}', V, F[of(f'helper-{l}-eye')]) for s, l in (('L', 'l'), ('R', 'r'))]
    d = body.modifiers.new('smooth', 'SUBSURF'); d.levels = d.render_levels = 1
    if '--joints' in sys.argv: [print(k, v.round(3)) for k, v in sorted(M.items()) if not k.startswith(('r-', 'tongue'))]
    J = joints(V, F[of('body')], M)
    pose.finish(body, eyes, J, out, H, note='MakeHuman base mesh and targets, CC0. ' + ', '.join(f'{k} {v}' for k, v in PICK.items()) + '. Modelling pose: set the skeleton to Rest Position.')
