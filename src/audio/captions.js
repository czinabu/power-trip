// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SOUND CAPTIONS, the sending side: a sound that tells the player something calls caption(kind, pos) as it plays, and
// ui/captions.js puts it in words (data: CAPTIONS there). Kept free of everything so any sound can call it.
let hear = null;
export const onCaption = (fn) => { hear = fn; };
export function caption(kind, pos){ if (hear) hear(kind, pos); }
