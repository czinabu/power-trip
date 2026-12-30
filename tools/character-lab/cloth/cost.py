"""WHAT IT WOULD COST: plays a move, writes down everything the solver was given at every frame, and has a browser work out the same frames with the same solver.
python cost.py <cut.npz> <body-light.npz> <dressed.npz.pkl> <takes> <move> <out folder> [small steps a frame] ; then: node cost.mjs <out folder>
Only the solver itself: his joints, the guide of the skirt (lap.py), the search for what may touch and the drawing are not in it."""
from wear import *
from garment import _Cloth
if __name__ == '__main__':
    cut, body, dressed, takes, key, out = sys.argv[1:7]; subs = int(sys.argv[7]) if len(sys.argv) > 7 else 8; os.makedirs(out, exist_ok=True); w = made(cut, body, dressed); S0 = Sim; tapes = []
    class Taped(S0):
        def __init__(s, *a, **k): S0.__init__(s, *a, **k); tapes.append(s)
        def frame(s, *a, **k): s.count = getattr(s, 'count', 0) + 1; s.tape = [] if s.count == 151 else s.tape; return S0.frame(s, *a, **k)
    import wear; wear.Sim = Taped; n = 90; X, Js, t = w.fall(takes, key, subs=subs, settle=(30, 70, 50), most=n) if key != 'run' else w.fall(takes, key, subs=subs, settle=(30, 70, 50), plan=list(range(n))); s = tapes[0]; T = s.tape[:n]; X = [q['x'] for q in T] + [s.a['x']]
    kinds = {n_: ('i4' if t_ is C_.POINTER(C_.c_int32) else 'f4') for n_, t_ in _Cloth._fields_ if t_ in (C_.POINTER(C_.c_int32), C_.POINTER(C_.c_float))}; blob = bytearray(); at = []
    def put(a, kind): a = np.ascontiguousarray(a, kind); o = len(blob); blob.extend(a.tobytes()); return [o, int(a.size)]
    still = {k: put(T[0][k], kinds[k]) for k in kinds if k in T[0] and all(q[k].shape == T[0][k].shape and (q[k] == T[0][k]).all() for q in T[::20])}
    frames = [dict({k: put(q[k], kinds[k]) for k in kinds if k in q and k not in still and k not in ('x', 'p', 'v', 'm')}, nc=len(q['c']), ns=len(q['s']), num={k: (q[k].tolist() if hasattr(q[k], 'tolist') else q[k]) for k in ('g', 'wind', 'drag', 'damp', 'mu', 'muc', 'relax', 'vmax', 'hip', 'by', 'turn', 'self')}, after=put(X[i + 1], 'f4')) for i, q in enumerate(T)]
    first = {k: put(T[0][k], 'f4') for k in ('x', 'p', 'v', 'm')}; json.dump(dict(fields=[(n_, 'p' if n_ in kinds else 'i' if t_ is C_.c_int32 else 'f' if t_ is C_.c_float else f'f{t_._length_}') for n_, t_ in _Cloth._fields_], counts=dict(n=int(s.n), ne=len(T[0]['e']), nb=len(T[0]['b']), nq=int(s.body.n), nr=len(REGIONS)), still=still, first=first, frames=frames, subs=subs), open(f'{out}/tape.json', 'w')); open(f'{out}/tape.bin', 'wb').write(blob); print(key, 'points', s.n, 'threads', len(T[0]['e']), 'bends', len(T[0]['b']), 'his skin', s.body.n, 'layers', len(T[0]['c']), 'touching (at most)', max(len(q['s']) for q in T), 'frames', len(T), len(blob) // 1000000, 'MB')
