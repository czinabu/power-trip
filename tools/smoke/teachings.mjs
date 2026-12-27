// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TEACHINGS SMOKE TEST: the masters and their other ways to use a power (data/teachings.js), on the BUILT game with its
// clock in the test's hands (tools/stepped-page.mjs):
//   · each of the nine works its own way in a fight, does what its words say, and the power is itself again when switched back
//   · none is simply stronger: against the same foes, laid out for each way in turn, each way wins somewhere
//   · a duel between players always has the ordinary powers
//   · each master's lesson plays from its first step to a won challenge, teaches its way and sets it; skipping it teaches nothing
//   · PROFILE > MASTERS: masters not met are sealed and unnamed, a learned way can be switched there and stays switched
//   npm run build && npm run smoke:teachings          (HERO=jedi for one hero)
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { TEACHINGS } from '../../src/data/teachings.js';

let failed = false;
const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) failed = true; };

/* ---------- in the page: a floor of foes that stand and take it, and one way of using a power on them ---------- */
const kit = () => {
  const { G, player, enemies } = GAME, V = (x, z) => T.P().clone().set(x, 0, z);
  const KEYS = { barrier: ['v', 'KeyV'], push: ['f', 'KeyF'], grapple: ['x', 'KeyX'], birds: ['v', 'KeyV'], scan: ['q', 'KeyQ'], bshield: ['v', 'KeyV'], artillery: ['z', 'KeyZ'] };
  const FORK = { barrier: { barrier: true, throw: false }, throw: { throw: true, barrier: false }, push: { push: true }, flame: { flame: true }, grapple: { grapple: true, slam: false },
    birds: { birds: true, deto: false }, scan: { scan: true }, bshield: { bshield: true }, artillery: { artillery: true } };
  window.R = {
    fresh(power){
      T.clear(); if (GAME.squad.allies.length) GAME.squad.clearSquad(); T.step(5); for (const e of [...enemies]) e.dead = true; T.step(160);
      T.put(0, 0); G.yaw = Math.PI; G.pitch = 0; player.faceYaw = Math.PI; player.lockOn = false; player.barrierT = 0; player.breath = 0; player.blockHeld = false;
      for (const k in player.cds) player.cds[k] = 0;
      player.force = 100; player.stam = 100; player.jet = player.jetMax; G.unlocked = { ...G.unlocked, ...FORK[power] }; T.step(2);
    },
    foes(spots, type = 'grunt', o = {}){
      const list = spots.map(([x, z]) => { GAME.spawnEnemy(type, V(x, z)); const e = enemies[enemies.length - 1]; e.dummy = true; e.home = { x, z }; e.rooted = true; e.hp = e.maxHp = 4000; Object.assign(e, o); return e; });
      T.step(70); list.forEach((e, i) => { e.group.position.set(spots[i][0], 0, spots[i][1]); e.hp = 4000; e.state = 'chase'; });
      player.force = 100; return list;
    },
    look(x, z, pitch = 0){ G.yaw = Math.atan2(-(x - T.P().x), -(z - T.P().z)) + Math.PI; G.yaw = Math.atan2(x - T.P().x, z - T.P().z); G.pitch = pitch; player.faceYaw = G.yaw; T.step(2); },
    // the crosshair laid on somebody standing there
    aim(x, z){ for (let p = -0.2; p < 0.45; p += 0.02){ R.look(x, z, p); if (player.lockOn) return true; } return false; },
    // the saber throw, on the mouse: the guard up and LMB down (and kept down until letGo)
    throwIt(){ GAME.player.blockHeld = true; T.down(); }, letGo(){ T.up(); GAME.player.blockHeld = false; },
    key: (power) => T.key(...KEYS[power]),
    hurt: (list) => Math.round(list.reduce((n, e) => n + (4000 - Math.max(0, e.hp)), 0)),
    set(id, on){ const t = GAME.teachings.all.find(t => t.id === id); GAME.teachings.learnTeaching(id); GAME.teachings.pickTeaching(t.hero, t.power, on ? id : ''); },
  };
  T.tough = true;
};
const browser = await launchSimBrowser(), only = (process.env.HERO || 'jedi,mando,trooper').split(',');

