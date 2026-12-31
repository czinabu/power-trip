// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// EVERYTHING THE GAME WRITES SAMPLE BY SAMPLE, by name: each gives its channels, [one] or [left, right]. Plain numbers and words
// in, samples out, nothing of the page touched: this runs on a thread of its own (audio/writer.js).

import { writeTake } from './takes.js';
import { writeTexture } from './textures.js';
import { speak } from './throat.js';
import { writeWoodClash } from './wood-clash-take.js';
import { writeBloom, writeClose, writeRoom } from './echoes.js';

const WRITE = {
  take: (matter, blow) => [writeTake(matter, blow)],
  voice: (V, L) => [speak(V, L)],
  wood: hard => [writeWoodClash(hard)],
  texture: writeTexture, room: writeRoom, bloom: writeBloom, close: writeClose,
};
// (one that fails is a sound nobody hears, not a queue that waits for it for good)
export function written(kind, args){ try { return WRITE[kind](...args); } catch(e){ console.error('sound writer:', kind, e); return [new Float32Array(1)]; } }
