// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// AUDIO ENGINE: the mixer (buses, reverb room, muffle, ducking, limiter), shared noise buffers, 3D placement of a
// sound in the world, and play(): the one-call voice builder every synthesized sound goes through.
//
//   sources ─┬─ sfx bus ── dip ─┐
//            ├─ amb bus ────────┼─ muffle (lowpass) ─ masterGain (VOLUME slider) ─ limiter ─ speakers
//            │  clash bus (glue compressor) ─┘   every saber-on-saber clash's layers, squeezed into one sound
//            ├─ music bus ─ dip ┘        ▲
//            ├─ reverb send ─ room ──────┘
//            ├─ cue bus ─────────────────────── masterGain   (attack warnings: never muffled, never dipped, and the rest
//            │                                                steps back under them: focus)
//            │  (before a big blow everything but your blade and the warnings falls away for a breath: hush)
//            └─ ui bus ──────────────────────── masterGain   (menus never get muffled by the pause filter)

import { shared, player } from '../state.js';
import { camera } from '../engine/renderer.js';
import { clamp } from '../utils.js';
import { TEXTURES, writeTexture } from './textures.js';

const loadVol = (k, d) => { try { const v = parseFloat(localStorage.getItem(k)); return isNaN(v) ? d : clamp(v, 0, 1); } catch(e){ return d; } };

export const AE = {
  ready: false,
  bus: {},            // sfx | amb | music | ui | cue
  vol: { sfx: loadVol('sw_sfxvol', 1), music: loadVol('sw_musvol', 0.8) },
  muffle: null, room: null, roomIn: null, duck: null, limiter: null,
  noise: {},          // white | pink | brown AudioBuffers (2 s, looped or sliced), and the textures written so far (noiseBuf)
  echo: 0, wet: 0,    // how much of every sound in the world the room gets, and how loud it answers (audio/space.js)
  live: 0,            // voices currently sounding (capped so a huge fight can't overload the mix)
};
const VOICE_CAP = 64;
const _last = new Map();

const ac = () => shared.AC;
const now = () => shared.AC.currentTime;

/* ---------- setup ---------- */

function makeNoise(kind){
  const sr = ac().sampleRate, n = sr * 2, buf = ac().createBuffer(1, n, sr), d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let i = 0; i < n; i++){
    const w = Math.random() * 2 - 1;
    if (kind === 'white') d[i] = w;
    else if (kind === 'pink'){   // Paul Kellet's filter
      b0 = 0.99886*b0 + w*0.0555179; b1 = 0.99332*b1 + w*0.0750759; b2 = 0.96900*b2 + w*0.1538520;
      b3 = 0.86650*b3 + w*0.3104856; b4 = 0.55000*b4 + w*0.5329522; b5 = -0.7616*b5 - w*0.0168980;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w*0.5362) * 0.11; b6 = w * 0.115926;
    } else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }   // brown
  }
  return buf;
}

/* a noise buffer by name: white, pink, brown, or a texture (audio/textures.js), written the first time it's wanted */
export function noiseBuf(name){
  if (AE.noise[name]) return AE.noise[name];
  const T = TEXTURES[name];
  if (!T) return AE.noise.white;
  const ch = writeTexture(name), b = ac().createBuffer(ch.length, ch[0].length, T.sr);
  ch.forEach((d, i) => b.copyToChannel(d, i));
  return (AE.noise[name] = b);
}
/* write the textures a place will want in idle time, one at a time, before anything asks to play them */
const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 3000 }) : setTimeout(f, 200);
let toWarm = [];
export const noiseReady = name => !!AE.noise[name] || !TEXTURES[name];
export function warmNoise(names){
  const was = toWarm.length;
  toWarm = [...new Set([...names, ...toWarm])].filter(n => !noiseReady(n));
  if (was || !toWarm.length) return;   // (already at it)
  const next = () => { const n = toWarm.shift(); if (n) noiseBuf(n); if (toWarm.length) idle(next); };
  idle(next);
}