const PLAY = {
  /* each: what it does in the ordinary way (0) and the master's (1), in the numbers the check below reads */
  jedi: () => {
    const out = {}, both = (id, fn) => out[id] = [0, 1].map(on => { R.set(id, on); return fn(!!on); });
    both('breath', (on) => {
      R.fresh('barrier'); const near = R.foes([[0, -3], [3, 0], [-3, 1]]); R.key('barrier'); T.step(20);
      const start = R.hurt(near), was = near.map(e => e.hp);
      for (let i = 0; i < 9; i++){ GAME.fireBolt(T.P().clone().set(0, 1.4, -9), T.P().clone().set(0, 0, 1), 26, 11); T.step(8); }
      const held = GAME.bolts.filter(b => b.held).length, hp = GAME.player.hp, wait = R.hurt(near) - start;
      const full = GAME.player.breath || 0, up = GAME.player.barrierT > 0; R.key('barrier'); T.step(30);
      return { up, full, held, wait, hp, early: !(GAME.player.barrierT > 0), left: GAME.bolts.filter(b => b.held).length, hurt: R.hurt(near) - start, each: near.map((e, i) => Math.round(was[i] - e.hp)), empty: (() => { R.fresh('barrier'); const l = R.foes([[0, -3]]); R.key('barrier'); T.step(400); return R.hurt(l); })() };
    });
    both('circle', (on) => {
      R.fresh('throw'); const round = R.foes([[0, 3], [3, 0], [-3, 0], [0, -3]]), far = R.foes([[0, -11]]);
      R.throwIt(); let t = 0; T.until(() => { t++; return !GAME.saberProj; }, 900); R.letGo();
      const o = { round: R.hurt(round), far: R.hurt(far), secs: +(t / 60).toFixed(1) };
      R.fresh('throw'); const row = R.foes([[0, -5], [0, -8], [0, -11], [0, -14]]); R.look(0, -20); R.throwIt(); T.until(() => !GAME.saberProj, 900); R.letGo(); o.row = row.slice(1).filter(e => e.hp < 4000).length;
      R.fresh('throw'); R.throwIt(); T.step(60); o.round60 = !!GAME.saberProj; R.letGo(); t = 0; T.until(() => { t++; return !GAME.saberProj; }, 900); o.called = +(t / 60).toFixed(1);
      // a tap is the ordinary throw, whichever way is picked
      R.fresh('throw'); const tap = R.foes([[0, -11]]); R.look(0, -20); R.throwIt(); T.step(5); R.letGo(); t = 0; T.until(() => { t++; return !GAME.saberProj; }, 900); o.tap = R.hurt(tap); o.tapSecs = +(t / 60).toFixed(1);
      // how far off somebody stands doesn't matter, as long as he is near: beside him, at arm's length, a few steps away, or in and out
      o.at = [1, 2, 3.2, 4.5, 5.2, 0].map(d => { R.fresh('throw'); const [e] = R.foes([[d || 3, 0]]); let was = e.hp, n = 0; R.look(0, -20); R.throwIt();
        for (let i = 0; i < 900 && GAME.saberProj; i++){ e.group.position.set(d || 1.2 + 3.6 * Math.abs(Math.sin(i / 50)), 0, 0); T.step(1); if (e.hp < was){ n++; was = e.hp; } } R.letGo(); return n; });
      return o;
    });
    both('spear', (on) => {
      const o = {};
      const line = [[0, -3], [0, -6], [0, -9], [0, -12]], wide = [[-5, -5], [5, -5], [-3, -6], [3, -6], [0, -5]];
      for (const [k, at] of [['line', line], ['wide', wide]]){ R.fresh('push'); const l = R.foes(at, 'grunt', { rooted: false }); R.look(0, -20, -0.12); GAME.forcePush(); let down = new Set(); T.step(50, () => { l.forEach(e => { if (['knockdown', 'ragdoll'].includes(e.state)) down.add(e); }); }); o[k] = l.filter(e => e.hp < 4000).length; o[k + 'Down'] = down.size; o[k + 'Dmg'] = R.hurt(l); }
      o.cd = +GAME.abil('push').cd.toFixed(2); return o;
    });
    return out;
  },
  mando: () => {
    const out = {}, both = (id, fn) => out[id] = [0, 1].map(on => { R.set(id, on); return fn(!!on); });
    both('scorch', () => {
      R.fresh('flame'); const l = R.foes([[0, -4], [1, -5]]); R.look(0, -6, 0.12); GAME.keys.f = true; T.step(60); GAME.keys.f = false; T.step(2);
      const o = { burst: R.hurt(l), fires: GAME.teachings.fires().length }; for (const e of l) e.dead = true; T.step(30);
      const late = R.foes([[0, -4]]); T.step(150); o.late = R.hurt(late); T.step(200); o.out = GAME.teachings.fires().length; return o;
    });
    both('boots', () => {
      R.fresh('grapple'); const [e] = R.foes([[0, -14]], 'grunt', { rooted: false }); R.aim(0, -14); R.key('grapple'); T.until(() => !GAME.player.grappleActive, 200); 
      const o = { hero: +Math.hypot(T.P().x, T.P().z).toFixed(1), foe: +Math.hypot(e.group.position.x, e.group.position.z + 14).toFixed(1), hurt: R.hurt([e]) }; T.step(60); o.hurt = R.hurt([e]); return o;
    });
    both('watch', () => {
      const o = {}; R.fresh('birds'); let l = R.foes([[-2, -18], [2, -18], [0, -20]]); R.look(0, -18); T.step(20); R.key('birds'); T.step(260); o.far = R.hurt(l); o.waiting = GAME.teachings.birds.length;
      R.fresh('birds'); GAME.teachings.birds.length && T.step(700); l = R.foes([[2.5, 2.5], [-2.5, 2.5], [0, 4]]); R.look(0, -18); R.key('birds'); T.step(260); o.behind = R.hurt(l); T.step(600); o.left = GAME.teachings.birds.length; return o;
    });
    return out;
  },
  trooper: () => {
    const out = {}, both = (id, fn) => out[id] = [0, 1].map(on => { R.set(id, on); return fn(!!on); });
    const hit = (e, d = 40) => { const was = e.hp; e.state = 'chase'; e.openUntil = 0; GAME.damageEnemy(e, d, null, 0, false, true); return was - e.hp; };
    both('order', () => {
      R.fresh('scan');
      const l = R.foes([[0, -8], [4, -9], [-4, -9]]); R.look(0, -8); R.key('scan'); T.step(10);
      const o = { marked: l.filter(e => e.scanT > GAME.G.gt).length, one: +(hit(l[0]) / 40).toFixed(2) };
      l[0].hp = 1; GAME.damageEnemy(l[0], 50, null, 0); T.step(6); o.next = l.slice(1).filter(e => e.scanT > GAME.G.gt).length; return o;
    });
    both('march', () => {
      R.fresh('bshield'); R.key('bshield'); T.step(20); T.put(9, 0); T.step(4); let n = 0;
      for (let i = 0; i < 6; i++){ GAME.fireBolt(T.P().clone().set(9, 1.4, -9), T.P().clone().set(0, 0, 1), 26, 11); const b = GAME.bolts[GAME.bolts.length - 1]; T.step(40, () => { if (!GAME.bolts.includes(b) && b.mesh.position.z < -1.2 && !b.was){ b.was = 1; n++; } }); }
      return { stopped: n, r: +GAME.abil('bshield').radius.toFixed(1), time: +GAME.abil('bshield').time.toFixed(1) };
    });
    both('hammer', (on) => {
      // the barrage's shells land at random inside its ring, so one of them can do half of what the next does: six, averaged,
      // and the soonest hit of the six (the first shells of one barrage can all miss)
      const runs = Array.from({ length: on ? 1 : 6 }, () => {
        R.fresh('artillery'); const l = R.foes([[0, -14], [2, -15], [-2, -15]]); R.aim(0, -14); R.key('artillery');
        const hits = []; let was = 0; T.step(600, i => { const h = R.hurt(l); if (h > was + 3){ hits.push([i, h - was]); was = h; } });
        return { total: was, hits };
      });
      R.fresh('artillery'); const late = R.foes([[0, -14], [2, -15], [-2, -15]]); R.aim(0, -14); R.key('artillery'); for (const e of late) e.group.position.x += 30; T.step(150); for (const e of late) e.group.position.x -= 30; T.step(300);
      return { total: Math.round(runs.reduce((n, r) => n + r.total, 0) / runs.length), each: runs.map(r => r.total), blows: runs[0].hits.length, first: Math.min(...runs.map(r => r.hits[0][0])), hold: R.hurt(late) };
    });
    return out;
  },
};

