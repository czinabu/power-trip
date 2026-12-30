"""Measures standing bodies against the reference: python -I compare.py <reference.json> name=<body.npz> ... [--md out.md]"""
import sys, os, json
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import measure
R = json.load(open(sys.argv[1])); md = sys.argv[sys.argv.index('--md') + 1] if '--md' in sys.argv else None
B = [a.split('=') for a in sys.argv[2:] if '=' in a]
ref = {k: (np.nanmean([R['front'][k], R['back'][k]]), abs(R['front'][k] - R['back'][k]) / 2 + .003) for k in R['front']}
ref |= {k: (np.nanmean([R['side_l'][k], R['side_r'][k]]), abs(R['side_l'][k] - R['side_r'][k]) / 2 + .003) for k in R['side_l']}
# read off the picture by eye: the beard hides the chin and the hands are curled
ref |= {'head height': (.133, .005), 'arm length': (.408, .012), 'leg length': (.463, .008), 'torso length': (.360, .010), 'hand length': (.105, .010), 'foot length': (.150, .010)}
got = {}
for n, f in B:
    z = np.load(f, allow_pickle=True); P, F, J = z['P'], z['F'], json.loads(str(z['J'])); H = np.ptp(P[:, 2])
    a = measure.silhouette(P, F, 'front'); m = measure.front(a) | measure.side(measure.silhouette(P, F, 'side_l')); j = {k: np.array(v) for k, v in J.items()}
    l = lambda *s: sum(np.linalg.norm(j[x] - j[y]) for x, y in zip(s, s[1:])) / H
    foot = P[(P[:, 2] < .04 * H) & (P[:, 0] > 0)]; ax = j['toes.L>'] - j['shin.L>']; ax = ax[:2] / np.linalg.norm(ax[:2])
    m |= {'head height': 1 - j['chin'][2] / H, 'arm length': (j['upperarm.L'][2] - min(j['middle3.L>'][2], j['ring3.L>'][2])) / H + .018, 'leg length': j['crotch'][2] / H, 'torso length': (j['pit'][2] - j['crotch'][2]) / H,
          'hand length': (j['hand.L'][2] - min(j['middle3.L>'][2], j['ring3.L>'][2])) / H, 'foot length': np.ptp(foot[:, :2] @ ax) / H}
    got[n] = m
    if not md: print(n, a.lines)
names = [n for n, _ in B]; out = ['| Share of height, % | Reference | ' + ' | '.join(names) + ' |', '|---|---|' + '---|' * len(names)]
for k, (v, e) in ref.items(): out.append(f'| {k} | {v * 100:.1f} ± {e * 100:.1f} | ' + ' | '.join('not measurable' if np.isnan(got[n][k]) else f'{got[n][k] * 100:.1f} ({(got[n][k] - v) * 100:+.1f})' for n in names) + ' |')
print('\n'.join(out))
if md: open(md, 'w').write('\n'.join(out) + '\n')
