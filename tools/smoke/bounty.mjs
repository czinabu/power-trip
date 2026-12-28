// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// BOUNTY HUNT SMOKE TEST — the BUILT game's hunts in the open zones (game/bounty.js, data/bounties.js), one player, the clock
// stepped by hand (tools/stepped-page.mjs) and every move made with the hero's own key:
//   deal    every target in both zones, many times over: always a hunt, one right answer in the crowd, every leg walkable
//   mando   a name off the board's card; three clues; picked out first time; run down; bound; friends beaten; into carbonite.
//           Paid as brought in alive, and the light moves
//   jedi    the wrong one picked: a head start, out of sight, tracks, a den with guards; struck down. Paid less, the dark moves
//   trooper one who stands and fights: left kneeling, up again, beaten again, bound; waits when left behind. Put back at the board;
//           a side quest and a hunt never run at once; a hunt is gone with the zone
// Fails on any page error or console error.      npm run build && npm run smoke:bounty       (ONLY=mando only that part)

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const browser = await launchSimBrowser(), only = (process.env.ONLY || '').split(',').filter(Boolean);
let failed = false;
async function part(name, hero, zone, play){
  if (only.length && !only.includes(name)) return;
  const errors = [], page = await steppedPage(browser, hero, errors);
  await page.evaluate((zone) => {
    GAME.zone.startZone(zone); GAME.G.mode = 'play'; T.step(40);
    const st = GAME.hunt.state;
    Object.assign(T, {
      st, q: () => st() && st().quarry, wanted: () => GAME.enemies.find(e => e.wanted),
      f(){ T.key('f', 'KeyF'); T.step(3); },
      prompt: () => [...document.querySelectorAll('#hud *')].filter(e => !e.children.length && e.offsetParent).map(e => e.textContent).join('|'),
      go(x, z, near = 1.2){ T.need(T.until(() => T.walk(x, z, 14, near), 3600), 'no way to ' + x.toFixed(0) + ', ' + z.toFixed(0)); T.step(3); },
      prof: () => JSON.parse(JSON.stringify(GAME.PROFILE.profileOf(GAME.G.hero))),
      board(){ const B = GAME.hunt.board(); T.go(B.x + 1.6, B.z + 0.3, 0.5); T.f(); },
      choose(k){ const o = document.querySelector('.cc-opt[data-go="' + k + '"]'); T.need(o, 'no choice ' + k + ' on the board'); o.click(); T.step(6); },
      // walk the trail, turning over a wrong thing or two on the way
      clues(){
        for (let i = 0; i < 3; i++){
          const c = st().D.clues[i];
          for (const o of c.kind === 'ask' ? [c] : [...c.things.filter((t, k) => k !== c.good).slice(0, 1), c.things[c.good]]){ T.go(o.x, o.z); T.clear(e => e.wanted); T.f(); }
          T.need(st().i === i + 1 && st().f.length === i + 1, 'clue ' + (i + 1) + ' (' + c.kind + ') was not learnt');
          T.need(st().trail && st().trail.on !== false, 'no tracks after clue ' + (i + 1)); T.step(20);
        }
      },
      pick(right){
        const D = st().D, n = D.people.findIndex(p => !!p.it === right); T.go(D.hide.x, D.hide.z, 1); T.step(60); T.need(st().crowd === 5, 'a crowd of ' + st().crowd);
        // (beside them on whichever side is free: a wall at their back pushes the hero over to somebody else)
        const m = D.people[n], a0 = Math.atan2(m.x - D.hide.x, m.z - D.hide.z), nearest = () => D.people.reduce((b, p) => T.dist(p) < T.dist(b) ? p : b);
        T.need([0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4, 3.1].some(a => { T.put(m.x + Math.sin(a0 + a) * 0.6, m.z + Math.cos(a0 + a) * 0.6); T.step(4); return nearest() === m; }), 'no room to stand beside them'); T.clear(e => e.wanted); T.f();
        T.need(st().p === 'hunt' && st().w[0] === n, 'F did not pick the one beside me'); T.need(!!st().ok === right, 'right taken for wrong');
      },
      beat(){ return T.until(() => { const e = T.wanted(); return !e || e.state === 'yield'; }, 2400, (i) => { const e = T.wanted(); if (e && i % 14 === 0 && e.state !== 'yield'){ T.by(e, 2); T.hit(e, 26); T.clear(o => o.wanted); } }); },
      // walk them in: the friends beaten as they come
      bring(){ let foes = 0; const ok = T.until(() => !st(), 6000, (i) => {
        const q = T.q(); if (!q || !q.prisoner) return;
        if (q.prisoner.down){ foes = Math.max(foes, T.live().length); if (i % 40 === 0) T.clear(); return; }
        const m = q.marks[0]; if (T.dist(q.prisoner) < 8) T.walk(m.x, m.z, 7, 0.8); }); T.need(ok, 'never handed over: ' + JSON.stringify(T.q() && { s: T.q().status, p: T.q().prisoner })); T.need(foes >= 2, 'nobody came for them'); },
    });
  }, zone);
  const t0 = Date.now();
  const out = await page.evaluate((src) => { try { return { say: (0, eval)('(' + src + ')')(), notes: T.notes }; } catch(e){ return { bad: e.message, at: GAME.hunt.state() && JSON.stringify({ ...GAME.hunt.state(), D: 0 }) }; } }, play.toString());
  const bad = out.bad || errors[0];
  console.log((bad ? 'FAIL ' : 'ok   ') + name + ': ' + (bad ? bad + (out.at ? '  ' + out.at : '') : out.say) + '  (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)');
  if (bad) failed = true;
  await page.close();
}

