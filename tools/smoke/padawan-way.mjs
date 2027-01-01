// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// YOUR PADAWAN STAYS OUT OF YOUR WAY, on the BUILT game stepped by hand: you and Tavi against one foe that fights back, while
// you circle it, close in, cut and fall back. How long is Tavi between you and it?   The two that turn the fight
// round are played, and one that falls short plays four rounds more: once in dozens Tavi is held up in front of you for half
// a second, which is a fault only if it keeps happening; CASES=. plays all of them, CASES='^named' some · VERIFY=0 only measures
//   npm run build && npm run smoke:padawan-way
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
const errors = [], browser = await launchSimBrowser();
const page = await steppedPage(browser, 'jedi', errors);
const rows = await page.evaluate(({ only, seeds }) => {
  const { G, player, enemies } = GAME, a = () => GAME.APPRENTICE.apprenticeNow().ally, out = [];
  const pf = GAME.PROFILE.profileOf('jedi'); pf.sides = { ...(pf.sides || {}), 'side:ledger-child': 1 };
  GAME.APPRENTICE.apprenticeMet('jedi'); GAME.APPRENTICE.takeApprentice('jedi');
  GAME.startSandbox(); G.mode = 'play'; G.paused = false; T.step(60); T.need(T.until(a, 300), 'Tavi never came');
  const MAX = 5000, max0 = player.maxHp, cam = GAME.camera || GAME.gfx.camera;   // (so much that no blow ends it; hurt is a share of it)
  const squad = GAME.squad.allies;
  for (let i = squad.length - 1; i >= 0; i--) if (squad[i] !== a()){ const m = squad[i]; m.group.parent?.remove(m.group); squad.splice(i, 1); }
  // where you stand from it (m), how fast you go round it (rad/s), and whether you cut, second by second
  const PLAYS = { circle: t => [4.2, 0.7, 0], press: t => [2.4, 0.15, 1], 'turn back': t => [3.4, Math.floor(t / 2.5) % 2 ? 1 : -1, t % 5 < 1], 'fall back': t => t % 9 < 5 ? [2.6, 0.2, 1] : [8.5, 0, 0] };
  const KINDS = { plain: ['acolyte'], named: ['acolyte', true], hurt: ['acolyte', true, 0.3], 'plainly hurt': ['acolyte', false, 0.3] };
  for (const [kn, [type, champ, hp]] of Object.entries(KINDS)) for (const [pn, play] of Object.entries(PLAYS)){
    if (!new RegExp(only || 'back$').test(kn + ' ' + pn)) continue;
    const r = { name: kn + ' · ' + pn, front: 0, n: 0, crowd: 0, view: 0, arc: 0, down: 0, longest: 0, rounds: 0, long: 0, by: {}, cuts: 0, stuck: 0 };
    for (let s = 1, last = seeds; s <= last; s++){ const was0 = r.longest; r.longest = 0;
      let seed = s * 447; const rnd = Math.random; Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
      T.clear(); G.spawnQueue.length = 0; T.step(60); T.put(0, 5); G.yaw = Math.PI;
      let e; const next = (x, z) => { for (const o of enemies) o.dead = true; GAME.spawnEnemy(type, T.P().clone().set(x, 0, z), {}); e = enemies.at(-1); e.hp = e.maxHp = 9e4; if (champ){ e.champion = true; e.name = 'THE TEST'; } T.until(() => e.state !== 'spawn', 300); };
      next(0, 0); a().group.position.set(1.5, 0, 7); a().seekT = 0;
      const F = GAME.padawanNow(); Object.assign(F, { foe: null, other: null, callFoe: null, coverAt: 0, coverT: 0, nextAt: 0, fought: false });
      T.tough = false; player.maxHp = MAX; let skip = 90, run = 0, atk = false, was = 0;
      for (let i = 0; i < 1100; i++){
        if (e.dead || !enemies.includes(e)){ const o = e.group.position; next(o.x, o.z); skip = i + 60; }   // (a finisher ends it, whatever its health: the next one)
        e.hp = e.maxHp; const q = e.group.position, h = T.P(), [d, w, cut] = play(i / 60), an = Math.atan2(h.x - q.x, h.z - q.z) + w / 60, hd = Math.hypot(h.x - q.x, h.z - q.z);
        // (a step at a time, at a run's pace, stopped by bodies as your own feet are)
        const nd = hd + Math.max(-0.09, Math.min(0.09, d - hd));
        h.x = q.x + Math.sin(an) * nd; h.z = q.z + Math.cos(an) * nd; G.yaw = an + Math.PI;
        const near = Math.hypot(h.x, h.z) > 16; if (near){ const k = 0.1; h.x -= h.x * k / 16; h.z -= h.z * k / 16; }
        player.hp = MAX * (hp || 1); a().hp = a().maxHp;
        if (cut && i % 30 === 0) T.down(); else if (i % 30 === 4) T.up();
        T.step(1);
        if (i < skip || e.dead) continue;
        const p = a().group.position, H = T.P(), Q = e.group.position, vx = Q.x - H.x, vz = Q.z - H.z, L = Math.hypot(vx, vz) || 1, along = ((p.x - H.x) * vx + (p.z - H.z) * vz) / L, off = Math.abs((p.x - H.x) * vz - (p.z - H.z) * vx) / L;
        const front = along > 0.2 && along < L && off < 1;
        r.n++; if (front){ r.front++; run++; const mo = F.foe ? 'duel ' + F.mode : a().target !== e ? 'no target' : a().padawanFlankActive ? 'shared ' + (a().padawanFlank?.mode) + (a().hb?.S.state.atkT > 0 ? ' cutting' : '') : 'other'; r.by[mo] = (r.by[mo] || 0) + 1; r.longest = Math.max(r.longest, run); } else run = 0;
        const sep = Math.hypot(p.x - H.x, p.z - H.z); if (sep < 1.2) r.crowd++;
        if (sep < 2.4 && along / sep > 0.77) r.arc++;   // in the sweep of your own cuts
        const C = cam.position, cx = Q.x - C.x, cz = Q.z - C.z, cl = Math.hypot(cx, cz) || 1, ca = ((p.x - C.x) * cx + (p.z - C.z) * cz) / cl, co = Math.abs((p.x - C.x) * cz - (p.z - C.z) * cx) / cl;
        if (ca > 0.3 && ca < cl && co < 0.55) r.view++;   // hiding it from the camera
        if (player.downed || G.mode !== 'play') r.down++;
        const at = a().hb?.S.state.atkT > 0; if (at && !was) r.cuts++; was = at;
      }
      T.up(); T.tough = true; player.maxHp = max0; player.hp = max0; Math.random = rnd;
      r.rounds++; if (r.longest > 36) r.long++; r.longest = Math.max(was0, r.longest);
      if (s === 1 && last === 1 && (r.long || r.front > 0.04 * r.n)) last = 5;
    }
    out.push(r);
  }
  return out;
}, { only: process.env.CASES || '', seeds: +(process.env.SEEDS || 1) });
await browser.close();
let bad = 0;
if (process.env.VERIFY !== '0' && !process.env.CASES && rows.reduce((n, r) => n + r.cuts, 0) < 14){ console.log('FAIL Tavi stays out of it: hardly a cut'); bad++; }
for (const r of rows){
  const pc = 100 * r.front / r.n, fail = process.env.VERIFY !== '0' && (pc > 4 || r.long > (r.rounds > 1 ? 1 : 0)); if (fail) bad++;
  console.log((fail ? 'FAIL ' : 'ok   ') + r.name.padEnd(24) + ' in front ' + pc.toFixed(1).padStart(5) + '%, longest ' + (r.longest / 60).toFixed(1) + ' s, view ' + (100 * r.view / r.n).toFixed(1) + '%, in your sweep ' + (100 * r.arc / r.n).toFixed(1) + '%, down ' + r.down + ', crowding ' + (100 * r.crowd / r.n).toFixed(1) + '%, ' + r.cuts + ' cuts' + (r.rounds > 1 ? ', ' + r.rounds + ' rounds, ' + r.long + ' with a long stand' : '') + ' ' + JSON.stringify(r.by));
}
for (const e of [...new Set(errors)].slice(0, 6)){ console.log('FAIL page error: ' + e); bad++; }
console.log(bad ? `\n${bad} failed` : '\nall good');
process.exit(bad ? 1 : 0);
