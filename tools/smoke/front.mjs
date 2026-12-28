// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MOVING FRONT (game/front.js, data/front.js) on the BUILT game, frames stepped by hand with the drawing off.
//   field    two rows a stretch, something holding each of theirs, and only the near ones there in person
//   holders  an officer, a gun and a shield: bring each down and its row runs, and yours take the ground
//   light    the wall of light stops your bolts and lets you through · the gunner's plate turns what comes from in front
//   row      kill the row itself, and it breaks with its holder still standing
//   flank    a stretch two lines behind its neighbour gives way by itself
//   push     held: they break, and the line goes on. Left: a line lost, never the first one, and never the mission
//   charge   every stretch far enough: the army goes, the objective ends, and they hold ground through the next ones
//   trench   a line you hold (Hoth): broken on the trench, or cut off at its officer, or left: it falls back and is taken back · then the walker
//   guns     the relay's three guns: they shell you, taken they are yours, and they want them back before the army goes
//   sandbox  from the panel: it starts, is won, swept away, started again after a fall, and left behind for a mission
//   sides    an arcade contract and a remix with it, whoever's troops they are: the rows stand, and none of them wander off
//   again    a retry past it finds them in their places; another mission after it has nothing left over
// HERO=jedi|mando|trooper (each part has its own if not given), ONLY=push,flank runs just those.
//   npm run build && npm run smoke:front

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, browser = await launchSimBrowser();
const setup = () => {
  const W = () => GAME.front.state(), F = GAME.front.FRONT;
  window.K = { W, F, sec: (i) => W().sec[i], theirs: (i, k) => W().men.filter(m => m.side === 1 && m.sec === i && (k == null || m.line === k) && m.st !== 'fall' && !m.leave), ours: (i) => W().men.filter(m => m.side === 0 && m.sec === i && m.st !== 'fall'),
    begin(id = 'strike'){ T.need(T.start(id, 0), 'the front never began'); GAME.squad.clearSquad(); T.put(0, 60); F.push.first = 1e6; W().pushT = 1e6; T.step(30); },
    down(i){ const s = K.sec(i), b = s.backs[s.k]; T.need(b && b.st === 'up' && b.e, 'nothing holds ' + s.name + ' line ' + s.k); T.hit(b.e, 99999); return b; },
    takes(i, k, n = 900){ T.need(T.until(() => K.sec(i).k === k && K.sec(i).ph === 'hold', n), K.sec(i).name + ' never took line ' + k + ' (' + K.sec(i).k + ' ' + K.sec(i).ph + ')'); T.step(20); },
    // straight to a line, for what comes after it
    at(i, k){ while (K.sec(i).k < k){ K.down(i); K.takes(i, K.sec(i).k + 1); } } };
};
const PARTS = {
  field: ['jedi', () => {
    K.begin(); const w = K.W();
    T.need(w.sec.length === 3, 'three stretches');
    for (const s of w.sec){ T.need(K.ours(s.i).length >= 4 && K.theirs(s.i, 0).length >= 4, s.name + ' has no rows: ' + K.ours(s.i).length + ' / ' + K.theirs(s.i, 0).length); T.need(s.backs[0].st === 'up' && s.backs[0].e, s.name + ' held by nobody'); T.need(s.flag, 'no colours'); }
    T.need(w.men.filter(m => m.side === 1 && m.e).length <= K.F.near && w.men.some(m => m.side === 1 && !m.e), 'every one of theirs is there in person');
    const m = K.theirs(1, 0).find(m => !m.guard); T.put(m.x, m.z + 16); T.need(T.until(() => K.theirs(1, 0).some(o => o.e), 200), 'nobody turns up in person'); T.step(200);
    T.need(w.men.filter(o => o.e && !o.guard).length <= K.F.foes + 1, 'too many there in person');
    T.put(0, 60); T.need(T.until(() => K.theirs(1, 0).filter(o => o.e && !o.guard).length === 0, 1200), 'they never go back to being figures');
    T.note(w.men.length + ' men');
  }],
  holders: ['mando', () => {
    K.begin(); const kinds = new Set();
    for (const i of [0, 1, 2]){ const b = K.down(i); kinds.add(b.kind); T.step(4); T.need(K.sec(i).ph === 'break', 'the row stands without ' + b.kind); K.takes(i, 1); T.need(K.theirs(i, 0).length === 0, 'some of theirs stayed on ground they lost'); T.need(b.st === 'down' && !b.m, 'its mark is still up'); }
    T.need(kinds.size === 3, 'an officer, a gun and a shield: ' + [...kinds]);
    T.need(T.M().i === 0, 'it ended early');
  }],
  light: ['jedi', () => {
    K.begin(); const w = K.W(), V = T.P().clone(), b = w.sec.flatMap(s => s.backs.slice(0, 1)).find(b => b.kind === 'shield'), g = w.sec.flatMap(s => s.backs.slice(0, 1)).find(b => b.kind === 'gun');
    T.step(120);
    const shot = (from, to) => { const d = to.clone().sub(from).normalize(), n = GAME.bolts.length; GAME.fireBolt(from.clone(), d, 40, 10, true, true); const o = GAME.bolts[GAME.bolts.length - 1]; for (let i = 0; i < 40 && GAME.bolts.includes(o); i++) T.step(1); return o.mesh.position.z; };
    const p = b.e.group.position, wall = p.z + K.F.shield.ahead;
    T.need(Math.abs(shot(V.clone().set(p.x, 1.4, wall + 5), V.clone().set(p.x, 1.4, p.z - 20)) - wall) < 1, 'a bolt went through the light');
    for (const m of [...w.men]) if (m.side === 1 && m.sec === b.sec && m.e) m.e.hp = 1e6;
    T.put(p.x, wall + 2.5); for (let i = 0; i < 90; i++) if (T.walk(p.x, wall - 1.2, 6, 0.4)) break; T.need(T.P().z < wall - 0.5, 'the light stopped a hero');
    T.put(0, 60); T.step(10);
    const e = g.e, hp = (dir) => { const h = e.hp; GAME.damageEnemy(e, 10, V.clone().set(0, 0, dir), 0, false, false, { shot: true }); return h - e.hp; };
    e.line.gun.yaw = 0; const front = hp(-1), back = hp(1);
    T.need(front < back * 0.6, 'the plate turns nothing: ' + front + ' / ' + back);
  }],
  row: ['trooper', () => {
    K.begin('strike-exegol'); const s = K.sec(1); s.pool = 0; s.owed = 0; s.loss = [1e6, 1e6];
    const back = s.backs[0]; back.e.maxHp = back.e.hp = 1e7; T.put(back.x, back.z + 9);
    T.need(T.until(() => { for (const m of K.theirs(1, 0)) if (m.e && !m.e.dead) T.hit(m.e, 99999); s.owed = 0; return s.ph === 'break'; }, 900), 'a dead row still holds');
    K.takes(1, 1);
  }],
  flank: ['jedi', () => {
    K.begin(); K.at(1, 2); T.need(K.sec(0).k === 0, 'the left went early');
    T.need(T.until(() => K.sec(0).k >= 1 && K.sec(2).k >= 1, 1500), 'nobody was outflanked: ' + K.W().sec.map(s => s.k + s.ph));
  }],
  push: ['jedi', () => {
    K.begin(); const w = K.W(); K.at(0, 1); K.at(2, 1);
    const go = (away) => { T.put(...away); w.pushT = 0; T.need(T.until(() => w.sec.find(s => s.push), 600), 'they never push'); w.pushT = 1e6; return w.sec.find(s => s.push); };
    let s = go([-36, 60]), k = s.k; T.need(s.i !== 1, 'they push at a line nobody has taken'); T.need(T.until(() => !s.push, 3600), 'a push nobody met never ended');
    T.need(s.k === k - 1 && s.ph === 'hold' && T.M().i === 0 && GAME.G.mode === 'play', 'left alone it should cost that line and no more: ' + k + ' to ' + s.k);
    T.need(s.backs[s.k].st === 'up' || T.until(() => s.backs[s.k].st === 'up', 300), 'nobody holds what they took back');
    K.takes(s.i, 0); K.at(s.i, 1); s = go([s.i ? -36 : 36, 60]); k = s.k; let all = 0;
    T.need(T.until(() => { const p = K.theirs(s.i).filter(m => m.push); if (!s.push) return true; T.put(s.xc, w.D.ours[k] + 3); all = Math.max(all, p.filter(m => m.e).length); for (const m of p) if (m.e && !m.e.dead) T.hit(m.e, 99999); return false; }, 3000), 'the push never broke');
    T.need(all > 0, 'they push as figures nobody can touch'); T.need(s.ph === 'break' || s.k === k + 1, 'holding it should win the next line'); K.takes(s.i, k + 1);
  }],
  charge: ['mando', () => {
    K.begin(); const w = K.W(), n = () => GAME.solids.length;
    for (let k = 1; k <= w.D.need; k++) for (const i of [1, 0, 2]) if (K.sec(i).k < k && K.sec(i).ph === 'hold') K.at(i, k); else T.until(() => K.sec(i).k >= k, 900);
    T.need(T.until(() => w.fin, 600), 'the army never goes'); T.need(T.until(() => w.stage === 'after', 2400), 'the charge never ends');
    T.need(T.until(() => T.M().i === 1 && T.M().o, 1200), 'the next objective never came'); T.step(600);
    T.need(w.men.filter(m => m.side === 1).length === 0, 'some of theirs are still in the field'); T.need(w.men.filter(m => m.side === 0 && m.slot && !m.leave).length >= 10, 'nobody holds the gate with you');
    GAME.skipObjective(); T.need(T.until(() => T.M().i === 2 && T.M().o, 1200), 'no last stand'); T.step(60); T.need(w.post === 1, 'they stayed at the gate');
  }],
  trench: ['mando', () => {
    K.begin('icefront'); const w = K.W(), H = w.D.hold; T.need(w.sec.every(s => s.k === H.from && s.left === H.pushes), 'it does not begin in the trench');
    T.need(K.ours(1).filter(m => m.slot.stand && m.slot.y > 0.2).length >= 3, 'nobody is up on the firing step');
    const beat = (s) => T.need(T.until(() => { if (!s.push) return true; T.put(s.xc, w.D.ours[s.k] + 3); for (const m of K.theirs(s.i)) if (m.push && m.e && !m.e.dead) T.hit(m.e, 99999); return false; }, 1500), 'a push nobody could end');
    const next = (want) => { const p = T.P().clone(); w.pushes = 0; w.pushT = 0; T.put(want.xc, 40); T.need(T.until(() => want.push, 300), 'they never come at ' + want.name); w.pushT = 1e6; T.put(p.x, p.z); };   // (the first of all comes where you are)
    // held twice: that stretch is done, and not before
    let s = K.sec(0); T.put(0, 40); next(s); beat(s); T.need(s.k === 1 && s.ph === 'hold' && s.left === 1, 'one push should not settle it: ' + s.k + s.ph + s.left); T.step(120); T.need(s.k === 1, 'it was settled early');
    next(s); beat(s); K.takes(0, 2);
    // what sends them brought down: done at once, and whoever was on the way goes back
    s = K.sec(2); next(s); T.step(60); const b = K.down(2); T.need(b.kind === 'shield', 'who holds the right'); K.takes(2, 2); T.need(!s.push && !K.theirs(2).some(m => m.push), 'they are still coming');
    // left alone: it falls back to the rear trench, and an officer holds what they took; nothing is lost but that
    s = K.sec(1); T.put(-60, 40); next(s); T.need(T.until(() => s.k === 0, 3600), 'nobody there, and it holds'); T.need(T.M().i === 0 && GAME.G.mode === 'play', 'it cost more than the trench');
    T.need(T.until(() => s.backs[0].st === 'up', 300), 'nobody holds the trench they took'); T.step(400); T.need(K.ours(1).some(m => m.z > 26), 'they never fell back');
    K.down(1); K.takes(1, 1); T.need(!w.fin, 'over with one stretch still to come'); K.down(1);
    T.need(T.until(() => w.stage === 'after', 900), 'it never ends'); T.need(T.until(() => T.M().i === 1 && T.M().o, 1200), 'the walker never came'); T.step(300);
    T.need(K.ours(0).length + K.ours(1).length + K.ours(2).length >= 9 && !w.men.some(m => m.side === 1), 'nobody left in the trench');
  }],
  guns: ['trooper', () => {
    K.begin('lastassault'); const w = K.W(); T.need(w.sec.every(s => s.backs[0].kind === 'battery' && s.backs[0].st === 'up'), 'three guns, and somebody at each'); GAME.player.hp = 1e6;
    const g = w.sec[1].backs[0], A = GAME.shared.spreadAt(0, 1); T.need(Math.hypot(g.x - A[0], g.z - A[1]) < 0.1, 'the gun is not where the map put it');
    for (const i of [1, 0, 2]){ K.down(i); K.takes(i, 1); T.need(!w.fin, 'the army goes before they have tried for the guns'); }
    T.step(300); T.need(!w.fin && w.pushes < w.D.tries, 'it was over with the guns');
    for (let n = 0; n < w.D.tries; n++){ T.put(0, -34); w.pushT = 0; T.need(T.until(() => w.sec.some(s => s.push), 600), 'they never want one back'); const s = w.sec.find(s => s.push);
      T.need(T.until(() => { if (!s.push) return true; T.put(s.xc, w.D.ours[s.k] - 3); for (const m of K.theirs(s.i)) if (m.push && m.e && !m.e.dead) T.hit(m.e, 99999); return false; }, 1500), 'a push nobody could end'); }
    T.need(T.until(() => w.fin && w.fin.go, 900), 'the army never goes'); T.need(T.until(() => w.stage === 'after', 2400), 'the charge never ends');
    T.need(T.until(() => T.M().o && T.M().o.kind === 'hold', 1200), 'no lift door'); T.step(400); T.need(w.men.filter(m => m.side === 0 && !m.leave).length >= 6, 'nobody holds the door with you');
  }],
  sandbox: ['jedi', () => {
    GAME.startSandbox(); const n = GAME.solids.length; GAME.front.sandbox();
    T.need(T.until(() => GAME.G.mode === 'play', 300), 'no sandbox'); const w = K.W();
    T.need(w.on && w.D && K.theirs(1, 0).length >= 4, 'the panel starts nothing');
    T.step(120); GAME.front.FRONT.push.first = 1e6; w.pushT = 1e6; T.put(0, 60);
    for (let k = 1; k <= w.D.need; k++) for (const i of [1, 0, 2]) if (K.sec(i).k < k && K.sec(i).ph === 'hold') K.at(i, k); else T.until(() => K.sec(i).k >= k, 900);
    T.need(T.until(() => w.stage === 'after', 3000), 'it is never won'); T.step(120); T.need(w.on && w.men.every(m => m.side === 0 || m.leave), 'after it');
    GAME.sandboxClear(); T.need(!w.on && !w.men.length && !GAME.enemies.length, 'clearing the floor leaves some of it');
    GAME.front.sandbox('icefront'); T.step(60); T.need(w.on && w.sec.every(s => s.k === 1) && w.D.hold, 'no trench in the sandbox');
    GAME.front.sandbox(); T.step(60); GAME.startSandbox({ replay: true }); T.step(30); T.need(w.on && w.stage === 'front', 'a fall does not start it over');
    GAME.sandboxSpawn('grunt'); T.step(30); T.need(GAME.enemies.some(e => !e.line), 'nobody else can be called in');
    T.start('refuge', 0); T.step(5); T.need(!w.on && !GAME.front.men.length, 'it came along to a mission');
    GAME.startSandbox(); GAME.front.sandbox(); T.step(20); T.need(T.start('strike', 0), 'no mission after it'); T.step(30); T.need(w.on && w.D, 'the mission\'s own front was swept away with the sandbox\'s');
  }],
  sides: ['trooper', () => {
    const A = GAME.arcade, ids = []; let swarm = null, trench = null;
    for (let s = 1; s < 4000 && (ids.length < 4 || !swarm || !trench); s++){ const d = A.arcadeContract(s); if (d.kinds[0] !== 'front') continue; if (d.source === 'icefront'){ trench = trench || d; continue; } if (d.twist === 'swarm') swarm = swarm || d; if (!ids.some(o => o.side === d.side) && d.side !== 'empire') ids.push(d); }
    T.need(ids.length === 4 && swarm, 'the arcade deals ' + ids.length + ' sides, swarm ' + !!swarm);
    for (const d of [...ids, swarm]){
      T.need(T.start(d.id, 0), d.id + ' never began'); GAME.squad.clearSquad(); K.W().pushT = 1e6;
      const s = K.sec(1), b = s.backs[0]; T.put(b.x + 6, 26); T.step(500);
      const L = K.theirs(1, 0).filter(m => m.e && !m.e.line.free);
      T.need(L.length >= 2, d.side + ': no row there in person'); for (const m of L) T.need(Math.hypot(m.e.group.position.x - m.slot.x, m.e.group.position.z - m.slot.z) < 4 || m.st === 'run', d.side + ': one of the row has wandered off');
      T.need(d !== swarm || K.W().more === 2, 'a swarm with nobody more in it'); T.need(!GAME.enemies.some(e => e.line && !e.line.free && ((e.wm && !(e.wmT > 0)) || (e.wayBusy && !e.line.go))), d.side + ': one of the row is busy with his side\'s own way');
      K.down(1); K.takes(1, 1); T.note(d.side + ' ' + d.id);
    }
    T.need(trench, 'the arcade never deals the trench'); T.need(T.start(trench.id, 0), trench.id + ' never began'); T.step(60); T.need(K.W().D.hold && K.W().sec.every(s => s.k === 1), 'no trench in it'); T.note('trench ' + trench.id + ': ' + trench.title);
  }],
  again: ['jedi', () => {
    T.start('refuge', 0); const s0 = GAME.solids.length;
    T.start('strike', 1); T.step(60); const w = K.W(); T.need(w.on && w.stage === 'after' && w.men.length && w.men.every(m => m.side === 0), 'the ground is not theirs on a retry');
    T.start('strike', 0); T.need(K.W().stage === 'front' && K.W().sec.every(s => s.k === 0), 'a retry does not start it over');
    T.start('icefront', 0); T.step(30); T.need(K.W().on && K.W().D.hold, 'no trench on the ice front'); T.start('icefront', 2); T.step(60); T.need(K.W().post === 1 && K.ours(1).every(m => m.z > 26), 'they stayed in the forward trench: ' + K.W().post);
    T.start('refuge', 0); T.need(!K.W().on && !GAME.front.men.length && !K.W().men.length, 'the front came along to the next mission'); T.need(GAME.solids.length === s0, 'it left ' + (GAME.solids.length - s0) + ' solids behind');
  }],
};
let failed = false; const errors = [], jobs = Object.keys(PARTS).filter(k => !ONLY || ONLY.includes(k));
await Promise.all([0, 1].map(async () => {
  while (jobs.length){
    const name = jobs.shift(), [h, fn] = PARTS[name], hero = process.env.HERO || h, page = await steppedPage(browser, hero, errors), t = Date.now();
    await page.evaluate(setup);
    const why = await page.evaluate(`(() => { try { (${fn})(); return ''; } catch(e){ return e.message; } })()`), notes = await page.evaluate(() => T.notes.join(' · '));
    console.log((why ? '✗ ' : '✓ ') + name + ' (' + hero + ')' + (why ? ': ' + why : notes ? ': ' + notes : '') + ' · ' + ((Date.now() - t) / 1000).toFixed(1) + ' s'); if (why) failed = true;
    await page.close();
  }
}));
await browser.close();
if (errors.length){ console.log('errors:\n' + [...new Set(errors)].slice(0, 6).join('\n')); failed = true; }
console.log(failed ? 'FRONT: FAILED' : 'FRONT: ok'); process.exit(failed ? 1 : 0);
