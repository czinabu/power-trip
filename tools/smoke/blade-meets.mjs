// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A BLOCK IS TWO BLADES CROSSING (src/enemies/meet.js), on the BUILT game stepped by hand: the hero cuts at duellists over and
// over, and every cut a guard turns must have met its weapon on the way in. One that reaches the body is never turned (it
// lands, or the foe slips clear). Most cuts are still met, so a guard is still a guard.   ONLY=staff runs just that, ONLY=connects the finishers'.
// The Darksaber meets the named Mandalorians' own weapons too (data/mando-foes.js; Skye holds no guard), and a saber
// meets a spear in the hand of a type that carries something else (Commander Hadrak)
//   npm run build && npm run smoke:blade-meets
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { NAMED_LOOKS } from '../../src/data/named-looks.js';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, errors = [], browser = await launchSimBrowser();
let bad = 0, through = 0;
const fight = (form, foes = [['duelist'], ['acolyte']]) => {
  const { G, enemies, player, simWatch } = GAME, n = { cuts: 0, met: 0, body: 0, through: 0, slipped: 0 };
  if (form === 'darksaber'){ player.up.darksaber = true; GAME.switchWeapon('darksaber'); T.need(player.weapon === 'darksaber', 'no Darksaber in hand'); }
  else { G.loadout = [form, null, null]; GAME.switchStance(form, true); G.stance = form; }
  simWatch.guard = (e, res, state, met) => { if (res === 'block' || res === 'parry') n[met ? 'met' : 'body']++; else if (res === 'dodge') n.slipped++; else if (!met) n.through++; };
  for (const [type, dress, name] of foes){
    let e = null;
    const enter = () => {
      T.clear(); T.step(40); T.put(0, 0);
      GAME.spawnEnemy(type, T.P().clone().set(0, 0, 3), dress ? { dress, name, named: true } : {}); e = enemies.at(-1); e.gearCd = 1e9;   // (their guns are smoke:mando-foes' business)
      e.hp = e.maxHp = 1e5;
      T.until(() => e.state !== 'spawn', 400);
      e.group.rotation.y = Math.atan2(T.P().x - e.group.position.x, T.P().z - e.group.position.z);   // squared up from the start: a cut in the back ends it
    };
    enter();
    // twenty-six cuts it could have met: one that ended it early has another step in, and blades that lock are let come apart first (with
    // neither, half the fight could be swung at a body or spent in a lock, and the guards looked as if they met nothing)
    for (let i = 0, tries = 0; i < 26 && tries < 80; tries++){
      if (e.dead || !enemies.includes(e)) enter();
      if (e.state === 'lock') T.until(() => e.state !== 'lock', 900);
      e.posture = 0; e.breath = 1e3; e.hp = 1e5; player.stam = 100;   // (fresh every time: a tired guard is another matter)
      G.yaw = Math.atan2(e.group.position.x - T.P().x, e.group.position.z - T.P().z); G.pitch = 0;
      if (T.dist(e.group.position) > 2.3) T.by(e, 2);
      T.press(2); if (player.swing){ i++; n.cuts++; } T.step(26 + (tries * 7) % 20);
    }
  }
  simWatch.guard = null;
  T.need(!n.body, n.body + ' cuts were turned by a guard they never met: ' + JSON.stringify(n));
  T.need(n.cuts === foes.length * 26, 'only ' + n.cuts + ' cuts were made');
  T.need(n.met >= foes.length * 4, 'the guards hardly met the blade: ' + JSON.stringify(n));
  return n;
};
// one winding up on a friend of yours has no line planned (enemies/ai.js): your cut at it then is met, or lands, like any other
const friend = () => {
  const { G, enemies, player } = GAME; let n = 0;
  for (const type of ['duelist', 'acolyte']){
    T.clear(); T.step(40); T.put(0, 0);
    GAME.spawnEnemy(type, T.P().clone().set(0, 0, 3), {}); const e = enemies.at(-1); e.gearCd = 1e9; e.hp = e.maxHp = 1e5; T.until(() => e.state !== 'spawn', 400);
    for (let i = 0; i < 8; i++){
      e.posture = 0; e.breath = 1e3; e.hp = 1e5; player.stam = 100; T.by(e, 2); G.yaw = Math.atan2(e.group.position.x - T.P().x, e.group.position.z - T.P().z); G.pitch = 0;
      e.group.rotation.y = G.yaw + Math.PI; T.press(2);
      for (let k = 0; k < 24; k++){ if (player.swing && e.state !== 'strike'){ e.state = 'windup'; e.st = e.wu = 0.6; e.plan = null; n++; } T.step(1); }
    }
  }
  T.need(n > 20, 'nobody was cut at while they wound up: ' + n); return { frames: n };
};
if (!ONLY || ONLY.includes('friend')){
  const page = await steppedPage(browser, 'jedi', errors);
  try { console.log('ok   friend ' + JSON.stringify(await page.evaluate(`(${friend})()`))); } catch(e){ bad++; console.log('FAIL friend: ' + e.message.split('\n').slice(0, 3).join(' ')); }
  await page.close();
}
/* THE SIDE YOU ASKED FOR — clicking fast while you change sides, every cut comes in from the side of the last click before it, the third of
   the string too, a guard never catches the blade in its wind-up (it is on the wrong side of the cut then), and out of a wind-up
   behind the head the blade comes round by the side that was asked for (data/windups.js) */
