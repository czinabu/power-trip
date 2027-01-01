// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Sound lab (dev only: `npm run dev`, then open /tools/sound-lab.html).
// Auditions every sound in the bank S, the continuous loops (saber hums, jetpack, flamethrower), every place's air and
// the things that stand in it, the score at every intensity, and the music stings, through the same engine the game uses. Edit a recipe
// in src/audio/sfx.js and Vite reloads the page.

import { audioInit, S, setMusicVol, setSfxVol, setMasterVol } from '../src/audio/sfx.js';
import { MUSIC } from '../src/audio/music.js';
import { AE, hush } from '../src/audio/engine.js';
import { updateAudio, thunder, gust } from '../src/audio/director.js';
import { call, CALLS } from '../src/audio/calls.js';
import { SOUNDSCAPES, SPOTS } from '../src/data/soundscapes.js';
import { themeFor } from '../src/data/worlds.js';
import { setBreeze, stepWind } from '../src/fx/wind.js';
import { shared, G, player, enemies } from '../src/state.js';
import { PLACES } from '../src/data/score.js';
import { MAP_MOODS, SCENE_MOODS } from '../src/data/moods.js';
import { camera } from '../src/engine/renderer.js';
import { BLADE_AUDIO } from '../src/audio/saber.js';
import { V3 } from '../src/utils.js';
import { GUN_VOICES } from '../src/data/gun-voices.js';
import { tell } from '../src/audio/warnings.js';
import { hit } from '../src/audio/hits.js';
import { BLOWS } from '../src/audio/takes.js';
import { MATTER } from '../src/data/matter.js';
import { sayAs } from '../src/audio/voices.js';
import { VOICES, BOSSES, LINES } from '../src/data/voices.js';
import { engine } from '../src/audio/sky.js';
import { footfall, legLift } from '../src/audio/stride.js';
import { ENGINES } from '../src/data/engines.js';
import { EVENTS, GOING_NAMES, event, going } from '../src/audio/events.js';
import { bindWalls, spaceInfo } from '../src/audio/space.js';

// a listener at the origin looking down -Z, so positioned sounds pan left/right as labelled
camera.position.set(0, 2, 6); camera.lookAt(0, 1, 0); camera.updateMatrixWorld();
G.mode = 'menu'; G.hero = 'none';
let side = 0;   // -1 left, 0 centre, 1 right
const here = () => side ? V3(side * 6, 1.4, -2) : undefined;

const ui = document.getElementById('ui');
function section(title){ const h = document.createElement('h2'); h.textContent = title; ui.appendChild(h); const r = document.createElement('div'); r.className = 'row'; ui.appendChild(r); return r; }
function btn(row, label, fn, group){
  const b = document.createElement('button'); b.textContent = label;
  b.onclick = () => { audioInit(); fn(b); if (group){ for (const o of row.querySelectorAll('button')) o.classList.toggle('on', o === b); } };
  row.appendChild(b); return b;
}
function toggle(row, label, fn){ const b = btn(row, label, () => { b.classList.toggle('on'); fn(b.classList.contains('on')); }); return b; }

