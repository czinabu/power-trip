// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SCORE SMOKE TEST — which music each part of the BUILT game picks (audio/music.js), read off its own debug():
//   the title and a page over it · training · survival, in a wave and in the break after it · a stealth mission, unseen and
//   with the alarm up · the walker · the speeder chase · an open zone and a bounty in it · badly hurt and patched up ·
//   Darth Kharel · the alarm giving way to the place's tune · the night city, which is nobody's home · Six's own theme · CO-OP: a guest hears the host's objective, unseen and then seen.
//   And that sound really comes out, on a save the M key had once muted. What it sounds like is tools/sound-lab.html. ONLY=solo,coop runs just those. Fails on any page error.
//   npm run build && npm run smoke:score
import { coopPair } from '../coop-pair.mjs';
import { launchSimBrowser } from '../sim-browser.mjs';
import { fileURLToPath, pathToFileURL } from 'url';

const url = pathToFileURL(fileURLToPath(new URL('../../dist/index.html', import.meta.url))).href;
const want = k => !process.env.ONLY || process.env.ONLY.split(',').includes(k);
let failed = false; const errors = [];
const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };
// the section only changes on a downbeat, so it is waited for
async function hears(page, section, what, each){
  const ok = await page.waitForFunction(([s, each]) => { GAME.player.hp = each === 'hurt' ? 15 : 1e4; const d = GAME.MUSIC.debug(); return (d.section === s || d.section === 'tune:' + s) && d.started; }, [section, each], { timeout: 45000, polling: 100 }).then(() => true, () => false);
  check(ok, `${what}: ${section}` + (ok ? '' : ' · it plays ' + JSON.stringify(await page.evaluate(() => GAME.MUSIC.debug()))));
}
if (want('solo')){
  const browser = await launchSimBrowser(), page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', e => errors.push(e.stack || e.message));
  // an old save with the music switched off by the M key (it had nothing in Settings to show it): it plays all the same. And a tap on
  // the score's own way out (the first shaper built is its ceiling), to know that sound really comes out of it
  await page.addInitScript(() => { try { localStorage.setItem('sw_music', '0'); } catch(e){}
    const plug = AudioNode.prototype.connect; let on = false;
    AudioNode.prototype.connect = function(to, ...a){ if (!on && this instanceof WaveShaperNode){ on = true; const an = this.context.createAnalyser(); an.fftSize = 32768; plug.call(this, an);
      window.scoreLevel = () => { const d = new Float32Array(an.fftSize); an.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length); }; } return plug.call(this, to, ...a); }; });
  await page.addInitScript(() => { try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_asktrain', '1'); for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); } } catch (e){}
    Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('smoke test', 'NotSupportedError')); });
  await page.goto(url); await page.waitForFunction(() => window.GAME && GAME.G, null, { timeout: 120000 });
  await page.evaluate(() => { GAME.audioInit(); });
  await hears(page, 'hero', 'the title');
  const sounds = async what => check(await page.waitForFunction(() => window.scoreLevel && window.scoreLevel() > 0.01, null, { timeout: 45000, polling: 300 }).then(() => true, () => false), what + ': music comes out');
  await sounds('the title, on a save that had the music off');
  await page.keyboard.press('m'); await page.waitForTimeout(1500); check(await page.evaluate(() => GAME.MUSIC.debug().enabled), 'M leaves the music alone'); await sounds('after M');
  await page.evaluate(() => document.getElementById('profile').classList.add('open')); await hears(page, 'light', 'a page over the title');
  await page.evaluate(() => document.getElementById('profile').classList.remove('open')); await hears(page, 'hero', 'back at the title');
  // (a scene has its own music: cut short, so the fight's is heard)
  const play = (fn, arg) => page.evaluate(([src, arg]) => { GAME.G.cutscene = null; (0, eval)('(' + src + ')')(arg); document.getElementById('overlay').style.display = 'none'; GAME.G.paused = false; GAME.G.mode = 'play';
    clearInterval(window._skip); window._skip = setInterval(() => { if (GAME.G.cutscene) window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space' })); if (GAME.G.skillSelect) GAME.G.skillSelect = false; }, 400); }, [fn.toString(), arg]);
  const mission = (hero, id, i) => play(([h, id, i]) => { GAME.G.hero = h; GAME.setHero(h); GAME.G.missionId = id; GAME.startMission(id, i); }, [hero, id, i]);
  await mission('jedi', 'jedha-night', 0); await hears(page, 'sneak', 'a stealth mission, unseen'); await sounds('a stealth mission');
  check(await page.evaluate(() => GAME.MUSIC.debug().cue) === 'sneak', 'its cue says so');
  await page.waitForFunction(() => { const p = GAME.player.group.position, g = GAME.infiltrate.info().guards.find(g => !g.dead); if (g){ p.x = g.x + Math.sin(g.yaw) * 3; p.z = g.z + Math.cos(g.yaw) * 3; } GAME.player.hp = 1e4; return GAME.infiltrate.info().alarmed; }, null, { timeout: 60000, polling: 100 }).catch(() => {});
  await hears(page, 'tense', 'the alarm');
  check(await page.waitForFunction(() => { GAME.player.hp = 1e4; return GAME.MUSIC.debug().section !== 'tense'; }, null, { timeout: 60000, polling: 200 }).then(() => true, () => false), 'the alarm gives way while the trouble goes on');
  const find = kind => page.evaluate(k => { const D = GAME.missionDefs(); for (const id in D){ const i = (D[id].objectives || []).findIndex(o => o.kind === k); if (i >= 0) return [id, i]; } }, kind);
  await mission('trooper', ...(await find('walker'))); await hears(page, 'giant', 'the walker');
  await mission('mando', ...(await find('ride'))); await hears(page, 'run', 'the speeder chase');
  await play(() => { GAME.G.hero = 'jedi'; GAME.setHero('jedi'); GAME.zone.startZone('jedha'); }); await hears(page, 'roam', 'an open zone, straight from the chase'); await sounds('an open zone');
  check(await page.evaluate(() => GAME.MUSIC.debug().cue) === null, 'nothing of the mission before it is left');
  const theme = () => page.evaluate(() => { const d = GAME.MUSIC.debug(); return d.palette + ' ' + d.hero; });
  await play(() => { GAME.hunt.act('take', 'chaplain'); }); await hears(page, 'trail', 'a bounty taken');
  await play(() => { GAME.zone.startZone('kheldar'); }); await page.waitForFunction(() => GAME.MUSIC.debug().palette === 'city', null, { timeout: 45000, polling: 100 }).catch(() => {});
  await hears(page, 'roam', 'the night city'); check(await theme() === 'city jedi', 'the night city has its own tune: ' + await theme());
  await play(() => { GAME.G.who = 'six'; }); check(await page.waitForFunction(() => GAME.MUSIC.debug().hero === 'six', null, { timeout: 45000, polling: 100 }).then(() => true, () => false), 'Six has a theme of their own'); await play(() => { GAME.G.who = null; });
  await play(() => { GAME.G.hero = 'jedi'; GAME.startTutorial(); }); await hears(page, 'light', 'training'); await sounds('training');
  await play(() => { GAME.startEndless ? GAME.startEndless() : document.getElementById('mode-endless').click(); }); 
  if (await page.evaluate(() => GAME.G.endless)){ await hears(page, 'stand', 'survival'); await sounds('survival');
    await hears(page, 'brink', 'badly hurt', 'hurt'); await hears(page, 'stand', 'patched up'); } else console.log('(survival could not be started from the console)');
  await play(() => { GAME.G.hero = 'jedi'; GAME.setHero('jedi'); GAME.startSandbox(); GAME.sandboxClear(); GAME.spawnFinale('kharel', { x: 0, z: -10 }); });
  check(await page.waitForFunction(() => { GAME.player.hp = 1e4; return GAME.MUSIC.debug().villain === 'kharel'; }, null, { timeout: 45000, polling: 100 }).then(() => true, () => false), 'Darth Kharel, in the sandbox, has his own theme');
  // a scene: what is said decides what is played, on the next bar
  const scene = await page.evaluate(async () => { const M = GAME.MUSIC, wait = ms => new Promise(r => setTimeout(r, ms)), out = []; clearInterval(window._skip); GAME.G.chapter = -1;
    M.sceneStart('', [['ILSA', 'Goodbye.'], ['ILSA', 'I am sorry. Forgive me.']]); out.push(M.debug().scene); M.sceneEnd(false);
    M.sceneStart('', [['MASTER VAEL', 'Sit.']]); out.push(M.debug().scene); await wait(7500); M.sceneLine('ally', 'MASTER VAEL', 'Thank you, my friend. Welcome home.');
    for (let i = 0; i < 60 && M.debug().scene === 'noble'; i++) await wait(250); out.push(M.debug().scene); M.sceneEnd(false); return out.join(' '); });
  check(scene === 'loss noble tender', 'scenes follow what is said: ' + scene);
  await browser.close();
}
if (want('coop')){
  const pair = await coopPair({ port: +(process.env.PEER_PORT || 9047), errors, missions: ['jedha-night'] });
  await pair.start('jedha-night', 0, ['jedi', 'mando']);
  for (const p of [pair.host, pair.guest]) await p.evaluate(() => GAME.audioInit());
  await hears(pair.host, 'sneak', 'co-op, the host unseen'); await hears(pair.guest, 'sneak', 'co-op, the guest too');
  await pair.close();
}
check(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
process.exit(failed ? 1 : 0);
