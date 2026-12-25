# Photo mode

PHOTO MODE on the pause screen, or F2 at any moment of play (a scene included). It is a pause with a free camera on it.

| File | What it does |
|---|---|
| `src/data/photo.js` | The filters, frames, lamp colours, camera speeds and every row of the panel. **Add to these lists and it is on the panel.** |
| `src/ui/photo-mode.js` | Opening and closing, the panel, mouse, keys and pad, what is left out of the picture, saving |
| `src/engine/photo-cam.js` | How the camera flies |
| `src/engine/photo-fx.js` | The background blur, the filters, dark edges and grain (a scene's film look, `src/engine/film-look.js`, wears the same passes and steps aside while photo mode is open) |
| `src/engine/photo-keys.js` | Gives it every key before any other listener |

- **The pause screen stays up under it, out of sight** (`G.paused` and `G.photo`). So the fight holds, co-op goes on without you and
  anything that ends a pause (a chapter card, the host moving on) ends this too: `updatePhoto` closes it.
- **The picture is clean.** `body.photo` puts the whole page but the canvas out of sight. Marks in the world are hidden for the draw alone
  (`photoDraw`): the `MARKS` layer, foes' health bars, and anything drawn with `depthTest: false`. A new sign over someone's
  head should be one of those, or it ends up in people's pictures.
- **It costs play nothing.** The passes are made the first time it opens and are off outside it. The scene's depth is only kept while the
  blur, or a click to focus, needs it.
- **A blade in focus keeps its glow.** A glow has no depth, so the blur would smear it: the glows of blades in focus (`isBladeGlow`)
  are drawn on their own and laid over the blurred picture.
- **Saving** draws one larger frame (2560 across, 1920 on LOW), cuts it to its frame and downloads a PNG. The canvas can only be read in
  the same task as its draw, so all of that happens inside `photoDraw`.

Checks: `npm run smoke:photo` (`HERO=`, `ONLY=`).