const sides = (form) => {
  const { G, enemies, player, keys, simWatch } = GAME, n = { cuts: 0, wrong: 0, met: 0, windup: 0, line: 0, round: 0, about: 0, over: 0 };
  const V = GAME.camera.position.constructor, A = new V(), B = new V(); let was = null;
  G.loadout = [form, null, null]; GAME.switchStance(form, true); G.stance = form;
  let e = null;
  const enter = () => { T.clear(); T.step(40); T.put(0, 0); GAME.spawnEnemy('duelist', T.P().clone().set(0, 0, 3), {}); e = enemies.at(-1); e.gearCd = 1e9; T.until(() => e.state !== 'spawn', 400); e.group.rotation.y = Math.PI; };
  enter();
  simWatch.blades = (x, sw, at, state) => {
    if (state === 'strike') return;
    n.met++; if (sw.t / sw.dur < sw.anim.wind) n.windup++;
    if (sw.reads && sw.reads.get(x) && sw.reads.get(x).line && !sw.riposte && sw.pat.line && sw.reads.get(x).line !== sw.pat.line) n.line++;
  };
  let side = 'a', hold = 25, next = 0, last = null, cur = null;
  for (let f = 0; f < 4500 && (f < 1500 || n.cuts < 24 || n.met < 10 || n.round < 9); f++){   // (longer when saber locks and knocked-back blades ate the time)
    if (e.dead || !enemies.includes(e)) enter();   // (a cut in the back ends one: another steps in)
    if (e.state === 'lock'){ T.step(1); continue; }
    e.posture = 0; e.breath = 1e3; e.hp = e.maxHp = 1e5; player.stam = 100;
    G.yaw = Math.atan2(e.group.position.x - T.P().x, e.group.position.z - T.P().z); G.pitch = 0;
    const d = T.dist(e.group.position); if (d > 2.4 || d < 1.4) T.by(e, 2);
    if (--hold <= 0){ side = side === 'a' ? 'd' : 'a'; hold = 20 + (f * 7) % 40; }
    keys.a = side === 'a'; keys.d = side === 'd';
    const click = f >= next; if (click){ T.down(); last = side; next = f + 8 + f % 4; }
    T.step(1); if (click) T.up();
    // (the blade's line against the hero, as it goes from pointing behind him to pointing ahead in the stroke: -x is his right)
    const sw = player.swing, on = sw && sw.anim && !sw.riposte && !sw.recoil && !sw.spin && !sw.anim.spin && sw.t / sw.dur >= sw.anim.wind && sw.t / sw.dur <= sw.anim.ts + 0.03;
    if (on){
      GAME.duel.bladeSegment(A, B); player.group.worldToLocal(A); player.group.worldToLocal(B); B.sub(A).normalize();
      if (was && was.sw === sw && was.z < 0 && B.z >= 0){ n.round++; const u = was.z / (was.z - B.z), x = was.x + (B.x - was.x) * u, y = was.y + (B.y - was.y) * u;
        // (the staff now and then comes over the top, more up than sideways: it is turned up on end where its other blade would go through him,
        // anim/bladeclear.js. One in thirty; with the way round lost, more than half of any form's cuts do)
        const over = Math.abs(x) <= Math.abs(y); if (over) n.over++;
        if (!(over && form === 'staff') && ((sw.dir === 'left' && x > 0.15) || (sw.dir === 'right' && x < -0.15))) n.about++; }
      was = { sw, x: B.x, y: B.y, z: B.z };
    } else was = null;
    if (player.swing && player.swing !== cur){ cur = player.swing; if (!cur.riposte){ n.cuts++; if (cur.dir !== (last === 'a' ? 'left' : 'right')) n.wrong++; } }
  }
  keys.a = keys.d = false; simWatch.blades = null;
  T.need(n.cuts > 15 && n.met > 6, 'hardly a cut was made or met: ' + JSON.stringify(n));
  T.need(n.wrong <= n.cuts * 0.05, 'cuts came in from a side you had left: ' + JSON.stringify(n));   // (a press thrown out by a blade's recoil still leaves the odd one)
  T.need(!n.windup, 'a guard caught the blade in its wind-up: ' + JSON.stringify(n));
  T.need(n.round > 5 && !n.about && n.over <= n.round * 0.25, 'a blade came round by the wrong side out of its wind-up: ' + JSON.stringify(n));
  T.need(!n.line, 'a guard answered a side cut on another line: ' + JSON.stringify(n));
  return n;
};
if (!ONLY || ONLY.includes('sides')){
  const page = await steppedPage(browser, 'jedi', errors);
  for (const f of ['niman', 'djemso', 'staff']) try { console.log('ok   sides ' + f + ' ' + JSON.stringify(await page.evaluate(`(${sides})(${JSON.stringify(f)})`))); } catch(e){ bad++; console.log('FAIL sides ' + f + ': ' + e.message.split('\n').slice(0, 3).join(' ')); }
  await page.close();
}
// EVERY FORM IS HELD AS THE HERO HOLDS IT (enemies/form-poses.js): stood ready out of reach and on guard up close, on the host's
// screen and on a co-op guest's puppet, the blade lies along the hero's own pose in that form
const stances = () => {
  const { G, enemies, duel } = GAME, V = T.P().constructor, out = {};
  G.sandboxGod = true; G.sbFoeRank = 'knight';
  for (const form of ['shiicho', 'makashi', 'soresu', 'ataru', 'djemso', 'shien', 'niman', 'juyo', 'vaapad', 'jarkai']) for (const net of [false, true]) for (const at of [9, 2.6]){
    T.clear(); T.step(20); T.put(0, 0); G.sbFoeForm = form;
    GAME.spawnEnemy('acolyte', new V(0, 0, at), { plain: true }); const e = enemies.at(-1); e.hp = e.maxHp = 1e6; T.until(() => e.state !== 'spawn', 400);
    const still = () => { e.group.position.set(0, e.group.position.y, at); e.group.rotation.y = Math.PI; e.posture = 0; e.breath = 1e3; e.state = 'chase'; e.atkCd = e.gearCd = 1e9; e.token = false; };
    T.step(50, still);
    if (net){ e.home = e.group.position.clone(); e.aiHold = true; e.ng = duel.duelRec(e); e.ngAt = G.gt; e.net = true; T.step(50, () => { still(); e.ngAt = G.gt; }); }
    const u = e.group.userData, h = e.hold, name = form + (net ? ' guest' : '') + (at > 5 ? ' ready' : ' guard');
    T.need(h && h.own && h.k > 0.9, name + ' is not held in its form\'s pose: ' + JSON.stringify(h && [h.own, h.k, e.state, e.ff]));
    const down = u.saber.localToWorld(new V(0, -1, 0)).sub(u.saber.localToWorld(new V())).normalize(), to = u.weaponArm.parent.localToWorld(h.blade.clone()).sub(u.weaponArm.parent.localToWorld(new V())).normalize();
    const off = Math.round(down.angleTo(to) * 57.3); T.need(off < 15, name + ': its blade lies ' + off + ' degrees off the pose');
    out[form] = Math.max(out[form] || 0, off); e.net = false;
  }
  return out;
};
if (!ONLY || ONLY.includes('stances')){
  const page = await steppedPage(browser, 'jedi', errors);
  try { console.log('ok   stances ' + JSON.stringify(await page.evaluate(`(${stances})()`))); } catch(e){ bad++; console.log('FAIL stances: ' + e.message.split('\n').slice(0, 3).join(' ')); }
  await page.close();
}
/* A BLOCK SEEN OUT OF REACH: it turned something (a cut, a volley, a thrown saber) and is already squared up to you when the frame is
   drawn. It has no guarded line then, and still needs a block to show: every form, on every line, on the host's screen and a guest's */
