"""HER SHEETS, laid out like the man's: her beside the pictures, from all sides, beside him, outlines laid over each other, close-ups. They show the two pictures, so they never go into the repository.
WOMAN_WORK=<folder> sheets.py views <set | g34 | gfront | gback | cside>        which close-ups the studio has to take (--views)
WOMAN_WORK=<folder> sheets.py <out folder> [0 1 2 3 5a 5b 5c 5d 5e 6]          makes the sheets, all or some; pictures/ and him/ as make.sh fills them"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pictures import GREY, WINDOW
from work import NAME, at
# the windows of his own close-ups (studio.py), 1.75/1.85 as large; her arms hang nearer to her
SET = dict(head_front=(0, 1.60, .62, 0), head_side=(90, 1.60, .62, 0), head_back=(180, 1.60, .62, 0), chest=(0, 1.24, .74, 0), backup=(180, 1.32, .74, 0), backlow=(180, 1.06, .56, 0), arm_front=(0, 1.10, .92, .227), arm_side=(90, 1.10, .92, 0), arm_back=(180, 1.10, .92, -.227), hand_side=(90, .86, .32, 0), hand_front=(0, .86, .32, .248),
           pelvis=(0, .86, .62, 0), pelvis_side=(90, .86, .62, 0), pelvis_back=(180, .86, .62, 0), thighs=(0, .72, .60, 0), thighs_back=(180, .72, .60, 0), lowleg=(0, .32, .68, 0), lowleg_side=(90, .32, .68, 0), lowleg_back=(180, .32, .68, 0))
def code(turn, z, tall, side): return f'at{turn}_{z:.4f}_{tall:.4f}_{side:.4f}'
SET = {n: code(t, *(v * 1.75 / 1.85 for v in q)) for n, (t, *q) in SET.items()}
# close-ups beside the pictures: sheet, row, view, middle of the window in the view's own pixels, how tall in metres
ROWS = [('5a', 'Front', 'gfront', 315, 172, .56), ('5a', 'Three quarter', 'g34', 280, 172, .56), ('5a', 'Back', 'gback', 296, 172, .56), ('5b', 'Front', 'gfront', 312, 368, .62), ('5b', 'Three quarter', 'g34', 272, 368, .62), ('5b', 'Back', 'gback', 288, 368, .62),
        ('5c', 'Arm, front', 'gfront', 118, 395, .70), ('5c', 'Arm, three quarter', 'g34', 418, 395, .70), ('5c', 'Arm, back', 'gback', 492, 395, .70), ('5c', 'Hand, front', 'gfront', 68, 540, .25), ('5c', 'Hand, three quarter', 'g34', 88, 536, .25), ('5c', 'Hand, back', 'gback', 534, 534, .25),
        ('5d', 'Front', 'gfront', 318, 612, .62), ('5d', 'Three quarter', 'g34', 266, 612, .62), ('5d', 'Back', 'gback', 286, 612, .62), ('5d', 'Side', 'cside', 137, 568, .62), ('5e', 'Front', 'gfront', 320, 930, .66), ('5e', 'Three quarter', 'g34', 254, 930, .66), ('5e', 'Back', 'gback', 282, 930, .66), ('5e', 'Side', 'cside', 150, 880, .66)]
def close(v, u, w, tall): half, ppm, high = WINDOW[v]; return code(0, .945 + (high / 2 - w) / ppm, tall, (u - half) / ppm)
if sys.argv[1] == 'views': print(','.join(SET.values() if sys.argv[2] == 'set' else [close(*r[2:]) for r in ROWS if r[2] == sys.argv[2]])); sys.exit()

OUT, only = sys.argv[1], sys.argv[2:]; BG, INK, DIM, BLUE, ORANGE, BOTH = (229, 229, 230), (30, 32, 36), (95, 98, 104), (52, 112, 196), (226, 120, 52), (120, 122, 128); ROUND = NAME.replace('her-', '').replace('-', ' ')
font = lambda s, bold=True: ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/DejaVuSans{'-Bold' if bold else ''}.ttf", s)
want = lambda n: not only or n in only
shot = lambda n: Image.open(at(f'pictures/{n}.png')).convert('RGB')
def him(n): return Image.open(at(f'him/{n}.jpg')).convert('RGB')
def titled(w, h, title, sub): s = Image.new('RGB', (w, h), BG); d = ImageDraw.Draw(s); d.text((24, 18), title, INK, font(34)); d.text((24, 66), sub, DIM, font(18, False)); return s, d
def save(s, n): s.save(f'{OUT}/{n}.jpg', quality=90); print(n, s.size)
def picture(v):
    """The picture a view belongs to, and where the view begins in it."""
    return np.asarray(Image.open(at('coloured.png' if v == 'cside' else 'sculpt.png')).convert('RGB')).astype(float), 1400 if v == 'cside' else GREY[v][0], 1720 if v == 'cside' else GREY[v][1]
def cut(v, box, size, grey=False):
    """A part of a picture as it is (box in the view's own pixels), without what belongs to the next figure."""
    P, x0, x1 = picture(v); x, y, X, Y = box; e = 60 if v == 'cside' else 0; A = P[:, x0 - e:x1 + (100 if e else 0)]
    A = np.pad(A, ((400, 400), (400, 400), (0, 0)), mode='edge') if e else np.stack([np.pad(A[..., c], 400, constant_values=np.median(A[:40, :40, c])) for c in range(3)], -1); A = np.stack([A @ [.3, .59, .11]] * 3, -1) if grey else A
    return Image.fromarray(A.clip(0, 255).astype('uint8')).resize(size, Image.LANCZOS, box=(x + e + 400, y + 400, X + e + 400, Y + 400))

if want('0'):                                        # the quick look
    H, TOP, lines = 1236, 196, np.load(at('outlines.npz')); q = np.load(at('settled.npz')); cols = [('g34', 'Three quarter', 0, 560, q['x'][2]), ('gfront', 'Front', 0, 600, q['x'][7]), ('gback', 'Back', 0, 620, q['x'][12]), ('cside', 'Side', -20, 330, q['gx'][12])]; wide = [round((b - a) * 640 / k) for *_, a, b, k in cols]          # she is as tall in every column
    s, d = titled(sum(wide), TOP + H * 2 + 84, f'Your pictures and her body, {ROUND}', 'Above: your grey sculpt, and your coloured picture for the side. Below: her, in grey clay, through the same cameras, standing the same way.'); x = 0
    for (v, l, a, b, _), w in zip(cols, wide):
        half, ppm, tall = WINDOW[v]; f = w / (b - a); low = np.flatnonzero(lines[v].any(1)).max() + 1 + 36 / f; box = (a, low - H / f, b, low); s.paste(cut(v, box, (w, H)), (x, TOP)); r = shot(f'as-{v}-front'); up = r.height / 2 / ppm; c = Image.new('RGB', (round((b - a) * up), round(H / f * up)), r.getpixel((4, 4)))
        c.paste(r, (-round((box[0] - half) * up + r.width / 2), -round(r.height / 2 + (box[1] - tall / 2) * up))); s.paste(c.resize((w, H), Image.LANCZOS), (x, TOP + H + 84)); d.text((x + w / 2, TOP - 24), l, INK, font(24), anchor='mm'); x += w
    d.text((24, TOP + H + 30), 'Her body', INK, font(26)); d.text((24, TOP - 78), 'Your pictures', INK, font(26)); save(s, '0-your-pictures-and-her')
if want('1'):                                        # from all sides
    w, h, k = 560, 1330, 1330 / 1340 * .985; s, d = titled(w * 3, 150 + (h + 50) * 2, 'Her from all sides', '1.75 m tall, in the same light and the same easy stance as the man had.')
    for i, (n, l) in enumerate((('front', 'Front'), ('front34', 'Three quarter'), ('left', 'Her left side'), ('back', 'Back'), ('back34', 'Three quarter, back'), ('right', 'Her right side'))):
        im = shot('w-' + n); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); a, b = (im.width - w) // 2, round(118 * k) - 30; s.paste(im.crop((a, b, a + w, b + h)), (w * (i % 3), 150 + (h + 50) * (i // 3))); d.text((w * (i % 3) + w / 2, 132 + (h + 50) * (i // 3)), l, INK, font(22), anchor='mm')
    save(s, '1-all-sides')
