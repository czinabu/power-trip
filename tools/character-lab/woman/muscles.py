"""HER SOFT MUSCLE, made ready once for each shape. Two sources, both real: the faint relief her own skin already has, taken apart into three sizes; and the approved map of his muscles, which
lies on her point for point because the two are one net, softened at three widths. How much of each she gets is set area by area in the recipe ("own", "share", "mix").
First what her clothes cover is made plain (plain.py), and the scan's folds at heels and ankles and her slit of a navel are taken off.
WOMAN_WORK=<folder> muscles.py        her.npz, her_joints.json, man_map.npz -> muscle.npz"""
import json, os, sys, time
from multiprocessing import get_context
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import her, plain, same_net
from work import at
SIZES = (.0035, .008, .016, .032)                    # between them lie the three sizes of relief, about 1, 2 and 4 cm across
SOFT = (.006, .012, .045)                            # his map: as fine as she shows it, broader, and so broad that taking it away leaves only the shape of the muscle

if __name__ == '__main__':
    t = time.time(); w = her.Woman(at('her.npz'), at('man_base.npz'), at('man_joints.json'), own=at('her_joints.json')); Z, M, m = w.z, np.load(at('man_map.npz')), np.load(at('man_base.npz')); P, Q, U = Z['P3'], Z['Q3'], Z['U3']
    same = same_net.across(m['F'], m['Q3'], Z['F'], Q, 3, len(m['P3']), len(P)); T = same_net.lent(same, M['T'], P); names = json.loads(str(M['names'])); A = [same_net.lent(same, a, P) for a in M['areas']]; ankle = her.carry(w.Jm, m['V'], Z['UV'])['ankle'][1:]
    P = plain.plain(P, Q, U)[0]; P = plain.navel(P, Q, U); P = plain.heels(P, Q, U, ankle); P = plain.insteps(P, Q, U, ankle); S = her.Skin(P, her.quads(Q)); print('ready', round(time.time() - t, 1), 's')
    def blur(q): return S.blur(*q)
    with get_context('fork').Pool(4) as p: B = p.map(blur, [(P, s) for s in SIZES][::-1] + [(T, s) for s in SOFT], chunksize=1)
    B, his = B[:4][::-1], B[4:]; N = [S.normals(b) for b in B]; R = [((B[i] - B[i + 1]) * N[i + 1]).sum(1) for i in range(3)]
    np.savez(at('muscle.npz'), P1=P, N=N[2], R=np.stack(R), his=np.stack(his), A=np.stack(A), names=json.dumps(names), W=w.weights(3).astype('f4')); print(round(time.time() - t, 1), 's')
