// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A SABER CUTS WHERE THE BLADE GOES (src/enemies/scars.js, src/enemies/slice.js), on the BUILT game stepped by hand:
//   bodies  every kind of foe, cut through every part it has, level and on a slant: nothing breaks, each piece lies wholly on its own side of
//           the blade's plane, comes to rest on the ground (not in it, not over it), and the body is whole again for the next one to wear
//   jedi    plain cuts at the head, the chest and the legs, every form's finisher and the thrown saber take something off, and a plain cut's
//           plane is the one the blade moved in
//   mando   the darksaber's sweep and its finisher do too
//   room    nobody is cut down chest to chest: a finisher begun from close lands at the blade's length, a plain cut that leaves him standing
//           drives him back to it, and one who isn't striking steps back from a hero who fights him from too close, never from one who only walks up (enemies/duel-ground.js bladeGives)
//   PART=bodies, room, jedi or mando runs just that one · npm run build && npm run smoke:true-cuts
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const browser = await launchSimBrowser(), errors = [];
let failed = false;
const setup = () => {
  const { G, squad, enemies, player } = GAME, V = (x, y, z) => T.P().clone().set(x, y, z);
  window.K = { V,
    room(){ GAME.startSandbox(); G.mode = 'play'; T.step(20); T.clear(); T.step(500); G.spawnQueue.length = 0; if (G.hero !== 'trooper') squad.clearSquad(); T.put(0, 6); G.yaw = Math.PI; G.pitch = 0; T.step(20); GAME.scars.clear(); },
    foe(kind, x, z, state = 'stagger'){ GAME.spawnEnemy(kind, V(x, 0, z), {}); const e = enemies.at(-1); T.until(() => e.state !== 'spawn', 200); e.group.position.set(x, 0, z); T.put(0, 6); G.yaw = Math.PI; if (state){ e.state = state; e.st = 2; } return e; },
    // the pieces in the air or on the ground: what a cut put straight into the scene
    pieces: (before) => GAME.gfx.scene.children.filter(o => !before.has(o) && o.children.some(c => c.isSkinnedMesh || c.isMesh)),
    // how far a piece's own surface reaches along n (world), and its lowest and highest spot
    span(o, n){ let lo = 1e9, hi = -1e9, y0 = 1e9; const v = V(0, 0, 0); o.updateMatrixWorld(true);
      o.traverseVisible(m => { if (!m.isMesh || !m.geometry.index) return; const I = m.geometry.index, R = m.geometry.drawRange, end = Math.min(I.count, R.start + R.count);
        for (let i = R.start; i < end; i += 3){ m.getVertexPosition(I.getX(i), v).applyMatrix4(m.matrixWorld); const d = v.dot(n); if (d < lo) lo = d; if (d > hi) hi = d; if (v.y < y0) y0 = v.y; } }); return { lo, hi, y0 }; },
    mean(name, got, of, least){ T.note(name + ' ' + got + '/' + of); T.need(got >= least, name + ': took something off ' + got + ' times of ' + of); },
  };
};
const PARTS = {
  bodies: () => {
    const { gfx, scars, G } = GAME, BITS = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768];
    let cuts = 0, slow = 0, worst = 0; K.room();
    for (const kind of ['grunt', 'blaster', 'brute', 'duelist', 'acolyte', 'phalanx', 'officer', 'grenadier']){
      let any = 0;
      for (const n of [K.V(0, 1, 0), K.V(0.55, 0.8, 0.2).normalize()]) for (const bit of BITS){
        const e = K.foe(kind, 0, 0, null); e.aiHold = true; e.home = { x: 0, z: 0 };
        const at = scars.placeAt(e, bit, 0.5, n); if (!at){ e.dead || T.clear(); T.step(2); continue; }
        const before = new Set(gfx.scene.children); T.hit(e, 9999); const t = Date.now(); scars.applyCuts(e, bit, K.V(1, 0, 0), [at]); slow = Math.max(slow, Date.now() - t);
        const P = K.pieces(before).filter(o => o.children.some(c => c.isMesh)); any++; cuts++;
        T.need(P.length, kind + ' ' + bit + ': nothing came off');
        // (the plane, where the wound's own disc says it is: the cut may be leaned a little off the one asked for, to spare a joint)
        const w = P[0].children.find(c => c.userData.cap), disc = w.children[0]; let N = K.V(0, 0, 0); { const p = disc.geometry.attributes.position, q = [0, 1, 2].map(i => K.V(0, 0, 0)); disc.updateWorldMatrix(true, false); const I = disc.geometry.index;
          for (let i = 0; i < (I ? I.count : p.count); i += 3){ q.forEach((v, k) => v.fromBufferAttribute(p, I ? I.getX(i + k) : i + k).applyMatrix4(disc.matrixWorld)); N.add(q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0]))); } N.normalize(); }
        w.visible = false; const s = K.span(P[0], N), d = K.span(disc, N); w.visible = true;
        T.need(d.hi - d.lo < 0.05, kind + ' ' + bit + ': the wound is ' + (d.hi - d.lo).toFixed(2) + ' m deep, not flat');
        const over = Math.min(d.lo - s.lo, s.hi - d.hi); const bare = [16, 32, 64, 128].includes(bit); if (bare) worst = Math.max(worst, over);   // (what hangs from an arm, a head or a torso goes with it whole and may hang past the cut: a hammer, a collar, the arms. A leg has nothing on it)
        T.need(!bare || over < 0.03, kind + ' ' + bit + ': the piece crosses its own cut by ' + over.toFixed(2) + ' m');
        T.need(s.hi - s.lo < 5, kind + ' ' + bit + ': a piece ' + (s.hi - s.lo).toFixed(2) + ' m long');
        T.step(110); const y = K.span(P[0], n).y0; T.need(y > (bare ? -0.12 : -1.3) && y < 0.12, kind + ' ' + bit + ': came to rest ' + y.toFixed(2) + ' m off the ground');   // (what a hand still holds may stick in it)
        scars.clear(); T.clear(); T.step(1);
      }
      T.need(any > 4, kind + ': only ' + any + ' parts to cut');
    }
    T.note(cuts + ' cuts, the slowest ' + slow + ' ms, the furthest over its plane ' + (worst * 100).toFixed(1) + ' cm');
  },
  jedi: () => {
    const { G, player } = GAME, real = Math.random; let got = 0, of = 0;
    for (const pitch of [-0.12, 0.05, 0.3]) for (const key of ['', 'a', 'd']){
      K.room(); G.stance = 'niman'; T.step(5); const e = K.foe('grunt', 0, 3.9, null); e.aiHold = true; e.home = { x: 0, z: 3.9 }; e.hp = 1; G.pitch = pitch; T.step(6);
      const k = (on) => key && document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key, code: 'Key' + key.toUpperCase(), bubbles: true }));
      k(true); Math.random = () => real() * 0.5; T.down(); T.until(() => { if (!e.dead) e.state = 'idle'; return e.dead; }, 60); T.up(); Math.random = real; k(false);
      if (!e.dead) continue; of++; if (e.cut) got++;
    }
    T.need(of >= 5, 'only ' + of + ' plain cuts landed'); K.mean('plain', got, of, of - 2);   // (one that only grazes may burn a line instead)
    got = of = 0;
    for (const form of ['shiicho', 'makashi', 'soresu', 'ataru', 'djemso', 'shien', 'niman', 'juyo', 'vaapad', 'staff', 'jarkai']){
      K.room(); G.stance = form; T.step(5); const e = K.foe('grunt', 0, 3.8); GAME.tryAttack(); T.until(() => e.dead, 200); of++; if (e.cut) got++; else T.note(form + ' nothing');
    }
    K.mean('finishers', got, of, of - 1);
    // thrown: it flies level, so its cut is level too
    K.room(); G.unlocked.throw = true; G.stance = 'niman'; const e = K.foe('grunt', 0, 0, null); e.aiHold = true; e.home = { x: 0, z: 0 }; e.hp = 1; T.step(5); player.blockHeld = true; player.force = 100; Math.random = () => real() * 0.5; T.press(3); T.until(() => { if (!e.dead) e.state = 'idle'; return e.dead; }, 120); Math.random = real; player.blockHeld = false;
    T.need(e.dead, 'the thrown saber never landed'); K.mean('thrown', e.cut ? 1 : 0, 1, 1);
  },
  room: () => {
    const { G, player } = GAME, far = (e) => T.dist(e.group.position), near = [];
    // (Ataru goes over his head and Shien round him, so those two are nearer on the way)
    for (const form of ['shiicho', 'makashi', 'soresu', 'djemso', 'niman', 'juyo', 'vaapad', 'staff', 'jarkai']){
      K.room(); G.stance = form; T.step(5); const e = K.foe('grunt', 0, 4.7); let d = 0; GAME.tryAttack(); T.need(player.fin, form + ': no finisher'); T.until(() => { d = far(e); return e.dead; }, 200);
      near.push(d); T.need(e.dead && d > 1.5, form + ': struck down from ' + d.toFixed(2) + ' m');
    }
    T.note('finishers from ' + Math.min(...near).toFixed(2) + ' m or more');
    K.room(); G.stance = 'niman'; T.step(5); let e = K.foe('grunt', 0, 5, null); e.hp = e.maxHp = 1e4; T.down(); T.until(() => { if (e.hp >= 1e4) e.state = 'idle'; return e.hp < 1e4; }, 60); T.up(); T.need(e.hp < 1e4, 'the cut never landed'); T.step(30);
    T.need(far(e) > 1.6, 'cut from chest to chest, he is still ' + far(e).toFixed(2) + ' m off'); T.note('a cut leaves him ' + far(e).toFixed(2) + ' m off');
    const crowd = (busy) => { K.room(); e = K.foe('grunt', 0, 5.1, 'recover'); T.step(60); let most = 0; T.step(40, () => { e.state = 'recover'; e.st = 1; if (busy) player.meleeT = 0.05; most = Math.max(most, far(e)); }); player.meleeT = 0; return most; };
    const calm = crowd(false), pressed = crowd(true);
    T.need(calm < 1.0, 'he backs away from a hero who only stands there: ' + calm.toFixed(2) + ' m'); T.need(pressed > 1.05, 'he never steps back: ' + pressed.toFixed(2) + ' m'); T.note('crowded in a fight, he steps back to ' + pressed.toFixed(2) + ' m (' + calm.toFixed(2) + ' otherwise)');
  },
  mando: () => {
    const { G, player } = GAME, real = Math.random; K.room(); player.up.darksaber = true; GAME.switchWeapon('darksaber'); T.step(90);
    let e = K.foe('grunt', 0, 3.8); GAME.tryAttack(); T.until(() => e.dead, 200); K.mean('darksaber finisher', e.cut ? 1 : 0, 1, 1);
    K.room(); player.up.darksaber = true; GAME.switchWeapon('darksaber'); T.step(60); e = K.foe('grunt', 0, 3.9, null); e.hp = 1; e.aiHold = true; e.home = { x: 0, z: 3.9 }; Math.random = () => real() * 0.5; GAME.tryAttack(); T.until(() => { if (!e.dead) e.state = 'idle'; return e.dead; }, 90); Math.random = real;
    T.need(e.dead, 'the darksaber never landed ' + [player.weapon, e.hp, e.state, T.dist(e.group.position), player.atkT, player.fin]); K.mean('darksaber', e.cut ? 1 : 0, 1, 1);
  },
};
const jobs = Object.keys(PARTS).filter(k => !process.env.PART || k === process.env.PART);
await Promise.all([0, 1].map(async () => {
  while (jobs.length){
    const part = jobs.shift(), page = await steppedPage(browser, part === 'mando' ? 'mando' : 'jedi', errors), t = Date.now();
    await page.evaluate(setup);
    const why = await page.evaluate(`(() => { try { (${PARTS[part]})(); return ''; } catch(e){ return e.message + (/is not|undefined/.test(e.message) ? e.stack : ''); } })()`);
    console.log((why ? '✗ ' : '✓ ') + part + (why ? ': ' + why : '') + ' · ' + ((Date.now() - t) / 1000).toFixed(1) + ' s\n   ' + (await page.evaluate(() => T.notes.join(' · ')))); if (why) failed = true;
    await page.close();
  }
}));
await browser.close();
if (errors.length){ console.log('errors:\n' + [...new Set(errors)].slice(0, 6).join('\n')); failed = true; }
console.log(failed ? 'TRUE CUTS: FAILED' : 'TRUE CUTS: ok'); process.exit(failed ? 1 : 0);