if want('2'):                                        # beside him
    k, h = .93, 1360
    def figure(im):
        """One figure cut out as wide as it is, its feet on the sheet's floor line."""
        im = im.resize((round(840 * k), round(1490 * k)), Image.LANCZOS); a = np.asarray(im).astype(int); x = np.flatnonzero((np.abs(a - np.median(a[:30, :30].reshape(-1, 3), 0)).max(2) > 14).any(0)); assert x[0] > 2 and x[-1] < im.width - 3; return im.crop((x[0] - 16, im.height - h - 8, x[-1] + 17, im.height - 8))
    cells = [(l, figure(him(n)), figure(shot('w-' + n))) for n, l in (('front', 'Front'), ('front34', 'Three quarter'), ('left', 'Side'), ('back', 'Back'))]; s, d = titled(sum(a.width + b.width + 76 for _, a, b in cells), 160 + h, 'Her beside the man you approved', 'On one floor line, at the same scale and in the same light. He is 1.85 m, she is 1.75 m.'); x = 35
    for l, a, b in cells: s.paste(a, (x, 150)); s.paste(b, (x + a.width + 6, 150)); d.text((x + (a.width + 6 + b.width) / 2, 132), l, INK, font(22), anchor='mm'); x += a.width + b.width + 76
    save(s, '2-beside-the-man')
