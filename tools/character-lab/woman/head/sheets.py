"""HER HEAD, LAID OUT TO SHOW: face and hair from five sides, skin and hair colours, her moods, and her beside the new man. sheets.py <folder of pictures> <out folder>. The pictures come from the lists in shots/ (hair, tones, moods, beside)."""
import sys
from PIL import Image, ImageDraw, ImageFont
P, out = sys.argv[1:3]; BG, BAR, INK, DIM = (229, 229, 230), (214, 214, 217), (30, 32, 36), (95, 98, 104)
font = lambda s, bold=True: ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/DejaVuSans{'-Bold' if bold else ''}.ttf", s); shot = lambda n: Image.open(f'{P}/{n}.jpg').convert('RGB')
def sheet(name, title, sub, rows, w, h, cols=None, each=None):
    """rows: (bar or None, [pictures]); each: words under every picture"""
    n = max(len(r[1]) for r in rows); H = 100 + (34 if cols else 0) + sum((44 if b else 0) + h + (40 if each else 6) for b, _ in rows); s = Image.new('RGB', (n * w + (n - 1) * 6, H), BG); d = ImageDraw.Draw(s); d.text((24, 16), title, INK, font(34)); d.text((24, 62), sub, DIM, font(20, False)); y = 100
    if cols: [d.text((i * (w + 6) + w / 2, y + 14), c, INK, font(21), anchor='mm') for i, c in enumerate(cols)]; y += 34
    k = 0
    for b, L in rows:
        if b: d.rectangle((0, y, s.width, y + 43), BAR); d.text((24, y + 22), b, INK, font(22), anchor='lm'); y += 44
        for i, p in enumerate(L):
            im = shot(p); a = w / h; W, Hh = im.size; cw = min(W, Hh * a); ch = cw / a; im = im.crop((round((W - cw) / 2), round((Hh - ch) / 2), round((W + cw) / 2), round((Hh + ch) / 2))).resize((w, h), Image.LANCZOS); s.paste(im, (i * (w + 6), y))
            if each: d.text((i * (w + 6) + w / 2, y + h + 19), each[k], INK, font(20), anchor='mm')
            k += 1
        y += h + (40 if each else 6)
    s.save(f'{out}/{name}.jpg', quality=91); print(name, s.size)
if __name__ == '__main__':
    sheet('1-face-and-hair', 'Her own face and three hairstyles', "In the game's own look and light. Nothing of it is in the game yet.", [('Tied back, a few strands loose', [f'tied{i}' for i in range(5)]), ('Bob with a side parting', [f'bob{i}' for i in range(5)]), ('Natural curls', [f'curls{i}' for i in range(5)])], 440, 495, ['Front', '3/4', 'Side', 'Rear 3/4', 'Back'])
    sheet('2-skin-and-hair-colours', "Skin tones and hair colours from the game's own lists", 'One face picture and one set of hair serve them all.', [(None, [f't{i}' for i in range(4)]), (None, [f't{i}' for i in range(4, 8)])], 540, 570, each=['Pale, blond', 'Sand, auburn', 'Olive, brown', 'Bronze, black', 'Umber, black', 'Ebony, black', 'Mirialan, black', 'Pantoran, white'])
    sheet('3-her-face-moves', "Her face moves as the heroes' faces do", "The game's own moods, blinks and mouth shapes, carried over to her.", [(None, [f'f{i}' for i in range(4)]), (None, [f'f{i}' for i in range(4, 8)])], 540, 570, each=['Calm', 'Warm', 'Laughing', 'Saying "oh"', 'Angry', 'Sad', 'Afraid', 'Eyes shut'])
    a, b = shot('b0'), shot('b1'); H = 1080; s = Image.new('RGB', (a.width + 6 + b.width, 100 + H), BG); d = ImageDraw.Draw(s); d.text((24, 16), 'Beside the new man', INK, font(34)); d.text((24, 62), "In the same light of the game: 1.75 m beside his 1.85 m. She still wears the lab's plain shorts and sports top.", DIM, font(20, False)); s.paste(a, (0, 100)); s.paste(b, (a.width + 6, 100)); s.save(f'{out}/4-beside-the-new-man.jpg', quality=91); print('4-beside-the-new-man', s.size)
