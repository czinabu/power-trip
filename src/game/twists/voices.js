// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THREE VOICES (The Gate Wakes: the Cantor): worn past each mark it goes out like a candle and three of it stand round
// you, each in a violet ring. Only one is singing. The true voice's ring beats in time, three notes and a rest, with
// the notes coming off it; the false ones' rings are still. Strike the true one and it's wide open. Strike a false one
// and it bursts where it stood (its ring says so: get out of it). Take too long and the true one comes at you out of the dark.
//   marks: [share…] of its health it goes at · wait: [first, later] seconds it sings · far: metres from you they stand ·
//   open: seconds open when it's found · burst: { dmg, r } a false one's · strike: { dmg, r } the true one's, when you
//   were too slow · col · line: { … } · name, kicker, ask, found: its words (a travelling one's: data/twist-deck.js)
import { TW, prop, line, words, ringMesh, ev, foesIn, paceOf } from './kit.js';
import { ready, takeFoe, ours, giveFoe, openFoe, faceTo, hop, hopping, openSpot, caughtAt, nearHero, worn } from './foehand.js';
import { G, player, enemies } from '../../state.js';
import { V3, rand } from '../../utils.js';
import { spawnEnemy } from '../../enemies/spawn.js';
import { removeEnemy } from '../../enemies/cleanup.js';
import { diffTellMul } from '../../data/difficulty.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { groundRing, motes } from '../../fx/ink.js';
import { event, eventAll } from '../../audio/events.js';