/* a synthetic room: stereo exponentially-decaying noise, darkened over its tail */
export function makeIR(secs, damp, pre){
  const sr = ac().sampleRate, n = Math.floor(sr * secs), ir = ac().createBuffer(2, n, sr);
  const preN = Math.floor(sr * (pre || 0.01));
  for (let c = 0; c < 2; c++){
    const d = ir.getChannelData(c); let lp = 0;
    for (let i = 0; i < n; i++){
      if (i < preN){ d[i] = 0; continue; }
      const t = (i - preN) / (n - preN), k = 1 - t * damp * 0.95;   // the tail loses its highs as it dies
      lp = lp * (1 - k) + (Math.random() * 2 - 1) * k;
      d[i] = lp * Math.pow(1 - t, 3.2);
    }
  }
  return ir;
}

/* an impulse response (its channels, in place) at a set loudness: what goes in comes out as strong, spread over its tail. So a
   room's `wet` is how loud its echo is next to what was sent to it, whatever its length */
export function evenOut(ir){
  let sum = 0; for (let c = 0; c < ir.numberOfChannels; c++) for (const v of ir.getChannelData(c)) sum += v * v;
  const k = 1 / Math.sqrt(sum / ir.numberOfChannels || 1);
  for (let c = 0; c < ir.numberOfChannels; c++){ const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; }
  return ir;
}

/* ROOMS — the reverb each arena sits in. Stone halls ring long, the forge is tight and metallic, the open
   battlefield is a wide dark wash. Where in it you are standing turns this up and down (audio/space.js) */
/* how loud and how bright every lightsaber sound sits in the mix (the saber bus, initEngine) */
export const SABER_MIX = { level: 0.6, shelfHz: 2800, shelfDb: -7 };

export const ROOMS = {
  menu:    { secs: 2.4, damp: 0.7, wet: 0.13 },
  temple:  { secs: 2.8, damp: 0.55, wet: 0.55 },
  foundry: { secs: 1.6, damp: 0.35, wet: 0.45 },
  plains:  { secs: 3.4, damp: 0.8, wet: 0.4 },
  hall:    { secs: 1.9, damp: 0.42, wet: 0.45 },   // a warship's hangar and corridors: hard plate, brighter and shorter than stone
};
let _room = '';
// each room's impulse response is ~300k random samples: make it once (the rest in idle time after audio starts), not on every arena switch
const IRS = {};
const irFor = kind => IRS[kind] || (IRS[kind] = evenOut(makeIR(ROOMS[kind].secs, ROOMS[kind].damp, 0.012)));
export function setRoom(kind){
  if (!AE.ready || kind === _room || !ROOMS[kind]) return;
  _room = kind;
  const R = ROOMS[kind];
  AE.room.buffer = irFor(kind);
  AE.wet = R.wet;
  AE.roomOut.gain.setTargetAtTime(R.wet, now(), 0.3);   // (and by where in it you stand: audio/space.js)
}