// ── world + music ──
const world = section('Places (their air, reverb room and score)');
const visit = k => {
  const T = themeFor({ layout: k }); G.mode = k === 'menu' ? 'menu' : 'play';
  shared.placeLayout = k; shared.arenaLayout = (T && T.sound) || k; setBreeze(0.6, T && T.mist !== false ? 1.8 : 0);
};
for (const k in SOUNDSCAPES) btn(world, k, () => visit(k), true);
btn(section('A gust'), 'gust', () => gust());
// the things that stand in them, three metres off (left, centre or right: the buttons further down). Pick a place first
const things = section('Things in the arena');
for (const k in SPOTS) toggle(things, k, on => { const list = shared.spots.filter(s => s.kind !== k); if (on) list.push({ kind: k, x: side * 3, y: 1.4, z: side ? 0 : -3, size: 1 }); shared.spots = list; });
const far = section('Things happening nearby (audio/calls.js)');
for (const k in CALLS) btn(far, k, () => call(k, side ? { pos: here(), reach: 8, verb: 0.4 } : { pan: 0, verb: 0.4 }, 1));
const mus = section('Score intensity');
for (const s of ['menu', 'lull', 'combat', 'heavy', 'boss']) btn(mus, s, () => MUSIC.setState(s), true);
// the boss fight's epic layer: a stand-in boss so the villain's theme plays, then its phase turns and its fall
// what the game's own state picks: the place, the hero, a quiet world, a scout far off, a duel (the score follows it live)
const lv = section('Score by situation (pick a place and a hero)');
const seen = new Set();
const foes = (n, far, dp) => { enemies.length = 0; for (let k = 0; k < n; k++) enemies.push({ t: {}, hp: 100, maxHp: 100, dp: dp ? {} : null, group: { position: { x: far, y: 0, z: 0 }, scale: { y: 1 }, userData: {} } }); };
player.group = player.group || { position: { x: 0, y: 0, z: 0 } };
let live = false;
const at = f => () => { live = true; G.mode = 'play'; shared.finale = null; f(); };
for (const [k, p] of Object.entries(PLACES)) if (!seen.has(p)){ seen.add(p); btn(lv, p, at(() => { shared.placeLayout = k; })); }
for (const k in MAP_MOODS) btn(lv, 'map: ' + k, at(() => { shared.placeLayout = k; }));
const who = section('Hero'); for (const h of ['jedi', 'mando', 'trooper', 'six']) btn(who, h, () => { G.hero = h === 'six' ? 'jedi' : h; G.who = h === 'six' ? 'six' : ''; }, true);
const sit = section('Situation');
for (const [n, f] of [['nobody', () => foes(0)], ['far off', () => { foes(0); MUSIC.updateState(); foes(3, 60); }], ['fight', () => foes(4, 5)], ['big fight', () => foes(9, 5)], ['duel', () => foes(1, 4, true)],
  ['duel, foe worn down', () => { foes(1, 4, true); enemies[0].hp = 40; }], ['duel, nearly won', () => { foes(1, 4, true); enemies[0].hp = 15; }]]) btn(sit, n, at(f), true);
// the kinds of moment with music of their own (data/score.js TUNES, SNEAK), as the game's own modes set them
const kinds = section('Kinds of moment');
const kind = f => at(() => { G.mission = G.endless = G.training = G.flying = false; G.dogfight = ''; G.zone = null; MUSIC.setHunt(null); MUSIC.setCue(null); f(); });
const cued = (c, d, n) => kind(() => { G.mission = true; foes(n, 5); MUSIC.setCue(c, d); });
for (const [n, f] of [['none', kind(() => foes(0))], ['sneaking', cued('sneak', { urgency: 0, focus: true }, 3)], ['sneaking, half seen', cued('sneak', { urgency: 0.4, focus: true }, 3)],
  ['sneaking, nearly caught', cued('sneak', { urgency: 0.85, focus: true }, 3)], ['the alarm', cued('infiltrate', { urgency: 1, danger: true }, 5)], ['chase', cued('chase', { urgency: 0.5 }, 3)],
  ['walker', cued('walker', { urgency: 0.4 }, 5)], ['walker down', cued('walker', { urgency: 1 }, 5)], ['bounty clues', kind(() => { G.zone = 'jedha'; foes(0); MUSIC.setHunt('trail'); })],
  ['bounty found', kind(() => { G.zone = 'jedha'; foes(4, 5); MUSIC.setHunt('hunt'); })], ['beasts', kind(() => { foes(3, 5); for (const e of enemies){ e.t = { beast: true }; e.riled = true; } })],
  ['dogfight', kind(() => { G.flying = true; G.dogfight = 'combat'; })], ['dogfight, last wave', kind(() => { G.flying = true; G.dogfight = 'heavy'; })],
  ['training', kind(() => { G.training = true; foes(0); })], ['training, sparring', kind(() => { G.training = true; foes(3, 5); })]]) btn(kinds, n, f, true);
