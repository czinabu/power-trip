// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TAVI'S FAMILY (data/tavi-home.js, game/tavi-home.js), on the BUILT game with the frames stepped by hand and the drawing off:
//   lock     when it opens: only the Jedi, only once Tavi has asked; on no list of side missions
//   hill     the masts, the yard and the Collector, with Tavi along though you had left them at home; the words, and he is up in the yard
//   door     every line is read, F answers, Tavi is hidden while the scene has one of their own, and the door stays open after
//   skip     HOLD F goes past it, and nothing is left half done
//   asked    the day before, at the post: the hand on it, and the mission is open
//   ring     Tavi alone in a post's ring, on this hill and in every mission whose posts say nothing about it: it still turns, and falls
//   after    the day after: what you told Tavi comes back, the set stays at the post, new things to say
// ONLY=lock,… runs just those.   npm run build && npm run smoke:tavi-home
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, enemies } = GAME, T = window.T, { step, until, need } = T, H = () => GAME.hand.state(), heard = [], frame = window.__frame, A = GAME.APPRENTICE, st = () => GAME.PROFILE.apprenticeOf('jedi'), prof = () => GAME.PROFILE.profileOf('jedi');
  document.getElementById('overlay').style.display = 'none';
  window.__frame = () => { frame(); const e = document.querySelector('#comms.on .cm-say'), l = e && e.textContent; if (l && heard.at(-1) !== l) heard.push(l); };
  const F = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true })), ID = 'side:tavi-home', TAVI = () => GAME.squad.allies.find(a => a.apprentice);
  const sides = (o) => { prof().sides = { 'side:ledger-child': 1, ...o }; }, grown = (stage, days) => Object.assign(st(), { taken: 1, met: 1, grown: 1, home: 0, stage, xp: [0, 80, 240, 520][stage], lessons: ['hold'], days: { take: 1, ...days } });
  prof().rank = 3; sides(); grown(1, { braid: 1, tune: 1 });
  const play = (id, end) => {   // a scene from its first beat to its last, every line and every F
    need(until(() => H().id === id, 600), 'the scene never begins'); let n = 0, was = -1, list = []; heard.length = 0;
    need(until(() => { const s = H(); if (s.id) list = s.P.beats; const b = s.id && list[s.i]; if (b && b.ask && GAME.work().at && s.i !== was && s.t > b.t0 + 0.6 && s.t < b.t1 - 0.02){ was = s.i; n++; T.key('f', 'KeyF'); } return !s.id; }, 9000), 'it never ends');
    need(n === list.filter(b => b.ask).length, 'asked, and answered ' + n + ' times'); let at = -1; for (const b of list.filter(b => b.say)){ const k = heard.findIndex((h, j) => j > at && h.startsWith(b.say.slice(0, 16))); need(k > at, 'never read, or out of turn: ' + b.say + ' / ' + heard.join(' | ')); at = k; }
    need(!player.touch && !player.kneel && !document.body.classList.contains('handsfull'), 'their hands are still full'); return list;
  };
  const said = (re) => heard.some(h => re.test(h)), door = () => GAME.shared.arenaGroup.userData.door, toDoor = () => { need(T.start(ID, 2), 'no duel'); need(until(() => T.M().s && T.M().s.foe, 600), 'he never comes'); T.M().s.over = true; need(until(() => { T.clear(); return !T.live().length; }, 600), 'he never falls'); };   // (the door waits for an empty field: game/tavi-meet.js)
  const PLAYS = {
    lock(){
      const lock = (h) => GAME.PROFILE.sideLock(GAME.taviHome.def, h); sides(); grown(1, { braid: 1 }); need(/HEAR TAVI OUT/.test(lock('jedi')), 'open before Tavi has asked: ' + lock('jedi')); need(A.dayDue() === 'tune' && !A.homeState(), 'and Tavi has nothing to ask');
      st().days.tune = 1; need(!lock('jedi') && A.homeState() === 'ready' && A.dayDue() === null, 'asked, and still shut: ' + lock('jedi')); need(lock('mando') && lock('trooper'), 'another hero could go');
      need(!GAME.SIDE_QUESTS.some(q => q.slug === 'tavi-home'), 'it is on the list of calls'); grown(0, {}); need(A.dayDue() !== 'tune', 'before the braid'); grown(1, { braid: 1, tune: 1 }); return 'only the Jedi, once asked';
    },
    hill(){
      st().home = 1; heard.length = 0; need(T.start(ID, 0), 'it never began'); need(until(TAVI, 300), 'left at home, and Tavi doesn\'t come to their own mission'); need(GAME.squad.allies.length === 1, 'somebody else came: ' + GAME.squad.allies.map(a => a.name));
      need(until(() => said(/It's louder here/), 600), 'nothing said as you land'); const out = [];
      for (let k = 0; k < 3; k++){ const s = T.M().s; need(until(() => s.cur && s.k === k, 300), 'no mast ' + k); T.put(s.cur.x + 1.6, s.cur.z + 1.2); step(60); T.clear(); s.cur.prog = 99; need(until(() => s.k > k || T.M().i > 0, 300, () => T.clear() && false), 'mast ' + k + ' never falls'); const w = [/only a recording/, /I always stop there/][k]; if (w) need(until(() => { T.clear(); return said(w); }, 900), 'nothing said about mast ' + k + ': ' + heard.join(' | ')); }
      need(until(() => T.M().i === 1 && T.M().s && T.M().s.prog != null, 900), 'never up to the yard'); T.put(0, -20, 2.7); step(30); need(Math.abs(player.group.position.y - 2.7) < 0.3, 'the yard is ' + player.group.position.y.toFixed(2) + ' high'); need(door() && door().leaf.rotation.y === 0, 'the door is open already');
      const p0 = T.M().s.prog; until(() => said(/not with them/), 1500, () => { T.put(0, -20, 2.7); return false; }); need(said(/Go away/) && said(/not with them/), 'nobody behind the door'); need(T.M().s.prog > p0 + 1, 'stood in the yard, and it doesn\'t count: ' + T.M().s.prog); out.push('held from ' + p0.toFixed(1) + ' to ' + T.M().s.prog.toFixed(1));
      T.M().s.prog = 99; need(until(() => { T.clear(); return T.M().i === 2 && T.M().s && T.M().s.foe; }, 1500), 'he never comes'); const e = T.M().s.foe, top = () => Math.abs(e.group.position.y - 2.7) < 0.2; until(() => e.state !== 'spawn', 200); need(e.callName === 'THE COLLECTOR' && top() && e.group.position.z < -15, 'who, and where: ' + e.callName + ' ' + e.group.position.y.toFixed(2)); need(e.group.scale.x > 1, 'he has no size'); need(!H().id, 'the door opens before he is down');
      let near = 99; T.put(0, -24.5, 2.7); until(() => { near = Math.min(near, T.dist(e.group.position)); return near < 4; }, 700); need(near < 4, 'he never reaches you: ' + near.toFixed(1)); out.push('he came to ' + near.toFixed(1) + ' m'); T.hit(e, 1e6); for (let i = 0; i < 12 && !e.dead; i++){ step(60); T.hit(e, 1e6); }
      need(until(() => H().id === 'tavihome', 900), 'he is down, and nobody opens the door'); GAME.hand.finish(); st().home = 0; return out.join(', ');
    },
    ring(){ const out = [];   // Tavi on a post and you off it: it turns all the same, on every post there is (it used to stick for good)
      const posts = Object.values(GAME.MISSIONS).flatMap(d => d.objectives.map((o, i) => [d, i, o])).filter(([, , o]) => o.kind === 'capture' && o.squadRate == null).map(([d, i]) => [d.id, i]);
      for (const [id, i] of [[ID, 0], ...posts]){ need(T.start(id, i), id + ' never began'); need(until(() => GAME.squad.allies.length && T.M().s.cur, 300), id + ': nobody with you'); const s = T.M().s, c = s.cur, a = GAME.squad.allies[0]; let was = c.prog;
        const set = () => { for (const e of enemies) if (!e.dead) e.group.position.set(c.x + 30, e.group.position.y, c.z); a.hp = a.maxHp; a.group.position.set(c.x, a.group.position.y, c.z); T.put(c.x + (c.x > 0 ? -9 : 9), c.z); return false; };
        set(); step(120, set); need(c.prog > was + 0.2, id + ': with only them on it, it goes from ' + was + ' to ' + c.prog); T.put(c.x + 1, c.z); need(until(() => s.k > 0 || T.M().i > i || T.M().won || s.over, 1800, () => { for (const e of enemies) if (!e.dead) e.group.position.set(c.x + 30, e.group.position.y, c.z); T.put(c.x + 1, c.z); return false; }), id + ': and then it never falls: ' + c.prog); out.push(id); }
      return out.join(', ');
    },
    door(){ const out = [];
      for (const [stage, days, line] of [[1, { braid: 1, tune: 1 }, /still working on the name/], [3, { braid: 1, blade: 1, knight: 1, tune: 1 }, /family too/]]){
        grown(stage, days); toDoor(); need(until(() => H().id === 'tavihome', 300), 'no scene'); step(30); const a = TAVI(); need(a && !a.group.visible, 'two of them'); play('tavihome'); need(said(line), 'stage ' + stage + ' ends another way: ' + heard.at(-1));
        need(TAVI().group.visible && !TAVI().hand && door().leaf.rotation.y > 1.4, 'Tavi, or the door, is not put back'); need(until(() => T.M().won || G.mode === 'victory', 600), 'and the mission never ends'); out.push(heard.at(-1)); }
      grown(1, { braid: 1, tune: 1 }); return out.join(' / ');
    },
    skip(){ toDoor(); need(until(() => H().id === 'tavihome' && H().t > 2, 600), 'no scene'); F('keydown'); need(until(() => !H().id, 300), 'HOLD F, and it goes on'); F('keyup'); step(5); need(!player.touch && TAVI().group.visible && door().leaf.rotation.y > 1.4, 'left half done'); need(until(() => T.M().won || G.mode === 'victory', 600), 'and the mission never ends'); return ''; },
    asked(){ grown(1, { braid: 1 }); need(GAME.TAVI.playDay('tune'), 'the day never begins'); play('tavi'); need(st().days.tune && A.homeState() === 'ready', 'asked, and it is still shut'); return ''; },
    after(){ const out = []; sides({ 'side:tavi-home': 1 });
      for (const [key, line] of [['theirs', /home for supper/], ['order', /needed here/]]){ grown(2, { braid: 1, blade: 1, tune: 1 }); prof().sidePicks = { 'side:tavi-home': key }; need(A.dayDue() === 'answer', 'no day after'); step(30); need(!GAME.taviHome.set, 'the set is there before it is built');
        need(GAME.TAVI.playDay('answer'), 'the day never begins'); play('tavi'); need(said(line), key + ', and Tavi says ' + heard.at(-1)); step(30); need(GAME.taviHome.set && GAME.taviHome.set.parent, 'no set at the post'); const l = A.apprenticeLines('TAVI'); need(l.some(t => /Wren/.test(t)) && l.some(t => key === 'order' ? /I should have/.test(t) : /I picked/.test(t)), 'nothing new to say'); out.push(key); }
      need(A.homeState() === 'won', 'and it can\'t be played again'); return out.join(', ');
    },
  };
  window.PARTS = Object.keys(PLAYS);
  window.play = (k) => { try { T.tough = true; return { ok: true, say: PLAYS[k]() || '' }; } catch(e){ return { ok: false, say: (e.message || e) + '  ' + JSON.stringify({ id: H().id, t: H().t, i: T.M().i, mode: G.mode }) }; } };
};
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, browser = await launchSimBrowser(), errors = [], page = await steppedPage(browser, 'jedi', errors); let failed = 0, ran = 0, home = false;
await page.setViewportSize({ width: 1280, height: 720 }); await page.evaluate(install);
const until = async (f, max = 300) => { for (let i = 0; i < max; i++){ await page.waitForTimeout(60); if (await page.evaluate(f)) return true; } return false; };
const wing = async () => {   // (a wing is built between frames, so these waits are real ones)
  await page.evaluate(() => GAME.hub.startHub()); await until(() => { T.step(6); return GAME.G.hub && GAME.G.mode === 'play'; }); await page.waitForTimeout(500); await page.evaluate(() => { window.WING = GAME.shared.arenaGroup; window.WING_LINKED = GAME.hub.linked; GAME.hub.goWing('training'); });
  const ok = await until(() => { T.step(6); return (WING_LINKED ? GAME.shared.arenaGroup === WING : GAME.shared.arenaGroup !== WING) && GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && GAME.G.hubWing === 'training' && !!GAME.APPRENTICE.apprenticeNow().fig; }, 1000); await page.waitForTimeout(500); await page.evaluate(() => T.step(60)); return ok;
};
for (const k of (await page.evaluate(() => PARTS)).filter(k => !ONLY || ONLY.includes(k))){
  if (!home && (k === 'asked' || k === 'after')) { home = await wing(); if (!home){ failed++; ran++; console.log('FAIL ' + k + ': never reached the ready Training wing'); continue; } }
  const t0 = Date.now(), e0 = errors.length, r = await page.evaluate((k) => play(k), k), wrong = errors.slice(e0), bad = !r.ok || wrong.length > 0; ran++; if (bad) failed++;
  console.log((bad ? 'FAIL ' : 'ok   ') + k.padEnd(8) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]'); if (wrong.length) console.log('     ' + [...new Set(wrong)].slice(0, 3).join('\n     ').slice(0, 900));
}
await browser.close();
console.log(failed || !ran ? '\nTAVI HOME SMOKE FAILED: ' + failed + ' of ' + ran : '\nTavi has been home');
process.exit(failed || !ran ? 1 : 0);
