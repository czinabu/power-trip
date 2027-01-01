// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SHIP IN THE STORY (game/ship-trips.js, data/ship-trips.js, docs/flight.md "A trip"), on the BUILT game with the drawing off and
// the flight's clock run by hand:
//   first   home from Tarn's trial she comes out of hyperspace, somebody talks, she lands, and it ends by itself beside the ship. The
//           first time out F skips only the take-off; you line up, jump, and land by yourself where the next chapter is
//   later   from then on one press goes straight to the landing, and one more to the briefing. Before Act II's pick she only leaves
//   all     every trip in the table has a world to land on and something said on the way, out and home
//   free    at the stick on your own, launching from the page to land sets her down first · leaving the game mid-flight strands nobody
// ONLY=first,later,free
//   npm run build && npm run smoke:ship-trips
import { chromium } from 'playwright';
import { serveGame } from '../serve-game.mjs';

const url = await serveGame(), ONLY = (process.env.ONLY || 'first,later,free').split(',');
let failed = false;
const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; return ok; };
const step = (ok, what) => { if (!check(ok, what)) throw new Error('stopped there'); };

async function game(browser, seed = {}){
  const errors = [], page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  page.on('pageerror', e => errors.push(e.stack || e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript((seed) => { try { for (const [k, v] of Object.entries({ jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1', ...seed })) localStorage.setItem(k, v); } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); }; }, seed);
  await page.goto(url); await page.waitForFunction(() => window.GAME && GAME.G && document.getElementById('boot').hidden, null, { timeout: 120000 });
  await page.evaluate(() => { GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; GAME.flight.state.byHand = true; });
  const g = { page, errors };
  g.click = (s) => page.evaluate((s) => { const e = document.querySelector(s); if (e) e.click(); return !!e; }, s);
  g.come = async (fn, arg, s = 60) => { for (const t = Date.now(); Date.now() - t < s * 1000;){ if (await page.evaluate(fn, arg)) return true; for (const q of ['#forms.open [data-go]', '#abilitycard.open [data-pick="0"]', '#abilitycard.open [data-next]']) await g.click(q); await page.waitForTimeout(120); } return false; };
  g.begin = async (mode) => { for (const s of ['#hero-jedi', '#mode-' + mode, '#goText']) await g.click(s); };
  // (whole: the way the game itself gets there, over the last picture of the place)
  g.close = (id, whole) => page.evaluate(([id, whole]) => { const G = GAME.G, at = GAME.chapters().findIndex(c => c.id === id); document.getElementById('chapcard').classList.remove('open'); document.body.classList.remove('chapcard-up'); G.cardUp = G.skillSelect = false;
    G.story = { ...G.story, ilsa: 'spared', ledger: 'saved', chips: 'stand', hilt: 'his' }; if (!G.actTwo && at > 5) G.actTwo = 'lothal'; G.chapter = at; G.chapterClosed = at; G.quietDone = at; G.homeDone = null; if (whole){ GAME.run.setPhase('chapterdone', 0.1, { enter: true, why: 'smoke test' }); GAME.run.setPhase('travel', 0.1); } else GAME.nextChapter(); }, [id, whole]);
  g.at = () => page.evaluate(() => { const F = GAME.flight.state, t = document.querySelector('.fl-talk'); return { on: GAME.flight.on(), phase: F.phase, t: F.t, talk: t.classList.contains('on') ? t.textContent : '', say: document.querySelector('.fl-say.on') ? document.querySelector('.fl-say').textContent : '', ship: (JSON.parse(localStorage.getItem('sw_ship_at') || '{}')).temple, y: F.S ? F.S.pos.y : 0 }; });
  g.run = async (s) => { await page.evaluate((s) => GAME.flight.run(s), s); return g.at(); };
  g.until = async (phase, most = 20) => { for (let s = 0; s < most; s += 0.25){ const a = await g.run(0.25); if (!a.on || a.phase === phase) return a; } return g.at(); };
  g.airborne = () => g.come(() => GAME.flight.on());
  g.home = () => g.come(() => { const G = GAME.G; return G.mode === 'play' && G.hub && G.hubWing === 'landing' && !GAME.flight.on() && !G.paused && !G.skillSelect; });
  g.spot = async () => { await g.come(() => document.getElementById('boot').hidden || document.getElementById('boot').classList.contains('out')); await page.evaluate(() => { const a = GAME.hub.wings.landing.stations.find(s => s.id === 'depart'), s = GAME.hub.point('landing', a.x, a.z); GAME.player.group.position.set(s.x, GAME.player.group.position.y, s.z); });
    await g.come(() => document.getElementById('hubp').classList.contains('on'), null, 10); await page.keyboard.press('f'); return g.airborne(); };
  g.card = (id) => g.come((id) => GAME.G.mode === 'play' && !GAME.G.hub && !!document.querySelector('#chapcard.open') && (!id || GAME.chapters()[GAME.G.chapter].id === id), id);
  g.done = (what) => check(!errors.length, what + ': no errors' + (errors.length ? ': ' + [...new Set(errors)].slice(0, 3).join('\n') : ''));
  return g;
}

const parts = {
  async first(browser){
    const g = await game(browser), { page } = g; await g.begin('campaign'); step(await g.come(() => !!document.querySelector('#chapcard.open')), 'first: the story is up');
    await g.close('trial-first', true); step(await g.airborne(), 'first: a mission ends with her climbing away from it');
    check(await g.come(() => { const v = document.getElementById('doorfade'); return !v || getComputedStyle(v).opacity === '0' || v.style.opacity === '0'; }, null, 12), 'first: with the last picture of it gone from in front');
    let a = await g.run(1); check(a.phase === 'rise' && a.ship === 'refuge' && !/Straight/.test(a.say), 'first: the first way home isn\'t asked about: ' + a.phase + ', ' + a.say);
    a = await g.until('spool', 12); check(a.phase === 'spool', 'first: she turns and jumps by herself'); await page.evaluate(() => GAME.flight.run(3)); step(await g.come(() => GAME.G.hub && GAME.flight.on()), 'first: and the temple comes up behind the jump');
    a = await g.run(1); check(a.phase === 'tunnel' && /Vael/.test(a.talk) && /Skip to the landing/.test(a.say), 'first: out of a jump, with Vael talking: ' + a.talk + ' | ' + a.say);
    a = await g.until('land'); check(a.phase === 'land' && a.ship === 'tython', 'first: down to ' + a.ship);
    const y0 = a.y, y1 = (await g.run(3)).y, y2 = (await g.run(4)).y; check(y0 > y1 + 60 && y1 > y2 + 5 && y2 < 8, `first: onto the pad (${y0.toFixed(0)}, ${y1.toFixed(0)}, ${y2.toFixed(0)} m up)`);
    await g.until('none', 3); step(await g.home(), 'first: and it ends by itself, beside the ship');
    step(await g.spot(), 'first: one press at the spot takes off'); a = await g.run(2); check(a.phase === 'lift' && /yours/.test(a.talk), 'first: she is given to you: ' + a.talk);
    await page.keyboard.press('f'); a = await g.run(1); check(a.phase === 'fly' && /crosshair/.test(a.say), 'first: F skips to the stick, not past it: ' + a.say);
    await page.keyboard.press('f'); a = await g.run(0.2); check(a.phase === 'fly', 'first: no jump until she is lined up');
    await page.evaluate(() => GAME.flight.run(6, false, F => { const d = F.dir.clone().applyQuaternion(F.S.q.clone().invert()); F.S.stick.x = Math.max(-1, Math.min(1, d.z > 0 ? 1 : d.x * 2.6)); F.S.stick.y = Math.max(-1, Math.min(1, -d.y * 2.6)); }));
    a = await g.at(); check(/Punch it/.test(a.say), 'first: lined up: ' + a.say); await page.keyboard.press('f'); a = await g.until('tunnel'); check(a.phase === 'tunnel', 'first: the jump');
    let said = ''; for (let i = 0; i < 40 && a.phase === 'tunnel'; i++){ a = await g.run(0.25); said += a.talk; } check(/Sixteen children/.test(said) && a.ship === 'sallow', 'first: they talk about the mission on the way to ' + a.ship);
    a = await g.until('land'); check(a.phase === 'land', 'first: a landing there'); await g.until('none', 10); step(await g.card('after-you'), 'first: and the briefing');
    check(!(await page.evaluate(() => document.getElementById('flightveil').classList.contains('on'))) || await g.come(() => !document.getElementById('flightveil').classList.contains('on'), null, 5), 'first: nothing left dark');
    g.done('first');
  },
  async later(browser){
    const g = await game(browser, { sw_flew_jedi: '1' }), { page } = g; await g.begin('campaign'); await g.come(() => !!document.querySelector('#chapcard.open'));
    const ids = await page.evaluate(() => GAME.chapters().map(c => c.id)), leave = async (id) => { await g.close(id); step(await g.airborne(), 'later: away from ' + id); const r = await g.run(1); check(/Back to the temple.*(Straight to|Choose the next)/.test(r.say), 'later: asked where to: ' + r.say); await page.keyboard.press('f'); await g.run(0.5); await g.run(2.2); await g.come(() => GAME.G.hub && GAME.flight.on()); const b = await g.run(1); await page.keyboard.press('f'); await g.run(0.6); const c = await g.at(); await page.keyboard.press('f'); await g.run(0.6); check(!!b.talk && c.phase === 'land' && await g.home(), 'later: ' + id + ': "' + b.talk + '", and two presses to the ground'); return g.spot(); };
    // (a chapter walked out of into the dark: the card that waits there is gone before she is in the air, ui/waiting.js)
    await page.evaluate(() => { for (const q of ['#chapcard', '#armory']){ const e = document.querySelector(q); if (e) e.classList.remove('open'); } document.body.classList.remove('chapcard-up'); const G = GAME.G; G.mode = 'play'; G.cardUp = G.skillSelect = false; G.chapter = Math.max(0, G.chapter); GAME.goThrough(); });
    check(await g.come(() => GAME.waitingUp(), null, 20), 'later: the dark between two chapters has its card');
    await g.close('after-you'); step(await g.airborne(), 'later: and she leaves from it'); await g.run(0.5); await page.waitForTimeout(900); check(await page.evaluate(() => GAME.doorDark() && !GAME.waitingUp() && getComputedStyle(document.getElementById('waitscreen')).opacity === '0'), 'later: with no ONWARD card over her');
    step(await leave('after-you'), 'later: off again'); let a = await g.run(2); check(/Two places/.test(a.talk), 'later: no telling where to yet: ' + a.talk); a = await g.until('none', 12); check(!a.on && a.phase === 'rise', 'later: so she only leaves'); step(await g.come(() => !!document.querySelector('#chapcard.open [data-go="hoth"]')), 'later: and the pick is up');
    for (const id of ['trial-acrobat', 'trial-knight', 'jakku', 'mustafar', 'chase', 'open-door']){
      step(await leave(id), 'later: off from there'); a = await g.run(1); const T = await page.evaluate(() => { const T = GAME.flight.trip(); return { to: T.to, talk: (T.talk.tunnel || []).map(l => l.say).join(' ') }; });
      check(a.phase === 'lift' && /Skip to the landing/.test(a.say), 'later: one press is offered: ' + a.say); await page.keyboard.press('f'); a = await g.run(1); check(a.phase === 'land' && a.ship === T.to && !!T.talk, 'later: and lands on ' + T.to + ' ("' + T.talk + '")');
      await page.keyboard.press('f'); await g.run(0.6); step(await g.card(ids[ids.indexOf(id) + 1]), 'later: on to ' + ids[ids.indexOf(id) + 1]);
    }
    // straight on, from the ship; and the one stretch before there is a home
    for (const [id, next, to, say] of [['jakku', 'mustafar', 'mustafar', /taught him to fly/], ['archive', 'refuge', 'refuge', /watch my hands/]]){
      await g.close(id); step(await g.airborne(), 'later: away from ' + id + ' again'); a = await g.run(id === 'archive' ? 1 : 6); if (id !== 'archive'){ check(a.phase === 'choose', 'later: she cruises until you say'); await page.keyboard.press('g'); } else check(/Skip to the landing/.test(a.say) && !/temple/.test(a.say), 'later: nothing to ask there: ' + a.say);
      a = await g.until('tunnel'); let said = ''; for (let i = 0; i < 60 && a.phase === 'tunnel'; i++){ a = await g.run(0.25); said += a.talk; } check(say.test(said) && a.ship === to, 'later: ' + id + ': straight to ' + a.ship); a = await g.until('land'); check(a.phase === 'land', 'later: and down'); await g.until('none', 10); step(await g.card(next), 'later: on to ' + next);
    }
    g.done('later');
  },
  async free(browser){
    const g = await game(browser, { sw_hubwelcome_temple: '1', sw_camp_jedi: '1', sw_trained_jedi: '1', sw_flew_jedi: '1' }), { page } = g; await g.begin('temple'); step(await g.come(() => GAME.G.mode === 'play' && GAME.G.hub), 'free: at the temple');
    await page.evaluate(() => GAME.hub.goWing('ship')); step(await g.come(() => GAME.G.hubWing === 'ship' && !GAME.G.paused && document.getElementById('boot').classList.contains('out') | document.getElementById('boot').hidden), 'free: aboard');
    await page.evaluate(() => { GAME.flight.at('jedha'); GAME.flight.start(); }); await g.run(1); await page.keyboard.press('f'); await g.run(1); await page.keyboard.down('x'); let a = await g.run(13); await page.keyboard.up('x'); check(/Land on Jedha/.test(a.say), 'free: over Jedha: ' + a.say);
    await page.keyboard.press('f'); step(await g.come(() => !!document.querySelector('#hubpanel.open .gx-list .hb-o:not(.off)'), null, 10), 'free: the page to land from'); await g.click('#hubpanel .gx-list .hb-o:not(.off)'); a = await g.run(0.8);
    check(a.on && a.phase === 'land', 'free: what you launch there sets her down first (' + a.phase + ')'); await g.until('none', 12); check(await g.come(() => !GAME.G.hub || GAME.G.mode === 'menu', null, 30), 'free: and then it starts');
    await g.begin('campaign'); await g.come(() => !!document.querySelector('#chapcard.open')); await g.close('jakku'); step(await g.airborne(), 'free: on the way'); await g.run(1);
    await page.evaluate(() => { GAME.run.setScreen('menu', 'smoke test'); GAME.flight.run(0.1); }); a = await g.at(); check(!a.on && !(await page.evaluate(() => GAME.G.flying || GAME.flight.trip() || document.getElementById('flightveil').classList.contains('on') || document.body.classList.contains('flying'))), 'free: the game left in the middle of it leaves nothing behind');
    g.done('free');
  },
};
const todo = Object.keys(parts).filter(k => ONLY.includes(k));
await Promise.all([0, 1].map(async () => { while (todo.length){ const k = todo.shift(), t0 = Date.now(), browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try { await parts[k](browser); } catch(e){ check(false, k + ': ' + (e.stack || e.message)); } await browser.close(); console.log('  [' + k + ' ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s]'); } }));
console.log(failed ? '\nSHIP TRIPS SMOKE FAILED' : '\nthe ship takes you out, and brings you home'); process.exit(failed ? 1 : 0);