/* what each way is for, and what it gives up (u: the ordinary way's numbers, m: the master's) */
const SAYS = {
  breath: (u, m) => [
    ['the ordinary barrier stops their bolts in the air, Held Breath swallows them', u.held >= 8 && u.wait === 0 && m.held === 0, `${u.held} to ${m.held}`],
    ['V again throws them all back, at whoever he is facing', u.early && u.left === 0 && u.each[0] > 150 && u.each[0] > u.each[1] * 5, u.each.join(' ')],
    ['Held Breath fills, and V lets it go early', m.up && m.full >= 65 && m.early],
    ['a full breath hits everybody round him, for about the same weight', m.each.every(n => n > 40) && m.hurt > u.hurt * 0.7 && m.hurt < u.hurt * 2, `${m.each.join(' ')} to ${u.each.join(' ')}`],
    ['one that stopped nothing hurts nobody', m.empty <= u.empty + 3, `${m.empty} to ${u.empty}`]],
  circle: (u, m) => [
    ['the Circling Blade cuts everybody round him, the ordinary throw does not', m.round > u.round * 2, `${m.round} to ${u.round}`],
    ['the ordinary throw cuts a row further off, the Circling Blade does not', u.row > 0 && m.row === 0, `${u.row} to ${m.row}`],
    ['his hand is empty for longer', m.secs > u.secs * 2 && m.secs < 6, `${m.secs}s to ${u.secs}s`],
    ['a tap still throws it at whoever is far off', m.tap > 0 && m.tap === u.tap && m.tapSecs === u.tapSecs, `${m.tap} in ${m.tapSecs}s, to ${u.tap} in ${u.tapSecs}s`],
    ['held, it cuts a foe at any distance near him, every time round', m.at.every(n => n >= 3), m.at.join(' ')],
    ['letting go calls it home', m.round60 && m.called < 1.2, `${m.called}s`]],
  spear: (u, m) => [
    ['both go through a whole line', u.line === 4 && m.line === 4, `${m.line} and ${u.line}`],
    ['the Spear hits harder', m.lineDmg > u.lineDmg],
    ['the ordinary push takes a wide group, the Spear one of them', u.wide === 5 && m.wide <= 2, `${u.wide} to ${m.wide}`],
    ['the Spear takes longer to come back', m.cd > u.cd]],
  scorch: (u, m) => [
    ['only Scorched Ground leaves the floor burning, and it goes out', !u.fires && m.fires > 2 && m.out === 0, `${m.fires} patches`],
    ['whoever steps in later burns', !u.late && m.late > 10, `${m.late}`],
    ['the stream itself does less', m.burst < u.burst, `${m.burst} to ${u.burst}`]],
  boots: (u, m) => [
    ['the ordinary hook brings a light foe to him, Boots First takes him to it', u.hero < 1 && u.foe > 8 && m.hero > 8 && m.foe < 4],
    ['the kick lands', m.hurt >= 30 && u.hurt === 0, `${m.hurt}`]],
  watch: (u, m) => [
    ['the ordinary birds reach the far ones, The Watch waits', u.far > 0 && m.far === 0 && m.waiting === 6, `${u.far} to ${m.far}`],
    ['The Watch strikes who comes up behind him, the ordinary birds have no mark there', m.behind > 0 && u.behind === 0, `${m.behind} to ${u.behind}`],
    ['the same birds do the same harm', m.behind <= u.far * 1.3, `${m.behind} to ${u.far}`], ['and none is left once their time is up', m.left === 0]],
  order: (u, m) => [
    ['the scan marks all of them, Kill Order one', u.marked === 3 && m.marked === 1],
    ['its mark counts for more', m.one > u.one, `x${m.one} to x${u.one}`],
    ['and jumps to one other when that foe falls', m.next === 1]],
  march: (u, m) => [
    ['the ordinary bubble stays behind, the Walking Shield stops their fire where he goes', u.stopped === 0 && m.stopped === 6, `${m.stopped} of 6`],
    ['it is smaller, and gone sooner', m.r < u.r * 0.7 && m.time < u.time]],
  hammer: (u, m) => [
    ['one shell, about the weight of the whole barrage', m.blows === 1 && m.total > u.total * 0.6 && m.total < u.total * 1.6, `${m.total} to ${u.total}, the mean of ${u.each.join(' ')}`],
    ['it falls later', m.first > u.first + 20, `frame ${m.first} to ${u.first}`]],
};

