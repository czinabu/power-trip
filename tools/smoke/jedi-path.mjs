// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE JEDI'S PATHS SMOKE (data/jedi-paths.js, game/jedi-path.js) on the BUILT game, with the drawing off:
//   · the rule: no path at first, one that follows the deeds, a slow drift to another, no flicker between two
//   · in a real fight the blade, the Force and the two together each lean their own way; training, the sandbox, the hub and
//     the gunners lean nobody
//   · each perk does what the profile says it does, only on its own path, and never in a duel between players
//   · it is kept through a reload, and the profile, the robes and a partner's card show it
//   npm run build && npm run smoke:jedi-path      (SHOTS=<folder>: pictures of the profile)
import { chromium } from 'playwright';
import path from 'path';
import { serveGame } from '../serve-game.mjs';

const SHOTS = process.env.SHOTS, url = await serveGame(), errors = [];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', e => errors.push('page error: ' + (e.stack || e.message)));
page.on('console', m => { if (m.type() === 'error') errors.push('console error: ' + m.text()); });
await page.addInitScript(() => {
  try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); } catch(e){}
  Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  const t = setInterval(() => { const g = window.GAME && window.GAME.gfx; if (g && g.composer && g.renderer){ g.composer.render = () => {}; g.renderer.render = () => {}; clearInterval(t); } }, 20);
});
const check = (ok, what) => { if (!ok){ console.error('FAIL: ' + what); process.exitCode = 1; } else console.log('ok: ' + what); };
const boot = async () => { await page.goto(url); await page.waitForFunction(() => window.GAME && window.GAME.G && document.body.classList.contains('booted'), null, { timeout: 60000 }); await page.waitForTimeout(600); };
const start = { survival: () => GAME.startEndless(), hub: () => GAME.hub.startHub(), sandbox: () => GAME.startSandbox(), training: () => GAME.startTutorial(), mission: () => { GAME.G.missionKit = null; GAME.startMission('holdfast'); } };
async function enter(mode, hero = 'jedi'){
  await page.evaluate((h) => { const G = GAME.G; G.hero = h; GAME.setHero(h); G.mode = 'play'; G.paused = false; G.chapter = -1; document.getElementById('overlay').style.display = 'none'; }, hero);
  await page.evaluate(start[mode]);
  await page.evaluate(() => { GAME.G.mode = 'play'; GAME.G.paused = false; GAME.shared.lockFallback = true; });
}
const setPath = (at, deep = 0) => page.evaluate(([at, deep]) => { const p = GAME.PROFILE.profileOf('jedi'); p.path = { w: at ? { [at]: deep ? 450 : 200 } : {}, at, deep }; }, [at, deep]);
const weights = () => page.evaluate(() => ({ guardian: 0, consular: 0, sentinel: 0, ...((GAME.PROFILE.profileOf('jedi').path || {}).w || {}) }));

