// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT THE SEA DOES on Vell (data/zone-vell.js), to whoever is in its way: the horn and the great wave coming in behind it, where he breaks on the
// wall, a quay he comes right over; anybody of the Empire's who goes over the side; and you, whom Skip has never yet let go under. How a boat takes
// him is speeder/free.js. Every screen has its own hero, its own droid and its own spray; the clock is the host's (game/vell.js), and so are the foes.

import { G, player, enemies } from '../state.js';
import { V3, clamp, rand } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { hurtPlayer } from '../player/damage.js';
import { damageEnemy } from '../enemies/damage.js';
import { allies } from '../allies/squad.js';
import { puff, motes } from '../fx/ink.js';
import { burst } from '../fx/particles.js';
import { S as SFX } from '../audio/sfx.js';
import { event, going } from '../audio/events.js';
import { showBanner } from '../ui/banners.js';
import { D } from '../speeder/state.js';
import { catchHero, freeOn } from '../speeder/free.js';
import { SKIP } from '../data/sea-ride.js';
import { SHIP, TOLL, dryY, leeAt, seaY, tollAt, tollLine, tollPhase, tollZ } from '../data/zone-vell.js';
import { comms } from './story.js';
import { noteZone } from './profile.js';

const FLUNG = { ragdoll: 1, knockdown: 1, grasped: 1, stagger: 1 };
const KEY = 'vell', FOAM = 0xe2eaea, W = { was: 0, lineT: 0, n: {}, met: 0, rolls: 0, horns: 0, caught: 0, lost: 0, broke: {} };
export const tideNow = () => ({ horns: W.horns, caught: W.caught, lost: W.lost, over: W.over || 0, rolls: D.free && D.free.rolls || 0 });   // (tests)
export function startTide(){ Object.assign(W, { was: phase(), lineT: 0, n: {}, met: 0, rolls: 0, horns: 0, caught: 0, lost: 0, over: 0, broke: {} }); }
const phase = tollPhase;
/* the horn, held back by whoever has hold of the glass, and what everybody else does about it (game/vell-ship.js) */
export const HORN = { held: false, busy: false };
/* the horn has gone and he is still to come by here: the village looks north, and nobody puts out */
export const quayWet = () => { if (HORN.held) return false; const u = phase(); return u > 32 && u < (TOLL.to - TOLL.from) / TOLL.v - 4; };
export const tollDue = (z = 360) => { if (HORN.held) return false; const zt = tollZ(); return phase() > TOLL.horn && zt < z + 20; };
function skip(kind, now = false){ if (!now && W.lineT > 0) return; W.lineT = SKIP.every; const L = SKIP[kind], i = W.n[kind] = (W.n[kind] ?? -1) + 1; comms({ who: SKIP.who, say: L[i % L.length] }, { now: true, talk: true, remote: true }); }
const splash = (x, y, z, k = 1) => { const at = V3(x, y + 0.3, z); burst(at, FOAM, Math.round(18 * k), 6 * k, 6, 1.1); for (let i = 0; i < 4; i++) puff(V3(x + rand(-1, 1) * k, y + 0.4, z + rand(-1, 1) * k), FOAM, 1.5 * k, 0.8, V3(rand(-2, 2), 4 + rand(0, 3), rand(-2, 2)), { grav: 9, shade: 0.12, op: 0.75 }); };
/* is somebody at p in the sea, or standing somewhere it has come right over: 0 no, 1 over the side, 2 washed off */
function inSea(p){ const d = dryY(p.x, p.z); if (d > 17) return 0; const s = seaY(p.x, p.z); if (d < 0) return p.y <= s + 0.45 ? 1 : 0; return s > d + 0.9 && p.y <= s + 0.45 ? 2 : 0; }

