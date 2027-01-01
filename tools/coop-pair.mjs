// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A PAIR OF HEROES: two pages of the BUILT game that have met online (a signalling server of its own) with the drawing off,
// for a co-op test to play. They meet once, by the menus, in the first mission; from then on `start` puts both into any
// objective, or with `campaign` they meet in a story and `chapter` puts both into any chapter of it. In each page `C` is what the test plays with:
//   put(x, z) · by(foe, d) · look(p) · press() · hit(foe, dmg) · clear(keep)   as in tools/stepped-page.mjs
//   C.each   run every 15 ms (each(page, 'source of a function') sets it) · C.tough: false lets the hero be hurt
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { launchSimBrowser } from './sim-browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), poll = { timeout: 120000, polling: 200 };
export const need = (ok, why) => { if (!ok) throw new Error(why); };
export async function coopPair({ port, missions = [], errors = [], install, campaign = null, hero = 'jedi', speed = 1 }){   // campaign: whose story it is (the host's hero) · hero: the guest's · speed: how many of the game's frames go by for each of the page's, its clock and timers with them
  const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=' + port;
  const server = PeerServer({ port, host: '127.0.0.1', path: '/' }), browser = await launchSimBrowser(), pair = { host: null, guest: null, errors };
  async function open(name, save){   // (save: what its autosave slot holds as the game starts)
    const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
    if (save) await page.addInitScript((d) => { try { localStorage.setItem('sw_save_auto', d); } catch(e){} }, save);
    page.on('pageerror', e => errors.push(name + ': ' + (e.stack || e.message)));
    page.on('console', m => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
    if (speed > 1) await page.addInitScript((K) => {
      const now = performance.now.bind(performance), later = window.setTimeout.bind(window), often = window.setInterval.bind(window), raf = window.requestAnimationFrame.bind(window); let list = [], at = 0, asked = false;
      performance.now = () => now() * K; window.setTimeout = (fn, ms = 0, ...a) => later(fn, ms / K, ...a); window.setInterval = (fn, ms = 0, ...a) => often(fn, Math.max(4, ms / K), ...a);
      const ask = () => { if (!asked){ asked = true; raf(turn); } }, turn = () => { asked = true; const from = at || now() * K, to = at = now() * K; for (let k = 1; k <= K; k++){ const l = list; list = []; for (const cb of l) cb(from + (to - from) * k / K); } asked = false; if (list.length) ask(); };
      window.requestAnimationFrame = (cb) => { list.push(cb); ask(); return list.length; };
    }, speed);
    await page.addInitScript((missions) => {
      try {
        localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1');
        for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); for (const m of missions) localStorage.setItem('sw_mission_' + m + '_' + h, '1'); }
      } catch(e){}
      Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
      // (no frame before the drawing is off, below: the first links every shader of the title screen, 12 s with no graphics card and minutes on a slow machine)
      const raf = window.requestAnimationFrame.bind(window), held = []; window.requestAnimationFrame = (cb) => held.push(cb);
      window.__go = () => { window.requestAnimationFrame = raf; for (const cb of held.splice(0)) raf(cb); };
    }, ['refuge', ...missions]);
    await page.goto(url, { timeout: 120000 });
    await page.waitForFunction(() => window.GAME && window.GAME.G, null, poll);
    await page.evaluate(() => {
      const { G, player, enemies } = GAME, P = () => player.group.position;
      const r = GAME.gfx.renderer; GAME.gfx.composer.render = r.render = r.compile = () => {}; r.compileAsync = async () => {}; __go(); GAME.shared.lockFallback = true;
      const mouse = (type) => document.dispatchEvent(new MouseEvent(type, { button: 0, bubbles: true }));
      window.C = { P, M: () => GAME.missionState(), S: () => GAME.twistState().s, tough: true, live: () => enemies.filter(e => !e.dead), foe: (nid) => enemies.find(e => e.nid === nid),
        put(x, z, y = 0){ P().set(x, y, z); player.vel.set(0, 0, 0); }, by(e, d = 1.4){ const p = e.group ? e.group.position : e, a = Math.atan2(P().x - p.x, P().z - p.z); C.put(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d); },
        dist: (p) => Math.hypot(P().x - p.x, P().z - p.z), down: () => mouse('mousedown'), up: () => mouse('mouseup'), press(){ C.down(); setTimeout(C.up, 60); }, look(p){ G.yaw = Math.atan2(p.x - P().x, p.z - P().z); G.pitch = 0; },
        hit(e, n, pow = 1){ GAME.damageEnemy(e, n, P().clone().set(0, 0, 1), pow); }, clear(keep){ for (const e of [...enemies]) if (!e.dead && e.state !== 'spawn' && !(keep && keep(e))) GAME.damageEnemy(e, 99999, P().clone().set(0, 0, 1), 0); } };
      setInterval(() => { if (G.mode === 'play' && C.tough) player.hp = 1e3; if (C.each) try { C.each(); } catch(e){ console.error('each: ' + (e.stack || e.message)); C.each = null; } }, 15);
    });
    if (install) await page.evaluate(install);
    return page;
  }
  // (whatever a chapter hands either of them, but never the story's own choice, and nothing at all while C.leave is set: those are the test's)
  const past = () => { const { G } = GAME; if (G.cutscene) GAME.cutscene.skipScene();
    if (!(window.C && C.leave)) for (const sel of ['#chapcard.open [data-go]', '#abilitycard.open [data-pick="0"]', '#abilitycard.open [data-next]', '#meditate.open [data-fork]', '#meditate.open [data-next]', '#meditate.open .go', '#armorypick.open [data-go]', '#armory.open [data-go]']){ const b = document.querySelector(sel); if (b && !b.closest('.cc-choice')){ b.click(); break; } } if (G.paused){ const o = document.getElementById('goText'); if (o) o.click(); } };
  async function toPlay(page){
    for (let i = 0; i < 60 && !(await page.evaluate(() => GAME.G.mode === 'play' && !GAME.G.paused)); i++){
      await page.evaluate(past);
      for (const sel of ['#goText', '#trainNo', '#forms [data-go]']) if (await page.isVisible(sel)) await page.click(sel, { timeout: 1500 }).catch(() => {});
      await page.waitForTimeout(120);
    }
  }
  const info = () => { const M = GAME.missionState(); return { id: M.def && M.def.id, i: M.i, o: M.o && M.o.kind, mode: GAME.G.mode, at: C.P().toArray().map(v => +v.toFixed(1)), them: GAME.partnerInfo().here, foes: C.live().map(e => e.type + ':' + (e.wm || '-') + '/' + e.state).join(' ').slice(0, 300) }; };
  pair.until = async (page, fn, seconds, what) => {
    for (const t0 = Date.now(); Date.now() - t0 < seconds * 1000;){
      for (const p of [pair.host, pair.guest]) if (p) await p.evaluate(past);
      const v = await page.evaluate(fn); if (v) return v;
      await page.waitForTimeout(40);
    }
    throw new Error(what + ' never happened · host ' + JSON.stringify(await pair.host.evaluate(info)) + (pair.guest ? ' · guest ' + JSON.stringify(await pair.guest.evaluate(info)) : ''));
  };
  pair.each = (page, fn) => page.evaluate(`C.each = ${fn || null}`);
  async function meet(save){   // (save: the host goes on with this run of Six's, from the menu, instead of starting a story)
    const [h, g] = await Promise.all([open('host', save), open('guest')]); pair.host = h; pair.guest = null;
    await h.evaluate(() => document.getElementById('mode-coop').click()); await h.click('#coophost');
    await h.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
    const code = await h.evaluate(() => document.querySelector('#coopstatus .code').textContent);
    await g.evaluate(() => document.getElementById('mode-coop').click()); await g.fill('#coopcode', code); await g.click('#coopjoin');
    for (const p of [h, g]) await p.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
    await h.click('#coopclose'); await h.$eval('#hero-' + (save ? 'six' : campaign || 'jedi'), el => el.click()); await h.$eval(campaign ? '#mode-campaign' : '#mode-mission', el => el.click()); if (!campaign) await h.evaluate(() => document.getElementById('msn-refuge').click());
    await toPlay(h); if (campaign && !save) await h.evaluate(() => { GAME.startChapter(1); });
    await g.waitForFunction(() => document.getElementById('coopjoinrun').style.display !== 'none', null, poll);
    await g.click('#coopclose'); await g.$eval('#hero-' + hero, el => el.click()); await g.evaluate(() => document.getElementById('mode-coop').click()); await g.click('#coopjoinrun');
    await toPlay(g); pair.guest = g; await pair.until(g, () => GAME.G.coopGuest && (GAME.missionState().def || !GAME.G.mission), 30, 'the guest joining');
  }
  pair.meet = meet; pair.open = open;
  // objective `i` of a mission, the guest brought into it the way a dropped link is mended (net/foes.js)
  pair.start = async (id, i, [a, b]) => {
    if (!pair.host || !pair.guest) await meet();
    const { host, guest } = pair;
    for (const [p, h] of [[host, a], [guest, b]]) await p.evaluate((h) => { C.up(); C.each = null; C.tough = true; GAME.G.hero = h; GAME.setHero(h); }, h);
    await host.evaluate(([id, i]) => { GAME.G.missionId = id; GAME.startMission(id, i); GAME.G.mode = 'play'; }, [id, i]);
    await guest.evaluate((id) => Object.assign(GAME.G, { coopGuest: false, coopWasGuest: true, mode: 'play', missionId: id }), id);
    await pair.until(host, `GAME.missionState().i === ${i} && !!GAME.missionState().o`, 40, id + ' beginning');
    await pair.until(guest, `GAME.G.coopGuest && GAME.missionState().i === ${i} && !!GAME.missionState().o && GAME.missionState().def.id === '${id}'`, 30, 'the guest following into ' + id);
    await pair.until(host, () => GAME.partnerInfo().here, 10, 'the guest being there on the host\'s screen');
  };
  // a chapter of the story with both of them in it, as far as objective `i` (-1: its last), what has been chosen by then, and what
  // the host has or hasn't got (kit: G.unlocked). six: the host is Six, in Six's own story
  pair.chapter = async (id, i = 0, story = {}, kit = {}, six = false) => {
    if (!pair.host || !pair.guest) await meet();
    const { host, guest } = pair;
    for (const p of [host, guest]) await p.evaluate(() => { C.up(); C.each = null; C.tough = true; C.leave = false; });
    const n = await host.evaluate(([id, story, kit, six]) => { if (six) GAME.six.who(); else if (GAME.G.storyHero === 'six') GAME.G.storyHero = null; GAME.G.story = { ...story }; const n = GAME.chapters().findIndex(c => c.id === id); GAME.startChapter(n); Object.assign(GAME.G.unlocked, kit); return n; }, [id, story, kit, six]);
    // (somebody can still have the last chapter's upgrade page up: here nobody waits for them)
    for (const [p, w] of [[host, 'host'], [guest, 'guest']]) await pair.until(p, `(() => { const t = document.getElementById('skilltree'), b = document.getElementById('continueBtn'); if (t.style.display === 'flex') b.click(); return GAME.G.chapter === ${n} && !GAME.G.cardUp && !GAME.G.skillSelect && !GAME.G.cutscene && (!GAME.G.mission || !!GAME.missionState().o); })()`, 45, 'the ' + w + ' in ' + id);
    await pair.until(host, `(() => { const M = GAME.missionState(); if (!GAME.G.mission) return true; const n = M.def.objectives.length; if (M.i === (${i} < 0 ? n + ${i} : ${i})) return !!M.o && !!M.s && Object.keys(M.s).length > 0;
      if (M.o && !GAME.G.cutscene && !(C.t > performance.now())){ const f = (M.s || {}).foe; if ((M.o.foe || M.o.quarry) && (!f || f.state === 'spawn')) return false; C.t = performance.now() + 500; GAME.skipObjective(); C.clear(); } return false; })()`, 90, id + ' getting that far');
    const at = await host.evaluate(() => GAME.missionState().i); await pair.until(guest, `!GAME.G.mission || GAME.missionState().i === ${at}`, 20, 'the guest following to it');
    await pair.until(host, () => GAME.partnerInfo().here, 10, 'the guest being there on the host\'s screen');
  };
  // a fresh pair for the next one (after a failure)
  pair.part = async () => { for (const p of [pair.host, pair.guest]) if (p) await p.context().close().catch(() => {}); pair.host = pair.guest = null; };
  pair.close = async () => { await browser.close(); server.close?.(); };
  return pair;
}
