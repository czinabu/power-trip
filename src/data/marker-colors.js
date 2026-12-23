// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// MARKER COLOURS: the choices behind Settings · ENEMY COLOUR, ALLY COLOUR and DANGER COLOURS (ui/marker-colors.js). Red, amber
// and green are hard to tell apart for a good many players, so each can be swapped for one that isn't.
//   hi / mid / low: a health bar full, hurt and nearly gone. They step in brightness too, not only in hue
export const FOE_COLORS = {
  red:     { hi: 0xff3b3b, mid: 0xff8a2a, low: 0xffd24a },
  orange:  { hi: 0xff8a00, mid: 0xffb04a, low: 0xffe0a8 },
  magenta: { hi: 0xff3dd0, mid: 0xff86e2, low: 0xffd0f4 },
  yellow:  { hi: 0xffe600, mid: 0xfff07a, low: 0xffffff },
};
export const ALLY_COLORS = {
  green:  { hi: 0x7bffae, mid: 0xffd24a, low: 0xff5a4a },
  blue:   { hi: 0x4aa8ff, mid: 0x9ccfff, low: 0xffffff },
  cyan:   { hi: 0x2fe6e6, mid: 0x9df5f5, low: 0xffffff },
  white:  { hi: 0xffffff, mid: 0xc4ccd6, low: 0x8b96a6 },
};
// parry: the flash of a thrust you can parry (over white) · dodge: a blow nothing blocks · area: a blast on the ground
export const DANGER_COLORS = {
  standard: { parry: 0xff3a3a, dodge: 0xff2a2a, area: 0xffae2a },
  magenta:  { parry: 0xff3dd0, dodge: 0xff1fc4, area: 0xffe600 },
  blue:     { parry: 0x3a8bff, dodge: 0x2f7bff, area: 0xffe600 },
};