for (const w of [1, 3, 5, 10, 20]) btn(kinds, 'survival, wave ' + w, kind(() => { G.endless = true; G.endlessWave = w; foes(4, 5); }), true);
btn(kinds, 'survival, between waves', kind(() => { G.endless = true; G.endlessWave = 5; foes(0); }), true);
toggle(kinds, 'badly hurt', on => { player.hp = on ? 12 : 100; });
btn(sit, 'finisher hit', () => MUSIC.hit(1)); btn(sit, 'light ending', at(() => MUSIC.ending('light'))); btn(sit, 'hard ending', at(() => MUSIC.ending('dark')));
const ep = section('Boss fight epic layer (pick a world first)');
const fakeBoss = (id) => { shared.finale = { hp: 100, maxHp: 100, fin: { def: { id }, phase: 1 } }; };
for (const [n, id] of [['Vexis', 'vexis'], ['Magistrate', 'magistrate'], ['Marshal', 'marshal'], ['Kharel', 'kharel']])
  btn(ep, 'fight ' + n, () => { fakeBoss(id); MUSIC.setState('boss'); }, true);
btn(ep, 'driven to a knee', () => MUSIC.bossBeat(2));
btn(ep, 'phase II', () => { if (shared.finale) shared.finale.fin.phase = 2; MUSIC.bossPhase(2); });
btn(ep, 'phase III', () => { if (shared.finale) shared.finale.fin.phase = 3; MUSIC.bossPhase(3); });
btn(ep, 'his fall', () => { MUSIC.bossFinish(); shared.finale = null; });
const sc = section('Scenes (the cutscene bed, and the moments over it)');
btn(sc, 'scene starts', () => MUSIC.sceneStart()); for (const m in SCENE_MOODS) btn(sc, 'scene: ' + m, () => MUSIC.sceneStart(m)); btn(sc, 'scene ends', () => MUSIC.sceneEnd(false));
for (const n of ['VEXIS', 'MAGISTRATE', 'MARSHAL', 'KHAREL']) btn(sc, n.toLowerCase() + ' arrives', () => { MUSIC.sceneStart(); MUSIC.sceneTitle(true, n); });
btn(sc, 'ship opening', () => { MUSIC.sceneStart(); MUSIC.shipIn(6.5, 2.5); }); btn(sc, 'boss down, second look', () => MUSIC.bossDown()); btn(sc, 'wipe', () => MUSIC.wipe(0.85));
const st = section('Stings');
for (const [n, f] of [['wave start', 'waveSting'], ['area cleared', 'clearSting'], ['unlock', 'unlockSting'], ['boss rises', 'bossSting'], ['victory', 'victorySting'], ['death', 'deathSting']])
  btn(st, n, () => MUSIC[f]());
btn(st, 'thunder', () => thunder());

