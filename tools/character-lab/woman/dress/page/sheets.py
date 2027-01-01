"""HER CLOTHES, LAID OUT TO SHOW: sheets.py <folder of pictures> <out folder> [tunic | rest=<the man's close.jpg> | <the man's robes.jpg>,<his armours.jpg>]
The pictures come from the lists in shots.json (shots.mjs). With `tunic` the Jedi's tunic by itself: from five sides, walking, running and fighting, with each hairstyle, and beside the new man in his (lists stand, walkrun, fight, close in the folder itself,
pair in she/ and, off the man's own page, in man/). With `rest` what came last: the plain tunic with the arm wraps, the shoulder guard, the scarf and the veil (lists with, with-going, with-over, with-hair, with-close, with-same). Without either all that goes over the tunic: robe and hoods, the four armours, armours beneath the robe, all of them moving, her hair with a hood, and the man's in the game beside hers, and the armours from close by (lists robes, armours, robed, going, going2, hair, same, close)."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'head'))
from sheets import sheet, P, out, BG, INK, DIM, font          # (head/sheets.py: the two folders it is given are read there)
from PIL import Image, ImageDraw
five = ['Front', '3/4', 'Side', 'Rear 3/4', 'Back']; n = lambda s, k: [f'{s}{i}' for i in range(k)]
def beside(name, title, sub, labels, his, hers, w=340, h=502):
    """him above, her below: two rows of pictures, each cut to the same shape"""
    s = Image.new('RGB', (len(his) * w + (len(his) - 1) * 6, 134 + 2 * (h + 6)), BG); d = ImageDraw.Draw(s); d.text((24, 16), title, INK, font(34)); d.text((24, 62), sub, DIM, font(20, False)); [d.text((i * (w + 6) + w / 2, 116), t, INK, font(20), anchor='mm') for i, t in enumerate(labels)]
    for y, L in ((134, his), (134 + h + 6, [Image.open(f'{P}/{k}.jpg').convert('RGB') for k in hers])):
        for i, m in enumerate(L): W, H = m.size; cw = min(W, H * w / h); ch = cw * h / w; s.paste(m.crop((round((W - cw) / 2), round((H - ch) / 2), round((W + cw) / 2), round((H + ch) / 2))).resize((w, h), Image.LANCZOS), (i * (w + 6), y))
    s.save(f'{out}/{name}.jpg', quality=91); print(name, s.size)
if 'tunic' in sys.argv:
    sheet('1-standing', "The Jedi's clothes, cut to her size", 'Real cloth: tunic, collar, sash and strips fall and settle on her by themselves. Only in the lab, nothing of it is in the game yet.', [(None, n('stand', 5))], 520, 712, five)
    sheet('2-moving', 'Walking, running and fighting', "In the game's own moves, the cloth worked out live as she moves.", [('Walking and running', n('move', 5)), ('Fighting: five moments of Djem So', n('fight', 5))], 520, 606)
    sheet('3-with-her-hair', 'Collar and shoulders with each hairstyle', 'The tail swings clear of the collar and her back. The bob and the curls end above the collar.', [('Tied back', n('tied', 4)), ('Bob', n('bob', 4)), ('Curls', n('curls', 4))], 560, 560, ['Front', '3/4', 'Side', 'Back'])
    sheet('4-beside-the-new-man', 'Beside the new man, in the same clothes', 'The same cut on both, each to their own size: she is 1.75 m tall, he is 1.85 m.', [(None, [f'{who}/both{i}' for i in range(4) for who in ('she', 'man')])], 340, 640, each=[f'{who}, {side}' for side in ('front', '3/4', 'side', 'back') for who in ('Her', 'Him')])
    sys.exit()
LAB = 'Only in the lab, nothing of it is in the game yet.'
close = next((a[5:] for a in sys.argv[3:] if a.startswith('rest=')), None)
if close:
    WITH = dict(guard="The battlemaster's shoulder guard", scarf="The traveller's scarf", veil="The shadow's veil"); moves = ['Running', 'Side', 'From behind', 'Fighting', 'Side', 'From behind']; HAIR = dict(tied='Tied back', bob='Bob', curls='Curls'); sides = ['Front', '3/4', 'Side', 'Back']
    sheet('1-each-by-itself', 'The rest of his clothes, cut to her size', LAB, [(t, n(w, 5)) for w, t in dict(plain='The plain tunic with its leather strap, and the arm wraps', **WITH).items()], 440, 626, five)
    sheet('2-moving', 'Running and fighting in each of them', "In the game's own moves, the cloth worked out live as she moves.", [(t, [f'{w}-r{i}' for i in range(3)] + [f'{w}-f{i}' for i in range(3)]) for w, t in dict(plain='The plain tunic and the arm wraps', **WITH, all='The guard and the scarf over the robe').items()], 400, 440, moves)
    sheet('3-with-robe-hoods-and-armour', 'With the robe, the hoods and an armour', 'Each lies over whatever she wears. The last row puts them together in four ways.', [(t, [f'{w}-{o}' for o in ('robe', 'up', 'hood', suit)]) for (w, t), suit in zip(dict(**WITH, all='Together').items(), ('general', 'half', 'siege', 'clone'))], 500, 712, ['The outer robe', 'Hood up', 'The hood by itself', 'An armour'])
    for i, w, title, sub in ((4, 'veil', 'The veil from close by, with each hairstyle', 'Cut to her own face: taut over the bridge of her nose and her cheeks to the knot behind her head, loose below her chin. It moves as she talks.'), (5, 'scarf', 'The scarf from close by, with each hairstyle', 'Wound twice round her neck and knotted behind her left shoulder. Its two ends hang free and swing.')):
        sheet(f'{i}-{w}-close', title, sub, [(t, n(f'{h}-{w}', 4)) for h, t in HAIR.items()], 560, 560, sides)
    sheet('6-guard-close', 'The shoulder guard from close by', 'Its strap is laid anew over each of them, and the cloth gives way beneath it.', [(t, n(f'close-{w}', 3)) for w, t in dict(tunic='Over the tunic', robe='Over the robe', up='Over the robe, hood up', hood='Over the hood by itself', general='Over the Clone Wars armour').items()], 620, 620)
    a = Image.open(close).convert('RGB'); beside('7-beside-the-new-man', 'Beside the new man, in the same things', 'Above him, as he is in the game behind the hidden link. Below her, in the lab. The same pieces, each cut to their own size.', ['Veil', 'Its ties', 'Scarf', 'From behind', 'Guard over the robe', 'Over the hood and armour'], [a.crop((k * 330, 80, k * 330 + 330, 440)) for k in range(6)], [f'his-{k}' for k in range(6)], 400, 436)
    sys.exit()
SUITS = dict(general='Clone Wars armour', clone='Clone-pattern armour', siege='Siege armour', half="Duellist's half plate")
sheet('1-robe-and-hoods', 'The outer robe and the hoods, cut to her size', 'Real cloth over her tunic, in three of the robe colours you can pick. ' + LAB, [('The outer robe, hood down', n('robe', 5)), ('Hood up', n('up', 5)), ('The hood by itself', n('hood', 5))], 440, 626, five)
sheet('2-the-four-armours', 'The four armours, set on her', "The plates are the man's, brought to her size and shape, over a shirt of real cloth.", [(t, n(w, 5)) for w, t in SUITS.items()], 440, 626, five)
sheet('3-armours-and-robes', 'Each armour with the robe and the hoods', 'The robe and the hood lie over the plates, as on the man.', [(None, [f'{w}-{o}0' for w in SUITS]) for o in ('robe', 'up', 'hood')], 500, 712, list(SUITS.values()))
sheet('4-moving', 'Running and fighting in all of it', "In the game's own moves, the cloth worked out live as she moves.", [(t, [f'{w}-r{i}' for i in range(3)] + [f'{w}-f{i}' for i in range(3)]) for w, t in dict(robe='The outer robe', up='Hood up', hood='The hood by itself', **SUITS).items()], 400, 440, ['Running', 'Side', 'From behind', 'Fighting', 'Side', 'From behind'])
sheet('5-hair-and-hoods', 'Her hair with a hood', 'Under a raised hood it is swept back and lies flat, and the tail is tucked in. On a lowered one the tail lies on the cloth.', [(t, [f'{h}-up{i}' for i in range(3)] + [f'{h}-down']) for h, t in dict(tied='Tied back', bob='Bob', curls='Curls').items()], 540, 540, ['Front', '3/4', 'Side', 'Hood down'])
sheet('7-armours-close', 'The four armours from close by', 'Every strap ends beneath a plate, in front and behind.', [(None, [f'{w}-c{i}' for w in SUITS]) for i in range(3)], 540, 540, list(SUITS.values()))
him = next((a.split(',') for a in sys.argv[3:] if ',' in a), None)
if him:          # (his pictures are the game's own: the lower rows of those sheets)
    a, b = (Image.open(f).convert('RGB') for f in him); his = [a.crop((k * 380, 628, k * 380 + 380, 1188)) for k in (0, 2, 3)] + [b.crop((k * 420 + 1, 680, k * 420 + 419, 1298)) for k in range(4)]
    beside('6-beside-the-new-man', 'Beside the new man, in the same clothes', 'Above him, as he is in the game behind the hidden link. Below her, in the lab. The same pieces, each cut to their own size.', ['Outer robe', 'Hood up', 'Hood only', *SUITS.values()], his, [f'same-{k}0' for k in 'abcdefg'])
