// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// PHOTO MODE, as data: how the camera flies (engine/photo-cam.js), what the panel offers (ui/photo-mode.js) and how each
// filter looks (engine/photo-fx.js). Add a filter, a frame or a lamp colour here and it is on the panel.

/* THE FREE CAMERA. Speeds in metres a second, angles in radians */
export const PHOTO_CAM = {
  speed: 5, fast: 4, climb: 3.5,   // flying, × held fast, and straight up or down
  ease: 9,               // how quickly it picks up and settles (per second)
  drag: 1.5,             // the view turns this many of its own heights for one screen height dragged
  stick: 1.7, tilt: 0.8, zoom: 0.9,   // a pad at full tilt: turning and tilting (rad/s), zooming (× per second)
  fov: [10, 100],        // degrees, top to bottom: a long lens to a very wide one
  roll: Math.PI / 2,     // the most it tilts either way
  pitch: 1.54,           // the most it looks up or down
  leash: 45,             // m from the hero (or as far as it started, where that was further)
  floor: 0.25,           // m it keeps off the ground
};

/* BACKGROUND BLUR: `reach` is how wide a point goes at its most (share of the picture's height), `deep` how much depth
   either side of the focus stays sharp (m: a body's own), `taps` how finely it is drawn live, in the saved picture (`saved`) and behind a scene's faces (`scene`: engine/film-look.js) */
export const PHOTO_BLUR = { reach: 0.03, deep: 0.65, gain: 1.25, taps: 72, saved: 200, scene: 40, near: 0.5, far: 80 };

/* FILTERS, laid over the place's own colours: sat (0 is black and white), con (contrast), lift (the blacks washed up),
   low / high (what the shadows and the bright parts lean to, 1 is unchanged), gain, lines (a hologram's scan lines) */
export const PHOTO_FILTERS = [
  { id: 'none', name: 'NONE' },
  { id: 'suns', name: 'TWIN SUNS', sat: 1.12, con: 1.05, lift: 0.02, low: [1.02, 0.94, 0.9], high: [1.14, 1.02, 0.8], gain: 1.03 },
  { id: 'ice', name: 'ICE WORLD', sat: 0.82, con: 1.06, lift: 0.01, low: [0.84, 0.98, 1.2], high: [0.94, 1.02, 1.1], gain: 1.03 },
  { id: 'dusk', name: 'DUSK', sat: 1.08, con: 1.08, lift: 0.03, low: [0.86, 0.86, 1.28], high: [1.2, 0.96, 0.84], gain: 1 },
  { id: 'empire', name: 'EMPIRE', sat: 0.45, con: 1.24, lift: 0, low: [0.9, 1.02, 1.08], high: [1, 1.02, 1], gain: 1.04 },
  { id: 'reel', name: 'OLD REEL', sat: 0.72, con: 0.9, lift: 0.09, low: [1.06, 1, 0.94], high: [1.08, 1.01, 0.88], gain: 1.02 },
  { id: 'noir', name: 'BLACK AND WHITE', sat: 0, con: 1.3, lift: 0, low: [1, 1, 1], high: [1, 1, 1], gain: 1.06 },
  { id: 'sepia', name: 'SEPIA', sat: 0, con: 1.05, lift: 0.05, low: [1.12, 0.96, 0.74], high: [1.1, 1, 0.82], gain: 1.03 },
  { id: 'holo', name: 'HOLOGRAM', sat: 0.1, con: 1.15, lift: 0.05, low: [0.35, 0.85, 1.5], high: [0.66, 1.05, 1.4], gain: 1.1, lines: 0.32 },
];

/* A LAMP of your own: it hangs off the lens until you leave it standing somewhere */
export const PHOTO_LAMPS = [
  { id: 'off', name: 'OFF' }, { id: 'white', name: 'WHITE', color: 0xfff4e4 }, { id: 'warm', name: 'WARM', color: 0xffa04a }, { id: 'blue', name: 'BLUE', color: 0x5aa8ff },
  { id: 'red', name: 'RED', color: 0xff3a2a }, { id: 'green', name: 'GREEN', color: 0x4dff7a }, { id: 'violet', name: 'VIOLET', color: 0xb06aff },
];
export const LAMP = { power: 40, dist: 26, off: [0.7, 0.6, 0] };   // strength at full, reach (m), and where it hangs beside the lens (right, up, forward)

/* FRAMES: the picture's shape (width over height; 0 is the whole screen). The saved file is really cut to it, no bars */
export const PHOTO_FRAMES = [
  { id: 'full', name: 'FULL SCREEN', k: 0 }, { id: 'cine', name: 'CINEMA', k: 2.39 }, { id: 'photo', name: 'PHOTO', k: 1.5 },
  { id: 'square', name: 'SQUARE', k: 1 }, { id: 'tall', name: 'PORTRAIT', k: 0.8 }, { id: 'phone', name: 'PHONE', k: 9 / 16 },
];

/* THE SAVED PICTURE: this wide where the screen isn't already sharper (LOW keeps it smaller), and never more pixels than `most` */
export const PHOTO_SAVE = { wide: 2560, low: 1920, most: 2560 * 1440 * 1.7, name: 'power-trip' };

/* THE PANEL, top to bottom. kind: slide (from, to, step), pick (its list), flip (on or off). keep: it stays as you left it the
   next time photo mode opens; the rest goes back to `at`. live: read off the lens itself, not kept here */
export const PHOTO_PANEL = [
  { name: 'LENS', rows: [
    { id: 'zoom', name: 'Zoom', kind: 'slide', from: 0, to: 100, step: 2, live: true },
    { id: 'tilt', name: 'Tilt', kind: 'slide', from: -90, to: 90, step: 1, live: true },
    { id: 'blur', name: 'Background blur', kind: 'slide', from: 0, to: 100, step: 5, at: 0 },
    { id: 'focus', name: 'Focus', kind: 'slide', from: 0, to: 100, step: 1, at: 40, needs: 'blur' },
  ] },
  { name: 'LIGHT', rows: [
    { id: 'bright', name: 'Brightness', kind: 'slide', from: -20, to: 20, step: 1, at: 0 },
    { id: 'lamp', name: 'Lamp', kind: 'pick', list: PHOTO_LAMPS, at: 'off' },
    { id: 'power', name: 'Lamp strength', kind: 'slide', from: 5, to: 100, step: 5, at: 45, needs: 'lamp' },
    { id: 'stand', name: 'Leave the lamp here', kind: 'flip', at: false, needs: 'lamp' },
  ] },
  { name: 'LOOK', rows: [
    { id: 'filter', name: 'Filter', kind: 'pick', list: PHOTO_FILTERS, at: 'none', keep: true },
    { id: 'much', name: 'Filter strength', kind: 'slide', from: 0, to: 100, step: 5, at: 100, keep: true, needs: 'filter' },
    { id: 'edges', name: 'Dark edges', kind: 'slide', from: 0, to: 100, step: 5, at: 0, keep: true },
    { id: 'grain', name: 'Film grain', kind: 'slide', from: 0, to: 100, step: 5, at: 0, keep: true },
  ] },
  { name: 'PICTURE', rows: [
    { id: 'frame', name: 'Frame', kind: 'pick', list: PHOTO_FRAMES, at: 'full', keep: true },
    { id: 'logo', name: 'Game logo', kind: 'flip', at: false, keep: true },
    { id: 'hero', name: 'Show your hero', kind: 'flip', at: true, play: true },
    { id: 'friends', name: 'Show friends', kind: 'flip', at: true, play: true },
    { id: 'foes', name: 'Show enemies', kind: 'flip', at: true, play: true },
  ] },
];