/* a player for the lessons: every step passed with the power itself, through its key. The hero is put where each way
   wants him (behind a line, in among them, back from them), and his Force and cooldowns are kept full */
const lessonPlayer = () => {
  const { G, player, enemies, abil } = GAME, W = GAME.teachings;
  const foes = () => enemies.filter(e => !e.dead && e.state !== 'spawn').sort((a, b) => T.dist(a.group.position) - T.dist(b.group.position)), at = (e) => e.group.position;
  const near = (e, d) => { if (e && Math.abs(T.dist(at(e)) - d) > 0.8) T.by(e, d); }, look = (e) => R.aim(at(e).x, at(e).z);
  let still = false;
  const PLAYS = {
    breath: () => { const l = foes(); near(l[1] || l[0], 2.2); if (!(player.barrierT > 0)) R.key('barrier'); T.step(player.breath >= 40 ? 60 : 20); if (player.barrierT > 0 && player.breath >= 40) R.key('barrier'); },
    circle: () => { const l = foes(); if (!GAME.saberProj && l[0]){ const c = l.slice(0, 3).reduce((s, e) => [s[0] + at(e).x / Math.min(3, l.length), s[1] + at(e).z / Math.min(3, l.length)], [0, 0]); T.put(c[0], c[1]); R.letGo(); R.throwIt(); } T.step(20); near(foes()[0], 2.8); T.step(20); },
    spear: () => { const l = foes(); let best = null; for (const a of l) for (const b of l){ if (a === b) continue; const dx = at(b).x - at(a).x, dz = at(b).z - at(a).z, d = Math.hypot(dx, dz); if (d < 1 || d > 13) continue;
        const n = l.filter(e => Math.abs((at(e).x - at(a).x) * dz / d - (at(e).z - at(a).z) * dx / d) < 0.6 && ((at(e).x - at(a).x) * dx + (at(e).z - at(a).z) * dz) / d > -0.5).length; if (!best || n > best.n) best = { n, x: at(a).x - dx / d * 2, z: at(a).z - dz / d * 2, b }; }
      if (best){ T.put(best.x, best.z); R.look(at(best.b).x, at(best.b).z, -0.12); } else if (l[0]){ near(l[0], 6); R.look(at(l[0]).x, at(l[0]).z, -0.12); } if (l[0]) R.key('push'); T.step(30); },
    scorch: () => { const l = foes(); if (l[0]){ near(l[0], 4.5); R.look(at(l[0]).x, at(l[0]).z, 0.12); GAME.keys.f = true; T.step(30); GAME.keys.f = false; } T.step(30); },
    boots: () => { const l = foes().filter(e => !e.kickedAt || G.gt - e.kickedAt > 8); if (l[0]){ near(l[0], 8); T.step(5); look(l[0]); l[0].kickedAt = G.gt; R.key('grapple'); } T.step(70); },
    watch: () => { if (!W.birds.length) R.key('birds'); near(foes()[0], 4); T.step(30); },
    order: () => { const l = foes(); if (l[0]){ near(l[0], 8); if (!l.some(e => e.scanT > G.gt)){ look(l[0]); R.key('scan'); T.step(8); } const m = foes().find(e => e.scanT > G.gt); if (m) T.hit(m, 9999, 0); } T.step(20); },
    march: () => { const l = foes(); if (!GAME.keys.w){ R.key('bshield'); T.step(5); } GAME.keys.w = true; if (l[0] && (T.dist(at(l[0])) < 5 || still)) T.put(0, 9); if (l[0]) R.look(at(l[0]).x, at(l[0]).z); const p = player.group.position, x = p.x, z = p.z; T.step(30); still = Math.hypot(p.x - x, p.z - z) < 0.5;   // (walked into the pit's furniture: only a bolt stopped on the move counts)
      if (!(player.cds.bshield > 0)) R.key('bshield'); },
    hammer: () => { const l = foes(); if (l[0]){ near(l[Math.min(1, l.length - 1)], 11); T.step(2); look(l[Math.min(1, l.length - 1)]); R.key('artillery'); for (const e of l) e.stunT = Math.max(e.stunT || 0, 2.5); } T.step(130); },
  };
  R.lesson = (id) => {
    W.openOn(id); GAME.startTutorial(); G.mode = 'play'; G.paused = false;
    const L = () => GAME.trainingProgress(), t = W.all.find(t => t.id === id), out = { steps: 0, lent: null, secs: 0 };
    T.step(1); if (!T.until(() => L().lesson >= 1 && L().total === t.lesson.steps.length && enemies.length, 600)) return { stuck: 'never began' };
    out.lent = abil(t.power).taught || '';
    const t0 = G.gt; let was = 0;
    for (let i = 0; i < 300 && !W.learned(id); i++){   // (it ends as soon as it is won: an unlucky wave has taken over 90)
      if (L().lesson !== was){ was = L().lesson; out.steps++; T.step(110); }
      player.force = 100; for (const k in player.cds) player.cds[k] = 0;
      PLAYS[id]();
    }
    GAME.keys.w = GAME.keys.f = false; out.secs = Math.round(G.gt - t0); out.at = was; out.won = W.learned(id); out.pick = W.pickOf(t.hero, t.power); T.step(420); return out;
  };
};