const outOfReach = () => {
  const { G, enemies, duel } = GAME, V = T.P().constructor; let n = 0;
  G.sandboxGod = true; G.sbFoeRank = 'knight';
  for (const form of ['shiicho', 'makashi', 'soresu', 'ataru', 'djemso', 'shien', 'niman', 'juyo', 'vaapad', 'jarkai', 'staff']) for (const net of [false, true]){
    T.clear(); T.step(20); T.put(0, 0); G.sbFoeForm = form;
    GAME.spawnEnemy('acolyte', new V(0, 0, 9), { plain: true }); const e = enemies.at(-1); e.hp = e.maxHp = 1e6; T.until(() => e.state !== 'spawn', 400);
    const still = () => { e.group.position.set(0, e.group.position.y, 9); e.group.rotation.y = Math.PI; e.posture = 0; e.breath = 1e3; e.state = 'chase'; e.atkCd = e.gearCd = 1e9; e.token = false; };
    T.step(30, still);
    if (net){ e.home = e.group.position.clone(); e.aiHold = true; e.ng = duel.duelRec(e); e.net = true; }
    for (const line of ['L', 'R', 'H', 'Lo']){
      e.guard = line; if (net) e.ng[0] = ['L', 'R', 'H', 'Lo'].indexOf(line);
      e.arcFlash = 0.6; T.step(30, () => { still(); e.ngAt = G.gt; if (e.arcFlash > 0.1) n++; });
      T.need(e.arcFlash < 0.1, form + (net ? ' guest' : '') + ' ' + line + ': the block never ended, its frames are failing');
    }
    e.net = false;
  }
  T.need(n > 300, 'hardly a block was seen out of reach: ' + n); return { frames: n };
};
if (!ONLY || ONLY.includes('reach')){
  const page = await steppedPage(browser, 'jedi', errors);
  try { console.log('ok   reach ' + JSON.stringify(await page.evaluate(`(${outOfReach})()`))); } catch(e){ bad++; console.log('FAIL reach: ' + e.message.split('\n').slice(0, 3).join(' ')); }
  await page.close();
}
// a FINISHER sweeps over a second duellist standing by: its beats ride through blades, so that one can't block them either
const standby = () => {
  const { G, enemies, player, simWatch } = GAME, n = { finishers: 0, reached: 0, blocked: 0 };
  G.loadout = ['shien', null, null]; GAME.switchStance('shien', true); G.stance = 'shien';
  simWatch.guard = (e, res) => { if (player.swing && player.swing.finBeat){ n.reached++; if (res === 'block') n.blocked++; } };
  // (until five have swept over the one standing by: which finisher comes is chance, and not all of them reach that far)
  for (let i = 0; i < 30 && (i < 10 || n.reached < 5); i++){
    T.clear(); T.step(40); T.put(0, 0); G.yaw = 0; G.pitch = 0;
    for (const x of [0, 1.1]) GAME.spawnEnemy('acolyte', T.P().clone().set(x, 0, 2.4), {});
    const [a, b] = enemies.slice(-2);
    T.until(() => a.state !== 'spawn' && b.state !== 'spawn', 400);
    for (const e of [a, b]){ e.hp = e.maxHp = 1e5; e.group.rotation.y = Math.PI; }
    a.group.position.set(0, 0, 2); b.group.position.set(1.1, 0, 2.2); a.state = 'stagger'; a.st = 1.2;
    T.press(2); if (player.fin) n.finishers++;
    T.step(110, () => { b.posture = 0; b.breath = 1e3; b.state = 'recover'; b.st = 0.5; b.openUntil = 0; });
  }
  simWatch.guard = null;
  T.need(n.finishers >= 5 && n.reached >= 5, 'the finishers never swept over the one standing by: ' + JSON.stringify(n));
  T.need(!n.blocked, 'one standing by blocked a finisher its blade never touched: ' + JSON.stringify(n));
  return n;
};
if (!ONLY || ONLY.includes('standby')){
  const page = await steppedPage(browser, 'jedi', errors);
  try { console.log('ok   standby ' + JSON.stringify(await page.evaluate(`(${standby})()`))); } catch(e){ bad++; console.log('FAIL standby: ' + e.message.split('\n').slice(0, 3).join(' ')); }
  await page.close();
}
// a FINISHER'S LAST BLOW LANDS WITH THE BLADE IN HIM (player/jedi/finisher.js, on rails), wherever in front of you he reels; one that only
// kills him by the clock, the hero's back to him, is what this is here for
const connects = (form) => {
  const { G, enemies, player } = GAME, out = [];
  if (form === 'darksaber'){ player.up.darksaber = true; GAME.switchWeapon('darksaber'); T.step(90); }
  else { GAME.setLoadout([form, null, null]); GAME.switchStance(form, true); G.stance = form; G.stanceCd = 0; }
  for (const [type, deg, d] of [['grunt', 0, 2.2], ['grunt', 25, 2.2], ['grunt', -25, 3], ['brute', 0, 2.6]]){
    T.clear(); T.step(60); T.put(0, 0); G.yaw = 0; G.pitch = 0.2;
    const x = Math.sin(deg * Math.PI / 180) * d, z = Math.cos(deg * Math.PI / 180) * d;
    GAME.spawnEnemy(type, T.P().clone().set(x, 0, z), {}); const e = enemies.at(-1); T.until(() => e.state !== 'spawn', 400);
    T.put(0, 0); G.yaw = 0; e.group.position.set(x, 0, z); e.group.rotation.y = Math.atan2(-x, -z); e.state = 'stagger'; e.st = 4; player.stam = 100;
    T.press(2); T.need(player.fin, 'no finisher: ' + type + ' ' + deg);
    let met = null; T.step(200, () => { G.yaw = 0; const sw = player.swing; if (player.atkT > 0 && sw && sw.finLast && sw.finStruck && met === null) met = !!sw.finMet; return met !== null; });
    out.push(type + ' ' + deg + (met ? '' : ' MISSED'));
  }
  T.need(!out.some(o => /MISSED/.test(o)), 'the last blow fell with the blade off him: ' + out.join(', '));
  return out;
};
for (const [hero, forms] of [['jedi', ['shiicho', 'ataru', 'juyo', 'staff', 'niman']], ['mando', ['darksaber']]]){
  if (ONLY && !ONLY.includes('connects')) break;
  const page = await steppedPage(browser, hero, errors);
  for (const f of forms) try { console.log('ok   connects ' + f + ': ' + (await page.evaluate(`(${connects})(${JSON.stringify(f)})`)).join(', ')); } catch(e){ bad++; console.log('FAIL connects ' + f + ': ' + e.message.split('\n')[0]); }
  await page.close();
}
for (const [hero, forms] of [['jedi', ['niman', 'shien', 'staff', 'jarkai', 'COMMANDER HADRAK']], ['mando', ['darksaber', ...Object.keys(NAMED_LOOKS).filter(k => ['hunter', 'champion', 'warden'].includes(NAMED_LOOKS[k].kit))]]]){
  const run = forms.filter(f => !ONLY || ONLY.includes(f));
  if (!run.length) continue;
  const page = await steppedPage(browser, hero, errors);
  for (const f of run){
    try { const n = await page.evaluate(`(${fight})(${NAMED_LOOKS[f] ? (hero === 'mando' ? '"darksaber", ' : '"niman", ') + JSON.stringify([['duelist', NAMED_LOOKS[f], f]]) : JSON.stringify(f)})`); through += n.through; console.log('ok   ' + f + ' ' + JSON.stringify(n)); }
    catch(e){ bad++; console.log('FAIL ' + f + ': ' + e.message.split('\n')[0]); }
  }
  await page.close();
}
await browser.close();
if (!ONLY && !bad && !through){ bad++; console.log('FAIL no cut got past a guard at all'); }
for (const e of errors.slice(0, 5)) console.log('page error: ' + e.slice(0, 600));
console.log(bad || errors.length ? '\nBLADE MEETS SMOKE: FAILED' : '\nBLADE MEETS SMOKE: PASSED');
process.exit(bad || errors.length ? 1 : 0);
