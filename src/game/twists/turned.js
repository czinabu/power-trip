// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THREE NOTES (Who Gave the Order: the Cantor): the order in the chips was a voice, and this is the voice. Every so often
// it steps back out of the fight and hums the three notes it signed the contract with. Hit it before the third and it
// chokes on them, wide open. Let it finish and the sound rolls out across the room: jump it, because it burns, and every
// one of the squad it rolls over turns his gun on you, a violet halo over his helmet, until you get to him and shake him
// out of it.
//   first, every: seconds before it hums, and between (rage: rageEvery) · note: seconds a note takes · chip: the share of
//   its health in hits that stops it · open: seconds open when it's stopped · turn: seconds a squadmate stays turned ·
//   fire: { dmg, every } his shots · reach: m to shake him out of it · ring: { dmg, spd, len } · col · line: { … }
import { TW, prop, line, ringMesh, ev, heroes } from './kit.js';
import { ready, takeFoe, ours, giveFoe, openFoe, faceTo, hop, hopping, openSpot, nearHero } from './foehand.js';
import { G } from '../../state.js';
import { V3 } from '../../utils.js';
import { allies } from '../../allies/squad.js';
import { diffTellMul } from '../../data/difficulty.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { groundRing, motes } from '../../fx/ink.js';
import { S as SFX } from '../../audio/sfx.js';
import { event, eventAll } from '../../audio/events.js';