// ── loops ──
const lp = section('Loops (need a world other than Menu)');
let swingT = 0;
for (const f of ['ataru', 'niman', 'djemso', 'staff']) btn(lp, 'saber hum: ' + f, () => { G.hero = 'jedi'; G.stance = f; }, true);
btn(lp, 'darksaber hum', () => { G.hero = 'mando'; player.weapon = 'darksaber'; }, true);
btn(lp, 'no hum', () => { G.hero = 'none'; player.weapon = 'single'; }, true);
const lp2 = section('');
btn(lp2, 'swing the blade', () => { swingT = 0.35; S.swing(G.hero === 'mando' ? 'dark' : G.stance); });
let waveT = 0, lockOn = 0, arcT = 0;
toggle(lp2, 'saber lock (held grind)', on => { lockOn = on ? 1 : 0; if (!on){ BLADE_AUDIO.lock = null; S.lockSnap(); } });
toggle(lp2, 'lock: surge', on => { lockOn = on ? 2 : (lockOn ? 1 : 0); });
toggle(lp2, 'wave the blade (slow figure-eights)', on => { waveT = on ? 0.001 : 0; });
toggle(lp2, 'jetpack', on => { G.hero = 'mando'; player.jetActive = on; });
toggle(lp2, 'boost', on => { G.hero = 'mando'; player.boosting = on; });
toggle(lp2, 'flamethrower', on => { G.hero = 'mando'; player.flaming = on; });
toggle(lp2, 'low health', on => { player.hp = on ? 12 : 100; });
toggle(lp2, 'paused (muffle)', on => { G.paused = on; });
toggle(lp2, 'Niman (Force +3 dB, longer tail)', on => { G.hero = 'jedi'; G.stance = on ? 'niman' : 'ataru'; });
toggle(lp2, 'channel Judgement (held lightning)', on => { G.hero = 'jedi'; player.judgeT = on ? 999 : 0; });

