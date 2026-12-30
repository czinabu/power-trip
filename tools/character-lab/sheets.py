"""Labelled comparison sheets: python -I sheets.py <reference picture> <folder of masks> <renders> <out> name=Label ...
Everyone stands on the same line at the same height. Sheets with the reference in them are for the project's own files, never for this repository."""
import sys, os, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import measure
pic, masks, R, out = sys.argv[1:5]; WHO = [a.split('=', 1) for a in sys.argv[5:]]
font = lambda s, b=True: ImageFont.truetype(next(iter(glob.glob(f"/usr/share/fonts/truetype/*/DejaVuSans{'-Bold' if b else ''}.ttf") + glob.glob(f"/usr/share/fonts/truetype/*/LiberationSans-{'Bold' if b else 'Regular'}.ttf"))), s)
BG, INK, DIM = (229, 229, 230), (30, 32, 36), (95, 98, 104)
FIG = dict(right=(130, 400, 1036, 'side_r'), front=(530, 920, 1030, 'front'), back=(990, 1385, 1030, 'back'), left=(1550, 1790, 1036, 'side_l'))
picture = Image.open(pic).convert('RGB'); CELL, TALL, STAND = 470, 900, 800         # a cell, and how tall a man stands in it
def reference(v):
    a, b, floor, m = FIG[v]; s = measure.Shape(measure.load(f'{masks}/{m}.png'), floor=floor); k = STAND / s.H
    im = np.asarray(picture)[:, a:b].copy(); soft = Image.fromarray((s.m * 255).astype('uint8')); c = Image.new('RGB', (b - a, picture.height), BG); c.paste(Image.fromarray(im), (0, 0), soft)
    c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS); cell = Image.new('RGB', (CELL, TALL), BG)
    x = np.flatnonzero(s.m.any(0)); cx = s.mid if v in ('front', 'back') else (x[0] + x[-1]) / 2; cell.paste(c, (round(CELL / 2 - cx * k), round(TALL - 45 - floor * k))); return cell
