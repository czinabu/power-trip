"""HER LIGHT BODY BESIDE THE FULL ONE, laid out like the man's three sheets: whole, close up, and how the picture carries the fine shape.
light_sheets.py <pictures of the full body> <pictures of the light one> <light-normal.png> <out folder> <triangles of the full skin> <of the light one>
Both folders hold what make.sh takes of her (w-front.png, w-at0_1.1730_...png); the light one also wire-<chest>.png and plain-<chest>.png (studio.py --wire, and without --normal)."""
import os, sys
from PIL import Image, ImageDraw, ImageFont
full, light, png, out, n_full, n_light = sys.argv[1:7]; BG, BAR, INK, DIM = (229, 229, 230), (214, 214, 217), (30, 32, 36), (95, 98, 104); S = 1.75 / 1.85
code = lambda turn, z, tall, side=0: f'at{turn}_{z * S:.4f}_{tall * S:.4f}_{side * S:.4f}'; font = lambda s, bold=True: ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/DejaVuSans{'-Bold' if bold else ''}.ttf", s)
shot = lambda d, n: Image.open(f'{d}/{n}.png').convert('RGB'); K = f'{os.path.getsize(png) / 1e6:.1f} MB'; count = lambda n: f'{int(n):,}'
def rows(title, sub, cols, bars, w, h, name, cut=None):
    """Two rows of the same pictures, the full body above and the light one below."""
    s = Image.new('RGB', (w * len(cols), 134 + 2 * (h + 47)), BG); d = ImageDraw.Draw(s); d.text((24, 18), title, INK, font(34)); d.text((24, 66), sub, DIM, font(20, False))
    for i, (n, l) in enumerate(cols):
        d.text((w * i + w / 2, 112), l, INK, font(22), anchor='mm')
        for j, f in enumerate((full, light)): im = shot(f, 'w-' + n); im = im.crop(cut) if cut else im; s.paste(im.resize((w, h), Image.LANCZOS), (w * i, 134 + 47 + j * (h + 47)))
    for j, b in enumerate(bars): y = 134 + j * (h + 47); d.rectangle((0, y, s.width, y + 46), BAR); d.text((24, y + 23), b, INK, font(23), anchor='lm')
    s.save(f'{out}/{name}.jpg', quality=91); print(name, s.size)
a = shot(full, 'w-front'); W, H = a.size; top, side = round(H * .062), round((W - H * .93 * 400 / 707) / 2)
rows('The light body beside round 1', 'Above: the body in the pictures you have. Below: the light version for the game. Same camera, same light, same stance.', [('front', 'Front'), ('front34', 'Front 3/4'), ('left', 'Side'), ('back34', 'Rear 3/4'), ('back', 'Back')],
     (f'Round 1, {count(n_full)} triangles', f'Light body, {count(n_light)} triangles and one picture'), 400, 707, '1-side-by-side', (side, top, W - side, top + round((W - 2 * side) * 707 / 400)))
rows('Close up', 'Above: round 1. Below: the light version for the game.', [(code(0, 1.60, .62), 'Head'), (code(0, 1.24, .74), 'Chest and stomach'), (code(180, 1.32, .74), 'Upper back'), (code(0, .72, .60), 'Thighs'), (code(90, .86, .32), 'Hand')], ('Round 1', 'Light body'), 480, 480, '2-close-up')
c = code(0, 1.24, .74); s = Image.new('RGB', (2080, 654), BG); d = ImageDraw.Draw(s); d.text((24, 18), 'How the light body keeps her fine shape', INK, font(34)); d.text((24, 66), "The shape carries the build. The fine lines come from one flat picture, copied from round 1's real surface and not made stronger.", DIM, font(20, False))
for i, (l, im) in enumerate(((f'{count(n_light)} triangles', shot(light, 'wire-' + c)), ('Shape alone', shot(light, 'plain-' + c)), ('With the picture on her', shot(light, 'w-' + c)), (f'The picture, {K}', Image.open(png).convert('RGB')))): s.paste(im.resize((520, 520), Image.LANCZOS), (520 * i, 134)); d.text((520 * i + 260, 112), l, INK, font(22), anchor='mm')
s.save(f'{out}/3-how-it-works.jpg', quality=91); print('3-how-it-works', s.size)
