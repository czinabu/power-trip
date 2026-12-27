// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE ORCHESTRA: recorded instruments for the score. orchestra.mp3 holds every note of every instrument end to end
   (tools/orchestra/build.py makes it; the recordings' own licence is public/ORCHESTRA-LICENSE.txt, which ships with the build) and orchestra.json says where
   each one sits. note() finds the nearest recorded pitch, bends it to the one asked for and shapes its length, so the
   score keeps writing itself note by note in any key and tempo (audio/music.js).

     note ─ its instrument's channel (CHAN: level, seat in the room) ─┬─ the score's bus
                                                                       └─ the hall (music.js), by `wet`

   Until the tape has decoded (it starts on page load, before any sound is allowed) or if it never does, ORCH.ready is
   false and music.js plays its synthesized voices instead. Off with ?orchestra=0, to compare. */

import tapeUrl from './orchestra.mp3?url';
import INDEX from './orchestra.json';

const off = typeof location !== 'undefined' && new URLSearchParams(location.search).get('orchestra') === '0';

/* every recording is normalized to the same loudness, so `k` is the whole balance of the orchestra. pan is the seat
   (violins left, basses right), wet how far back it sits, lp a ceiling that takes the edge off a close recording */
export const CHAN = {
  str:   { k: 5.6, pan: 0,     wet: 0.42 },
  spic:  { k: 5.5, pan: -0.12, wet: 0.26 },
  trem:  { k: 5,   pan: -0.2,  wet: 0.5 },
  pizz:  { k: 6,   pan: 0.1,   wet: 0.35 },
  cello: { k: 6,   pan: 0.12,  wet: 0.5, lp: 5200 },
  horn:  { k: 16,   pan: -0.25, wet: 0.5 },
  tpt:   { k: 13,   pan: 0.2,   wet: 0.45 },
  tbn:   { k: 9,   pan: 0.28,  wet: 0.36 },
  aah:   { k: 6.5, pan: 0,     wet: 0.6 },
  ooh:   { k: 6.5, pan: 0,     wet: 0.65 },
  flute: { k: 4.5, pan: 0.1,   wet: 0.6 },
  reed:  { k: 5,   pan: 0.12,  wet: 0.65 },
  rec:   { k: 5.5, pan: 0,     wet: 0.75, lp: 4200 },
  harp:  { k: 6,   pan: -0.35, wet: 0.45 },
  oud:   { k: 6,   pan: -0.2,  wet: 0.45, lp: 5200 },
  timp:  { k: 3.2,   pan: 0.08,  wet: 0.36 },
  taiko: { k: 1.4,   pan: 0,     wet: 0.34 },
  gran:  { k: 2.5,   pan: 0,     wet: 0.4 },
  snare: { k: 3.5,   pan: 0.08,  wet: 0.36 },
  crash: { k: 5,   pan: -0.1,  wet: 0.5 },
  tri:   { k: 5,   pan: -0.3,  wet: 0.6 },
  shake: { k: 5,   pan: 0.25,  wet: 0.3 },
};

const mOf = f => 69 + 12 * Math.log2(f / 440);
let tape = null, shift = 0, ctx = null, loading = null;
const chan = {};

export const ORCH = {
  get ready(){ return !!(tape && ctx); },
  get pending(){ return !!loading && !tape; },   // on its way: the score waits a moment for it rather than start on synths
  tapeSecs: INDEX.secs,
  chan,
  /* fetch and decode, once. An offline context decodes at the tape's own rate (a third less memory than the speakers'),
     and needs no tap from the player first */
  load(){
    if (loading || off) return loading;
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC) return null;
    return loading = (async () => {
      try {
        const raw = await (await fetch(tapeUrl)).arrayBuffer();
        const o = new OAC(1, 1, INDEX.rate);
        const b = await new Promise((ok, no) => { const p = o.decodeAudioData(raw, ok, no); if (p && p.catch) p.catch(no); });
        const d = b.getChannelData(0), n = Math.min(d.length, Math.floor(INDEX.rate * 0.25));   // the click before the first note
        let at = 0; for (let i = 1; i < n; i++) if (Math.abs(d[i]) > Math.abs(d[at])) at = i;
        shift = at / b.sampleRate - INDEX.mark;
        tape = b;
      } catch (e){ console.warn('orchestra.mp3 did not load; the score plays its synthesized instruments', e); loading = null; }
    })();
  },
  // wire the channels to the score's bus and its hall
  init(ac, bus, hall){
    ctx = ac;
    for (const k in CHAN){
      const C = CHAN[k], g = ac.createGain(), w = ac.createGain(); let n = g;
      g.gain.value = C.k; w.gain.value = C.wet;
      if (C.lp){ const F = ac.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = C.lp; F.Q.value = 0.4; n.connect(F); n = F; }
      if (C.pan && ac.createStereoPanner){ const p = ac.createStereoPanner(); p.pan.value = C.pan; n.connect(p); n = p; }
      n.connect(bus); n.connect(w); w.connect(hall);
      chan[k] = { in: g, out: n };
    }
  },
  /* one note: instrument, start, pitch (Hz), length, level.
     o.a attack · o.rel release · o.swell the level climbs over the whole note and cuts off at its end · o.lp a lowpass
     (a softer stroke is a darker one) · o.arc [start, where it peaks 0..1, end]: the note swells and falls, as fractions of
     the level · o.det cents off (a doubled line, so two of one recording don't cancel) */
  note(k, t, f, dur, gain, o){
    const rows = INDEX.bank[k], C = chan[k]; if (!rows || !C || !(gain > 0)) return;
    const m = mOf(f); let r = rows[0];
    for (const x of rows) if (Math.abs(x[0] - m) < Math.abs(r[0] - m)) r = x;
    const s = ctx.createBufferSource(), g = ctx.createGain(), at = r[1] + shift;
    const rate = Math.pow(2, (m - r[0]) / 12 + ((o && o.det) || 0) / 1200);
    s.buffer = tape; s.playbackRate.value = rate;
    const held = r.length > 3; let end = t + dur;
    if (held){
      s.loop = true; s.loopStart = at + r[3]; s.loopEnd = at + r[4];
      const a = Math.min((o && o.a) || 0.012, dur * 0.6), rel = (o && o.rel) || 0.16;
      g.gain.setValueAtTime(0.0001, t);
      if (o && o.swell){ g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.96); g.gain.linearRampToValueAtTime(0.0001, t + dur); }
      else if (o && o.arc){ const [x, k, y] = o.arc, top = t + Math.max(a * 1.05, dur * k), low = Math.max(top + 0.01, t + dur - rel * 0.3); end = Math.max(end, low) + rel;
        g.gain.linearRampToValueAtTime(gain * x, t + a); g.gain.linearRampToValueAtTime(gain, top); g.gain.linearRampToValueAtTime(gain * y, low); g.gain.exponentialRampToValueAtTime(Math.max(0.00005, gain * 0.001), end); }
      else { g.gain.linearRampToValueAtTime(gain, t + a); g.gain.setValueAtTime(gain, t + Math.max(a, dur - rel * 0.3)); end += rel;
        g.gain.exponentialRampToValueAtTime(Math.max(0.00005, gain * 0.001), end); }
    } else { end = t + Math.min(r[2] / rate, o && o.cut ? dur : 9); g.gain.setValueAtTime(gain, t);
      if (o && o.cut){ g.gain.setValueAtTime(gain, t + dur * 0.6); g.gain.linearRampToValueAtTime(0.0001, end); } }
    let n = s;
    if (o && o.lp && o.lp < 9000){ const F = ctx.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = o.lp; F.Q.value = 0.3; n.connect(F); n = F; }
    n.connect(g); g.connect(C.in);
    s.start(t, at); s.stop(end + 0.02);
    s.onended = () => g.disconnect();
  },
};
if (typeof window !== 'undefined' && !off) ORCH.load();
