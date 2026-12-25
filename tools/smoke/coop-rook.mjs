// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ROOK'S STORY FOR TWO (tools/smoke/rook.mjs is it alone): the Mandalorian hosts, somebody else is the guest, on the BUILT game
// with the drawing off. Rook is in the same place on both screens doing the same thing, both hear him knock, and what the
// guest does about it counts: the guest can pull the locker's door off, take the foe he calls, and knock on his bucket. What
// he leaves behind him (data/trail.js) holds both of them, says the same to both, and either can put a hand to it.
// ONLY=night,day,… runs just those; PEER_PORT=… the signalling port (to run two copies side by side).
//   npm run build && npm run smoke:coop-rook

import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { launchSimBrowser } from '../sim-browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = +(process.env.PEER_PORT || 9061), ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=' + PORT;
const poll = { timeout: 60000, polling: 200 };
const server = PeerServer({ port: PORT, host: '127.0.0.1', path: '/' });
const browser = await launchSimBrowser(), errors = [];
async function open(name){
  const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
  page.on('pageerror', e => errors.push(name + ': ' + (e.stack || e.message)));
  page.on('console', m => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
  if (process.env.SHOW) { page.on('framenavigated', f => console.log('  ' + name + ' went to ' + f.url().slice(-60))); page.on('crash', () => console.log('  ' + name + ' CRASHED')); page.on('close', () => console.log('  ' + name + ' closed')); }
  await page.addInitScript(() => {
    try {
      localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1');
      for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); for (const m of ['refuge', 'finding', 'finding-day', 'covert']) localStorage.setItem('sw_mission_' + m + '_' + h, '1'); }
    } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  });
  await page.goto(url, { timeout: 120000 });
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, poll);
  await page.evaluate(() => {
    const { G, player, enemies } = GAME, P = () => player.group.position;
    GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; GAME.shared.lockFallback = true;
    const key = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true }));
    window.C = { P, M: () => GAME.missionState(), S: () => GAME.twistState().s, R: () => GAME.finding.rook(), F: () => GAME.finding.state(), tough: true, scenes: [], heard: [], keep: false,
      put(x, z, y = 0){ P().set(x, y, z); player.vel.set(0, 0, 0); }, dist: (x, z) => Math.hypot(P().x - x, P().z - z), live: () => enemies.filter(e => !e.dead),
      look(x, z){ G.yaw = Math.atan2(x - P().x, z - P().z); G.pitch = 0; }, f(){ key('keydown'); key('keyup'); }, hold(on){ key(on ? 'keydown' : 'keyup'); },
      work(){ const w = GAME.work(); if (w.at && !(w.rest > 0) && !w.crowd && Math.abs(w.needle - w.mark) < 0.07) C.f(); },
      hit(e, n){ GAME.damageEnemy(e, n, P().clone().set(0, 0, 1), 1); }, clear(keep){ for (const e of [...enemies]) if (!e.dead && e.state !== 'spawn' && !(keep && keep(e))) GAME.damageEnemy(e, 99999, P().clone().set(0, 0, 1), 0); } };
    setInterval(() => { if (G.mode === 'play' && C.tough) player.hp = 1e3; const c = document.querySelector('#comms.on .cm-say'); if (c && C.heard.at(-1) !== c.textContent) C.heard.push(c.textContent);
      const l = document.querySelector('#cutscene .cs-line, .cs-say'); if (G.cutscene && l && l.textContent && C.scenes.at(-1) !== l.textContent) C.scenes.push(l.textContent);
      if (C.each) try { C.each(); } catch(e){ console.error('each: ' + e.message); C.each = null; } }, 15);
  });
  return page;
}
const past = () => { const { G } = GAME; if (G.cutscene && !(window.C && C.keep)) GAME.cutscene.skipScene();
  // (whatever a chapter hands either of them, but never the story's own choice: that one is the test's to make)
  for (const sel of ['#chapcard.open [data-go]', '#abilitycard.open [data-pick="0"]', '#abilitycard.open [data-next]', '#meditate.open [data-fork]', '#meditate.open [data-next]', '#meditate.open .go', '#armorypick.open [data-go]', '#armory.open [data-go]']){ const b = document.querySelector(sel); if (b && !b.closest('.cc-choice') && !(window.C && C.leave)){ b.click(); break; } }
  if (G.paused){ const o = document.getElementById('goText'); if (o && o.offsetParent) o.click(); } };