try {
  await boot();
  // ---- the rule ----
  const rule = await page.evaluate(() => {
    const { addToPath } = GAME.JEDI_PATH, { PATH } = GAME.PATH_DATA, out = {}, r = { w: {}, at: null, deep: 0 };
    for (let i = 0; i < 20; i++) addToPath(r, 'guardian', 4);
    out.early = r.at;
    for (let i = 0; i < 40; i++){ addToPath(r, 'guardian', 4); addToPath(r, 'consular', 1); }
    out.first = r.at; out.soon = r.deep;
    for (let i = 0; i < 80; i++){ addToPath(r, 'guardian', 4); addToPath(r, 'consular', 1); }
    out.deep = r.deep; out.kept = Object.values(r.w).reduce((a, b) => a + b, 0);
    let n = 0; while (r.at === 'guardian' && n < 2000){ addToPath(r, 'sentinel', 1); n++; }
    out.turn = r.at; out.after = n; out.fresh = r.deep;
    // two paths fought evenly: whichever it is, it stays
    const e = { w: {}, at: null, deep: 0 }; let flips = 0, was = null;
    for (let i = 0; i < 1500; i++){ addToPath(e, i % 2 ? 'guardian' : 'sentinel', 5); if (was && e.at !== was) flips++; was = e.at; }
    out.flips = flips; out.keep = PATH.keep; return out;
  });
  check(rule.early === null && rule.first === 'guardian' && !rule.soon, 'no path at first, then the one that follows the deeds (' + JSON.stringify(rule) + ')');
  check(rule.deep === 1 && rule.kept <= rule.keep + 1, 'more of the same goes deep, and only the last ' + rule.keep + ' points are remembered');
  check(rule.turn === 'sentinel' && !rule.fresh && rule.after > 150, 'fighting another way drifts to it, slowly (' + rule.after + ' points)');
  check(rule.flips === 0, 'fighting two ways evenly never flickers');

  // ---- where it moves ----
  const all = () => page.evaluate(() => { for (const k in GAME.PATH_DATA.DEEDS) GAME.JEDI_PATH.pathDeed(k); });
  for (const mode of ['training', 'sandbox', 'hub']){
    await enter(mode); await setPath(null); await all();
    const w = await weights(); check(w.guardian + w.consular + w.sentinel === 0, mode + ' leans nobody (' + JSON.stringify(w) + ')');
  }
  for (const h of ['mando', 'trooper']){ await enter('survival', h); await setPath(null); await all(); const w = await weights(); check(w.guardian + w.consular + w.sentinel === 0, 'the ' + h + ' has no path'); }
  await enter('mission'); await setPath(null); await all(); { const w = await weights(); check(w.guardian && w.consular && w.sentinel, 'a mission does (' + JSON.stringify(w) + ')'); }
  await enter('survival'); await setPath(null);

  // ---- a real fight ----
  await page.evaluate(() => {
    const { player, enemies, G } = GAME, V = player.group.position;
    window.T = {
      foe(d = 1.8, turned){ for (const e of enemies) e.dead = true; enemies.length = 0; G.spawnQueue.length = 0; const p = V.clone(); p.z += d; GAME.spawnEnemy('grunt', p); const e = enemies.at(-1);
        e.state = 'chase'; e.maxHp = e.hp = 4000; e.stunT = 9; e.group.rotation.y = turned ? 0 : Math.PI; G.yaw = player.faceYaw = 0; T.e = e; T.turned = turned; return e; },
      cut(){ player.stam = 100; player.hp = 9999; GAME.tryAttack(); },
      clear(){ GAME.PROFILE.profileOf('jedi').path.w = {}; } };
    setInterval(() => { G.spawnQueue.length = 0; if (player.hp < 500) player.hp = 9999; }, 50);
  });
  const beats = async (n) => { const to = await page.evaluate((n) => GAME.G.gt + n, n); await page.waitForFunction((to) => GAME.G.gt >= to, to, { timeout: 60000 }); };   // (the fight's own seconds)
  const swing = async (prep) => { await page.evaluate(prep); const hp = await page.evaluate(() => T.e.hp); for (let i = 0; i < 6; i++){ await page.evaluate(() => { const p = GAME.player.group.position, g = T.e.group.position; GAME.G.yaw = Math.atan2(g.x - p.x, g.z - p.z); if (T.turned){ T.e.state = 'recover'; T.e.st = 1; } T.e.group.rotation.y = GAME.G.yaw + (T.turned ? 0 : Math.PI); T.cut(); }); await page.waitForTimeout(350); if (await page.evaluate((hp) => T.e.hp < hp, hp)) break; } return hp - await page.evaluate(() => T.e.hp); };
  await page.waitForTimeout(3000);
  await swing(() => { T.foe(); T.clear(); }); let w = await weights();
  check(w.guardian > 0 && !w.consular && !w.sentinel, 'a cut from the front is the Guardian\'s (' + JSON.stringify(w) + ')');
  await page.waitForTimeout(1500);
  const f0 = await page.evaluate(() => { T.foe(4); T.clear(); GAME.player.force = 100; GAME.forcePush(); return GAME.player.force; }); w = await weights();
  check(f0 < 100 && w.consular > 0 && !w.guardian, 'a power is the Consular\'s (' + JSON.stringify(w) + ')');
  await beats(2.6); await swing(() => { T.foe(1.8, true); T.clear(); }); w = await weights();
  check(w.sentinel === 4, 'a cut from behind is the Sentinel\'s (' + JSON.stringify(w) + ')');
  await beats(2.6); await swing(() => { T.foe(); T.clear(); GAME.JEDI_PATH.pathCast(); }); w = await weights();
  check(w.sentinel === 5, 'and so is a cut on the heels of a power (' + JSON.stringify(w) + ')');

  // ---- the perks ----
  const perks = await page.evaluate(() => {
    const { player, G, JEDI_PATH: J, PROFILE: P, PATH_DATA: { PERK } } = GAME, out = {};
    const set = (at, deep) => { P.profileOf('jedi').path = { w: { [at]: deep ? 450 : 200 }, at, deep }; };
    const at = player.group.position.clone();
    for (const id of ['guardian', 'consular', 'sentinel']) for (const deep of [0, 1]){
      set(id, deep);
      player.stam = 20; J.pathParry(); const parry = player.stam - 20;
      player.force = 10; player.hp = 50; J.pathSpare(); const spare = [player.force - 10, player.hp - 50];
      player.force = 10; J.pathSlip(); const slip = player.force - 10;
      J.pathCast(); const sw = {}, cut = J.pathCut(sw); J.spendCut(sw); const again = J.pathCut({});
      out[id + deep] = { parry, friends: J.guardedMul(at), cost: J.pathCost(), spare, slip, cut, same: J.pathCut(sw), again };
    }
    set('sentinel', 1); G.duel = true; J.pathCast(); out.duel = [J.pathCut({}), J.pathCost(), J.guardedMul(at)]; G.duel = false; player.hp = 9999;
    return { out, PERK };
  });
  if (process.env.DEBUG) console.log(JSON.stringify(perks.out));
  const { out: k, PERK } = perks, near = (a, b) => Math.abs(a - b) < 1e-6;
  check(near(k.guardian0.parry, PERK.guardian.parryStam) && k.guardian0.friends === 1 && k.guardian1.friends === PERK.guardian.friends && !k.consular1.parry && !k.sentinel1.parry, 'the Guardian: stamina from a parry, and deep, friends take less');
  check(k.consular0.cost === PERK.consular.cost && !k.consular0.spare[0] && k.consular1.spare[0] === PERK.consular.spareForce && k.consular1.spare[1] === PERK.consular.spareHeal && k.guardian1.cost === 1, 'the Consular: cheaper powers, and deep, something back for a foe spared');
  check(k.sentinel0.cut === PERK.sentinel.cut && k.sentinel0.same === PERK.sentinel.cut && k.sentinel0.again === 1 && !k.sentinel0.slip && k.sentinel1.slip === PERK.sentinel.slipForce && k.guardian1.cut === 1, 'the Sentinel: one harder swing after a power, and deep, Force for a perfect dodge (' + JSON.stringify(k.sentinel1) + ')');
  check(k.duel.every(v => v === 1), 'none of it in a duel between players');
  const cost = async (at) => { await setPath(at); return page.evaluate(() => { const { player } = GAME; T.foe(4); for (const c in player.cds) player.cds[c] = 0; player.force = 100; GAME.forcePush(); return 100 - player.force; }); };
  const plain = await cost('guardian'); await page.waitForTimeout(900); const less = await cost('consular');
  check(plain > 0 && less < plain && less > plain * 0.9, 'a push really costs a Consular less (' + plain + ' → ' + less + ')');

  // ---- seen ----
  const rim = () => page.evaluate(() => { const { cloth, man } = GAME.player, worn = [...(cloth || []).map(C => C.mesh), ...(man ? man.clothes.meshes : [])], m = worn.filter(c => c.userData.thread && c.userData.threadSlot === 'robetrim').map(c => c.userData.thread.value.toArray()); return { n: m.length, w: m.length ? m[0][3] : 0, c: m.length ? m[0].slice(0, 3) : null }; });
  await setPath(null); await page.waitForTimeout(900); const r0 = await rim();
  await setPath('sentinel', 0); await page.waitForTimeout(900); const r1 = await rim();
  await setPath('guardian', 1); await page.waitForTimeout(900); const r2 = await rim();
  check(r0.n > 0 && r0.w === 0 && r1.w > 0 && r2.w > r1.w && r1.c.join() !== r2.c.join(), 'the hem takes the path\'s colour, wider when deep (' + [r0.w, r1.w, r2.w] + ', ' + r0.n + ' cloths)');
  const card = await page.evaluate(() => { const c = GAME.PROFILE.profileCard('jedi'), g = GAME.PROFILE.profileCard('mando'); return { w: c.w, wd: c.wd, g: g.w, clean: GAME.PROFILE.cleanCard({ ...c, w: '<b>' }).w, kept: GAME.PROFILE.cleanCard(c).w }; });
  check(card.w === 'guardian' && card.wd === 1 && !card.g && card.clean === null && card.kept === 'guardian', 'a partner\'s card carries it, and nothing else gets through (' + JSON.stringify(card) + ')');

  // ---- kept, and on the profile ----
  await page.evaluate(() => { GAME.PROFILE.saveProfile(); });
  await boot();
  check((await page.evaluate(() => GAME.JEDI_PATH.pathOf())).id === 'guardian', 'a reload keeps it');
  await page.click('#hero-jedi').catch(() => {});
  await page.$eval('#pfBtn', el => el.click()); await page.waitForSelector('#profile.open', { timeout: 8000 });
  const tile = () => page.evaluate(() => { const t = document.querySelector('#profile .jp-tile'), h = document.querySelector('#profile .jp-title'); return { say: t && t.innerText.replace(/\s+/g, ' '), title: h && h.textContent, wait: document.querySelectorAll('#profile .jp-tile .wait').length }; });
  const t1 = await tile();
  check(t1.title === 'JEDI GUARDIAN' && /10% less/.test(t1.say) && !t1.wait, 'the profile shows the path and what it gives (' + JSON.stringify(t1) + ')');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'profile.png') });
  await page.click('#profile [data-h="mando"]'); check(!(await tile()).say, 'the Mandalorian\'s profile has none');
} catch(e){ check(false, e.stack || e.message); }
for (const e of errors) check(false, e);
await browser.close();
process.exit(process.exitCode || 0);
