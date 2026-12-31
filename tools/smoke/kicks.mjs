#!/usr/bin/env node
// NOBODY FLIES OFF A KICK, on the BUILT game stepped by hand: a kick (or the trooper's rifle bash) staggers whoever stands
// and drops whoever it kills where they stood, a kick out of a saber lock and a co-op guest's
// kicks at the host's foes included; the holstered Jedi's Force kick still throws.
// AND BOTH BLADES IN A LOCK (data/binds.js): with two sabers on either side, every one of them lies on the point where the blades meet, yours
// and the foe's, and on the other player's screen too.
// PART=solo or PART=shared runs one half.
//   npm run build && npm run smoke:kicks
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { coopPair } from '../coop-pair.mjs';

const errors = [], rows = [], PART = process.env.PART;
// a guest kicks the host's foes: what the host sees become of them (on level floor: from z 11 on there are steps, and a foe backing up them isn't thrown)
async function shared(){
  const pair = await coopPair({ port: +(process.env.PEER_PORT || 9094), errors, install: () => {
    C.hold = () => { GAME.G.spawnQueue.length = 0; for (const e of GAME.enemies) if (!e.dead && e.state !== 'spawn' && e !== C.mine) GAME.damageEnemy(e, 99999, null, 0, false, false, { launch: false }); };
    C.bring = (type, hp) => { const p = C.P().clone(), S = GAME.G.sandbox; p.set(0, 0, 2.5); GAME.G.sandbox = true; GAME.G.sbFoeForm = 'jarkai'; GAME.spawnEnemy(type, p); GAME.G.sandbox = S; GAME.G.sbFoeForm = null;   // (a duellist comes with two sabers)
      const e = C.mine = GAME.enemies.at(-1); e.maxHp = 5000; e.hp = hp; C.saw = null; return e.nid; };
    C.watch = () => { const e = C.mine, p = e.group.position; e.stunT = 0; C.saw = { hp: e.hp, x: p.x, z: p.z, far: 0, up: 0, states: [] }; };
    C.look2 = () => { C.hold(); const e = C.mine, w = C.saw; if (!e) return; if (!w){ if (!e.dead && e.state !== 'spawn' && e.state !== 'lock'){ e.stunT = 9; e.group.position.set(0, 0, 2.5); } return; }
      const p = e.group.position; w.own = w.own || !e.dead && w.states.length > 1 && /chase|windup|strike/.test(e.state); if (!w.own) w.far = Math.max(w.far, Math.hypot(p.x - w.x, p.z - w.z)); w.up = Math.max(w.up, e.rag ? e.rag.p[0].y - e.rag.s * 0.96 : p.y);   // (a limp body at its hips, as below)
      if (w.states.at(-1) !== e.state) w.states.push(e.state); };
  } });
  try {
    await pair.start('refuge', 0, ['jedi', 'jedi']);
    const { host, guest, until, each } = pair;
    await each(host, '() => { C.look2(); C.put(9, 1); }');
    for (const [what, type, hp, lock] of [['a guest\'s killing kick', 'grunt', 1], ['a guest\'s kick out of a lock', 'acolyte', 4000, true]]){
      await each(guest, '() => { C.put(0, 1); C.look({ x: 0, z: 20 }); GAME.player.stam = 999; }');
      const id = await host.evaluate(([t, h]) => C.bring(t, h), [type, hp]);
      await until(guest, `C.foe(${JSON.stringify(id)}) && C.foe(${JSON.stringify(id)}).state !== 'spawn'`, 15, 'the foe on the guest\'s screen'); await guest.waitForTimeout(400);
      if (lock){ await guest.evaluate((id) => { C.each = null; if (!GAME.duel.startLock(C.foe(id), 'mid')) throw new Error('no lock'); }, id); await until(host, `C.foe(${JSON.stringify(id)}).state === 'lock'`, 5, 'the lock on the host');
        await until(host, `C.mine.bind && C.mine.hold.k > 0.99`, 5, 'both its blades in the bind on the host\'s screen'); await host.waitForTimeout(300);
        rows.push(await host.evaluate(() => { const e = C.mine, V = C.P().constructor, off = e.group.userData.offSaber, a = new V(), b = new V(); GAME.duel.foeBlade(e, a, b); off.updateWorldMatrix(true, false);
          const far = (a, b, p) => { const v = b.clone().sub(a), k = Math.max(0, Math.min(1, p.clone().sub(a).dot(v) / v.lengthSq())); return a.clone().addScaledVector(v, k).distanceTo(p); };
          return { what: 'a guest\'s lock with a foe in Jar\'Kai, as the host sees it', want: 2, blades: off.visible ? 2 : 1, far: +Math.max(far(a, b, e.bind.p.at), far(off.localToWorld(new V(0, -0.16, 0)), off.localToWorld(new V(0, -1.28, 0)), e.bind.p.off)).toFixed(2) }; })); }
      await host.evaluate(() => C.watch());
      await guest.evaluate(() => { for (const t of ['keydown', 'keyup']) document.dispatchEvent(new KeyboardEvent(t, { key: 'e', bubbles: true })); });
      await host.waitForTimeout(2500);
      rows.push(await host.evaluate((what) => { const w = C.saw, e = C.mine; return { what, hit: e.hp < w.hp, dead: e.dead, far: +w.far.toFixed(2), up: +w.up.toFixed(2), states: w.states.join(' ') }; }, what));
    }
  } finally { await pair.close(); }
}
// (the two halves one after the other: five games open at once take no less time, and on a slow machine the co-op pair were still loading when their two minutes ran out)
if (PART !== 'solo') await shared();
const browser = await launchSimBrowser();
try {
  await Promise.all((PART === 'shared' ? [] : ['jedi', 'trooper', 'mando']).map(async (hero) => {
    const page = await steppedPage(browser, hero, errors);
    rows.push(...await page.evaluate((hero) => {
      const { G, player: h, enemies, duel } = GAME, V = h.group.position.constructor, out = [];
      G.sandboxGod = true;
      const key = (k) => { for (const t of ['keydown', 'keyup']) document.dispatchEvent(new KeyboardEvent(t, { key: k, bubbles: true })); };
      const step = (n = 1) => { for (let i = 0; i < n; i++){ h.hp = 999; h.stam = 999; h.force = 999; h.jet = 100; T.step(1); } };
      const foe = (type, z = 1.5) => {
        GAME.sandboxClear(); G.spawnQueue.length = 0; step(90);
        h.group.position.set(0, 0, 0); h.vel.set(0, 0, 0); h.moveVel.set(0, 0, 0); h.vy = 0; G.yaw = 0; G.pitch = 0.08; G.hitstop = 0; G.slowmo = 1; G.slowmoT = 0;
        GAME.spawnEnemy(type, new V(0, 0, z), {}); const e = enemies.at(-1);
        for (let i = 0; i < 400 && e.state === 'spawn'; i++) step();
        h.group.position.set(0, 0, 0);   // (yaw 0 looks along +z)
        e.group.position.set(0, 0, z); e.group.rotation.y = Math.PI; e.state = 'chase'; e.vel.set(0, 0, 0); e.nudge = null; e.give = null;
        return e;
      };
      // how far the blow carried it, how high, and what became of it
      const watch = (what, e, blow, throws) => {
      // (up: a limp body is measured at its hips, from where they were as it went limp, since its root swings up as it goes over)
        const from = e.group.position.clone(), hp = e.hp; let far = 0, up = 0, own = false, hips = null; const states = [];
        blow();
        for (let i = 0; i < 75; i++){ step(); const p = e.group.position; own = own || !e.dead && i > 5 && /chase|windup|strike/.test(e.state);   // (back on its own feet: where it walks from here is its business)
          if (!own) far = Math.max(far, Math.hypot(p.x - from.x, p.z - from.z)); if (e.rag) hips ??= e.rag.p[0].y; up = Math.max(up, e.rag ? e.rag.p[0].y - hips : p.y - from.y); if (states.at(-1) !== e.state) states.push(e.state); }
        out.push({ what: hero + ': ' + what, hit: e.hp < hp, dead: e.dead, far: +far.toFixed(2), up: +up.toFixed(2), states: states.join(' '), throws: !!throws });
      };
      const E = () => key('e');
      for (const type of hero === 'mando' ? ['grunt', 'brute'] : ['grunt', 'brute', 'acolyte']){   // (a duellist turns his fists)
        let e = foe(type); e.hp = e.maxHp = 5000; watch('a blow on a standing ' + type, e, E);
        e = foe(type); e.hp = 1; watch('a killing blow on a ' + type, e, E);
      }
      if (hero === 'jedi'){
        const echo = foe('grunt'); echo.hp = 12; h.boon = { ...(h.boon || {}), echo: true }; watch('a kick whose echo kills', echo, E); h.boon.echo = false;
        for (const kind of ['mid', 'high', 'low', 'body']) for (const worn of [0, 1]){
          const e = foe('acolyte'); e.hp = e.maxHp = 5000; if (worn) e.posture = e.dp.posture - 1;
          if (!duel.startLock(e, kind)) throw new Error('no lock');
          step(5); watch('kicked out of a ' + kind + ' lock' + (worn ? ', guard worn down' : ''), e, E);
        }
        const last = foe('acolyte'); last.hp = 1; duel.startLock(last, 'mid'); step(5); watch('killed by the kick out of a lock', last, E);
        // how far (m) the furthest blade in the lock is from where they all meet
        const apart = (e, on = e.bind && e.bind.p) => { const u = e.group.userData, d = h.deflectAnim, P = on || { at: d.contact, off: d.contact }, seg = f => { const a = new V(), b = new V(); return f(a, b) ? [a, b] : null; };
          const far = (s, p) => { const v = s[1].clone().sub(s[0]), k = Math.max(0, Math.min(1, p.clone().sub(s[0]).dot(v) / v.lengthSq())); return s[0].clone().addScaledVector(v, k).distanceTo(p); }, off = u.offSaber && u.offSaber.visible && u.offSaber;
          if (off) off.updateWorldMatrix(true, false);
          const all = [[seg((a, b) => duel.bladeSegment(a, b)), P.at], [seg((a, b) => duel.offBladeSegment(a, b)), P.off], [seg((a, b) => duel.foeBlade(e, a, b)), P.at], [off && [off.localToWorld(new V(0, -0.16, 0)), off.localToWorld(new V(0, -1.28, 0))], P.off]].filter(x => x[0]);
          return { blades: all.length, far: +Math.max(...all.map(x => far(...x))).toFixed(2) }; };
        for (const [mine, theirs, blades] of [['niman', 'jarkai', 3], ['shien', 'jarkai', 3], ['jarkai', 'niman', 3], ['jarkai', 'jarkai', 4], ['jarkai', null, 3]]){
          GAME.setLoadout([mine, null, null]); GAME.switchStance(mine, true); step(60);
          for (const kind of ['mid', 'high', 'low', 'body']){
            G.sbFoeForm = theirs; const e = foe(theirs ? 'acolyte' : 'duelist'); G.sbFoeForm = null; e.hp = e.maxHp = 5000;   // (no form: a MagnaGuard and its staff)
            if (!duel.startLock(e, kind)) throw new Error('no lock');
            for (let i = 0; i < 45; i++){ duel.LOCK.t = 0.2; duel.LOCK.next = 9; duel.LOCK.bal = 0; step(); }
            out.push({ what: 'a ' + kind + ' lock, ' + mine + ' against ' + (theirs || 'a staff'), want: blades, ...apart(e) }); duel.endLock();
          }
        }
        key('4'); step(40); if (!h.holstered) throw new Error('not holstered');
        const e = foe('grunt'); e.hp = 1; watch('the FORCE kick, killing', e, E, true);
      }
      return out;
    }, hero));
    await page.close();
  }));
} finally { await browser.close(); }

// a step back, a stagger's stumble and a body settling: never off the ground, never across the floor (a thrown body went 4 to 18 m, or half a metre up)
const FAR = 3.2, UP = 0.3; let bad = 0;
for (const r of rows){
  if (r.want){ const ok = r.blades === r.want && r.far < 0.13; if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + r.what + ': ' + r.blades + ' blades meet within ' + r.far + ' m'); continue; }
  const ok = r.hit && (r.throws ? r.far > FAR : r.far <= FAR && r.up <= UP); if (!ok) bad++;
  console.log((ok ? 'PASS ' : 'FAIL ') + r.what + ': ' + r.far + ' m back, ' + r.up + ' m up (' + r.states + ')' + (r.dead ? ' dead' : '') + (r.hit ? '' : ' NOT HIT'));
}
for (const e of errors) console.log('ERROR ' + e);
console.log('\nKICKS SMOKE: ' + (bad || errors.length ? 'FAILED' : 'PASSED'));
process.exit(bad || errors.length ? 1 : 0);
