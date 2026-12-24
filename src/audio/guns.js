// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// GUNS: every blaster's shot, played from its voice (data/gun-voices.js). The hero's own is dead centre; anyone else's is
// placed in the world. An enemy shot aimed at YOU comes through louder than one at your squad or your partner, so in a
// crowd of fire the bolt to dodge is the one you hear.

import { play, tooSoon, duck } from './engine.js';
import { caption } from './captions.js';
import { GUN_VOICES } from '../data/gun-voices.js';

/* one shot of gun `id`. pos: whose, in the world (none: the hero's own) · k: level · p: pitch · pan: which hand it's in ·
   hot: a snap vent's hot shot (brighter) · charged: a perfect vent's (a deeper report under it) */
export function gunShot(id, { pos, k = 1, p = 1, pan = 0, hot = false, charged = false } = {}){
  const V = Object.hasOwn(GUN_VOICES, id) ? GUN_VOICES[id] : GUN_VOICES.single;   // (an id can come over the network: net/foefire.js, net/pvp.js)
  if (hot){ k *= 1.15; p *= 1.06; }
  for (const L of V){
    const { n, ...o } = L;
    if (n){ o.src = 'noise'; o.color = n; }
    else { o.f *= p; if (o.f2) o.f2 *= p; }
    o.g *= k; o.pos = pos; if (pan) o.pan = pan;
    if (pos) o.pri = Math.min(o.pri ?? 1, 1);   // (when the mix is full, your own shot is the last to go)
    play(o);
  }
  if (charged) play({ pos, type: 'sawtooth', f: 105, f2: 48, g: 0.1 * k, a: 0.002, d: 0.13, filt: { type: 'lowpass', f: 1400 }, pri: 2 });
  if (id === 'disruptor' && !pos) duck(0.25, 0.08);
}

/* which voice the hero's gun in hand has: W is its MANDO_WEAPONS / TROOPER_WEAPONS entry, `name` its key (the DC-15's
   fitted module is its own voice) */
export const gunVoice = (W, name) => W && W.trooper && name === 'rifle' ? W.mod || 'burst' : name;

/* an enemy's: `src` is who fired (a foe, a boss, or none). hard: a bolt that hits like a cannon's */
const LOOK_GUN = { 'THE MARSHAL': 'marshal', 'THE IRON MAGISTRATE': 'cannon', 'DARTH KHAREL': 'dark' };   // (the final bosses, by their look: data/bosses.js)
export function foeGun(src, hard){
  if (src && src.gun) return src.gun;   // (anything that isn't what it looks like: a training remote)
  if (src && LOOK_GUN[src.look]) return LOOK_GUN[src.look];
  const t = src && src.t;
  if (!t) return hard ? 'cannon' : 'trooper';
  return t.sniper ? 'sniper' : t.officer ? 'officer' : t.fly ? 'jet' : hard ? 'cannon' : 'trooper';
}
export function foeShot(pos, id, you = true){
  caption('shot', pos);
  if (tooSoon(you ? 'eshot' : 'eshotX', 0.035)) return;   // (a whole line firing at once is one crack, not a wall)
  gunShot(id, { pos, k: you ? 1 : 0.5 });
}

/* the squad's: by the squadmate's role (data/allies.js SQUAD.roles) */
const ROLE_GUN = { heavy: 'allyHeavy', scout: 'allyScout' };
export function squadShot(pos, role){
  if (!tooSoon('sqshot', 0.04)) gunShot(ROLE_GUN[role] || 'ally', { pos, k: 0.85 });
}