export function updateTide(dt){
  W.lineT = Math.max(0, W.lineT - dt); const me = playerPos(), on = freeOn(), V = D.free, u = phase(), zt = tollZ();
  // the horn
  if (!HORN.held && W.was < TOLL.horn && u >= TOLL.horn && u < TOLL.horn + 3){ W.horns++; W.met = 0; W.broke = {}; event('stormhorn', V3(0, 40, -180)); if (W.horns === 1 || !on) showBanner('THE STORM HORN', W.horns === 1 ? 'The great wave is coming out of the north. Get behind something, or meet it with your nose.' : 'He is on his way.', W.horns === 1 ? 5 : 2.2, { kicker: 'VELL' }); if (on && W.horns > 1) skip('horn', true); }
  if (!HORN.held) for (const t of [30, 33, 36, 39]) if (W.was < t && u >= t && u < t + 2) event('stormbell', V3(-33.4, 27, 330));   // (and the village bell: everybody up off the quay)
  W.was = u;
  // him, and you
  if (zt < 1e4){
    const d = me.z - zt - tollLine(me.x), still = leeAt(me.x, me.z); if (Math.abs(d) < 200) going('sea', V3(me.x, me.y, me.z - Math.max(0, d)), clamp(1 - Math.abs(d - 8) / 190, 0, 1), 1.5);
    if (d > 0 && d < 60 && still < 0.7) G.shake = Math.max(G.shake, 0.14 * (1 - d / 60));
    if (on){
      if (d > 60 && d < 150 && W.met < 1){ W.met = 1; W.rolls = V.rolls || 0; if (still < 0.6) skip('near', true); }
      if (d < -14 && W.met === 1){
        W.met = 2; if ((V.rolls || 0) > W.rolls) skip('rolled', true); else if (still > 0.6) skip('lee', true);
        else { W.over++; if (noteZone(KEY, 'looks', 'over')){ SFX.reward && SFX.reward(1); motes(V3(V.x, V.y + 1, V.z), 0xffe6b8, 18, 1.2); showBanner('OVER THE TOLLMAN', 'For a moment you can see the whole of Vell, and every light on it. Then you come down the back of him.', 6, { kicker: 'FOUND' }); } else skip('over', true); }
      }
    } else if (d < -14) W.met = 2;
    breakers(me, zt);
  }
  // you, over the side
  const wet = !on && !player.ride && G.mode === 'play' && !G.cutscene ? inSea(me) : 0;
  if (wet){
    const y = seaY(me.x, me.z); splash(me.x, y, me.z, 1.2); SFX.heavy(); if (wet === 2 && !player.downed){ const dmg = Math.min(12, Math.max(0, player.hp - 12)); if (dmg > 0) hurtPlayer(dmg, V3(me.x, me.y + 1, me.z - 3), false, false, true, { unblockable: true }); }
    if (catchHero()){ W.caught++; G.shake = Math.max(G.shake, 0.4); skip('caught', true); }
  }
  // anybody else
  if (!G.coopGuest) for (const e of enemies){
    if (e.net || e.raid) continue; const p = e.group.position;
    if (e.dead){ if (!e.sunk && dryY(p.x, p.z) < 0 && p.y < seaY(p.x, p.z) + 0.6){ e.sunk = true; splash(p.x, p.y, p.z); } if (e.sunk) e.group.visible = false; continue; }
    if (e.state === 'spawn' || e.dummy) continue; const w = inSea(p); if (!w){ if (dryY(p.x, p.z) > 0) (e.dryAt ||= V3()).copy(p); continue; }
    if (w === 1 && !FLUNG[e.state] && e.dryAt && Math.hypot(e.dryAt.x - p.x, e.dryAt.z - p.z) < 1.6){ p.x = e.dryAt.x; p.z = e.dryAt.z; p.y = e.dryAt.y; continue; }   // (nobody steps off a quay by himself)
    W.lost++; e.sunk = true; splash(p.x, seaY(p.x, p.z), p.z); damageEnemy(e, 9999, V3(0, -0.2, 0.4), 0, true); e.group.visible = false;
  }
  if (!on) for (const a of allies){ if (a.net || a.seat || !a.group) continue; const p = a.group.position; if (inSea(p) && dryY(me.x, me.z) > 0 && me.y - dryY(me.x, me.z) < 0.5) p.set(me.x + rand(-1, 1), dryY(me.x, me.z), me.z + rand(-1, 1)); }
}
/* where he breaks: along the wall, on her bow, and on every rock */
const BREAKS = [['wall', -190, -105, 105, 24, 15], ['bow', SHIP.z - 58, -12, 12, 21, 8], ['teeth', -300, -345, -225, 26, 8], ['glass', -296, 285, 335, 24, 8], ['light', 40, -372, -318, 20, 6]];
function breakers(me, zt){
  for (const [id, z, x0, x1, y, n] of BREAKS){
    const c = (x0 + x1) / 2, off = zt + tollLine(c) - z; if (off < -8 || off > 12 || W.broke[id] > 5 || Math.abs(me.z - z) > 420) continue;
    if (Math.random() > 0.35) continue; W.broke[id] = (W.broke[id] || 0) + 1; if (W.broke[id] === 1) SFX.boom(V3(clamp(me.x, x0, x1), y, z), 0.8);
    for (let i = 0; i < n; i++){ const x = x0 + (x1 - x0) * Math.random(); puff(V3(x, y - 3, z - 1), FOAM, 7 + Math.random() * 7, 2.4, V3(rand(-3, 3), 17 + Math.random() * 14, 7 + Math.random() * 8), { grav: 16, drag: 0.5, shade: 0.16, op: 0.7, grow0: 0.25 }); }
  }
}
