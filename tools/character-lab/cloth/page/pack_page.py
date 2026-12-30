"""WHAT THE LIVE PAGE NEEDS: him and what stays still on him, how his joints move, and the clothes with the program that moves them. No cloth is worked out beforehand.
pack_page.py <cut.npz> <body-light.npz> <dressed.npz.pkl> <him.json> <takes> <folder with live.json, live.bin and live.wasm> <out folder>"""
import sys; cut, body, dressed, src, takes, kit, out = sys.argv[1:8]; sys.argv = sys.argv[:1]; import os; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from live import *; import tempfile
w = made(cut, body, dressed); B = np.stack([w.r.at(n) for n in w.r.names]); zero = np.tile([1., 0, 0, 0], (len(B), 1)); x = np.concatenate([p['P'] for p in w.pieces]); shown = w.shown(np.array([x]), [(zero, B, B)]); clips = {v[4]: {n: q for n, q in shown.items()} for v in MOVES.values()}; tmp = os.path.join(tempfile.mkdtemp(), 'him.json'); him(w, src, clips, tmp)
d = json.load(open(tmp)); k = d['unit']; names = [j['n'] for j in d['joints']]; at = np.array([names.index(n) for n in w.r.names]); n0 = d['pieces'][0]; print('fields of a piece', [q for q in n0])
for q in w.on:          # the sash and the edge of the shirt underneath go with his joints
    P, T = q['P'], tris(q['Q']); W = four(np.asarray(q['W'])); o = np.argsort(-W, 1)[:, :4]; s = np.take_along_axis(W, o, 1); c = np.repeat(valleys(P[None], q['Q'], **(dict(near=1, far=3, a=(.0001, .0011, .34), b=(.0003, .0020, .16)) if q['name'] == 'sash' else {}))[0][:, None], 3, 1)
    c = c * np.stack([np.ones(len(P)), np.minimum(c[:, 0], 1) ** .35, np.minimum(c[:, 0], 1) ** .9], 1); mat = q.get('mat', 'tabard'); d['pieces'].append(dict(name=f"jedi__{mat}__{q['name']}__torso", mat=mat, ink=True, P=f4(Yv(P) / k), T=u4(T), i=u4(at[o]), w=f4(s / s.sum(1, keepdims=True)), color=f4(c)))
def back(c, over=20):
    """How many frames before its end a move stands as it does at its end (and goes on the same way), so that it can go round without a stumble: the longest way back that is nearly the best."""
    q = np.stack([np.asarray(raw(v)).reshape(-1, 4) for v in c['q'].values()], 1); r = np.asarray(raw(c['root'])).reshape(-1, 3); e = c['n'] - 1 - over; f = np.arange(over); cost = np.array([(1 - (q[e + f] * q[s + f]).sum(-1) ** 2).sum(-1).mean() + 40 * ((r[e + f] - r[s + f]) ** 2).sum(-1).mean() for s in range(0, e - 30)]); s = int(np.argmax(cost < 1.25 * cost.min())); return e - s
moves = {}
for key, name in (('stand', 'idle'), ('run', 'run'), ('fight', 'cuts')):
    c = d['clips'][MOVES[name][4]]; lap = back(c) if key == 'run' else 0; print(key, 'goes round after', lap, 'frames'); g = np.asarray(raw(d['today'][MOVES[name][4]]['g'])).reshape(-1, 3); moves[key] = dict(n=c['n'], armed=c['armed'], root=c['root'], q=c['q'], g=f4(g - g[0]), lap=lap)
b64 = lambda f: base64.b64encode(open(os.path.join(kit, f), 'rb').read()).decode(); os.makedirs(out, exist_ok=True)
json.dump(dict(unit=k, joints=d['joints'], pieces=d['pieces'], solids=d['solids'], skirt=d['skirt'], cloth=[], moves=moves), open(f'{out}/man.json', 'w')); L = json.load(open(f'{kit}/live.json')); json.dump(dict(kit=L, bin=b64('live.bin'), code=b64('live.wasm')), open(f'{out}/clothes.json', 'w')); print({f: os.path.getsize(f'{out}/{f}') // 1024 for f in ('man.json', 'clothes.json')}, 'KB')
