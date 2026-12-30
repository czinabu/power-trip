"""Bodies one above the other, from the studio's own pictures, the same window for everyone:
python -I pairs.py <out.jpg> <title> <note> <view=Label,view=Label,...> <Name=folder/name of its pictures> <Name=...> [--cell 480]
With - for the views it is one row of single pictures instead: <Label=picture.png> <Label=...>. Whole views are cut to the man, close-ups shown as they are."""
import argparse, glob
from PIL import Image, ImageDraw, ImageFont
a = argparse.ArgumentParser(); a.add_argument('out'); a.add_argument('title'); a.add_argument('note'); a.add_argument('views'); a.add_argument('who', nargs='+'); a.add_argument('--cell', type=int, default=480); a = a.parse_args()
font = lambda s, b=True: ImageFont.truetype((glob.glob(f"/usr/share/fonts/truetype/*/DejaVuSans{'-Bold' if b else ''}.ttf") + glob.glob(f"/usr/share/fonts/truetype/*/LiberationSans-{'Bold' if b else 'Regular'}.ttf"))[0], s)
BG, INK, DIM, BAR = (229, 229, 230), (30, 32, 36), (95, 98, 104), 46; W = [w.split('=', 1) for w in a.who]
def cell(path):
    im = Image.open(path).convert('RGB')
    if im.height > im.width * 1.2: k = min(im.width // 2, round(im.height * .27)); im = im.crop((im.width // 2 - k, round(im.height * .035), im.width // 2 + k, round(im.height * .99)))
    return im.resize((a.cell, round(im.height * a.cell / im.width)), Image.LANCZOS)
if a.views == '-': top, rows = [n for n, _ in W], [('', [cell(p) for _, p in W])]; BAR = 0
else: V = [v.split('=') for v in a.views.split(',')]; top, rows = [l for _, l in V], [(n, [cell(f'{p}-{v}.png') for v, _ in V]) for n, p in W]
H = rows[0][1][0].height; s = Image.new('RGB', (a.cell * len(top), 134 + (H + BAR) * len(rows)), BG); d = ImageDraw.Draw(s); d.text((24, 18), a.title, INK, font(34)); d.text((24, 64), a.note, DIM, font(20, False))
for i, l in enumerate(top): d.text((a.cell * (i + .5), 112), l, INK, font(22), anchor='mm')
for j, (n, r) in enumerate(rows):
    y = 134 + (H + BAR) * j; [s.paste(im, (a.cell * i, y + BAR)) for i, im in enumerate(r)]
    if BAR: d.rectangle((0, y, s.width, y + BAR), fill=(214, 214, 216)); d.text((24, y + BAR / 2), n, INK, font(23), anchor='lm')
s.save(a.out, quality=91); print(a.out, s.size)