async function toPlay(page){
  for (let i = 0; i < 60 && !(await page.evaluate(() => GAME.G.mode === 'play' && !GAME.G.paused)); i++){
    await page.evaluate(past);
    for (const sel of ['#goText', '#trainNo', '#forms [data-go]']) if (await page.isVisible(sel)) await page.click(sel, { timeout: 1500 }).catch(() => {});
    await page.waitForTimeout(120);
  }
}
const info = () => { const M = GAME.missionState(), t = GAME.twistState(), s = t.s || {}, R = GAME.finding.rook(), N = GAME.home.state(); return { id: M.def && M.def.id, i: M.i, o: M.o && M.o.kind, mode: GAME.G.mode, scene: !!GAME.G.cutscene, at: GAME.player.group.position.toArray().map(v => +v.toFixed(1)), rook: R && [R.x, R.y, R.z, R.pose].map(v => typeof v === 'number' ? +v.toFixed(1) : v), s: Object.fromEntries(Object.entries({ ...(M.s || {}), ...s }).filter(([, v]) => typeof v !== 'object').slice(0, 22)),
  home: N.st ? { st: N.st, t: +N.t.toFixed(1), i: N.i, me: N.me, led: N.led, kneel: !!GAME.player.kneel, work: GAME.work().at } : 0, find: [GAME.trail.state().st, GAME.trail.state().me], hero: { hp: Math.round(GAME.player.hp), down: !!GAME.player.downed, guest: !!GAME.G.coopGuest, paused: !!GAME.G.paused } }; };