def body(n, v):         # the studio frames 2 m, floor .055 m above its lower edge; a man is 1.85
    im = Image.open(f'{R}/{n}-{v}.png').convert('RGB'); k = STAND / (1.85 / 2.0 * im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    cell = Image.new('RGB', (CELL, TALL), im.getpixel((3, 3))); f = im.height * (1 - .055 / 2.0)
    if v not in ('front', 'back'):
        a = np.asarray(im).astype(int); on = np.flatnonzero((abs(a - a[3, 3]).sum(2) > 60).any(0)); cx = (on[0] + on[-1]) / 2
    else: cx = im.width / 2
    cell.paste(im, (round(CELL / 2 - cx), round(TALL - 45 - f))); return cell
def grid(name, cols, rows, get, title, note, w=CELL, h=TALL, side=150):
    s = Image.new('RGB', (side + w * len(cols), 130 + h * len(rows)), BG); d = ImageDraw.Draw(s); d.text((24, 18), title, INK, font(34)); d.text((24, 64), note, DIM, font(19, False))
    for i, (c, l) in enumerate(cols): d.text((side + w * i + w / 2, 112), l, INK, font(24), anchor='mm')
    for j, (r, l) in enumerate(rows):
        for i, (c, _) in enumerate(cols):
            im = get(c, r)
            if im: s.paste(im, (side + w * i, 130 + h * j))
        d.multiline_text((20, 130 + h * j + h / 2 - 20), l, INK, font(21))
    s.save(f'{out}/{name}.jpg', quality=90); print(name, s.size)
ref = [('ref', 'Your reference')]
grid('1-side-by-side', ref + WHO, [('front', 'Front'), ('back', 'Back'), ('left', 'Left\nprofile'), ('right', 'Right\nprofile')], lambda c, v: reference(v) if c == 'ref' else body(c, v), 'Side by side', 'Same height, same floor line. Bodies are plain grey clay seen without perspective; the reference has a little perspective.')
grid('2-three-quarter', WHO, [('front34', 'Front\n3/4'), ('back34', 'Rear\n3/4')], body, 'Three-quarter views', 'The reference has no three-quarter picture.')
# shapes only
RED, BLUE, BOTH = (226, 120, 52), (52, 112, 196), (120, 122, 128)
def shape(m, floor, top, mid, v, how):
    k = STAND / (floor - top); im = Image.fromarray((m * 255).astype('uint8')).resize((round(m.shape[1] * k), round(m.shape[0] * k)), Image.LANCZOS)
    c = Image.new('L', (CELL, TALL), 0); c.paste(im, (round(CELL / 2 - mid * k), round(TALL - 45 - floor * k))); return np.asarray(c) > 127
def refshape(v): a, b, floor, m = FIG[v]; s = measure.Shape(measure.load(f'{masks}/{m}.png'), floor=floor); return shape(s.m, floor, s.top, middle(s, v), v, '')
def middle(s, v): return s.mid if v in ('front', 'back') else float(np.mean([[q[0][0], q[-1][1]] for q in (s.at(h) for h in (.50, .52, .54))]))
def ownshape(n, v):
    z = np.load(f'{R}/{n}.npz', allow_pickle=True); s = measure.silhouette(z['P'], z['F'], dict(left='side_l', right='side_r').get(v, v)); return shape(s.m, s.floor, s.top, middle(s, v), v, '')
def slide(o, r, v):      # one outline over another where they agree best, sideways only; from the front by the trunk and head, as the reference has one leg further out
    rows = slice(0, round(TALL - 45 - STAND * .56)) if v == 'front' else slice(None); return max((np.roll(o, d, 1) for d in range(-60, 61)), key=lambda q: (q & r)[rows].sum())
def plain(m): a = np.full((TALL, CELL, 3), BG, 'uint8'); a[m] = (48, 50, 56); return Image.fromarray(a)
def over(n, v): r = refshape(v); o = slide(ownshape(n, v), r, v); a = np.full((TALL, CELL, 3), BG, 'uint8'); a[r & o] = BOTH; a[r & ~o] = BLUE; a[o & ~r] = RED; return Image.fromarray(a)
def share(n, v): r = refshape(v); o = slide(ownshape(n, v), r, v); return (r & o).sum() / (r | o).sum()
V = [('front', 'Front'), ('left', 'Left\nprofile')]
grid('3-silhouettes', ref + WHO, V, lambda c, v: plain(refshape(v) if c == 'ref' else ownshape(c, v)), 'Silhouettes', 'Shape only, without surface detail.')
for v, _ in V: print(v, {n: f'{(q := over(n, v)) and share(n, v):.1%}' for n, _ in WHO})
grid('4-overlays', WHO, V, over, 'Laid over your reference', 'Grey: both. Blue: only the reference. Orange: only this body. The reference has one leg further out.')
CLOSE_UPS = (('a-head-neck-shoulders', 'Head, neck and shoulders', [('head_front', 'Front'), ('head_side', 'Side'), ('head_back', 'Back')]),
             ('b-chest-abdomen-back', 'Chest, abdomen and back', [('chest', 'Chest,\nabdomen'), ('backup', 'Upper\nback'), ('backlow', 'Lower\nback')]),
             ('c-arms-hands', 'Arms and hands', [('arm_front', 'Arm,\nfront'), ('arm_side', 'Arm,\nside'), ('arm_back', 'Arm,\nback'), ('hand_side', 'Hand,\nside'), ('hand_front', 'Hand,\nfront')]),
             ('d-pelvis-upper-legs', 'Pelvis and upper legs', [('pelvis', 'Pelvis'), ('pelvis_side', 'Pelvis,\nside'), ('pelvis_back', 'Seat'), ('thighs', 'Thighs'), ('thighs_back', 'Thighs,\nback')]),
             ('e-knees-calves-ankles', 'Knees, calves and ankles', [('lowleg', 'Front'), ('lowleg_side', 'Side'), ('lowleg_back', 'Back')]))
def refclose(v, size=560):      # the same window on the reference; in grey, so that form is compared with form
    import studio
    t, z, tall, side = studio.CLOSE[v]; w = {0: 'front', 180: 'back', 90: 'left'}[t]; a, b, floor, m = FIG[w]; s = measure.Shape(measure.load(f'{masks}/{m}.png'), floor=floor); p = s.H / 1.85; x = a + middle(s, w) + side * p; y = floor - z * p; r = tall / 2 * p
    g = np.asarray(picture).astype(float).max(2) / 255; own = np.zeros(g.shape, bool); own[:, a:b] = s.m; g = np.where(own, np.clip(g * 1.2, 0, 1) ** .65, BG[0] / 255)
    g = np.pad(g, 400, constant_values=BG[0] / 255); x += 400; y += 400
    return Image.fromarray((g * 255).astype('uint8')).crop((round(x - r), round(y - r), round(x + r), round(y + r))).resize((size, size), Image.LANCZOS).convert('RGB')
for k, title, part in CLOSE_UPS:
    if all(os.path.exists(f'{R}/{n}-{part[0][0]}.png') for n, _ in WHO): grid(f'5{k}', ref + WHO, part, lambda c, v: refclose(v) if c == 'ref' else Image.open(f'{R}/{c}-{v}.png').convert('RGB').resize((560, 560), Image.LANCZOS), title, 'Same window and size for each. The reference is small in the picture, so its close-ups are blurred; shown in grey to compare form with form.', 560, 560)