const NOTES = [392, 466, 349], r1 = (n) => Math.round(n * 10) / 10;
const up = (a) => !a.net && a.state !== 'down' && !a.dead;
export default {
  mood: { fill: 0.86, rim: 1.1, fog: 0x2a1a40 },
  begin(){ TW.s = { phase: 0, t: 0, x: 0, z: 0, next: -1, n: 0, note: -1, len: 0.85, halo: [], at: [], got: new Set(), waveT: -1 }; },
  update(tw, dt, ctx){
    const S = TW.s, e = ctx.foe && ctx.foe(), col = tw.col ?? 0xb06aff;
    while (S.halo.length < 4){ const m = prop(ringMesh(col, 0.28, 0.95)); m.visible = false; S.halo.push(m); }
    S.t += dt;
    if (!ctx.guest) run(tw, S, e, dt);
    TW.k = Math.max(0, Math.min(1, TW.k + (S.phase === 2 || S.at.length ? dt * 1.2 : -dt * 0.6)));
    // the notes, as it hums them: a ring off it and a tone, on every screen
    if (S.phase === 2 && e){
      const n = Math.min(2, Math.floor(S.t / S.len)), p = e.group.position;
      if (n !== S.note){ S.note = n; event('sung', V3(p.x, p.y + 1.7, p.z), { hz: NOTES[n], secs: S.len * 0.95 }); groundRing(V3(p.x, 0, p.z), col, 3 + n * 1.6, 0.6, 1); }
      if (Math.random() < dt * 14) motes(V3(p.x, p.y + 1.7, p.z), col, 1, 0.6);
    } else S.note = -1;
    S.halo.forEach((m, i) => {
      const a = S.at[i]; m.visible = !!a; if (!a) return;
      m.position.set(a[0], 2.6, a[1]); m.rotation.z += dt * 3; m.scale.setScalar(0.46 + 0.06 * Math.sin(G.gt * 8));
    });
  },
  target(){ const S = TW.s; return S.phase === 1 || S.phase === 2 ? V3(S.x, 0, S.z) : S.at.length ? V3(S.at[0][0], 0, S.at[0][1]) : null; },
  status(){ const S = TW.s; return S.phase === 2 ? 'STOP IT SINGING' : S.at.length ? 'SHAKE HIM OUT OF IT' : null; },
  snap(){ const S = TW.s; return [S.phase, r1(S.t), r1(S.x), r1(S.z), S.at.map(a => [r1(a[0]), r1(a[1])])]; },
  sync(tw, w){ const S = TW.s; if (S.phase !== w[0] || Math.abs(S.t - w[1]) > 0.3) S.t = w[1]; S.phase = w[0]; S.x = w[2]; S.z = w[3]; S.at = w[4]; },
  done(){ free(TW.s); },
  end(){ free(TW.s); },
};
function free(S){ for (const a of allies) if (a.sung){ a.sung = false; a.turnT = 0; } S.at = []; S.phase = 0; if (S.foe) giveFoe(S.foe); }
function run(tw, S, e, dt){
  // whoever is turned: get to him (any hero) and he shakes it off; or it wears off
  S.at = [];
  for (const a of allies){
    if (!a.sung) continue;
    const p = a.group.position;
    if (!up(a) || !(a.turnT > G.gt)){ a.sung = false; a.turnT = 0; continue; }
    if (G.gt - a.sungAt > 0.8 && heroes().some(h => Math.hypot(h.pos.x - p.x, h.pos.z - p.z) < (tw.reach ?? 2.6))){
      a.sung = false; a.turnT = 0; floater(V3(p.x, 2.5, p.z), 'SHAKEN OUT OF IT', '#7bffae', 'key'); SFX.reward(1); burst(V3(p.x, 1.6, p.z), 0x7bffae, 10, 3, 2, 0.6);
      continue;
    }
    S.at.push([p.x, p.z]);
  }
  if (!e || e.dead){ if (S.phase){ S.phase = 0; } return; }
  S.foe = e;
  const h = nearHero(e), hp = h.pos, p = e.group.position;
  if (S.waveT >= 0) wave(tw, S, dt);
  if (S.next < 0) S.next = tw.first ?? 8;
  if (S.phase === 0){
    S.next = Math.max(0, S.next - dt);   // (never below 0, which means not begun: due in the middle of a swing, it sings right after it)
    if (S.next > 0 || !ready(e)) return;
    takeFoe(e); S.n++; S.phase = 1; S.t = 0;
    const c = openSpot(hp.x, hp.z, 7, 10, (x, z) => Math.max(0, 5 - Math.hypot(x - p.x, z - p.z)) + Math.random() * 2);
    S.x = c.x; S.z = c.z; hop(e, c.x, c.z, 0.55, 1.1);
    if (S.n === 1) showBanner('THREE NOTES', line(tw), 4, { twist: 1, kicker: 'THE ORDER' });
  } else if (S.phase === 1){
    if (!ours(e)){ stopped(tw, S, e); return; }
    faceTo(e, hp.x, hp.z, dt);
    if (hopping(e, dt)) return;
    S.phase = 2; S.t = 0; S.hp = e.hp; S.len = (tw.note ?? 0.9) * diffTellMul() * (S.n === 1 ? 1.25 : 1);
  } else if (S.phase === 2){
    faceTo(e, hp.x, hp.z, dt, 4);
    const a = e.group.userData.weaponArm; if (a) a.rotation.x = -0.35 - 1.3 * Math.min(1, S.t / (S.len * 2));
    if (!ours(e) || S.hp - e.hp >= e.maxHp * (tw.chip ?? 0.012)){ stopped(tw, S, e); return; }
    if (S.t < S.len * 3) return;
    // finished: the sound goes out across the floor, and over the squad
    const R = tw.ring || {};
    ev('ring', { x: r1(p.x), z: r1(p.z), r0: 1, spd: R.spd ?? 11, len: R.len ?? 26, w: 0.8, dmg: R.dmg ?? 14, col: tw.col ?? 0xb06aff });
    S.waveT = 0; S.wave = { x: p.x, z: p.z, spd: R.spd ?? 11, len: R.len ?? 26 }; S.got = new Set();
    SFX.boom(V3(p.x, 1, p.z), 0.6); G.shake = Math.max(G.shake, 0.4);
    giveFoe(e, 0.8); over(tw, S, e);
  }
}
function wave(tw, S, dt){
  S.waveT += dt;
  const r = 1 + S.waveT * S.wave.spd;
  if (r > S.wave.len){ S.waveT = -1; return; }
  for (const a of allies){
    if (!up(a) || S.got.has(a) || a.turnT > G.gt) continue;
    const p = a.group.position;
    if (Math.hypot(p.x - S.wave.x, p.z - S.wave.z) > r) continue;
    S.got.add(a);
    const F = tw.fire || {};
    a.turnT = G.gt + (tw.turn ?? 14); a.turn = { dmg: F.dmg ?? 5, every: F.every ?? 1.2 }; a.turnFire = 1.0; a.sung = true; a.sungAt = G.gt;
    burst(V3(p.x, 1.6, p.z), tw.col ?? 0xb06aff, 12, 3, 2, 0.6); floater(V3(p.x, 2.6, p.z), 'TURNED · GET TO HIM', '#d0a0ff', 'key');
  }
}
function stopped(tw, S, e){ openFoe(e, tw.open ?? 2.6, 'CUT SHORT'); eventAll('stifle', V3(e.group.position.x, 1.7, e.group.position.z), { hz: NOTES[Math.max(0, S.note)] }); over(tw, S, e); }
function over(tw, S, e){
  S.phase = 0; S.t = 0;
  S.next = e.hp <= e.maxHp * ((TW.o && TW.o.rage) || 0.5) ? (tw.rageEvery ?? 12) : (tw.every ?? 16);
}