let host, guest, playing = '';   // (playing: the mission by itself, or the campaign)
const began = Date.now(), SHOW = !!process.env.SHOW;   // SHOW=1: what it is waiting for, as it goes
// (an answer that is an object is a yes: the whole field would come over with it)
const ask = (page, fn) => page.evaluate(`(() => { const v = ${typeof fn === 'string' ? '(' + fn + ')' : '(' + fn + ')()'}; return v && typeof v === 'object' ? true : v; })()`);
async function until(page, fn, seconds, what){
  if (SHOW) console.log('  ' + ((Date.now() - began) / 1000).toFixed(1).padStart(6) + ' ' + what);
  for (const t0 = Date.now(); Date.now() - t0 < seconds * 1000;){
    for (const p of [host, guest]) if (p) await p.evaluate(past);
    const v = await ask(page, fn); if (v) return v;
    await page.waitForTimeout(60);
  }
  throw new Error(what + ' never happened · host ' + JSON.stringify(await host.evaluate(info)) + (guest ? ' · guest ' + JSON.stringify(await guest.evaluate(info)) : ''));
}
const need = (ok, why) => { if (!ok) throw new Error(why); };
const each = (page, fn) => page.evaluate(`C.each = ${fn || null}`);
async function meet(what = 'mission', hero = 'jedi'){
  const [h, g] = await Promise.all([open('host'), open('guest')]); host = h; guest = null;
  await h.evaluate(() => document.getElementById('mode-coop').click()); await h.click('#coophost');
  await h.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await h.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await g.evaluate(() => document.getElementById('mode-coop').click()); await g.fill('#coopcode', code); await g.click('#coopjoin');
  for (const p of [h, g]) await p.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
  await h.click('#coopclose'); playing = what;
  if (what === 'campaign'){ await h.$eval('#hero-mando', el => el.click()); await h.$eval('#mode-campaign', el => el.click()); await toPlay(h); await h.evaluate(() => { GAME.startChapter(1); }); }
  else { await h.$eval('#hero-jedi', el => el.click()); await h.$eval('#mode-mission', el => el.click()); await h.evaluate(() => document.getElementById('msn-refuge').click()); await toPlay(h); }
  await g.waitForFunction(() => document.getElementById('coopjoinrun').style.display !== 'none', null, poll);
  await g.click('#coopclose'); await g.$eval('#hero-' + hero, el => el.click()); await g.evaluate(() => document.getElementById('mode-coop').click()); await g.click('#coopjoinrun');
  await toPlay(g); guest = g; await until(g, () => GAME.G.coopGuest && GAME.missionState().def, 30, 'the guest joining');
}
async function part(){ for (const p of [host, guest]) if (p) await p.context().close().catch(() => {}); host = guest = null; }
// the host starts it from objective i, and the guest is brought in the way a dropped link is mended
async function together(id, i, hero){
  if (!host || !guest || playing !== 'mission'){ await part(); await meet(); }
  for (const [p, h] of [[host, 'mando'], [guest, hero]]) await p.evaluate((h) => { Object.assign(C, { each: null, tough: true, scenes: [], heard: [], keep: false }); GAME.G.hero = h; GAME.setHero(h); }, h);
  await host.evaluate(([id, i]) => { GAME.G.missionId = id; GAME.startMission(id, i); GAME.G.mode = 'play'; }, [id, i]);
  await guest.evaluate((id) => Object.assign(GAME.G, { coopGuest: false, coopWasGuest: true, mode: 'play', missionId: id }), id);
  await until(host, `GAME.missionState().i === ${i} && GAME.missionState().o`, 40, id + ' beginning');
  await until(guest, `GAME.G.coopGuest && GAME.missionState().def && GAME.missionState().def.id === '${id}' && GAME.missionState().i === ${i} && GAME.missionState().o`, 30, 'the guest following into ' + id);
  await until(host, () => GAME.partnerInfo().here, 10, 'the guest being there on the host\'s screen');
}
// …and a chapter of his campaign with both of them in it, as far as its last objective (done: past that too, to where it closes)
async function chapter(id, hero, done){
  if (!host || !guest || playing !== 'campaign'){ await part(); await meet('campaign', hero); }
  for (const p of [host, guest]) await p.evaluate(() => Object.assign(C, { each: null, tough: true, scenes: [], heard: [], keep: false }));
  const n = await host.evaluate((id) => { const n = GAME.chapters().findIndex(c => c.id === id); GAME.startChapter(n); return n; }, id);
  // (somebody can still have the last chapter's upgrade page up: here nobody waits for them)
  for (const [p, w] of [[host, 'host'], [guest, 'guest']]) await until(p, `(() => { const t = document.getElementById('skilltree'), b = document.getElementById('continueBtn'); if (t.style.display === 'flex') b.click(); return GAME.G.chapter === ${n} && !GAME.G.cardUp && !GAME.G.skillSelect && GAME.missionState().o; })()`, 40, 'the ' + w + ' in ' + id);
  await until(host, `(() => { const M = GAME.missionState(), n = M.def.objectives.length, over = /aftermath|chapterdone/.test(GAME.shared.levelPhase); if (over || ${!done} && M.i === n - 1) return true;
    if (M.o && !GAME.G.cutscene && !(C.t > performance.now())){ const f = (M.s || {}).foe; if ((M.o.foe || M.o.quarry) && (!f || f.state === 'spawn')) return false; C.t = performance.now() + 500; GAME.skipObjective(); C.clear(); } return false; })()`, 90, id + ' getting that far');
}
// …and his last one, from the Magistrate on, with both of them in front of him
async function toMagistrate(smiths = 'freed', hero = 'jedi'){
  if (!host || !guest || playing !== 'campaign'){ await part(); await meet('campaign', hero); }
  for (const p of [host, guest]) await p.evaluate(() => Object.assign(C, { each: null, tough: true, scenes: [], heard: [], keep: false }));
  await host.evaluate((smiths) => { const { G } = GAME, list = GAME.chapters(), pos = list.length - 1; G.story = { ...(G.story || {}), smiths }; G.checkpoint = { idx: list[pos].level, ch: pos, waveTotal: 24, boss: true, bossWaveTotal: 28 }; GAME.startChapter(pos, { retry: true }); }, smiths);
  await until(host, () => GAME.finale && GAME.finale.fin && !GAME.G.cutscene && !GAME.G.skillSelect, 60, 'the Magistrate'); await until(guest, () => GAME.finale && GAME.finale.net && !GAME.G.cutscene && !GAME.G.skillSelect, 40, 'the Magistrate on the guest\'s screen');
}
// he goes to his knees, both of them say what becomes of him, and the host sees to it. Then somebody is still up there
async function bringHim(pick = 'ended'){
  await host.evaluate(() => { for (const e of C.live()) if (e !== GAME.finale) C.hit(e, 99999); GAME.finaleMove('defeat', 3); });
  for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, () => GAME.lastBlowState() && GAME.lastBlowState().stage === 'wait' && !!document.querySelector('#chapcard.open .cc-choice'), 40, 'the ' + n + ' being asked what becomes of him');
  for (const p of [host, guest]) await p.evaluate((k) => document.querySelector('#chapcard.open [data-go="' + k + '"]').click(), pick);
  for (const p of [host, guest]) await until(p, () => { const b = document.querySelector('#chapcard.open [data-go="go"], #chapcard.open .gv-go'); if (b) b.click(); return !document.querySelector('#chapcard.open'); }, 40, 'their pick settling');
  if (pick === 'ended'){ await until(host, () => GAME.lastBlowState() && GAME.lastBlowState().armed, 20, 'the blow'); await host.evaluate(() => GAME.lastBlow('strike')); }
  for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, 'GAME.home.state().st === 1', 40, 'the ' + n + ' being sent to the boy');
}
const both = (fn) => Promise.all([host, guest].map(p => p.evaluate(fn)));
const rookGap = async () => { const [a, b] = await both(() => { const R = C.R(); return R && [R.x, R.y, R.z]; }); return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) : 99; };
// ...no further than `most`, once the slower of the two has caught up with where he went (3 s of it: a loaded machine draws in fits)
const rookNear = async (most) => { let d = 99; for (let n = 0; n < 20 && d >= most; n++){ if (n) await host.waitForTimeout(150); d = await rookGap(); } need(d < most, 'he is ' + d.toFixed(1) + ' m apart on the two screens'); return d; };

