"""HER CLOTHES, LAID OUT TO SHOW: from five sides, walking, running and fighting, with each hairstyle, and beside the new man in his. sheets.py <folder of pictures> <out folder>
The pictures come from the lists in shots.json (shots.mjs): stand, walkrun, fight, close in the folder itself, pair in she/ and, off the man's own page, in man/."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'head'))
from sheets import sheet          # (head/sheets.py: the two folders it is given are read there)
five = ['Front', '3/4', 'Side', 'Rear 3/4', 'Back']; n = lambda s, k: [f'{s}{i}' for i in range(k)]
sheet('1-standing', "The Jedi's clothes, cut to her size", 'Real cloth: tunic, collar, sash and strips fall and settle on her by themselves. Only in the lab, nothing of it is in the game yet.', [(None, n('stand', 5))], 520, 712, five)
sheet('2-moving', 'Walking, running and fighting', "In the game's own moves, the cloth worked out live as she moves.", [('Walking and running', n('move', 5)), ('Fighting: five moments of Djem So', n('fight', 5))], 520, 606)
sheet('3-with-her-hair', 'Collar and shoulders with each hairstyle', 'The tail swings clear of the collar and her back. The bob and the curls end above the collar.', [('Tied back', n('tied', 4)), ('Bob', n('bob', 4)), ('Curls', n('curls', 4))], 560, 560, ['Front', '3/4', 'Side', 'Back'])
sheet('4-beside-the-new-man', 'Beside the new man, in the same clothes', 'The same cut on both, each to their own size: she is 1.75 m tall, he is 1.85 m.', [(None, [f'{who}/both{i}' for i in range(4) for who in ('she', 'man')])], 340, 640, each=[f'{who}, {side}' for side in ('front', '3/4', 'side', 'back') for who in ('Her', 'Him')])