if want('3'):                                        # outlines
    Z = np.load(at('overlap.npz')); h = 1190; s, d = titled(2200, 250 + h, 'Her outline laid over the pictures', 'Grey: both. Blue: only the picture. Orange: only her. She was shaped to these outlines; for this check only the cameras and her stance were solved once more.'); x = 0
    for v, l in (('gfront', 'Front'), ('g34', 'Three quarter'), ('gback', 'Back'), ('cside', 'Side')):
        r, o = Z[v + '_r'], Z[v + '_o']; w, f, use, note = (600, 1, np.ones(r.shape, bool), 'of the outline agrees') if v != 'cside' else (400, 625 / 580, np.zeros(r.shape, bool), 'shoulder to ankle, without the hand'); a = np.full(r.shape + (3,), 229, 'uint8'); a[r & o] = BOTH; a[r & ~o] = BLUE; a[o & ~r] = ORANGE
        if v == 'cside': use[300:960] = True; use[380:560, 188:] = False
        im = Image.fromarray(a).resize((round(r.shape[1] * f), round(r.shape[0] * f)), Image.LANCZOS); c = Image.new('RGB', (w, h), BG); c.paste(im, (round(w / 2 - im.width / 2), h - 46 - round(np.flatnonzero(o.any(1))[-1] * f))); s.paste(c, (x, 240))
        d.text((x + w / 2, 136), l, INK, font(24), anchor='mm'); d.text((x + w / 2, 176), f'{100 * (r & o & use).sum() / ((r | o) & use).sum():.0f}%', INK, font(34), anchor='mm'); d.text((x + w / 2, 212), note, DIM, font(16, False), anchor='mm'); x += w
    d.text((x - 200, 226 + h), 'the coloured picture has hair, and its neck is lost in shadow', DIM, font(12, False), anchor='mm'); save(s, '3-outlines-over-your-pictures')
for S, t, n in (('5a', 'Head, neck and shoulders', 'head-neck-shoulders'), ('5b', 'Chest, stomach and back', 'chest-stomach-back'), ('5c', 'Arms and hands', 'arms-hands'), ('5d', 'Hips and upper legs', 'hips-upper-legs'), ('5e', 'Knees, calves and ankles', 'knees-calves-ankles')):
    if not want(S): continue
    R = [r for r in ROWS if r[0] == S]; c = 700; cols = 2 if len(R) >= 4 else 1; s, d = titled(cols * (2 * c + 10) + (cols - 1) * 50, 150 + -(-len(R) // cols) * (c + 46), t, 'Left: your picture, in grey to compare form with form (it is small, so its close-ups are blurred). Right: her, through the same camera.' if cols == 2 else 'Left: your picture, in grey (small there, so blurred here). Right: her, through the same camera.')
    for i, (_, l, v, u, y, tall) in enumerate(R): e = tall * WINDOW[v][1] / 2; X, Y = (i % cols) * (2 * c + 60), 150 + (i // cols) * (c + 46); s.paste(cut(v, (u - e, y - e, u + e, y + e), (c, c), True), (X, Y)); s.paste(shot(f'as-{v}-{close(v, u, y, tall)}').resize((c, c), Image.LANCZOS), (X + c + 10, Y)); d.text((X + 16, Y - 34), l, INK, font(22))
    save(s, S + '-' + n)
if want('6'):                                        # close-ups beside him
    N = [('head_front', 'Head'), ('chest', 'Front'), ('backup', 'Back'), ('pelvis', 'Hips'), ('thighs', 'Thighs'), ('lowleg', 'Lower legs'), ('hand_side', 'Hand')]; c = 420; s, d = titled(c * len(N) + 70, 150 + 2 * (c + 10), 'Close-ups beside the man', 'Above: the man you approved. Below: her. The same windows, light and camera; she is shown 1.85/1.75 larger, so that both fill the frame alike.')
    for i, (n, l) in enumerate(N):
        for j, im in enumerate((him(n), shot('w-' + SET[n]))): e = min(im.size); s.paste(im.crop(((im.width - e) // 2, (im.height - e) // 2, (im.width + e) // 2, (im.height + e) // 2)).resize((c, c), Image.LANCZOS), (70 + c * i, 150 + j * (c + 10)))
        d.text((70 + c * i + c / 2, 130), l, INK, font(22), anchor='mm')
    d.text((14, 150 + c / 2), 'Him', INK, font(22)); d.text((14, 160 + c * 1.5), 'Her', INK, font(22)); save(s, '6-close-ups-beside-the-man')