const PLAYS = {
  // the night: both hear him, the guest pulls the door off, both see the two of them meet, he goes up with whoever has him
  async night(){
    await together('finding', 1, 'jedi');
    await until(guest, () => C.F().seen >= 1, 20, 'the guest hearing him knock'); await until(guest, () => C.heard.some(l => /knocking/.test(l)), 12, 'the guest reading what the host said about it');
    await each(host, '() => C.put(12, -26)'); await each(guest, '() => { C.put(20.6, -27); C.look(22.6, -27); C.work(); }');
    for (const p of [host, guest]) await p.evaluate(() => { C.keep = true; });
    await until(host, () => GAME.G.cutscene, 40, 'the guest getting the door open'); need((await guest.evaluate(() => C.F().open)) > 0.05, 'the door is shut on the guest\'s screen');
    await until(guest, () => GAME.G.cutscene, 10, 'the guest seeing them meet'); await until(guest, () => C.scenes.some(l => /helmet/.test(l)), 40, 'the guest hearing it');
    for (const p of [host, guest]) await p.evaluate(() => { C.keep = false; }); await each(host); await each(guest);
    // (the foot of the ship's ramp: both of them have to be there)
    await until(host, () => C.M().i === 2 && C.M().s && C.M().s.phase, 30, 'the run'); const ramp = '() => { if (GAME.endings().st === 3) return; if (GAME.endings().taken) C.put(9 + SIDE, 23.7); C.clear(); }';
    await each(host, ramp.replace('C.clear()', 'if (!GAME.endings().taken) C.put(20.6, -27); C.clear()').replace('SIDE', '0.6')); await each(guest, ramp.replace('SIDE', '-0.6').replace('C.clear();', ''));
    await until(guest, () => GAME.endings().taken, 20, 'him in the host\'s arms, on the guest\'s screen'); await until(guest, () => GAME.endings().st === 2, 30, 'the ship down on the guest\'s screen');
    for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, () => GAME.missionState().won || GAME.G.mode === 'victory', 60, 'the ' + n + '\'s way out');
    return 'the guest opened the door, and saw it';
  },
  // the walk: he is in one place, his line is cut on both, and he waits for whoever comes
  async day(){
    await together('finding-day', 0, 'trooper');
    await until(guest, () => !!C.R(), 15, 'Rook on the guest\'s screen'); await each(guest, '() => { const s = C.M().o && C.M().o.stops ? C.M().o.stops[0] : null; if (s) C.put(s.at[0], s.at[1]); }');
    await until(host, () => C.M().s.st === 'act', 25, 'the guest getting to the plate'); await guest.waitForTimeout(2500); let d = await rookNear(0.8);
    need((await guest.evaluate(() => C.R().pose)) === 'tall', 'he isn\'t standing tall for it on the guest\'s screen');
    await each(guest, '() => { C.put(-7.6, -1.9); C.f(); }'); await until(host, () => C.F().cut, 12, 'the guest cutting his line'); await until(guest, () => !!C.F().line, 6, 'the line on the guest\'s screen'); await each(guest);
    // (the host is off on his own: it is the guest who is there with him, and the host goes on as he was)
    const own = await guest.evaluate(() => { const W = GAME.word.state(); return [W.k, W.me, W.who === GAME.coopNet.slot, !!GAME.shared.endCam, !!(GAME.player.touch && GAME.player.touch.at)]; }); need(own[0] === 0 && own[1] && own[3], 'the guest isn\'t in it with him: ' + own); need(own[2] && own[4], 'and it isn\'t the guest\'s hand: ' + own); need(!(await host.evaluate(() => GAME.shared.handsFull)), 'the host is 30 m off, and stands there with his hands full');
    await until(host, () => C.M().s.k === 1, 40, 'the two of them having had their say'); await until(guest, () => !GAME.shared.handsFull && !GAME.shared.endCam, 6, 'the guest getting his hands back');
    return 'the guest cut his line with his own hand, he is within ' + d.toFixed(2) + ' m';
  },
  // the hold: the guest takes the one he calls
  async calls(){
    await together('finding-day', 1, 'jedi'); await each(host, '() => C.put(-6.4, 11.5)');
    await until(guest, () => C.R() && C.R().pose === 'sit' && C.R().y > 3.6, 25, 'him up on the wing on the guest\'s screen'); const d = await rookNear(0.8);
    await until(guest, () => C.S() && C.S().n >= 1 && C.S().nid, 40, 'a call on the guest\'s screen');
    await each(guest, '() => { const e = C.live().find(e => e.nid === C.S().nid); if (e){ C.put(e.group.position.x, e.group.position.z + 2); C.hit(e, 400); } }'); const n = await until(host, () => C.S().got, 15, 'the guest getting one he called'); await each(guest);
    return 'the guest got ' + n + ' of the ones he called';
  },
  // his ship back out of the picker's hands: three knocks on the wing, and the guest's blows land whole while its plates are open. Then what he made
  async breaker(){
    await together('finding-day', 2, 'jedi');
    await until(host, () => C.M().s && C.M().s.foe && C.M().s.foe.state === 'chase', 40, 'the Breaker'); await until(guest, () => C.S() && C.S().phase === 1, 40, 'the three knocks on the guest\'s screen'); await until(guest, () => C.S().phase === 2, 10, 'the plates open on the guest\'s screen');
    const hp = await host.evaluate(() => C.M().s.foe.hp); await guest.evaluate(() => { const e = C.live().sort((a, b) => b.maxHp - a.maxHp)[0]; C.hit(e, 30); }); await until(host, `C.M().s.foe.hp < ${hp} - 24`, 6, 'the guest\'s blow landing whole while they are open');
    await host.evaluate(() => GAME.damageEnemy(C.M().s.foe, 99999, GAME.player.group.position.clone().set(0, 0, 1), 0)); await until(host, () => C.M().i === 3 && C.M().s, 40, 'what he made');
    await each(guest, '() => { const o = C.M().def.objectives[3], s = o.stops[0]; C.put(s.at[0], s.at[1]); if (C.R() && C.R().wear && C.t++ > 60) C.f(); }'); await guest.evaluate(() => { C.t = 0; }); await until(guest, () => C.R() && C.R().wear, 40, 'the bucket on the guest\'s screen');
    await until(host, () => C.M().s.st === 'told', 25, 'the guest knocking on it'); await until(guest, () => !!document.getElementById('helmview'), 12, 'the guest seeing who it is from in there'); for (const [p, w] of [[host, 'host'], [guest, 'guest']]) await until(p, () => GAME.missionState().won || GAME.G.mode === 'victory', 60, 'the ' + w + '\'s win');
    return 'the guest hurt it while it was open, and knocked on his bucket';
  },
  // the loss: he is on the same shoulder on both screens, the guest is on the end of the line too and their pulls count, and it is the host's to pick up
  async loss(){
    await together('covert', 2, 'trooper'); const N = '(GAME.snatch.state())';
    await until(host, () => C.M().s && C.M().s.foe && C.M().s.foe.state === 'chase', 40, 'VX-7'); await host.evaluate(() => { const e = C.M().s.foe; e.hp = e.maxHp * 0.7; });
    await until(guest, () => C.R() && C.R().pose === 'sit' && C.R().y > 1.5, 25, 'him up on the wall on the guest\'s screen'); let d = await rookNear(0.8);
    await until(guest, () => C.S() && C.S().phase === 1, 30, 'it winding up on the guest\'s screen'); await until(guest, () => C.S().phase === 3, 10, 'it not being able to stop, on the guest\'s screen');
    await host.evaluate(() => GAME.damageEnemy(C.M().s.foe, 99999, GAME.player.group.position.clone().set(0, 0, 1), 0));
    await until(guest, `${N}.st === 1`, 10, 'it going for him, on the guest\'s screen'); await until(guest, `${N}.st === 2 && C.R() && C.R().held`, 12, 'him on its shoulder on the guest\'s screen');
    const run = '() => { const h = GAME.snatch.hunter(), n = GAME.snatch.state(); if (h && n.st === 2) C.put(h.F.g.position.x + SIDE, h.F.g.position.z - 5); else if (n.st === 3) C.put(SIDE, 14); }';
    await each(guest, run.replaceAll('SIDE', '-1')); await each(host, '() => C.put(-6, -20)');   // (the host stands there: it is the guest who runs it down)
    await until(host, `${N}.st === 3`, 30, 'the guest running it down'); d = await rookNear(1.2);
    await each(host, run.replaceAll('SIDE', '1.2')); await until(guest, () => GAME.work().at === 'line', 10, 'a line for the guest to throw'); await guest.evaluate(() => { C.tries = setInterval(() => C.f(), 100); });
    await until(host, `${N}.st === 4`, 10, 'the guest\'s line catching'); await guest.evaluate(() => clearInterval(C.tries)); await until(guest, () => GAME.shared.handsFull && GAME.player.haul, 6, 'the guest\'s hands on it'); need(await host.evaluate(() => GAME.shared.handsFull && !!GAME.player.haul), 'the host\'s hands aren\'t on it');
    const at = await both(() => C.P().x); need(Math.abs(at[0] - at[1]) > 1.2, 'they are stood in the same place (' + at.map(v => v.toFixed(1)).join(', ') + ')');
    await each(host); await each(guest, '() => C.work()'); await until(host, `${N}.pull > 0.3`, 12, 'the guest\'s pulls counting'); const pull = await host.evaluate(`${N}.pull`);
    for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, `${N}.st === 5`, 14, 'the cut on the ' + n + '\'s screen'); await each(guest);
    for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, () => !GAME.shared.handsFull && !GAME.shared.endCam, 10, 'the ' + n + ' getting their hands back');
    await until(guest, `${N}.st === 6`, 12, 'his bucket on the guest\'s screen'); await each(host, '() => { if (!GAME.snatch.state().taken){ C.put(2.2, 16.2); C.f(); } }');
    await until(guest, `${N}.taken`, 15, 'the guest seeing the host pick it up'); need(!(await guest.evaluate(() => GAME.shared.endCam)), 'the guest\'s own view was taken for it');
    await until(guest, () => { const K = GAME.keepsake.state(); return !!(K.hang && K.hang.visible && K.hang.parent && K.hang.parent !== GAME.player.rig.hips); }, 12, 'it on the host\'s belt, on the guest\'s screen');
    for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, () => GAME.missionState().won || GAME.G.mode === 'victory', 40, 'the ' + n + '\'s end of it');
    return 'the guest ran it down, threw the line and pulled it to ' + pull.toFixed(2);
  },
  // what he left on the wall of his cell: the guest's hand on it, both of them held, and the same words
  async wall(){
    await chapter('lothal', 'jedi', true); for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, 'GAME.trail.state().st >= 1 && GAME.calmTarget()', 40, 'the ' + n + ' being sent to it');
    const [a, b] = await both(() => { const t = GAME.calmTarget(); return [t.x, t.z]; }); need(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.2, 'sent to different places'); const Q = '(GAME.trail.state())';
    await each(host, `() => { if (${Q}.st < 3) C.put(${a[0]} - 1.4, ${a[1]} + 1.6); }`); await each(guest, `() => { if (${Q}.st < 3) C.put(${a[0]} - 0.3, ${a[1]}); }`);
    await until(guest, 'GAME.work().at', 20, 'a prompt for the guest'); await guest.evaluate(() => { C.tries = setInterval(() => C.f(), 100); }); await until(host, `${Q}.st === 3`, 10, 'the guest\'s hand on it'); await guest.evaluate(() => clearInterval(C.tries));
    await until(guest, `${Q}.st === 3`, 6, 'it being told on the guest\'s screen'); return held('lothal');
  },
  // the arrow from the air: both of them out on the ramp, and neither screen goes on before it is over
  async arrow(){
    await chapter('jakku', 'trooper'); const E = '(GAME.endings())', Q = '(GAME.trail.state())'; await until(host, 'C.M().s && C.M().s.phase === "take"', 20, 'the core');
    await each(host, '() => { const M = C.M(), E = GAME.endings(), o = M.o; if (!o || E.st === 3) return; if (M.s.phase === "take") C.put(...o.prize.at); else { if (o.kind === "extract" && M.s.phase === "run") M.s.t = Math.max(M.s.t || 0, o.time - 5); C.put(o.pickup.at[0] - 0.6, o.pickup.at[1] + (o.pickup.yaw ? 1 : -1) * 6.4); } C.clear(); }');
    await each(guest, '() => { const E = GAME.endings(), o = C.M().o; if (!o || !E.taken || E.st === 3) return; C.put(o.pickup.at[0] + 0.6, o.pickup.at[1] + (o.pickup.yaw ? 1 : -1) * 6.4); }');
    for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, `${E}.st === 3`, 60, 'the ' + n + ' getting up into the ship'); await each(host); await each(guest);
    await guest.evaluate(() => { C.page = false; C.each = () => { if (GAME.trail.state().st === 3 && (GAME.G.skillSelect || document.querySelector('#abilitycard.open, #armory.open, #meditate.open'))) C.page = true; }; });
    await until(host, `${Q}.st === 3`, 40, 'being told to look down'); await until(guest, `${Q}.st === 3`, 6, 'the guest being told'); const say = await held('jakku', true); need(!(await guest.evaluate(() => C.page)), 'a page came up over it on the guest\'s screen'); return say;
  },
  // the one facing the wall: nobody is run at while it is read, on either screen, and then everybody is
  async shelf(){
    await chapter('mustafar', 'jedi'); const Q = '(GAME.trail.state())'; await until(host, 'C.M().s && C.M().s.phase === "take"', 20, 'the rack');
    await each(host, '() => { if (GAME.trail.state().st < 3) C.put(14, 25); }'); await each(guest, '() => { if (GAME.trail.state().st < 3) C.put(12.4, 24.4); }');
    for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, `${Q}.st === 3`, 12, 'the ' + n + ' at the rack'); need(!(await guest.evaluate(() => GAME.endings().taken)), 'they are on his back before he has read it');
    const say = await held('mustafar'); await until(guest, () => GAME.endings().taken && GAME.endings().prize.m.visible, 8, 'them on the host\'s back, on the guest\'s screen'); await until(guest, () => C.live().length > 0, 8, 'somebody coming, on the guest\'s screen'); return say;
  },
  // the last fight: he is at the front of it on both screens, both hear the three knocks, and the guest's blows land whole when that armour opens
  async throne(){
    await toMagistrate('buried'); const N = '(GAME.throne())', K = '(GAME.throneCalls())';
    await until(guest, () => { const n = GAME.throne(); return n.gone && C.R() && Math.abs(C.R().x - n.x - 1.7) < 0.4 && Math.abs(C.R().y - 0.8) < 0.15; }, 20, 'him at the edge of the step, on the guest\'s screen'); const d = await rookNear(0.3);
    need(await guest.evaluate(() => GAME.throne().solid), 'the guest can walk in to him'); await each(guest, '() => { const p = GAME.finale.group.position; C.put(p.x + 1, p.z + 9); }'); await each(host, '() => { const p = GAME.finale.group.position; C.put(p.x - 1, p.z + 14); C.clear((e) => e === GAME.finale); }');
    await host.evaluate(() => { const e = GAME.finale; e.hp = e.maxHp * 0.3; }); await until(host, () => GAME.finale.fin.phase === 3 && !GAME.finale.fin.sig, 30, 'his last third'); const n = await guest.evaluate(`${K}.n`); await guest.evaluate(() => { C.got = 0; const e = GAME.finale; C.was = GAME.throneCalls().n; });
    await host.evaluate(() => GAME.finaleMove('leap', 3)); await until(guest, `${K}.n > ${n} && ${K}.t >= 0`, 14, 'the three knocks on the guest\'s screen'); await until(guest, `${K}.open && ${K}.arrow`, 5, 'the armour open on the guest\'s screen'); need(await host.evaluate(`${K}.open`), 'and shut on the host\'s');
    const hp = await host.evaluate(() => GAME.finale.hp); await guest.evaluate(() => C.hit(GAME.finale, 40)); await until(host, `GAME.finale.hp < ${hp} - 30`, 5, 'the guest\'s blow landing whole while it is open'); await each(host); await each(guest);
    return 'the guest heard him, and hit it while it was open';
  },
  // the way home: the guest is the one who goes up to him, it is the host's hero who kneels, and both of them see all of it
  async home(){
    await toMagistrate(); await bringHim(); const H = 'GAME.home.state()', A = await guest.evaluate(() => { const a = GAME.home.state().A; return [a.x, a.z]; }), as = await guest.evaluate(() => GAME.G.hero);
    await each(host, `() => { if (${H}.st === 1) C.put(${A[0]} - 6, ${A[1]} + 9); }`); await each(guest, `() => { if (${H}.st === 1) C.put(${A[0]} + 0.4, ${A[1]} + 2.4); }`); await until(guest, 'GAME.work().at === "home"', 10, 'a prompt for the guest'); await guest.evaluate(() => C.f());
    for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, `${H}.st === 2 && GAME.shared.endCam && GAME.shared.handsFull`, 8, 'the ' + n + ' being in it'); await host.waitForTimeout(700);
    need(await host.evaluate(() => !!GAME.player.kneel), 'the host isn\'t down there with him'); need(!(await guest.evaluate(() => GAME.player.kneel)), 'and the guest is'); const at = await both(() => [C.P().x, C.P().z]); need(Math.hypot(at[0][0] - at[1][0], at[0][1] - at[1][1]) > 1.5, 'they are stood in the same place');
    need(await guest.evaluate(() => GAME.charFadeState().length) === 0, 'somebody is see-through on the guest\'s screen');
    // what the host's hands do is on both screens as he does it
    const hand = async (what) => { await until(host, `GAME.work().at && ${H}.P.beats[${H}.i].ask === '${what}'`, 60, 'the host\'s hand being asked for: ' + what); need(!(await guest.evaluate(() => GAME.work().at)), 'and the guest\'s is too'); };
    const held = async (what, seen, within = 6) => { await hand(what); await host.evaluate(() => C.hold(true)); await until(guest, `${H}.fill > 0.25 || ${H}.P.beats[${H}.i].ask !== '${what}'`, 6, 'the guest seeing the host\'s hands at it'); await until(host, `${H}.P.beats[${H}.i].ask !== '${what}'`, 8, 'it coming'); await host.evaluate(() => C.hold(false)); await until(guest, seen, within, 'the guest seeing it done'); };
    await held('helmoff', () => C.R() && !C.R().wear); let gap = 99; for (let n = 0; n < 30 && gap > 0.5; n++){ const [a, b] = await both(() => GAME.home.state().t); gap = Math.abs(a - b); await host.waitForTimeout(100); } need(gap <= 0.5, 'the two screens stay ' + gap.toFixed(2) + ' s apart');
    for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, `${H}.st === 4 && GAME.shared.placeLayout === 'mfForge'`, 75, 'the forge on the ' + n + '\'s screen');
    await held('helmon', () => C.R() && C.R().wear && C.R().hatIs === 'mine', 20);   // (you see out of it for a while before it is on him)
    await hand('knock'); await host.evaluate(() => C.f());
    for (const p of [host, guest]) await p.evaluate(() => { C.leave = true; }); for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, () => /THE CLAN IS WHOLE/.test((document.querySelector('#chapcard.open') || {}).textContent), 45, 'the story\'s last card on the ' + n + '\'s screen');
    const beats = await host.evaluate(() => ['throne', 'forge'].flatMap(k => GAME.home.data[k].beats.filter(b => b.say).map(b => b.say))); for (const [p, n] of [[host, 'host'], [guest, 'guest']]){ const h = await p.evaluate(() => C.heard), miss = beats.filter(l => !h.some(q => l.startsWith(q.slice(0, 24)))); need(!miss.length, 'the ' + n + ' never read: ' + miss[0]); }
    for (const p of [host, guest]) await p.evaluate(() => { C.leave = false; }); for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, () => GAME.G.mode === 'victory', 20, 'the ' + n + '\'s win');
    await part(); return beats.length + ' lines on both screens, and the guest (' + as + ') went and got him';
  },
  // …and the host goes in the middle of it, without a word (his page is shut): what is left of it is the guest's to do
  async gone(){
    await toMagistrate('freed', 'trooper'); await bringHim('judged'); const H = 'GAME.home.state()', A = await host.evaluate(() => { const a = GAME.home.state().A; return [a.x, a.z]; });
    await each(host, `() => { if (${H}.st === 1){ C.put(${A[0]}, ${A[1]} + 2.4); C.f(); } }`); await until(guest, `${H}.st === 2 && ${H}.P.beats[${H}.i].ask`, 40, 'the guest seeing him ask'); const was = await guest.evaluate(() => [C.P().x, C.P().z]); need(!(await guest.evaluate(() => GAME.player.kneel)), 'the guest is down there already');
    const old = host; host = guest; await old.context().close(); await until(guest, `!${H}.led && !!GAME.player.kneel && GAME.work().at`, 40, 'it being the guest\'s to do'); const at = await guest.evaluate(() => [C.P().x, C.P().z]); need(Math.hypot(at[0] - was[0], at[1] - was[1]) > 1, 'the guest is still stood to one side of it');
    const hand = async (what) => { await until(guest, `GAME.work().at && ${H}.P.beats[${H}.i].ask === '${what}'`, 60, 'being asked: ' + what); await guest.evaluate(() => C.hold(true)); await until(guest, `${H}.P.beats[${H}.i].ask !== '${what}'`, 8, 'it coming'); await guest.evaluate(() => C.hold(false)); };
    await hand('helmoff'); await until(guest, `${H}.st === 4`, 75, 'the forge'); await hand('helmon'); await hand('knock'); await until(guest, () => GAME.G.mode === 'victory', 60, 'the guest\'s win');
    const beats = await guest.evaluate(() => GAME.home.data.forge.beats.filter(b => b.say).map(b => b.say)), h = await guest.evaluate(() => C.heard), miss = beats.filter(l => !h.some(q => l.startsWith(q.slice(0, 24)))); need(!miss.length, 'never said: ' + miss[0]); await part(); return 'the guest brought him home alone';
  },
};
// both of them in it until it has been told, in places of their own, with every word of it; and then their hands back
async function held(id, ride){
  const Q = 'GAME.trail.state()'; for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, 'GAME.shared.handsFull && GAME.shared.endCam && ' + Q + '.me', 4, 'the ' + n + ' being in it');
  await host.waitForTimeout(400); const at = await both(() => [C.P().x, C.P().z]), gap = Math.hypot(at[0][0] - at[1][0], at[0][1] - at[1][1]); need(gap > 0.5, 'they are stood in the same place');
  for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, Q + '.st === 4', 50, 'the end of it on the ' + n + '\'s screen'); const beats = await host.evaluate((id) => GAME.trail.book[id].beats.filter(b => b.say).map(b => b.say), id);
  for (const [p, n] of [[host, 'host'], [guest, 'guest']]){ const h = await p.evaluate(() => C.heard), miss = beats.filter(l => !h.some(q => l.startsWith(q.slice(0, 24)))); need(!miss.length, 'the ' + n + ' never read: ' + miss[0] + ' · ' + h.slice(-9).join(' / ')); await until(p, '!GAME.shared.handsFull' + (ride ? '' : ' && !GAME.shared.endCam && !GAME.shared.riding'), 4, 'the ' + n + ' getting their hands back'); }
  return beats.length + ' lines on both screens, ' + gap.toFixed(1) + ' m apart';
}
let failed = 0; const names = Object.keys(PLAYS).filter(k => !ONLY || ONLY.includes(k));
for (const k of names){
  const t0 = Date.now(), e0 = errors.length; let say = '', ok = true;
  try { say = await PLAYS[k](); } catch(e){ ok = false; say = (e.message || String(e)).slice(0, 1500); }
  if (!ok) await part();
  if (errors.length > e0){ ok = false; say += '\n     ' + [...new Set(errors.slice(e0))].slice(0, 2).join('\n     ').slice(0, 900); }
  if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + k.padEnd(9) + say + '  [' + ((Date.now() - t0) / 1000).toFixed(0) + ' s]');
}
await browser.close(); server.close?.();
console.log(failed ? '\nCO-OP ROOK FAILED: ' + failed + ' of ' + names.length : '\nhis story plays through for two');
process.exit(failed ? 1 : 0);