export function initEngine(){
  if (AE.ready || !ac()) return;
  const A = ac();
  AE.limiter = A.createDynamicsCompressor();
  AE.limiter.threshold.value = -5; AE.limiter.knee.value = 4; AE.limiter.ratio.value = 14;
  AE.limiter.attack.value = 0.002; AE.limiter.release.value = 0.18;
  shared.masterGain.disconnect();
  shared.masterGain.connect(AE.limiter); AE.limiter.connect(A.destination);

  AE.muffle = A.createBiquadFilter(); AE.muffle.type = 'lowpass'; AE.muffle.frequency.value = 20000; AE.muffle.Q.value = 0.5;
  AE.muffle.connect(shared.masterGain);

  const mk = (to, v) => { const g = A.createGain(); g.gain.value = v; g.connect(to); return g; };
  AE.hush = mk(AE.muffle, 1);                       // what falls silent before a big blow (hush): the score, the air, the room's answer
  AE.step = mk(AE.hush, 1);                         // music + ambience step back under a warning (focus)
  AE.duck = mk(AE.step, 1);                         // ...and dip under big hits (duck)
  AE.sfxDip = mk(AE.muffle, 1);                     // the other effects step back under a warning too, by less
  AE.sfxVol = mk(AE.sfxDip, AE.vol.sfx);            // the SFX slider
  AE.bus.sfx = mk(AE.sfxVol, 1);                    // ...and every effect in the world falls silent with them (hush), but not your blade
  AE.bus.cue = mk(shared.masterGain, AE.vol.sfx);   // the warnings (audio/warnings.js): on the SFX slider, past the muffle (badly hurt is when you need them most)
  AE.bus.music = mk(AE.duck, AE.vol.music);
  // the ambience runs through a highpass that's normally wide open: a heavy cut being charged pulls it up, stripping
  // the air out of the room before the strike (setAmbHP)
  AE.ambHP = A.createBiquadFilter(); AE.ambHP.type = 'highpass'; AE.ambHP.frequency.value = 10; AE.ambHP.Q.value = 0.6; AE.ambHP.connect(AE.duck);
  AE.bus.amb = mk(AE.ambHP, AE.vol.sfx * 0.9);
  AE.bus.ui = mk(shared.masterGain, AE.vol.sfx * 0.9);
  // the CLASH bus: a saber clash is four layers (saber.js clash), glued into one object by a fast-attack, medium-release
  // bus compressor, then set so the glued hit sits a little over a heavy saber hit, well above the score. It feeds the sfx bus, so the SFX slider and the
  // pause muffle still apply.
  AE.clashComp = A.createDynamicsCompressor();
  AE.clashComp.threshold.value = -20; AE.clashComp.knee.value = 8; AE.clashComp.ratio.value = 3.5;
  AE.clashComp.attack.value = 0.012;    // slow enough to let a hit's front through (the punch)
  AE.clashComp.release.value = 0.25;    // (the level Caleb signed the clash off at)
  // the SABER bus: every lightsaber sound (the hum loops, swings, ignite / retract, clashes, deflects, wall scrapes, the
  // lock grind) runs through here, so the whole blade sits under the rest of the mix: a lower level and a high shelf that
  // takes the fizz and sizzle off the top (Caleb, 2026-11-14: "more subtle"). Still on the sfx bus, so the SFX slider
  // and the pause muffle apply. Tune SABER_MIX to move every blade sound at once.
  AE.saberTone = A.createBiquadFilter(); AE.saberTone.type = 'highshelf';
  AE.saberTone.frequency.value = SABER_MIX.shelfHz; AE.saberTone.gain.value = SABER_MIX.shelfDb;
  AE.saberTone.connect(AE.sfxVol);
  AE.bus.saber = mk(AE.saberTone, SABER_MIX.level);
  AE.bus.clash = A.createGain(); AE.bus.clash.gain.value = 1;
  AE.bus.clash.connect(AE.clashComp); AE.clashComp.connect(mk(AE.bus.saber, 0.9));

  AE.room = A.createConvolver(); AE.room.normalize = false;   // (evenOut has)
  AE.roomOut = mk(AE.hush, 0.3);
  AE.room.connect(AE.roomOut);
  AE.roomIn = A.createGain(); AE.roomIn.connect(AE.room);
  // a blade's reverb send is pulled down with it, so its tail doesn't stay loud after the dry sound was quieted
  AE.send = AE.send || {};
  AE.send.saber = AE.send.clash = mk(AE.roomIn, SABER_MIX.level * 0.28);

  for (const k of ['white', 'pink', 'brown']) AE.noise[k] = makeNoise(k);
  AE.ready = true;
  setRoom('menu');
  const rest = Object.keys(ROOMS).filter(k => k !== 'menu');
  const warm = () => { const k = rest.shift(); if (k){ irFor(k); idle(warm); } };
  idle(warm);

  // a hidden tab shouldn't keep a fight's worth of loops droning in the background
  document.addEventListener('visibilitychange', () => {
    if (!shared.AC) return;
    if (document.hidden) shared.AC.suspend(); else shared.AC.resume();
  });
}

export function setBusVol(kind, v){
  v = clamp(v, 0, 1);
  AE.vol[kind] = v;
  try { localStorage.setItem(kind === 'music' ? 'sw_musvol' : 'sw_sfxvol', v); } catch(e){}
  if (!AE.ready) return;
  const t = now();
  if (kind === 'music') AE.bus.music.gain.setTargetAtTime(v, t, 0.05);
  else { AE.sfxVol.gain.setTargetAtTime(v, t, 0.05); AE.bus.cue.gain.setTargetAtTime(v, t, 0.05); AE.bus.amb.gain.setTargetAtTime(v * 0.9, t, 0.05); AE.bus.ui.gain.setTargetAtTime(v * 0.9, t, 0.05); }
}