const deal = () => {
  const zone = GAME.G.zone, mine = GAME.hunt.TARGETS.filter(t => t.zone === zone), firsts = new Set(), hides = new Set(); let n = 0;
  T.need(mine.length === 4, mine.length + ' targets');
  for (const t of mine) for (let s = 1; s <= 40; s++){
    const D = GAME.hunt.deal(zone, t.id, s * 104729 + t.id.length * 31); n++;
    T.need(D, t.id + ' ' + s + ': no hunt');
    const like = D.people.filter(p => ['coat', 'head', 'build'].every(k => p[k] === D.look[k]));
    T.need(D.people.length === 5 && like.length === 1 && like[0].it, t.id + ' ' + s + ': ' + like.length + ' right answers');
    T.need(['coat', 'head', 'build'].every(k => D.people.some(p => !p.it && p[k] === D.look[k])), t.id + ' ' + s + ': one clue is enough');
    T.need(D.clues[0].kind === 'ask' && new Set(D.clues.map(c => c.trait)).size === 3, t.id + ' ' + s + ': clues');
    for (const w of D.trails) T.need(w.len > 20 && w.len < 260, t.id + ' ' + s + ': a leg of ' + w.len.toFixed(0) + ' m');
    firsts.add(D.clues[0].who); hides.add(D.hide.who);
    const again = GAME.hunt.deal(zone, t.id, s * 104729 + t.id.length * 31); T.need(JSON.stringify([again.look, again.people, again.hide]) === JSON.stringify([D.look, D.people, D.hide]), 'one number, two hunts');
  }
  T.need(firsts.size > 1 && hides.size > 3, 'always the same way: ' + [...firsts].join() + ' / ' + [...hides].join());
  return zone + ': ' + n + ' hunts, one answer each, ' + firsts.size + ' ways to begin and ' + hides.size + ' places to hide';
};
await part('deal', 'mando', 'jedha', deal);
await part('deal', 'jedi', 'ruins', deal);

await part('mando', 'mando', 'jedha', () => {
  T.board(); T.choose('tollman');
  T.need(T.st() && T.st().id === 'tollman', 'the card gave no hunt'); T.step(20);
  T.need(/ASK/.test(T.prompt()), 'the HUD says nothing of who to ask: ' + T.prompt().slice(0, 200));
  T.clues(); T.pick(true);
  const e = T.wanted(); T.need(e && T.until(() => e.state === 'stagger', 60), 'found first time, and not caught cold');
  T.need(T.until(() => T.q().ph === 'run', 400), 'they never bolted');
  let n = 0; T.need(T.until(() => T.q().ph === 'fight', 1500, () => { if (++n % 45 === 0) GAME.damageEnemy(e, e.maxHp * 0.015, e.group.position.clone().set(0, 0, 1), 1); T.walk(T.q().e.x, T.q().e.z, 9.6, 1); }), 'a sprint, a dash now and then and a few hits never caught them'); const ran = T.q().d;
  // (they are caught within 20 m or, one time in four, some 80 m on: with a way out that short they are among their friends first)
  const home = T.q().d >= T.q().way - 1.5 && T.q().way < 95, many = T.live().filter(o => o.zq === 'hunt').length; T.need(home ? many > 1 : many === 1, home ? 'they got there, and nobody was waiting' : 'caught on the way, and not alone');
  T.need(T.beat() && T.wanted(), 'they never gave up'); T.need(T.wanted().hp > 0, 'dead'); T.step(70);
  const was = T.prof(); T.by(T.wanted(), 1.8); T.step(3); T.f();
  T.need(T.q().ph === 'walk' && T.q().prisoner, 'F did not bind them'); T.bring();
  const p = T.prof(); T.need(p.bounties.tollman === 2 && p.taken === 1 && p.takenAlive === 1, 'not written down: ' + JSON.stringify(p.bounties)); T.need(p.xp - was.xp >= 140, 'paid ' + (p.xp - was.xp)); T.need(p.align > 0, 'no light in it: ' + p.align);
  T.need(GAME.hunt.over(), 'no carbonite'); T.need(T.until(() => !GAME.hunt.over(), 900), 'the slab never left');
  return 'off the board, three clues, caught after ' + ran.toFixed(0) + ' m, ' + (home ? 'among friends' : 'alone') + ', bound, walked in past their friends: +' + (p.xp - was.xp) + ', light ' + p.align;
});