const errors = [];
for (const hero of only){
  const mine = TEACHINGS.filter(t => t.hero === hero), page = await steppedPage(browser, hero, errors);
  try {
    await page.evaluate(kit); await page.evaluate(lessonPlayer);
    if (process.env.PART !== 'lessons'){
      const res = await page.evaluate(PLAY[hero]);
      for (const id in SAYS) if (res[id]) for (const [what, ok, got] of SAYS[id](...res[id])) check(ok, `${id}: ${what}${got ? ' (' + got + ')' : ''}`);
      // a duel between players: every power is the ordinary one, whatever is picked
      const duel = await page.evaluate((ids) => { const { G, teachings: W, abil } = GAME; return ids.map(id => { R.set(id, true); const p = W.all.find(t => t.id === id).power, on = abil(p).taught; const was = G.duel; G.duel = true; const off = abil(p).taught; G.duel = was; return on === id && !off; }); }, mine.map(t => t.id));
      check(duel.every(Boolean), `${hero}: a duel between players has the ordinary powers`);
    }
    if (process.env.PART !== 'play') for (const t of mine){
      if (process.env.ONLY && process.env.ONLY !== t.id) continue;
      await page.evaluate((t) => { localStorage.removeItem('sw_lesson_' + t.hero + '_' + t.id); GAME.teachings.pickTeaching(t.hero, t.power, ''); }, t);
      const got = await page.evaluate((id) => R.lesson(id), t.id);
      check(got.lent === t.id && got.won && got.steps === t.lesson.steps.length && got.pick === t.id, `${t.by}'s lesson is won with ${t.name}, and sets it ${JSON.stringify(got)}`);
    }
    // skipped to its end it teaches nothing: the challenge has to be won
    if (process.env.PART !== 'play' && !process.env.ONLY){
      const t = mine[0], left = await page.evaluate((t) => {
        const { teachings: W, G } = GAME; localStorage.removeItem('sw_lesson_' + t.hero + '_' + t.id); W.pickTeaching(t.hero, t.power, '');
        W.openOn(t.id); GAME.startTutorial(); G.mode = 'play'; T.until(() => GAME.trainingProgress().total === t.steps, 600);
        for (let i = 0; i < 6; i++){ GAME.skipStep(); T.step(120); }
        return { learned: W.learned(t.id), pick: W.pickOf(t.hero, t.power) };
      }, { id: t.id, hero: t.hero, power: t.power, steps: t.lesson.steps.length });
      check(!left.learned && !left.pick, `${t.by}'s lesson skipped teaches nothing`);
    }
  } catch(e){ check(false, hero + ': ' + e.message.split('\n').slice(0, 8).join(' ')); }
  await page.close();
}
/* ---------- PROFILE > MASTERS, on three save files: a new hero, one part way through his story, one who has learned ---------- */
if (process.env.PART !== 'play' && !process.env.ONLY) for (const hero of only){
  const mine = TEACHINGS.filter(t => t.hero === hero), page = await steppedPage(browser, hero, errors);
  const show = (fn, arg) => page.evaluate(([src, arg, h]) => {
    const { teachings: W } = GAME; for (const x of ['jedi', 'mando', 'trooper']) localStorage.removeItem('sw_camp_' + x);
    (0, eval)('(' + src + ')')(arg); W.page(h); T.step(3);
    return { sealed: document.querySelectorAll('.ms-row.sealed').length, text: document.querySelector('.ms-list').textContent, waiting: W.of(h).filter(m => m.met && !m.learned).map(m => m.t.id), shut: document.querySelectorAll('.ms-way.shut').length, on: [...document.querySelectorAll('.ms-way.on b')].map(b => b.textContent) };
  }, [String(fn), arg, hero]);
  const none = await show(() => {});
  check(none.sealed === 3 && !none.waiting.length && !mine.some(t => none.text.includes(t.by)), `${hero}: before the story meets them, all three masters are sealed and unnamed`);
  const all = await show((h) => localStorage.setItem('sw_camp_' + h, '1'), hero);
  check(all.sealed === 0 && all.waiting.length === 3 && all.shut === 3 && mine.every(t => all.text.includes(t.by) && all.text.includes(t.name)) && all.on.join() === mine.map(t => t.std).join(), `${hero}: the story done, all three wait, and every power is the usual one`);
  const pick = await page.evaluate((t) => {
    const { teachings: W } = GAME, btn = (own) => document.querySelector(`.ms-way[data-way="${t.id}"][data-own="${own}"]`), on = () => !!GAME.abil(t.power).taught, out = [];
    localStorage.setItem('sw_camp_' + t.hero, '1'); btn(1).click(); out.push(on());   // (shut: nothing happens)
    W.learnTeaching(t.id); W.page(t.hero); T.step(3); out.push(on()); btn(0).click(); out.push(on()); btn(1).click(); out.push(on()); return out;
  }, { id: mine[0].id, hero, power: mine[0].power });
  check(pick.join() === 'false,true,false,true', `${hero}: a way is shut until it is learned, then the page switches it both ways (${pick})`);
  await page.close();
}
check(!errors.length, 'no errors ' + errors.slice(0, 4).join('\n'));
await browser.close();
console.log(failed ? '\nTEACHINGS FAILED' : '\nTEACHINGS OK'); process.exit(failed ? 1 : 0);
