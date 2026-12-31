"""HER CLOTHES, LAID OUT TO SHOW: sheets.py <folder of pictures> <out folder> [tunic] [<the man's robes.jpg>,<his armours.jpg>]
The pictures come from the lists in shots.json (shots.mjs). With `tunic` the Jedi's tunic by itself: from five sides, walking, running and fighting, with each hairstyle, and beside the new man in his (lists stand, walkrun, fight, close in the folder itself,
pair in she/ and, off the man's own page, in man/). Without it all that goes over it: robe and hoods, the four armours, armours beneath the robe, all of them moving, her hair with a hood, and the man's in the game beside hers, and the armours from close by (lists robes, armours, robed, going, going2, hair, same, close)."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'head'))
from sheets import sheet, P, out, BG, INK, DIM, font          # (head/sheets.py: the two folders it is given are read there)
from PIL import Image, ImageDraw
five = ['Front', '3/4', 'Side', 'Rear 3/4', 'Back']; n = lambda s, k: [f'{s}{i}' for i in range(k)]
if 'tunic' in sys.argv:
    sheet('1-standing', "The Jedi's clothes, cut to her size", 'Real cloth: tunic, collar, sash and strips fall and settle on her by themselves. Only in the lab, nothing of it is in the game yet.', [(None, n('stand', 5))], 520, 712, five)
    sheet('2-moving', 'Walking, running and fighting', "In the game's own moves, the cloth worked out live as she moves.", [('Walking and running', n('move', 5)), ('Fighting: five moments of Djem So', n('fight', 5))], 520, 606)
    sheet('3-with-her-hair', 'Collar and shoulders with each hairstyle', 'The tail swings clear of the collar and her back. The bob and the curls end above the collar.', [('Tied back', n('tied', 4)), ('Bob', n('bob', 4)), ('Curls', n('curls', 4))], 560, 560, ['Front', '3/4', 'Side', 'Back'])
    sheet('4-beside-the-new-man', 'Beside the new man, in the same clothes', 'The same cut on both, each to their own size: she is 1.75 m tall, he is 1.85 m.', [(None, [f'{who}/both{i}' for i in range(4) for who in ('she', 'man')])], 340, 640, each=[f'{who}, {side}' for side in ('front', '3/4', 'side', 'back') for who in ('Her', 'Him')])
    sys.exit()
SUITS = dict(general='Clone Wars armour', clone='Clone-pattern armour', siege='Siege armour', half="Duellist's half plate"); LAB = 'Only in the lab, nothing of it is in the game yet.'
sheet('1-robe-and-hoods', 'The outer robe and the hoods, cut to her size', 'Real cloth over her tunic, in three of the robe colours you can pick. ' + LAB, [('The outer robe, hood down', n('robe', 5)), ('Hood up', n('up', 5)), ('The hood by itself', n('hood', 5))], 440, 626, five)
sheet('2-the-four-armours', 'The four armours, set on her', "The plates are the man's, brought to her size and shape, over a shirt of real cloth.", [(t, n(w, 5)) for w, t in SUITS.items()], 440, 626, five)
sheet('3-armours-and-robes', 'Each armour with the robe and the hoods', 'The robe and the hood lie over the plates, as on the man.', [(None, [f'{w}-{o}0' for w in SUITS]) for o in ('robe', 'up', 'hood')], 500, 712, list(SUITS.values()))
sheet('4-moving', 'Running and fighting in all of it', "In the game's own moves, the cloth worked out live as she moves.", [(t, [f'{w}-r{i}' for i in range(3)] + [f'{w}-f{i}' for i in range(3)]) for w, t in dict(robe='The outer robe', up='Hood up', hood='The hood by itself', **SUITS).items()], 400, 440, ['Running', 'Side', 'From behind', 'Fighting', 'Side', 'From behind'])
sheet('5-hair-and-hoods', 'Her hair with a hood', 'Under a raised hood it is swept back and lies flat, and the tail is tucked in. On a lowered one the tail lies on the cloth.', [(t, [f'{h}-up{i}' for i in range(3)] + [f'{h}-down']) for h, t in dict(tied='Tied back', bob='Bob', curls='Curls').items()], 540, 540, ['Front', '3/4', 'Side', 'Hood down'])
sheet('7-armours-close', 'The four armours from close by', 'Every strap ends beneath a plate, in front and behind.', [(None, [f'{w}-c{i}' for w in SUITS]) for i in range(3)], 540, 540, list(SUITS.values()))
him = next((a.split(',') for a in sys.argv[3:] if ',' in a), None)
if him:          # (his pictures are the game's own: the lower rows of those sheets)
    a, b = (Image.open(f).convert('RGB') for f in him); w, h = 340, 502; his = [a.crop((k * 380, 628, k * 380 + 380, 1188)) for k in (0, 2, 3)] + [b.crop((k * 420 + 1, 680, k * 420 + 419, 1298)) for k in range(4)]; s = Image.new('RGB', (7 * w + 36, 134 + 2 * (h + 6)), BG); d = ImageDraw.Draw(s)
    d.text((24, 16), 'Beside the new man, in the same clothes', INK, font(34)); d.text((24, 62), 'Above him, as he is in the game behind the hidden link. Below her, in the lab. The same pieces, each cut to their own size.', DIM, font(20, False)); [d.text((i * (w + 6) + w / 2, 116), t, INK, font(20), anchor='mm') for i, t in enumerate(['Outer robe', 'Hood up', 'Hood only', *SUITS.values()])]
    for y, L in ((134, his), (134 + h + 6, [Image.open(f'{P}/same-{k}0.jpg').convert('RGB') for k in 'abcdefg'])):
        for i, m in enumerate(L): W, H = m.size; cw = min(W, H * w / h); ch = cw * h / w; s.paste(m.crop((round((W - cw) / 2), round((H - ch) / 2), round((W + cw) / 2), round((H + ch) / 2))).resize((w, h), Image.LANCZOS), (i * (w + 6), y))
    s.save(f'{out}/6-beside-the-new-man.jpg', quality=91); print('6-beside-the-new-man', s.size)
