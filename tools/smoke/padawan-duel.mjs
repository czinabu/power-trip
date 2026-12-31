// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// YOUR PADAWAN IN A DUEL (src/allies/padawan-duel.js, src/data/padawan-duel.js), on the BUILT game stepped by hand: Tavi works
// the flank by what you do, answers the call, picks their own form, and never wins the duel for you.   ONLY='the call' runs the plays with that in the name
//   npm run build && npm run smoke:padawan
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const ONLY = process.env.ONLY, errors = [], browser = await launchSimBrowser();
let bad = 0;
const setup = () => {
  const { G, squad, enemies, player } = GAME, now = () => GAME.APPRENTICE.apprenticeNow(), V = (x, y, z) => T.P().clone().set(x, y, z);
  window.D = {
    F: () => GAME.padawanNow(), a: () => now().ally, V,
    // a named duellist in the middle of the room, you in front of it, Tavi at your side. It stands and guards unless `free`
    duel(o = {}){
      T.clear(); G.spawnQueue.length = 0; T.step(40); T.tough = true; player.blockHeld = false; T.put(0, 5); G.yaw = Math.PI;
      T.need(T.until(() => now().ally, 300), 'Tavi never came');
      const a = now().ally; a.hp = a.maxHp; a.group.position.set(1.5, 0, 7);
      if (o.boss){ GAME.spawnBoss(); T.until(() => GAME.finale, 60); const b = GAME.finale; b.group.position.set(0, 0, 0); D.e = b; }
      else { GAME.spawnEnemy('acolyte', V(0, 0, 0), {}); const e = D.e = enemies.at(-1); e.champion = true; e.hp = e.maxHp = 2000; e.name = 'THE TEST'; }
      const F = D.F(); F.callAt = -99; F.nextAt = 0; F.coverAt = G.gt + (o.cover ? 0 : 999); F.drewAt = o.draw ? -99 : G.gt + 999; F.hits = F.blocked = 0; F.foe = null; F.last = D.e; F.took = new WeakMap();
      D.free = !!o.free || !!o.boss; D.up = 0; return D.e;
    },
    // it stands facing you, guard up, every frame
    hold(d = 2.6){ const e = D.e, a = now().ally; if (a) a.hp = a.maxHp; if (D.free) return; if (!(e.drawT > G.gt)){ e.state = 'chase'; e.stunT = 0; e.token = null; e.group.position.set(0, 0, 0); e.group.rotation.y = Math.atan2(T.P().x, T.P().z); } if (d) T.put(0, d); },
    // cutting at it, for real (from `hold(4.6)` the blade falls short, so what it loses is Tavi's doing)
    swing(){ if (D.up++ % 40 === 0) T.down(); else if (D.up % 40 === 4) T.up(); },
    // how far round it Tavi is from you (0 beside you, 180 its back)
    round(){ const q = D.e.group.position, p = now().ally.group.position, h = T.P(), w = Math.atan2(p.x - q.x, p.z - q.z) - Math.atan2(h.x - q.x, h.z - q.z); return Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) * 57.3; },
    off: () => Math.hypot(now().ally.group.position.x - D.e.group.position.x, now().ally.group.position.z - D.e.group.position.z),
  };
  GAME.APPRENTICE.apprenticeDef('jedi'); const p = GAME.PROFILE.profileOf('jedi'); p.sides = { ...(p.sides || {}), 'side:ledger-child': 1 }; GAME.APPRENTICE.apprenticeMet('jedi'); 
  if (!GAME.APPRENTICE.takeApprentice('jedi')) throw new Error('could not take Tavi on');
  GAME.startSandbox(); G.mode = 'play'; G.paused = false; T.step(60);
};
const PLAYS = {
  'waits out on its side while you circle': () => { D.duel(); T.until(() => D.F().foe, 200, () => D.hold(4.8)); T.need(D.F().foe === D.e, 'not in on it'); T.step(300, () => D.hold(4.8)); const r = D.round(); T.need(r > 70 && r < 125, 'round ' + r.toFixed(0)); T.need(D.F().hits + D.F().blocked === 0, 'cut with nothing to cut on'); T.need(D.off() < 5.5, 'too far: ' + D.off()); },
  'goes behind and cuts while you press its guard': () => { const e = D.duel(); T.step(120, () => D.hold()); const h = e.hp; let n = 0; T.need(T.until(() => D.F().hits > 0, 900, () => { D.hold(4.6); D.swing(); }), 'no cut: ' + D.F().mode + ' round ' + D.round()); T.need(D.round() > 100, 'from the front: ' + D.round()); T.need(e.hp < h && e.posture > 0, 'nothing came of it: ' + (h - e.hp) + ', strain ' + e.posture);  },
  'cuts behind it while you hold its swings': () => { const e = D.duel(); T.step(120, () => D.hold()); T.need(T.until(() => D.F().hits > 0, 900, () => { D.hold(); e.state = 'windup'; e.st = 0.5; GAME.player.blockHeld = true; }), 'no cut'); GAME.player.blockHeld = false; },
  'straight in when you break it open': () => { const e = D.duel(); T.step(200, () => D.hold()); T.until(() => D.F().mode === 'wait' && G0() > D.F().nextAt, 300, () => D.hold()); const t = G0(); T.need(T.until(() => D.F().hits > 0, 150, () => { D.hold(); e.state = 'stagger'; e.st = 1; }), 'too slow'); T.note('in ' + (G0() - t).toFixed(1) + ' s'); },
  'gives ground when it turns on them': () => { const e = D.duel(); T.step(200, () => D.hold()); const a = D.a(); T.step(150, () => { D.hold(); e.group.position.set(0, 0, 0); e.state = 'chase'; e.drawBy = a; e.drawT = GAME.G.gt + 1; e.allyTgt = a; e.group.rotation.y = Math.atan2(a.group.position.x, a.group.position.z); }); T.need(D.F().mode === 'back' && D.off() > 3.6, D.F().mode + ' at ' + D.off().toFixed(1)); },
  'comes in at its side when you are badly hurt, never between you': () => { const e = D.duel({ cover: true }); T.tough = false; GAME.player.hp = 25; T.need(T.until(() => D.F().mode === 'cover', 200, () => { D.hold(3.5); GAME.player.hp = 25; }), 'stayed out'); let low = 180; T.need(T.until(() => { if (D.off() < 3.5) low = Math.min(low, D.round()); return D.off() < 2.6; }, 200, () => { GAME.player.hp = 25; T.put(0, 3.5); }), 'never came in: ' + D.off()); T.need(low > 40, 'in front of you: ' + low); T.need(e.drawBy === D.a(), 'it did not turn'); T.tough = true; },
  'the call: in at once, and its eyes come round': () => { const e = D.duel(); T.step(200, () => D.hold(4.8)); T.key('t', 'KeyT'); T.need(D.F().callFoe === e, 'not called'); T.step(5); const H = document.getElementById('squadhud').textContent; T.need(/FLANK \d+S/.test(H) && /TAVI/.test(H) && !/ORDERS|GRENADE/.test(H), 'the panel says ' + H); T.need(T.until(() => D.F().hits + D.F().blocked > 0, 240, () => D.hold(4.8)), 'never got there'); T.need(D.F().hits > 0, 'it met the blade'); T.need(T.until(() => e.allyTgt === D.a(), 60), 'it never turned'); const at = D.F().callAt; T.step(30); T.key('t', 'KeyT'); T.need(D.F().callAt === at, 'called twice running'); T.need(T.until(() => !e.allyTgt, 400), 'it never came back to you'); },
  'the call: at a trooper, and back to you': () => { T.clear(); GAME.G.spawnQueue.length = 0; T.step(60); T.put(0, 5); GAME.G.yaw = Math.PI; GAME.G.pitch = 0; GAME.spawnEnemy('blaster', D.V(0, 0, -5), {}); const e = GAME.enemies.at(-1); e.hp = e.maxHp = 9e3; T.step(120, () => T.put(0, 5)); T.key('t', 'KeyT'); T.need(D.a().mark === e, 'no mark on it'); T.clear(); T.step(30); T.key('t', 'KeyT'); T.need(!D.a().mark, 'the mark stayed'); },
  'never the kill, nor much of it, nor the break': () => { const e = D.duel(); let broke = 0; T.step(5400, () => { D.hold(4.6); D.swing(); if (e.state === 'stagger') broke++; if (e.posture > 0) e.postureAt = GAME.G.gt; });  const took = (e.maxHp - e.hp) / e.maxHp; T.note('took ' + (took * 100).toFixed(1) + '% in 90 s, ' + D.F().hits + ' cuts'); T.need(!e.dead && took <= 0.081, 'took ' + took); T.need(!broke, 'broke its guard alone'); e.hp = e.maxHp * 0.05; D.F().took = new WeakMap(); T.step(1200, () => { D.hold(4.6); D.swing(); });  T.need(!e.dead, 'killed it'); },
  'a final boss: on his flank, clear of his moves': () => { const e = D.duel({ boss: true }); T.need(T.until(() => D.F().foe === e, 900, () => { D.hold(0); T.put(e.group.position.x, e.group.position.z + 3); }), 'never in on him'); let worst = null, clear = 0; const modes = new Set(); T.step(2400, () => { const q = e.group.position; D.hold(0); T.put(q.x + Math.sin(e.group.rotation.y) * 3, q.z + Math.cos(e.group.rotation.y) * 3); modes.add(D.F().mode); if (D.F().mode === 'clear') clear++; if (e.allyTgt) worst = 'he turned on Tavi'; }); T.need(!worst, worst); T.need(D.F().hits > 0, 'never cut him: ' + [...modes]); T.note(D.F().hits + ' cuts, ' + [...modes].join(' ')); T.clear(); GAME.sandboxClear && GAME.sandboxClear(); },
  'picks their own form, whatever you hold': () => { D.duel(); const now = () => GAME.APPRENTICE.apprenticeNow(), G = GAME.G, held = () => now().ally.hb.S.g.stance;
    const foes = (kind, n, r) => { T.clear(); G.spawnQueue.length = 0; T.step(400); const p = D.a().group.position; for (let i = 0; i < n; i++) GAME.spawnEnemy(kind, D.V(p.x + Math.sin(i * 6.28 / n) * r, 0, p.z + Math.cos(i * 6.28 / n) * r), {});
      T.until(() => !GAME.enemies.some(e => !e.dead && e.state === 'spawn'), 200); };   // (up out of the ground: `T.clear` leaves one still rising, and Tavi may be in the right form already)
    const was = G.loadout.slice(), all = G.stanceUnlocked; G.loadout = ['shiicho', 'makashi', 'soresu']; G.stanceUnlocked = { ...all, makashi: true, soresu: true };
    const wait = (id, f) => { T.need(T.until(() => now().forms.form === id, 1500, () => { D.a().hp = D.a().maxHp; for (const e of GAME.enemies) e.hp = e.maxHp; f && f(); }), 'never took ' + id + ', but ' + now().forms.form); T.need(held() === id, 'not dressed for ' + id); };
    foes('grunt', 5, 3); wait('shiicho'); const dmg = D.a().role.dmg;
    // (a form of its own that neither helps nor hurts: against one that beats Makashi, Tavi may well leave it be)
    const even = () => { D.e.ff = 'soresu'; D.hold(); };
    D.duel(); wait('makashi', even); T.need(D.a().role.dmg > dmg, 'the form does nothing for them');
    const mine = G.stance; for (const id of ['shiicho', 'soresu']){ G.stance = id; T.step(60, even); T.need(held() === 'makashi', 'followed your ' + id); } G.stance = mine;
    foes('blaster', 4, 14); wait('soresu', () => { const p = D.a().group.position; GAME.enemies.forEach((e, i) => e.group.position.set(p.x + Math.sin(i * 1.57) * 14, 0, p.z + Math.cos(i * 1.57) * 14)); });
    G.loadout = ['shiicho', null, null]; T.need(now().forms.three.join() === 'shiicho,makashi,soresu', 'not three: ' + now().forms.three); G.loadout = was; G.stanceUnlocked = all; },
};
const page = await steppedPage(browser, 'jedi', errors);
const boot = await page.evaluate(`(() => { window.G0 = () => GAME.G.gt; try { (${setup})(); return null; } catch(e){ return e.stack; } })()`);
if (boot){ console.log('FAIL setup · ' + boot); bad++; }
else for (const [name, fn] of Object.entries(PLAYS)){
  if (ONLY && !name.includes(ONLY)) continue;
  const err = await page.evaluate(`(() => { T.notes.length = 0; try { (${fn})(); return null; } catch(e){ return e.message; } finally { T.tough = true; } })()`);
  if (err) bad++;
  console.log((err ? 'FAIL ' : 'ok   ') + name + (err ? ' · ' + err : '') + ((await page.evaluate(() => T.notes.join(' · '))) ? ' · ' + await page.evaluate(() => T.notes.join(' · ')) : ''));
}
await browser.close();
for (const e of [...new Set(errors)].slice(0, 6)){ console.log('FAIL page error: ' + e); bad++; }
console.log(bad ? `\n${bad} failed` : '\nall good');
process.exit(bad ? 1 : 0);
