// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SETTINGS SMOKE: what a phone is told, the first launch's card, every tab and every setting's words, the marker colours, keys and buttons moved and then
// played with (keyboard, mouse and a stand-in controller), the sound captions, the pause screen's story log, and RESET.
//   npm run build && npm run smoke:settings            (SHOTS=<dir> also saves screenshots; HEROES=phone,jedi,mando,trooper)

import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href, SHOTS = process.env.SHOTS;
const TABS = ['display', 'sound', 'controls', 'camera', 'combat', 'screen'];
let failed = false;

// A PHONE: told that it takes a controller or a computer, on every visit, before the first launch's card; a controller puts it away
async function phone(){
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await (await browser.newContext({ viewport: { width: 740, height: 340 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36' })).newPage();
  const problems = [], card = () => page.$eval('#readcard', e => e.classList.contains('open') ? e.querySelector('h2').textContent : '');
  const is = async (want, what) => { try { await page.waitForFunction((w) => { const e = document.getElementById('readcard'); return (e.classList.contains('open') ? e.querySelector('h2').textContent : '').includes(w) && (w || !e.classList.contains('open')); }, want, { timeout: 60000, polling: 100 }); } catch(e){ problems.push(what + ': "' + await card() + '"'); } };
  page.on('pageerror', e => problems.push('page error: ' + e.message));
  await page.addInitScript(() => { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); });
  try {
    await page.goto(url); await is('keyboard or a controller', 'a phone was not told what it needs');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'phone-card.png') });
    const fits = await page.$eval('#readcard .rc-go', e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth; });
    if (!fits) problems.push('its button is off a phone\'s screen');
    await page.tap('#readcard .rc-go'); await is('Before you start', 'the first launch\'s card did not follow it');
    await page.$eval('#readcard .rc-go', e => e.click()); await is('', 'the first card stayed up');
    await page.addInitScript(() => localStorage.setItem('sw_readcard', '1'));   // (a page's own save can miss a quick reload: below)
    await page.reload(); await is('keyboard or a controller', 'the next visit was not told');
    await page.evaluate(() => window.dispatchEvent(Object.assign(new Event('gamepadconnected'), { gamepad: { id: 'stand-in' } })));
    await is('', 'a controller did not put it away');
  } catch(e){ problems.push(e.message.split('\n')[0]); }
  await browser.close();
  if (problems.length) failed = true;
  console.log(problems.length ? 'FAIL phone: ' + problems.join('; ') : 'ok   a phone is told it needs a controller or a computer');
}