// ── one-shots ──
const near = () => here() || V3(0, 1.4, -3);
// a gun as it's really fired: a burst, a held trigger, one hand then the other
const HOW = { carbine: [3, 68], burst: [3, 75], auto: [10, 100], repeater: [18, 70], dual: [8, 110], pistols: [6, 90] };
let hand = 1;
function fire(id){
  const [n, gap] = HOW[id] || [1, 0];
  for (let i = 0; i < n; i++) setTimeout(() => { hand = -hand; S.gun(id, { pan: id === 'dual' || id === 'pistols' ? hand * 0.22 : 0, p: id === 'carbine' ? 1 + 0.045 * i : id === 'repeater' ? 0.9 + 0.1 * i / n : 1 }); }, i * gap);
}
// a stand-in marksman's beam (the held loop reads it off the foe: audio/director.js)
function charge(){
  if (G.mode === 'menu') G.mode = 'play';
  const e = { t: {}, hp: 1, maxHp: 1, group: { position: V3(6, 0, -18) }, aimLine: { visible: true }, aimMe: true, aimK: 0 }, t0 = performance.now();
  enemies.push(e);
  const iv = setInterval(() => { e.aimK = Math.min(1, (performance.now() - t0) / 1500); if (e.aimK > 0.9 && !e.locked){ e.locked = true; S.aimLock(e.group.position); }
    if (e.aimK >= 1){ clearInterval(iv); enemies.splice(enemies.indexOf(e), 1); S.foeShot(e.group.position, 'sniper', true); } }, 16);
}
const pos = section('Play one-shots from');
for (const [n, v] of [['left', -1], ['centre', 0], ['right', 1]]) btn(pos, n, () => { side = v; }, true);
const groups = {
  'Saber ignite': [['ignite', () => S.ignite(G.stance || 'niman', here())], ['retract', () => S.retract(G.stance || 'niman', here())], ['form change', () => S.reignite('ataru', 'djemso')],
                   ['ignite staff', () => S.ignite('staff', here())], ['retract staff', () => S.retract('staff', here())], ['ignite darksaber', () => S.ignite('dark', here())], ['retract darksaber', () => S.retract('dark', here())],
                   ['blade bites a wall', () => S.saberWall(here() || V3(0, 1.4, -2), true)], ['blade drags along a wall', () => { for (let i = 0; i < 6; i++) setTimeout(() => S.saberWall(here() || V3(0, 1.4, -2), i === 0), i * 110); }]],
  'Lightsaber': [['swing fast', () => S.swing('fast')], ['swing medium', () => S.swing('medium')], ['swing strong', () => S.swing('strong')], ['swing darksaber', () => S.swing('dark')],
                 ['saber hit', () => S.saberHit(here(), 1)], ['saber hit heavy', () => S.saberHit(here(), 1.7)], ['clash', () => S.clash(here())], ['big clash', () => S.clash(here(), true)],
                 ['deflect', () => S.deflect(here())], ['block', () => S.block(here())], ['parry', () => S.parry(here())], ['riposte', () => S.riposte()], ['heavy', () => S.heavy(here())]],
  // every gun by its voice (data/gun-voices.js): the hero's own dead centre, the enemy's and the squad's placed
  'Guns: yours': ['single', 'dual', 'carbine', 'repeater', 'disruptor', 'burst', 'auto', 'marksman', 'pistols', 'launcher'].map(id => [id, () => fire(id)]),
  'Guns: the enemy, at you': ['trooper', 'officer', 'jet', 'sniper', 'cannon', 'marshal', 'dark', 'remote'].map(id => [id, () => S.foeShot(here() || V3(0, 1.4, -8), id, true)]),
  'Guns: the enemy, at someone else': ['trooper', 'sniper'].map(id => [id, () => S.foeShot(here() || V3(0, 1.4, -8), id, false)]),
  'Guns: the squad': ['rifle', 'heavy', 'scout'].map(id => [id, () => S.squadShot(here() || V3(0, 1.4, -4), id)]),
  'Shots landing': [['near miss', () => S.whiz(here() || V3(1, 1.4, 0))], ['bolt hits wall', () => S.boltImpact(here())], ['bolt hits foe', () => S.blastHit(here(), 1)], ['shield catch', () => S.shieldHit(here())]],
  // (yours: on the Force bus, louder and wetter with 'Niman' on; a foe's: placed by the left / centre / right buttons)
  'The Force': [['push', () => S.push()], ['pull', () => S.pull()], ['repulse', () => S.repulse()], ['repulse (final rank)', () => S.repulse(null, true)], ['barrier', () => S.barrier()],
                ['lightning cast', () => S.zap()], ['judgement arc', () => S.arc(here() || V3(0, 1.4, -4), true)],
                ['mend (channel + bloom)', () => { player.mendT = 0.7; S.mend(); setTimeout(() => { player.mendT = 0; S.mendDone(); }, 700); }],
                ['slam', () => S.slam(here())], ['stun', () => S.stun(here())]],
  "A foe's Force": [['push', () => S.push(here() || V3(0, 1.4, -4))], ['pull', () => S.pull(here() || V3(0, 1.4, -4))], ['repulse', () => S.repulse(here() || V3(0, 1.4, -4))],
                    ['lightning', () => S.zap(here() || V3(0, 1.4, -4))], ['arc', () => S.arc(here() || V3(0, 1.4, -4))]],
  'Bodies': [['punch', () => S.punch(here(), 1)], ['kill', () => S.kill(here())], ['kill (heavy)', () => S.kill(here(), true)], ['hurt', () => S.hurt()],
             ['jump', () => S.jump()], ['dash', () => S.dash()], ['land soft', () => S.land(0.1)], ['land hard', () => S.land(1)]],
  // the warnings (audio/warnings.js): play the score's 'big fight' under them, which is what they have to get through
  'Warnings': [['wind-up: blade', () => S.windup(near(), false)], ['staff', () => S.windup(near(), false, { kind: 'staff' })], ['saber', () => S.windup(near(), false, { kind: 'saber' })], ['brute', () => S.windup(near(), true)],
               ['wind-up at your squad', () => S.windup(near(), false, { you: false })], ['parry tell', () => tell('parry', near())], ['dodge tell', () => tell('dodge', near())], ['area tell', () => tell('area', near())],
               ['marksman locks on', () => S.aimLock(near())], ['marksman charging', () => charge()], ['grenade pin', () => S.pin(near())], ['fuse', () => { for (let i = 0; i < 8; i++) setTimeout(() => S.fuse(near(), i / 8), i * (230 - i * 14)); }],
               ['a shell coming down', () => S.incoming(near(), 1.2)], ['a mine trodden on', () => S.mine(near(), 0.55)], ['draw!', () => S.drawNow(near())],
               ["officer's whistle", () => S.order(near())], ['lancer locks its line', () => S.lineLock(near())],
               ['droid rank levels', () => S.rankUp(near())], ['its count', () => { for (let i = 1; i < 9; i++) setTimeout(() => { S.count(near(), i); setTimeout(() => S.foeShot(near(), 'trooper', true), 300); }, i * 420); }]],
  'Enemies': [['weapon whoosh', () => S.whoosh(here())], ['weapon whoosh at you', () => S.whoosh(near(), false, true)], ['roar', () => S.roar(here())], ['roar, coming at you', () => S.roar(near(), true)]],
  'Explosives': [['small boom', () => S.boom(here(), 0.4)], ['boom', () => S.boom(here(), 1)], ['big boom', () => S.boom(here(), 1.8)], ['rocket', () => S.rocket(here())], ['jet ignite', () => S.jetIgnite()]],
  'Interface': [['hover', () => S.uiHover()], ['click', () => S.uiClick()], ['deny', () => S.uiDeny()], ['run start', () => S.uiStart()], ['reward', () => S.reward(0)], ['upgrade', () => S.reward(1)], ['legendary', () => S.reward(2)]],
};
for (const g in groups){ const r = section(g); for (const [n, f] of groups[g]) btn(r, n, f); }