/* the music + ambience bed dips out of the way of a big moment (explosion, parry, boss slam) */
export function duck(depth, hold){
  if (!AE.ready) return;
  const g = AE.duck.gain, t = now(), v = Math.max(0.0001, g.value);
  g.cancelScheduledValues(t); g.setValueAtTime(v, t);
  g.linearRampToValueAtTime(Math.min(v, 1 - depth), t + 0.03);   // (a small one on the heels of a big one doesn't lift it)
  g.setTargetAtTime(1, t + 0.03 + (hold || 0.15), 0.35);
}

/* A WARNING STEPS FORWARD: the score and the room's air drop to (1 - depth) for a split second, and the other effects by
   a little over half as much, so the cue has the floor. A crowd swinging in turn would pump the whole mix, so a dip on the
   heels of the last one is shallower. */
let _focusAt = -9;
export function focus(depth, hold){
  if (!AE.ready) return;
  const t = now(), d = depth * clamp((t - _focusAt) / 1.4, 0.35, 1);
  _focusAt = t;
  for (const [node, k] of [[AE.step, 1], [AE.sfxDip, 0.55]]){
    const g = node.gain, v = Math.max(0.0001, g.value);
    g.cancelScheduledValues(t); g.setValueAtTime(v, t);
    g.linearRampToValueAtTime(Math.min(v, 1 - d * k), t + 0.04);
    g.setTargetAtTime(1, t + 0.04 + (hold || 0.2), 0.2);
  }
}

/* THE BREATH BEFORE A BIG BLOW: the score, the air and everybody else's noise fall away to next to nothing, and it lands in
   the hole. Your own blade and the warnings are left: they're what you hear in it. It lasts until the blow lands (hush(0):
   a big blast and a boss's roar do it themselves, audio/sfx.js), or for `secs` if it never does. to: how far down (0.07 is
   -23 dB; an everyday finisher takes a lighter one, and not one on the heels of another). A second deep one soon after the
   first is a light one, or it stops meaning anything, unless it's `sure`: a boss turning. after: s to wait first */
const HUSH = { down: 0.07, up: 0.005, light: 0.15, rest: 5, deepRest: 12 };
let _hushTo = 0, _hushAt = -99;
export function hush(secs, to = 0.07, sure = false, after = 0){
  if (!AE.ready) return;
  const t = now(), on = secs > 0;
  if (on && !sure && t - _hushAt < HUSH.deepRest) to = Math.max(to, 0.3);
  if (on ? to > HUSH.light && t - _hushAt < HUSH.rest : t > _hushTo) return;
  const go = t + after, end = on ? go + Math.max(secs, HUSH.down) : t;
  _hushTo = on ? end : 0; if (on) _hushAt = t;
  for (const { gain: g } of [AE.hush, AE.bus.sfx]){
    const v = Math.max(0.0001, g.value);
    g.cancelScheduledValues(t); g.setValueAtTime(v, t);
    if (on){ g.setValueAtTime(v, go); g.linearRampToValueAtTime(to, go + HUSH.down); g.setValueAtTime(to, end); }
    g.linearRampToValueAtTime(1, end + HUSH.up);
  }
}

/* the ambience's highpass (10 Hz = open): a heavy cut's charge-up sweeps it up (director.js) */
export function setAmbHP(hz, tc){ if (AE.ready) AE.ambHP.frequency.setTargetAtTime(hz, now(), tc || 0.05); }

/* everything in the world muffles (pause menu, low health, a big hit to the player) */
export function setMuffle(hz, tc){ if (AE.ready) AE.muffle.frequency.setTargetAtTime(hz, now(), tc || 0.08); }

/* throttle: true if `key` played less than `gap` seconds ago — stops a 20-trooper volley stacking into a wall */
export function tooSoon(key, gap){
  if (!AE.ready) return true;
  const t = now(), l = _last.get(key);
  if (l !== undefined && t - l < gap) return true;
  _last.set(key, t); return false;
}