await part('jedi', 'jedi', 'ruins', () => {
  GAME.hunt.act('take', 'inquisitor'); T.step(3); T.clues(); T.pick(false);
  T.need(T.until(() => T.q().ph === 'run', 400), 'they never bolted'); let hid = false;
  T.need(T.until(() => T.q().ph === 'den', 3600, () => { hid = hid || /OUT OF SIGHT/.test(T.q().status);
    // (whoever stands still may be doubled back on: keep to the clue furthest off, where nobody could see or meet them)
    const e = T.q().e; if (T.q().d > 25 && T.dist(e) < (hid ? 30 : 50)){ const far = GAME.hunt.state().D.clues.map(c => [Math.hypot(c.x - e.x, c.z - e.z), c.x, c.z]).sort((a, b) => b[0] - a[0])[0]; T.put(far[1] + 1.4, far[2]); } }), 'they never got where they were going'); T.need(hid, 'never out of sight');
  T.need(T.until(() => T.q().ph === 'fight', 2400, () => T.walk(T.q().e.x, T.q().e.z, 9, 4)), 'no fight at the end of it'); T.step(30);
  const men = T.live().filter(o => o.zq === 'hunt').length - 1; T.need(men >= 2, 'nobody was waiting: ' + men);
  T.need(T.beat() && T.wanted(), 'they never gave up'); T.step(70); const was = T.prof(); T.hit(T.wanted(), 999); T.step(100);
  T.need(!T.st(), 'struck down, and the hunt goes on'); const p = T.prof();
  T.need(p.bounties.inquisitor === 1 && p.taken === 1 && !p.takenAlive, 'not written down'); T.need(p.align < was.align, 'nothing dark in it'); T.need(p.xp > was.xp && p.xp - was.xp < 140, 'paid ' + (p.xp - was.xp));
  return 'the wrong one, a head start, tracks, a den of ' + men + ', struck down: +' + (p.xp - was.xp) + ', dark ' + p.align;
});

await part('trooper', 'trooper', 'jedha', () => {
  T.need(!GAME.zone.zoneQuest(), 'a quest already');
  GAME.hunt.act('take', 'warden'); T.step(3); T.need(T.st(), 'no hunt');
  T.board(); T.choose('back'); T.need(!T.st(), 'not put back');
  GAME.hunt.act('take', 'warden'); T.step(3);
  const g = GAME.zone.zoneGivers()[0]; if (g){ T.go(g.x, g.z, 1.8); T.f(); T.step(5); T.need(!GAME.zone.zoneQuest(), 'a quest and a hunt at once'); }
  T.clues(); T.pick(true); T.need(T.until(() => T.q().ph === 'fight', 500), 'they would not fight');
  T.need(T.beat() && T.wanted(), 'they never gave up');
  T.need(T.until(() => T.wanted().state !== 'yield', 1200, () => T.need(T.wanted(), 'the squad shot them on their knees')), 'on their knees for ever'); T.step(60);
  T.need(T.wanted().hp > T.wanted().maxHp * 0.35, 'up again with nothing left'); T.need(T.beat() && T.wanted(), 'they gave up once only'); T.step(70);
  T.by(T.wanted(), 1.8); T.step(3); T.f(); T.need(T.q().ph === 'walk', 'not bound');
  const m = T.q().marks[0], p0 = T.q().prisoner; T.put(p0.x + 34, p0.z); T.step(30); T.need(/GO BACK/.test(T.q().status), 'left behind, and nobody says so: ' + T.q().status); T.by(T.q().prisoner, 4); T.step(20);
  T.bring(); const p = T.prof(); T.need(p.bounties.warden === 2, 'not written down');
  GAME.hunt.act('take', 'chaplain'); T.step(3); GAME.zone.startZone('ruins'); GAME.G.mode = 'play'; T.step(20); T.need(!T.st(), 'a hunt from another city');
  return 'put back and taken again, up off their knees and down again, waited when left, walked in; gone with the zone';
});

await browser.close();
if (failed) process.exit(1);
console.log('ok   the hunts');