// ── what hits what (audio/takes.js): pick a stuff, then strike it. Each press is another take ──
let stuff = 'stone';
const mat = section('Hits: the stuff'); for (const m in MATTER) btn(mat, m, () => { stuff = m; }, true).classList.toggle('on', m === stuff);
const blow = section('Hits: the blow on it'); for (const b in BLOWS) btn(blow, b, () => hit(b, stuff, { pos: here() }));

// ── who sounds like what (data/voices.js): pick a voice, then a line. Each press is another go at it ──
let speaker = 'storm';
const crowd = section('Voices: who'); for (const v of [...Object.keys(VOICES), ...Object.keys(BOSSES)]) btn(crowd, v.toLowerCase(), () => { speaker = v; }, true).classList.toggle('on', v === speaker);
const lines = section('Voices: what they say'); for (const k of [...Object.keys(LINES), 'fall']) btn(lines, k, () => sayAs(speaker, k, here()));

// ── what a mission is about (audio/events.js): each once, from the side picked above; and the ones that last, worked from nothing to done over four seconds ──
const ev = section('Events'); for (const n of Object.keys(EVENTS)) if (n !== 'breath') btn(ev, n, () => event(n, here() || V3(0, 1.2, -5), { u: 0.6, secs: 1.2 }));
let working = [];
const go = section('Events that last'); for (const n of GOING_NAMES) btn(go, n, () => { working = working.filter(w => w.n !== n); working.push({ n, t: 0 }); });
// ── the silence before a big blow (audio/engine.js hush): start the score, or a place, first ──
const qu = section('A breath, and then');
for (const [n, f] of [['a blast', () => S.boom(V3(0, 0, -8), 1.6)], ['a finisher', () => { S.heavy(); S.slam(V3(0, 1, -2)); }], ['a roar', () => S.roar(V3(0, 0, -8), false)]]) btn(qu, n, () => { hush(1); setTimeout(() => { hush(0); f(); }, 350); });

// ── what goes past (data/engines.js): each crosses from left to right in front of you; and a walker's steps from further and further off ──
let passing = [];
const by = section('Engines: one goes by');
for (const k in ENGINES) btn(by, k, () => { if (G.mode === 'menu') G.mode = 'play'; const K = ENGINES[k], v = Math.max(4, K.cruise); passing.push({ o: engine({ x: -v * 3, y: K.far > 150 ? K.near * 2 : 2, z: 4 - K.near }, k), v }); });
const steps = section("A walker's steps");
for (const d of [12, 60, 150, 300]) btn(steps, d + ' m off', () => footfall(V3(0, 0, camera.position.z - d)));
btn(steps, 'its leg comes up', () => legLift(V3(0, 0, camera.position.z - 12)));