/* ---------- 3D placement ----------
   Distance is measured from the PLAYER (it's a third-person game: you hear what your hero hears), left/right from
   the CAMERA (so a trooper on the left of the screen is in the left ear). `reach`: how far it carries (metres past the
   first five to half its level; a warning carries further than a footstep).
   Coming to you takes something off it: the air dulls it and lets the echo catch up with it (wet: what its reverb send is
   multiplied by), a wall in the way keeps all but the deep of it (shut 0..1: audio/space.js), and past thirty metres it's
   late. sure: a warning, which goes round walls */
export function place(pos, reach = 11, sure = false){
  if (!pos) return null;
  const pp = player.group.position;
  const dx = pos.x - pp.x, dz = pos.z - pp.z, dy = (pos.y || 0) - pp.y;
  const d = Math.sqrt(dx*dx + dz*dz + dy*dy*0.3);
  const e = camera.matrixWorld.elements;   // column 0 = camera right
  const cx = pos.x - camera.position.x, cz = pos.z - camera.position.z, cl = Math.hypot(cx, cz) || 1;
  const pan = clamp((cx * e[0] + cz * e[2]) / cl, -1, 1) * clamp(d / 3, 0, 1) * 0.8;
  const shut = sure || !AE.through ? 0 : AE.through(pos), air = 20000 / (1 + Math.pow(d / 26, 1.5));
  return { pan, d, shut, gain: (1 - 0.4 * shut) / (1 + Math.max(0, d - 5) / reach), lp: shut ? Math.pow(air, 1 - shut) * Math.pow(Math.min(air, 650), shut) : air,
    wet: 1 + Math.min(1.2, d / 30) + 0.8 * shut, late: sure ? 0 : clamp((d - 30) / 343, 0, 0.6), back: cx * e[8] + cz * e[10] > 0 };   // (back: behind the camera)
}

/* ---------- the voice builder ----------
   play({ ...spec }) builds one short-lived voice and schedules it. Fields (all optional):
     src   'osc' (default) | 'noise'          type   oscillator wave            color  'white' | 'pink' | 'brown', or a texture
     buf   an AudioBuffer played once as it is, at level g (audio/hits.js): its own shape, so a, d and hold are not used
     f, f2 start / end pitch (Hz)             fc     pitch curve: 'exp' | 'lin'  det    detune (cents)
     g     peak gain    a attack (s)    d decay (s, from the attack end)    hold  time held at peak before decay
     filt  { type, f, f2, q }   a filter with an optional sweep over the voice
     fm    { r, i, i2 }         an FM modulator at f*r, index i → i2 (metallic/bell tones)
     vib   { r, d }             vibrato rate (Hz) and depth (cents)
     drive  waveshaper amount (0..1) — grit for explosions, buzz for the darksaber
     verb   reverb send (0..1)  pos  world position (pan + distance)  pan  fixed pan  at  start delay (s)
     reach  a placed voice's carry (place)      far    m past which it isn't heard at all (70)
     bus    'sfx' (default) | 'cue' | 'ui' | 'amb' | 'music' | 'clash' | 'saber'   jit  random pitch spread (fraction, default 0.03)
     trem   { r, d, type }      tremolo: the level wobbled at r Hz by depth d (0..1), for a chaotic, vibrating texture
     panK   scales a placed voice's pan (0 = dead centre: keep the low end in the middle)
     pdrift the pan slides this far (±) over the voice's life (a moving source: doppler-ish spatial weight)
     pri    priority: a voice with pri 0 is dropped first when the voice cap is hit                       */
const _curves = {};
function driveCurve(k){
  const key = Math.round(k * 20);
  if (_curves[key]) return _curves[key];
  const n = 1024, c = new Float32Array(n), a = 1 + key * 1.6;
  for (let i = 0; i < n; i++){ const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(a * x) / Math.tanh(a); }
  return (_curves[key] = c);
}
const pos0 = v => Math.max(0.0001, v);
// a filter's cutoff, a pan, a vibrato: worked out once a block (3 ms) and not once a sample. Nobody can hear the difference,
// and a filter being swept costs a tenth of what it did
const coarse = p => { try { p.automationRate = 'k-rate'; } catch(e){} return p; };