async function run(hero){
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: SHOTS ? { width: 960, height: 540 } : { width: 640, height: 360 } });
  const problems = [], check = (ok, what) => { if (!ok) problems.push(what); };
  page.on('pageerror', e => problems.push('page error: ' + e.message));
  await page.addInitScript(() => {   // (nothing saved: a device that has never played)
    localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0');
    const gp = { id: 'stand-in', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    window.__pad = gp; navigator.getGamepads = () => window.__padOn ? [gp] : [];
    Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('no lock here', 'NotSupportedError'));
  });
  const frames = (n = 2) => page.evaluate((n) => new Promise(done => { const f = () => n-- > 0 ? requestAnimationFrame(f) : done(); f(); }), n);
  const t0 = Date.now(), step = (n) => { if (process.env.STEPS) console.log(((Date.now() - t0) / 1000).toFixed(1), n); };
  const soon = async (fn, arg, what) => { try { await page.waitForFunction(fn, arg, { timeout: 30000, polling: 100 }); } catch(e){ check(false, what); } };
  const press = async (i) => { await page.evaluate((i) => { __pad.buttons[i] = { pressed: true, value: 1 }; }, i); await frames(3); await page.evaluate((i) => { __pad.buttons[i] = { pressed: false, value: 0 }; }, i); await frames(3); };
  const shot = async (name) => { step(name); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, hero + '-' + name + '.png') }); };
  const click = (sel) => page.$eval(sel, e => e.click());
  const booted = () => page.waitForFunction(() => window.GAME && document.body.classList.contains('booted') && document.body.classList.contains('in-menu'), null, { timeout: 60000, polling: 200 });
  const kbd = (own) => page.$eval(`#binds .bind[data-own="${own}"] kbd`, e => e.textContent);
  const about = () => page.$eval('#setinfo', e => e.querySelector('.si-n').textContent + ' | ' + e.querySelector('.si-t').textContent);
  try {
    // THE FIRST LAUNCH: the card, a choice on it, and never again
    await page.goto(url); await booted();
    await soon(() => document.getElementById('readcard').classList.contains('open'), null, 'no card on a first launch');
    await shot('first');
    const size0 = await page.evaluate(() => GAME.G.subSize);
    await click('#readcard [data-choice="subSize"]'); await click('#readcard [data-choice="captions"]');
    check(await page.evaluate((was) => GAME.G.subSize !== was && GAME.G.captions === 'on' && document.getElementById('captionsval').textContent === 'ON', size0), 'a choice on the first card did not reach Settings');
    await page.keyboard.press('Enter'); await frames();
    check(await page.evaluate(() => !document.getElementById('readcard').classList.contains('open') && document.body.classList.contains('in-menu')), 'Enter did not close the first card, or went through it');
    // (the choices are read back here, then handed to the next load: headless Chromium on a busy runner can reload before it
    // has kept what a page just saved, and everything after this then fails)
    const kept = await page.evaluate(() => Object.fromEntries(['sw_readcard', 'sw_captions', 'sw_subsize'].map(k => [k, localStorage.getItem(k)])));
    check(kept.sw_readcard === '1' && kept.sw_captions === 'on' && kept.sw_subsize, 'the first card was not saved: ' + JSON.stringify(kept));
    await page.addInitScript((kept) => { for (const k in kept) if (kept[k] !== null && localStorage.getItem(k) === null) localStorage.setItem(k, kept[k]); }, kept);
    await page.reload(); await booted(); await page.waitForTimeout(600);
    const again = await page.evaluate(() => [document.getElementById('readcard').classList.contains('open') ? 'the card is up again' : '', GAME.G.captions === 'on' ? '' : 'captions are ' + GAME.G.captions + ', saved as ' + localStorage.getItem('sw_captions')].filter(Boolean).join(', '));
    check(!again, 'after a reload: ' + again);
    await click('#hero-' + hero); await frames();

    // THE TABS: by key, and by a controller's triggers without changing the hero; every row says what it does
    await click('#settoggle'); await frames();
    const tab = () => page.$eval('#settings', e => e.dataset.tab);
    for (const [i, t] of TABS.entries()){ await page.keyboard.press(String(i + 1)); check(await tab() === t, `key ${i + 1} opened ${await tab()}, not ${t}`); }
    await page.evaluate(() => { window.__padOn = true; window.dispatchEvent(Object.assign(new Event('gamepadconnected'), { gamepad: __pad })); }); await frames(3);
    await press(7); check(await tab() === 'display', 'RT did not turn to the first tab: ' + await tab());
    await press(6); check(await tab() === 'screen', 'LT did not turn back: ' + await tab());
    check(await page.evaluate(() => GAME.G.hero) === hero, 'a trigger in Settings changed the hero');
    const dumb = await page.evaluate(() => [...document.querySelectorAll('#settings .set-page .setpill')].filter(r => {
      r.dispatchEvent(new PointerEvent('pointerover', { bubbles: true })); return document.querySelector('#setinfo .si-t').textContent.length < 12 || !document.querySelector('#setinfo .si-n').textContent; }).map(r => r.id || r.textContent));
    check(!dumb.length, 'settings that say nothing about themselves: ' + dumb);

    const same = await page.evaluate(() => { const n = [...document.querySelectorAll('#settings [id]')].map(e => e.id); return n.filter((x, i) => n.indexOf(x) !== i); });
    check(!same.length, 'in Settings twice: ' + same);   // (a merge can bring an old row back)

    // MARKER COLOURS
    await click('#foecolctl'); await click('#allycolctl'); await click('#dangercolctl');
    check(await page.evaluate(() => { const v = (k) => getComputedStyle(document.documentElement).getPropertyValue(k).trim(); return v('--mk-foe') === GAME.MARKS.foeCss && v('--mk-foe') !== '#ff3b3b' && v('--mk-ally') !== '#7bffae' && v('--mk-area') === '#ffe600'; }), 'the marker colours did not change');

    // A CONTROLLER'S BUTTONS: X and Y change places
    await page.keyboard.press('3'); await click('#binds [data-bdev="pad"]'); await click('#binds .bind[data-own="X"]'); await frames(3);
    await press(3);
    check(await page.evaluate(() => GAME.binds.padFor('X') === 'Y' && GAME.binds.padFor('Y') === 'X'), 'X and Y did not change places');
    await click('#binds .bind[data-own="A"]'); await frames(3); await press(4);
    check(await page.evaluate(() => GAME.binds.padFor('A') === 'A') && /always/.test(await about()), 'LB could be taken: ' + await about());
    await click('#binds .bind[data-own="A"]'); await frames(3); await press(9);
    check(await page.evaluate(() => document.getElementById('settings').classList.contains('open') && !document.querySelector('.asking')), 'the menu button did not cancel');
    await page.evaluate(() => { window.__padOn = false; window.dispatchEvent(new Event('gamepaddisconnected')); }); await frames(3);

    // KEYS: one to a free key, one to a key in use, one refused, one cancelled
    await click('#binds [data-bdev="kb"]');
    const ask = async (own, key) => { await click(`#binds .bind[data-own="${own}"]`); await page.keyboard.press(key); await frames(); };
    await ask('e', 'l'); check(await kbd('e') === 'L', 'E did not move to L: ' + await kbd('e'));
    await ask('f', 'r'); check(await kbd('f') === 'R' && await kbd('r') === 'F', `F and R did not swap: ${await kbd('f')} ${await kbd('r')}`);
    await ask('q', 'Tab'); check(await kbd('q') === 'Q' && /always/.test(await about()), 'TAB could be taken: ' + await about());
    await ask('q', 'Escape'); check(await kbd('q') === 'Q' && await page.$eval('#settings', e => e.classList.contains('open')), 'Esc did not cancel');
    await shot('keys');
    await page.keyboard.press('Escape'); await frames();

    // ...PLAYED WITH, in the sandbox
    await page.evaluate(() => { document.getElementById('overlay').style.display = 'none'; GAME.setSandboxMap('grassland'); GAME.startSandbox(); GAME.G.mode = 'play'; GAME.G.paused = false; GAME.G.skillSelect = false; document.body.classList.remove('in-menu'); });
    await soon(() => GAME.G.mode === 'play' && !GAME.G.paused && !GAME.G.cutscene, null, 'the sandbox did not start'); await page.evaluate(() => { GAME.shared.lockFallback = true; });   // (no pointer lock here, so Tab alone pauses)
    await page.evaluate(() => { document.getElementById('sandbox').classList.remove('open'); GAME.G.skillSelect = false; window.__heard = [];
      document.addEventListener('keydown', e => __heard.push(e.key)); document.addEventListener('mousedown', e => __heard.push('m' + e.button)); });
    const heard = async (doIt) => { await page.evaluate(() => { __heard.length = 0; }); await doIt(); await frames(); return page.evaluate(() => __heard.join()); };
    const says = async (k, want, what) => { const h = await heard(() => page.keyboard.press(k)); check(h === want, `${what}: the game heard "${h}", not "${want}"`); };
    await says('l', 'e', 'L plays E'); await says('e', '', 'E plays nothing'); await says('r', 'f', 'R plays F'); await says('f', 'r', 'F plays R'); await says('q', 'q', 'Q is left alone');
    await page.evaluate((h) => GAME.binds.bindKey(h, 'm2', 'm1'), hero);
    const mid = await heard(() => page.mouse.click(320, 160, { button: 'middle' })); check(mid === 'm2', 'the middle button does not play the right one: ' + mid);
    await page.evaluate(() => { GAME.binds.bindKey('jedi', 'w', 'i'); });
    await page.keyboard.down('i'); await frames(); check(await page.evaluate(() => GAME.keys.w === true), 'I does not walk forward for ' + hero);
    await page.keyboard.up('i'); await frames(); check(await page.evaluate(() => !GAME.keys.w), 'letting go of I keeps walking');
    await soon((jedi) => { const k = [...document.querySelectorAll('#actionbar ' + (jedi ? '.j-ab' : '.m-ab') + ' .key')].filter(x => x.dataset.kb === 'E'); return k.length && k.every(x => x.textContent === 'L'); }, hero === 'jedi', 'the screen does not say L for the key now on L');

    // SOUND CAPTIONS: a heavy attack from behind the camera
    await page.evaluate(() => { const c = GAME.camera, e = c.matrixWorld.elements; GAME.caption('dodge', { x: c.position.x + e[8] * 6, y: 0, z: c.position.z + e[10] * 6 }); }); await frames(3);
    check(await page.evaluate(() => { const c = document.querySelector('#captions .cap.warn'); return !!c && c.firstChild.textContent !== ''; }), 'no caption with an arrow for a heavy attack behind');
    await shot('play');

    // THE STORY LOG
    await page.evaluate(() => { GAME.clearComms(); GAME.comms([{ who: 'MASTER VAEL', say: 'First line.' }, { who: 'ILSA', say: 'A line that never got its turn.' }], { now: true }); });
    await soon(() => document.getElementById('comms').classList.contains('on'), null, 'the voice line did not show');
    await page.evaluate(() => GAME.clearComms());
    await page.keyboard.press('Tab'); await soon(() => GAME.G.paused, null, 'Tab did not pause');
    await shot('pause');
    await click('#logBtn'); await frames();
    const log = await page.$eval('#lglist', e => e.textContent);
    check(/First line\./.test(log) && /never got its turn/.test(log), 'the story log is missing a line: ' + log);
    await shot('log');
    await page.keyboard.press('Escape'); await frames();
    check(await page.evaluate(() => GAME.G.paused && !document.getElementById('storylog').classList.contains('open')), 'Esc did not close the story log, or went through it');

    // THE CAMERA: the distance slider shows the game while it moves, and only itself; the controller's recentring is a switch
    await click('#settoggle'); await page.keyboard.press('4'); await frames();
    await page.$eval('#camdistsl', e => { e.value = 1.3; e.dispatchEvent(new Event('input', { bubbles: true })); }); await frames();
    check(await page.evaluate(() => { const see = (id) => getComputedStyle(document.getElementById(id)).visibility === 'visible'; return GAME.G.camDist === 1.3 && document.getElementById('camdistval').textContent === '130%' && GAME.G.fovPreview && see('camdistpill') && !see('fovpill'); }), 'the distance slider does not show the game behind it');
    await shot('distance');
    await soon(() => !GAME.G.fovPreview, null, 'the settings never came back after the slider'); await shot('camera');
    await click('#padrecentrectl'); check(await page.evaluate(() => GAME.G.padRecentre && localStorage.getItem('sw_padrecentre') === '1' && localStorage.getItem('sw_camdist') === '1.3'), 'the camera choices were not saved');
    await click('#duelviewctl'); check(await page.evaluate(() => GAME.G.duelView === 'beside' && localStorage.getItem('sw_duelview') === 'beside' && document.getElementById('duelviewval').textContent === 'BESIDE'), 'the duel view was not saved');
    await click('#igniteshowctl'); check(await page.evaluate(() => GAME.G.igniteShow === false && localStorage.getItem('sw_igniteshow') === '0' && document.getElementById('igniteshowval').textContent === 'SHORT'), 'the ignite flourish was not saved');
    await click('#leanglowctl'); check(await page.evaluate(() => GAME.G.leanGlow === false && localStorage.getItem('sw_leanglow') === '0' && document.getElementById('leanglowval').textContent === 'OFF'), 'the light and dark glow was not saved');
    await page.keyboard.press('Escape'); await frames();

    // RESET puts it all back
    await click('#settoggle'); await click('#setresetbtn'); await click('#setresetyes'); await frames();
    check(await page.evaluate(() => GAME.binds.keyFor('e') === 'e' && GAME.binds.padFor('X') === 'X' && GAME.G.captions === 'off' && GAME.G.foeColor === 'red' && GAME.G.subSize === 'medium' && GAME.G.camDist === 1 && GAME.G.duelView === 'centred' && GAME.G.leanGlow && GAME.G.igniteShow && !GAME.G.padRecentre), 'RESET left something changed');
  } catch(e){ problems.push('stopped: ' + e.message.split('\n')[0]); }
  await browser.close();
  console.log((problems.length ? 'FAIL ' : 'ok   ') + hero + (problems.length ? '\n  - ' + problems.join('\n  - ') : ''));
  if (problems.length) failed = true;
}
for (const h of (process.env.HEROES || 'phone,jedi,mando,trooper').split(',')) await (h === 'phone' ? phone() : run(h));
process.exit(failed ? 1 : 0);