// ── how a sound reaches you (audio/space.js): the room you are both in, how far off it is, and what stands between you. Pick a place first ──
const ROOM = { 'open ground': [99, 99, 99], 'a corridor': [3, 60, 5], 'a hall': [16, 20, 10] };   // half its width, half its length, its ceiling, m
let room = ROOM['open ground'], wall = false;
const cut = (a, b, at) => (a - at) * (b - at) < 0 ? (at - a) / (b - a) : 1;   // how far along a → b it gets to `at`
bindWalls((ax, ay, az, bx, by, bz) => Math.min(cut(ax, bx, room[0]), cut(ax, bx, -room[0]), cut(az, bz, room[1]), cut(az, bz, -room[1]), cut(ay, by, room[2]), wall ? cut(az, bz, -3.5) : 1));
const rm = section('The room you are in'); for (const k in ROOM) btn(rm, k, () => { room = ROOM[k]; }, true).classList.toggle('on', room === ROOM[k]);
toggle(rm, 'a wall between you and it', on => { wall = on; });
const off = section('How far off it is');
for (const d of [6, 15, 30, 60, 110]){ const p = V3(0, 1.4, -d); btn(off, 'shot, ' + d + ' m', () => S.foeShot(p, 'trooper', true)); btn(off, 'blast, ' + d + ' m', () => S.boom(p, 1)); }

// ── volume ──
const vol = section('Volume');
for (const [n, set, v] of [['master', setMasterVol, shared.masterVol], ['music', setMusicVol, AE.vol.music], ['effects', setSfxVol, AE.vol.sfx]]){
  const l = document.createElement('label'); l.textContent = n;
  const i = document.createElement('input'); i.type = 'range'; i.min = 0; i.max = 1; i.step = 0.05; i.value = v;
  i.oninput = () => { audioInit(); set(+i.value); }; l.appendChild(i); vol.appendChild(l);
}

// drive the director like the main loop does
let last = performance.now();
const stateEl = document.getElementById('state');
(function tick(now){
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  // the hum follows the blade's tip speed (fx/trail.js BLADE_AUDIO); the lab fakes a blade moving
  let sp = 0;
  if (swingT > 0){ swingT -= dt; player.atkT = swingT; sp = 18 * Math.sin(Math.PI * (1 - swingT / 0.35)); } else player.atkT = 0;
  if (waveT > 0){ waveT += dt; sp = Math.max(sp, 3 + 5 * Math.abs(Math.sin(waveT * 2.2))); }
  BLADE_AUDIO.hero = BLADE_AUDIO.hero2 = BLADE_AUDIO.dark = sp;
  if (lockOn){
    BLADE_AUDIO.lock = { pos: V3(0, 1.4, -1), surge: lockOn === 2, tell: false, bal: Math.sin(G.gt * 0.7) * 0.6, at: G.gt };
    if ((arcT -= dt) <= 0){ arcT = (0.06 + Math.random() * 0.14) * (lockOn === 2 ? 0.5 : 1); S.lockArc(undefined, lockOn === 2 && Math.random() < 0.3); }
  }
  G.gt += dt;
  passing = passing.filter(p => !(p.o.gone = (p.o.x += p.v * dt) > p.v * 3));
  working = working.filter(w => (w.t += dt) < 4); for (const w of working) going(w.n, here() || V3(0, 1.2, -5), Math.min(1, w.t / 3.4));
  stepWind(dt); updateAudio(dt);
  if (shared.finale || live) MUSIC.updateState();   // a stand-in boss is up (the epic layer's buttons): the score follows it as in a fight
  if (AE.ready){ const m = MUSIC.debug(); stateEl.textContent = `score ${m.palette} · ${m.state} · intensity ${m.intensity} · epic ${m.epic.lv} (phase ${m.epic.phase})\nvoices ${AE.live} · the room ${JSON.stringify(spaceInfo())}`; }
})(last);