// Wooden contact has a dedicated shared wet route, because the general room returns via ambience/music hush.
// Its tail must instead obey the same saber/effects volume and pause filter as the dry hit. Reuse the arena's
// existing IR buffer and a pair of dark, non-feedback early reflections. Lazily allocated, never per contact.
let woodRoom = null;
function sendWoodRoom(out, spec, distance){
  const A = ac();
  if (!woodRoom || woodRoom.context !== A){
    const mix = A.createGain(); mix.gain.value = 0.9; mix.connect(AE.bus.saber);
    const room = A.createConvolver(); room.normalize = false;
    const damp = A.createBiquadFilter(); damp.type = 'lowpass'; damp.frequency.value = 3600; room.connect(damp); damp.connect(mix);
    const tap = (secs, freq) => {
      const delay = A.createDelay(0.11); delay.delayTime.value = secs;
      const filter = A.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = freq;
      delay.connect(filter); filter.connect(mix); return delay;
    };
    woodRoom = { context: A, room, near: tap(0.019, 3200), far: tap(0.052, 1900) };
  }
  if (woodRoom.room.buffer !== AE.room.buffer) woodRoom.room.buffer = AE.room.buffer;
  for (const key of ['room', 'near', 'far']){
    const gain = A.createGain(); gain.gain.value = spec[key] * Math.min(1.3, distance);
    out.connect(gain); gain.connect(woodRoom[key]);
  }
}
export function play(s){
  if (!AE.ready || ac().state !== 'running') return;
  const pri = s.pri ?? 1;
  if (AE.live >= VOICE_CAP && pri < 2) return;
  if (AE.live >= VOICE_CAP * 0.75 && pri < 1) return;
  const P = s.pos ? place(s.pos, s.reach, s.bus === 'cue') : null, far = s.far || 70;
  if (P && P.d > far) return;
  const A = ac(), t = now() + (s.at || 0) + (P ? P.late : 0) + 0.004;
  const jit = 1 + (Math.random() * 2 - 1) * (s.jit ?? 0.03);
  const a = s.a ?? 0.004, hold = s.hold || 0, d = s.d ?? 0.15, dur = s.buf ? s.buf.duration / ((s.rate || 1) * jit) : a + hold + d;
  const peak = (s.g ?? 0.1) * (P ? P.gain * Math.min(1, (far - P.d) / 10) : 1);
  if (peak < 0.002) return;

  let src;
  if (s.buf || s.src === 'noise'){
    src = A.createBufferSource(); src.buffer = s.buf || noiseBuf(s.color || 'white'); src.loop = !s.buf;
    src.playbackRate.value = (s.rate || 1) * jit;
  } else {
    src = A.createOscillator(); src.type = s.type || 'sine';
    const f = s.f * jit; src.frequency.setValueAtTime(f, t);
    if (s.f2){
      if (s.fc === 'lin') src.frequency.linearRampToValueAtTime(s.f2 * jit, t + (s.ft || dur));
      else src.frequency.exponentialRampToValueAtTime(pos0(s.f2 * jit), t + (s.ft || dur));
    }
    if (s.det) src.detune.value = s.det;
    if (s.fm){
      const m = A.createOscillator(), mg = A.createGain();
      m.frequency.value = f * s.fm.r; m.type = s.fm.type || 'sine';
      mg.gain.setValueAtTime(f * s.fm.i, t);
      mg.gain.exponentialRampToValueAtTime(pos0(f * (s.fm.i2 ?? 0.01)), t + dur);
      m.connect(mg); mg.connect(src.frequency); m.start(t); m.stop(t + dur + 0.05);
    }
    if (s.vib){
      const v = A.createOscillator(), vg = A.createGain();
      v.frequency.value = s.vib.r; vg.gain.value = s.vib.d;
      v.connect(vg); vg.connect(coarse(src.detune)); v.start(t); v.stop(t + dur + 0.05);
    }
  }
  let node = src;
  if (s.drive){ const w = A.createWaveShaper(); w.curve = driveCurve(s.drive); w.oversample = '2x'; node.connect(w); node = w; }
  if (s.filt){
    const F = A.createBiquadFilter(); F.type = s.filt.type || 'lowpass';
    coarse(F.frequency).setValueAtTime(s.filt.f, t);
    if (s.filt.f2) F.frequency.exponentialRampToValueAtTime(pos0(s.filt.f2), t + (s.filt.t || dur));
    if (s.filt.q) F.Q.value = s.filt.q;
    node.connect(F); node = F;
  }
  if (P && P.lp < 19000){ const F = A.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = P.lp; node.connect(F); node = F; }
  const g = A.createGain();
  if (s.buf) g.gain.value = peak;
  else {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(pos0(peak), t + a);
    if (hold) g.gain.setValueAtTime(pos0(peak), t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  node.connect(g);
  let out = g;
  const voices = [];   // extra oscillators (tremolo) to stop with the voice
  if (s.trem){
    const tg = A.createGain(), lfo = A.createOscillator(), lg = A.createGain(), dep = clamp(s.trem.d, 0, 1);
    tg.gain.value = 1 - dep * 0.5; lfo.type = s.trem.type || 'sine'; lfo.frequency.value = s.trem.r; lg.gain.value = dep * 0.5;
    lfo.connect(lg); lg.connect(tg.gain); lfo.start(t); voices.push(lfo);
    out.connect(tg); out = tg;
  }
  const pan = (P ? P.pan : s.pan || 0) * (s.panK ?? 1);
  if (pan || s.pdrift){
    const p = A.createStereoPanner(), p0 = clamp(pan, -1, 1); coarse(p.pan).setValueAtTime(p0, t);
    if (s.pdrift) p.pan.linearRampToValueAtTime(clamp(p0 + s.pdrift, -1, 1), t + dur);
    out.connect(p); out = p;
  }
  out.connect(AE.bus[s.bus || 'sfx']);
  /* its echo. A crack is over before a room has heard it, so a short sound sends more of itself: a shot rings as a blast does.
     Everything in the world has a little (AE.echo: audio/space.js), whatever its recipe asks for */
  const own = AE.send[s.bus], bus = s.bus || 'sfx', verb = Math.max(s.verb || 0, bus === 'sfx' ? AE.echo : 0);
  if (s.woodEcho) sendWoodRoom(out, s.woodEcho, P ? P.wet : 1);
  if (verb){ const r = A.createGain(); r.gain.value = own ? s.verb : verb * (P ? P.wet : 1) * (s.buf ? 1.8 : clamp(Math.sqrt(0.5 / dur), 1, 5)); out.connect(r); r.connect(own || AE.roomIn); }   // (a bus may bring its own room: audio/force.js)
  if (s.src === 'noise' && !s.buf) src.start(t, Math.random() * src.buffer.duration * 0.75); else src.start(t);
  src.stop(t + dur + 0.03);
  for (const v of voices) v.stop(t + dur + 0.05);
  AE.live++; src.onended = () => { AE.live--; try { out.disconnect(); } catch(e){} };
}

/* ---------- continuous loops (saber hum, jetpack, flamethrower, ambience beds) ----------
   loop() builds a held voice and returns a handle whose level/pitch/filter are steered every frame: set(level, Hz, pitch,
   how fast) and at(pan, how fast). One that has gone quiet is unplugged, and costs nothing until it's turned up again
   (nothing asks its oscillators for sound): so hold as many as you like, and turn them down to 0. */
const QUIET = 0.0003;
export function loop(spec){
  if (!AE.ready) return null;
  const A = ac(), t = now();
  const parts = [];
  const filt = A.createBiquadFilter(); filt.type = spec.filt?.type || 'lowpass'; coarse(filt.frequency).value = spec.filt?.f || 1000; filt.Q.value = spec.filt?.q || 0.7;
  const g = A.createGain(); g.gain.value = 0.0001;
  const pan = A.createStereoPanner(); coarse(pan.pan);
  let head = filt;
  if (spec.drive){ const w = A.createWaveShaper(); w.curve = driveCurve(spec.drive); filt.connect(w); head = w; }
  // trem: a held amplitude chop ({ r: rate, d: depth 0..1, type }), so a loop can BUZZ (a sustained arc) instead of hiss
  if (spec.trem){
    const tg = A.createGain(), o = A.createOscillator(), og = A.createGain();
    tg.gain.value = 1 - spec.trem.d / 2; og.gain.value = spec.trem.d / 2;
    o.type = spec.trem.type || 'square'; o.frequency.value = spec.trem.r;
    o.connect(og); og.connect(tg.gain); o.start(t); parts.push(o);
    head.connect(tg); head = tg;
  }
  head.connect(g); g.connect(pan);
  const send = spec.verb ? A.createGain() : null; if (send){ send.gain.value = spec.verb; send.connect((AE.send && AE.send[spec.bus]) || AE.roomIn); }
  let on = false, fresh = false, turned = false, restAt = 0;   // on: plugged in · fresh, turned: its pitch and its pan are set outright the first time, not slid to
  const plug = v => { on = v; if (!v){ pan.disconnect(); return; } pan.connect(AE.bus[spec.bus || 'sfx']); if (send) pan.connect(send); fresh = turned = true; };
  const oscs = [], bent = [];
  for (const L of spec.layers){
    let s;
    if (L.noise){ s = A.createBufferSource(); s.buffer = noiseBuf(L.noise); s.loop = true; s.playbackRate.value = L.rate || 1; if (L.bend) bent.push({ s, mul: L.rate || 1 }); }   // (bend: `pitch` speeds it up and slows it, 1 as written)
    else { s = A.createOscillator(); s.type = L.type || 'sawtooth'; s.frequency.value = L.f; if (L.det) s.detune.value = L.det; oscs.push({ o: s, mul: L.f / spec.base }); }
    const lg = A.createGain(); lg.gain.value = L.g ?? 1;
    s.connect(lg); lg.connect(filt); if (L.noise) s.start(t, Math.random() * s.buffer.duration); else s.start(t); parts.push(s);
  }
  // slow wobble on the filter — keeps a held tone alive instead of a static buzz
  if (spec.lfo){ const o = A.createOscillator(), og = A.createGain(); o.frequency.value = spec.lfo.r; og.gain.value = spec.lfo.d; o.connect(og); og.connect(filt.frequency); o.start(t); parts.push(o); }
  return {
    g, filt, pan, base: spec.base,
    _l: -1, _h: -1, _p: -1,
    set(level, hz, pitch, tc){
      const tt = now(), quiet = level < QUIET;
      if (!on){ if (quiet) return; plug(true); this._l = this._h = this._p = -1; }
      else if (quiet && this._l < QUIET && this._l >= 0){ if (tt > restAt) plug(false); return; }
      // only touch the automation when something actually moved (this runs every frame)
      const near = (a, b) => Math.abs(a - b) <= Math.max(0.0005, Math.abs(b) * 0.01);
      if (!(quiet && this._l >= QUIET) && near(level, this._l) && (!hz || near(hz, this._h)) && (!pitch || near(pitch, this._p))) return;
      this._l = level; if (hz) this._h = hz; if (pitch) this._p = pitch;
      const k = tc || 0.06, go = (p, v) => fresh ? p.setValueAtTime(v, tt) : p.setTargetAtTime(v, tt, k);
      if (quiet) restAt = tt + k * 8 + 0.2;
      g.gain.setTargetAtTime(Math.max(0.0001, level), tt, k);
      if (hz) go(filt.frequency, hz);
      if (pitch) for (const O of oscs) go(O.o.frequency, pitch * O.mul);
      if (pitch) for (const B of bent) go(B.s.playbackRate, pitch * B.mul);
      fresh = false;
    },
    at(p, k = 0.05){ if (!on) return; const tt = now(), v = clamp(p, -1, 1); if (turned) pan.pan.setValueAtTime(v, tt); else pan.pan.setTargetAtTime(v, tt, k); turned = false; },
    stop(){ const tt = now(), left = on ? 1 : 0; if (!on) plug(true); g.gain.setTargetAtTime(0.0001, tt, 0.15); for (const p of parts) p.stop(tt + left); },   // (plugged in to be stopped: one nobody listens to never ends, and is never let go)
  };
}