const NOTES = [392, 466, 349], BEAT = 0.34, BAR = BEAT * 5;   // its three notes, and a rest
const r1 = (n) => Math.round(n * 10) / 10;
const dark = (x, z, col, n = 16) => { burst(V3(x, 1.2, z), col, n, 5, 3, 0.9); burst(V3(x, 0.6, z), 0x1a0a2a, Math.ceil(n / 2), 3, 2, 1.0); };
export default {
  mood: { fill: 0.8, sun: 0.7, rim: 1.1, fog: 0x2a1440 },
  begin(){ TW.s = { phase: 0, t: 0, n: 0, mark: 0, next: 0, at: [], who: 0, fake: [], rings: [], note: -1 }; },
  update(tw, dt, ctx){
    const S = TW.s, e = ctx.foe && ctx.foe(), col = tw.col ?? 0xb06aff;
    while (S.rings.length < 3) { const m = prop(ringMesh(col, 0.09, 0.8)); m.visible = false; S.rings.push(m); }
    S.t += dt;
    if (!ctx.guest) run(tw, S, e, dt);
    TW.k = Math.max(0, Math.min(1, TW.k + (S.phase ? dt * 1.6 : -dt * 0.8)));
    // while it sings: its bars and its badge would give it away, on every screen
    const on = S.phase === 2;
    if (e) e.veil = on;
    if (ctx.guest) for (const f of enemies) if (f !== e) f.veil = on && S.at.some(a => Math.hypot(f.group.position.x - a[0], f.group.position.z - a[1]) < 1.2);   // (its echoes, on a partner's screen)
    if (S.phase === 1 && S.was !== 1 && player.lockTarget){ player.lockTarget = null; player.focusOn = false; player.lockLoose = false; }   // (and so would a lock)
    S.was = S.phase;
    S.rings.forEach((m, i) => {
      const at = S.at[i];
      m.visible = on && !!at && !at[2];
      if (!m.visible) return;
      m.position.set(at[0], 0.12, at[1]);
      if (i !== S.who){ m.scale.setScalar(1.7); m.material.opacity = 0.55; return; }
      const b = (S.t % BAR) / BEAT, k = b < 3 ? 1 - (b % 1) : 0;
      m.scale.setScalar(1.7 + 0.75 * k); m.material.opacity = 0.55 + 0.45 * k;
      const n = Math.floor(S.t / BAR) * 5 + Math.floor(b);
      if (n !== S.note){
        S.note = n;
        if (b < 3){ event('sung', V3(at[0], 1.7, at[1]), { hz: NOTES[Math.floor(b)], secs: 0.42 });
          groundRing(V3(at[0], 0, at[1]), col, 3.2, 0.5, 0.9); motes(V3(at[0], 1.9, at[1]), col, 3, 0.5); }
      }
    });
  },
  status(tw){ return TW.s.phase === 2 ? words(tw.ask, 'WHICH ONE IS SINGING?') : null; },
  snap(){ const S = TW.s; return [S.phase, r1(S.t), S.who, S.at.map(a => [r1(a[0]), r1(a[1]), a[2] ? 1 : 0])]; },
  sync(tw, w){ const S = TW.s; if (S.phase !== w[0] || Math.abs(S.t - w[1]) > 0.3) S.t = w[1]; S.phase = w[0]; S.who = w[2]; S.at = w[3]; },
  done(){ clear(TW.s); },
  end(){ clear(TW.s); },
};
function clear(S){
  for (const f of S.fake || []) drop(f);
  S.fake = []; S.phase = 0;
  for (const f of enemies) if (f.veil) f.veil = false;
  const e = S.foe; if (e) giveFoe(e);
}
// an echo has to look just like it: the tint and the blade its mission gave it too
function twin(f, e){
  const a = e.group.userData, b = f.group.userData;
  if (a.bodyMat && b.bodyMat) b.bodyMat.color.copy(a.bodyMat.color);
  if (a.bladeGlow && b.bladeGlow) b.bladeGlow.material.color.copy(a.bladeGlow.material.color);
  f.form = e.form;   // (a partner's screen colours the blade by it: net/foes.js)
}
function drop(f){
  const i = enemies.indexOf(f);
  if (i < 0 || f.dead) return;
  removeEnemy(f); enemies.splice(i, 1);
}
function run(tw, S, e, dt){
  const col = tw.col ?? 0xb06aff;
  if (!e || e.dead){ if (S.phase) clear(S); return; }
  S.foe = e;
  const p = e.group.position;
  if (S.phase === 0){
    if (G.gt < S.next || !ready(e) || !worn(S, e, tw.marks || [0.8, 0.56])) return;
    // out like a candle
    takeFoe(e, { hyper: true, ward: 0 });
    dark(p.x, p.z, col, 22); e.group.visible = false; eventAll('vanish', V3(p.x, 1.2, p.z));
    S.phase = 1; S.t = 0; S.n++;
    if (S.n === 1) showBanner(words(tw.name, 'THREE VOICES'), line(tw), 4, { twist: 1, kicker: words(tw.kicker, 'THE CHOIR') });
    return;
  }
  const h = nearHero(e), hp = h.pos;
  if (S.phase === 1){
    if (S.t < (S.n === 1 ? 1.1 : 0.7)) return;
    // three of it, all round you
    const far = tw.far ?? 7, a0 = rand(0, Math.PI * 2);
    S.who = Math.floor(Math.random() * 3); S.at = []; S.fake = [];
    for (let i = 0; i < 3; i++){
      const a = a0 + i * Math.PI * 2 / 3, c = openSpot(hp.x, hp.z, far - 1, far + 1.5, (x, z) => { const d = Math.atan2(x - hp.x, z - hp.z) - a; return (1 - Math.cos(d)) * 4 + S.at.reduce((n, q) => n + (Math.hypot(q[0] - x, q[1] - z) < 4 ? 20 : 0), 0); });
      S.at.push([c.x, c.z, 0]);
      dark(c.x, c.z, col, 10);
      if (i === S.who){ p.x = c.x; p.z = c.z; e.group.visible = true; e.ward = null; e.hyper = false; faceTo(e, hp.x, hp.z); S.hp = e.hp; continue; }
      spawnEnemy(e.type, V3(c.x, 0, c.z), { look: e.look, keep: true });
      const f = enemies[enemies.length - 1];
      f.group.scale.copy(e.group.scale); f.group.position.y = 0; twin(f, e); f.veil = true; f.echo = i;
      f.hp = f.maxHp = e.maxHp; f.hpFloor = e.maxHp * 0.5;
      if (f.dp) f.dp = { ...f.dp, block: 0, counter: 0 };
      takeFoe(f); faceTo(f, hp.x, hp.z); S.fake.push(f);   // (held as the true one is, so they stand the same)
    }
    S.phase = 2; S.t = 0; S.note = -1; S.wait = (tw.wait || [7, 5])[S.n > 1 ? 1 : 0] * diffTellMul();
  } else if (S.phase === 2){
    faceTo(e, hp.x, hp.z, dt, 5);
    p.x = S.at[S.who][0]; p.z = S.at[S.who][1];
    // a false one, struck: it bursts
    for (const f of [...S.fake]){
      const fp = f.group.position;
      faceTo(f, hp.x, hp.z, dt, 5);
      if (f.hp >= f.maxHp && ours(f) && enemies.includes(f)) continue;
      S.fake.splice(S.fake.indexOf(f), 1); S.at[f.echo][2] = 1;
      const x = S.at[f.echo][0], z = S.at[f.echo][1], B = tw.burst || {};
      drop(f); dark(fp.x, fp.z, col, 18);
      ev('blast', { x: r1(x), z: r1(z), r: B.r ?? 2.8, fuse: 0.75, dmg: B.dmg ?? 16, col, as: 'dark' });
      floater(V3(x, 2.4, z), 'AN ECHO', '#c9a2ff', 'key'); eventAll('vanish', V3(fp.x, 1.2, fp.z), { k: 0.8 });
    }
    // the true one
    if (e.hp < S.hp || !ours(e)){ found(tw, S, e); return; }
    if (S.t < S.wait) return;
    // too long: they go out, and it's on you
    for (const f of S.fake){ dark(f.group.position.x, f.group.position.z, col, 10); drop(f); }
    S.fake = []; S.at.forEach((a, i) => { if (i !== S.who) a[2] = 1; });
    const K = tw.strike || {}, v = paceOf(h);
    S.hit = { x: hp.x + v.x * 0.15, z: hp.z + v.z * 0.15, r: K.r ?? 2.6, at: G.gt + 0.63 };
    ev('blast', { x: r1(S.hit.x), z: r1(S.hit.z), r: S.hit.r, fuse: 0.75, dmg: K.dmg ?? 24, col, as: 'dark' });
    takeFoe(e, { hyper: true }); hop(e, S.hit.x, S.hit.z, 0.75, 1.6);
    S.phase = 3; S.t = 0;
  } else if (S.phase === 3){
    if (hopping(e, dt)) return;
    if (S.t < 0.8) return;
    if (caughtAt(S.hit.x, S.hit.z, S.hit.r, S.hit.at)) giveFoe(e, 0.3); else openFoe(e, 1.3, 'MISSED');
    over(S, e);
  }
}
function found(tw, S, e){
  const col = tw.col ?? 0xb06aff;
  for (const f of S.fake){ dark(f.group.position.x, f.group.position.z, col, 10); drop(f); }
  S.fake = [];
  openFoe(e, tw.open ?? 2.8, words(tw.found, 'THE TRUE VOICE'));
  foesIn(e.group.position.x, e.group.position.z, 6, (f) => { if (f !== e) f.stunT = Math.max(f.stunT || 0, 1); });
  over(S, e);
}
function over(S, e){ S.phase = 0; S.t = 0; S.next = G.gt + 6; S.at = []; e.veil = false; }
