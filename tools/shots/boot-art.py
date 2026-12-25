# POWER TRIP (c) 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE LOADING SCREEN'S FIGURES, lit: takes what tools/shots/boot-art.mjs drew and writes src/assets/boot/<hero>-<dark|lit>.webp.
#   dark   the figure as a black shape with a cold edge of light behind it (its outline is the picture's alpha)
#   lit    the light the loading blade throws up on them, white on black: styles/boot.css tints it and adds it on top
#   python3 tools/shots/boot-art.py <folder>
import sys, os
import numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1], os.path.join(os.path.dirname(__file__), '../../src/assets/boot')
os.makedirs(out, exist_ok=True)
SIZE = 840
load = lambda n: np.asarray(Image.open(f'{src}/{n}.png').convert('RGB')).astype(np.float32) / 255
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def unit(*v): v = np.array(v, np.float32); return v / np.linalg.norm(v)
def save(name, px, q):
    im = Image.fromarray((np.clip(px, 0, 1) * 255 + .5).astype(np.uint8)).resize((SIZE, SIZE), Image.LANCZOS)
    im.save(f'{out}/{name}.webp', quality=q, method=6, alpha_quality=70); print(name, im.size, os.path.getsize(f'{out}/{name}.webp') // 1024, 'KB')
# (shine: how much bare metal gleams · top: the brightest band, held back on white plate)
for hero, shine, top in (('jedi', 0, .56), ('mando', 1, .56), ('trooper', 0, .12)):
    black, white, faces = load(hero + '-black'), load(hero + '-white'), load(hero + '-faces')
    alpha = np.clip(1 - (white - black).mean(2), 0, 1)
    n = np.where(faces <= .04045, faces / 12.92, ((faces + .055) / 1.055) ** 2.4) * 2 - 1
    none = faces.sum(2) < .02; n[none] = (0, 0, 1)
    # (softened a touch: a thin ledge's few facets would otherwise each catch the light on their own)
    k = 5 if hero == 'trooper' else 2
    n = np.dstack([np.asarray(Image.fromarray(((n[..., c] + 1) * 127.5).astype(np.uint8)).filter(ImageFilter.BoxBlur(k))).astype(np.float32) / 127.5 - 1 for c in range(3)])
    n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-4)
    h = alpha.shape[0]; y = np.linspace(0, 1, h, dtype=np.float32)[:, None]
    line = 1 - smooth(.03, .13, black.max(2))                    # (the ink stays ink)
    # the blade: under them and a little in front, in two hard bands the way the models are shaded
    d = n @ unit(0, -.8, .6)
    band = .1 * smooth(-.25, -.2, d) + .34 * smooth(.3, .36, d) + top * smooth(.62, .7, d)
    band *= .2 + .8 * smooth(.2, .6, n[..., 2])                  # (a ledge's underside is hidden from it)
    near = .5 + .8 * smooth(.2, .95, y)
    gleam = shine * (smooth(.95, .975, n @ unit(0, -.5, .85)) * .55 + smooth(.965, .985, n @ unit(.45, -.62, .62)) * .5)
    lit = (1.1 if hero == 'mando' else 1.5) * (black ** 1.1) * (band * near)[..., None] + (gleam * near * (1 - line))[..., None]
    foot = 1 - smooth(.8, 1, y)
    save(hero + '-lit', lit * alpha[..., None] * foot[..., None], 88)
    # behind them: a cold light over each shoulder
    side = np.maximum(n @ unit(-.86, .42, -.12), n @ unit(.86, .42, -.12))
    edge = smooth(.66, .78, side) * (1 - smooth(.3, .62, n[..., 2])) * (1 - .8 * line) * (1 - smooth(.25, 1, y) * .6)
    # ...which draws a thin line along the top of the whole outline too, ink or not
    soft = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32) / 255
    crown = alpha * smooth(.12, .75, 1 - np.vstack([np.zeros((9, h), np.float32), soft[:-9]])) * (1 - .55 * smooth(.35, 1, y))
    body = np.array((.008, .014, .03), np.float32) + black * np.array((.03, .042, .07), np.float32)
    px = body + edge[..., None] * (.25 + .75 * black) * np.array((.5, .72, 1), np.float32) + crown[..., None] * np.array((.62, .82, 1), np.float32)
    save(hero + '-dark', np.dstack([px, alpha * (1 - smooth(.92, 1, y))]), 88)
