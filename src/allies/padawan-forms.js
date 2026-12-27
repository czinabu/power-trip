// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHICH FORM THE PADAWAN FIGHTS IN (data/padawan-forms.js has the words and numbers). Tavi has three forms and picks between
// them: wide ones for a crowd, a duellist's against one blade (sooner still one that counters it), a guard under fire or
// when badly hurt, a strong one for something big, and a little plain liking. Your own form has no say in it.
// allies/apprentice.js asks each frame and dresses them for the answer.

import { G, enemies } from '../state.js';
import { rand } from '../utils.js';
import { bark } from '../fx/barks.js';
import { FORMS } from '../data/forms.js';
import { stanceUnlocked } from '../data/stances.js';
import { formEdge } from '../data/foe-forms.js';
import { PADAWAN_FORMS as D, PADAWAN_FORM_LINES as LINES } from '../data/padawan-forms.js';

const P = { form: null, why: '', thinkT: 0, at: -99, mood: {}, moodAt: 0, sayAt: 0 };

// the three they know
export function padawanForms(){
  const out = (G.loadout || []).filter(id => id && FORMS[id] && stanceUnlocked(id));
  for (const id of D.basics) if (out.length < 3 && !out.includes(id)) out.push(id);
  return out.slice(0, 3);
}
// the one in hand
export function padawanForm(){
  const three = padawanForms();
  if (!three.includes(P.form)) P.form = three[(Math.random() * three.length) | 0];
  return P.form;
}
export function resetPadawanForm(){ P.form = null; P.why = ''; P.thinkT = 0; P.at = -99; P.moodAt = 0; P.sayAt = 0; }

/* what they're up against: each thing that's true, and how much (0 to 1) */
function lookRound(a){
  const p = a.group.position, now = {};
  let e = a.target && !a.target.dead ? a.target : null, close = 0, guns = 0, next = null, nd = D.near;
  for (const o of enemies){
    if (o.dead || o.converted || o.dummy || o.state === 'spawn') continue;
    const d = Math.hypot(o.group.position.x - p.x, o.group.position.z - p.z);
    if (d < D.near){ close++; if (d < nd){ nd = d; next = o; } }
    else if (d < D.far && o.t && o.t.ranged) guns++;
  }
  e = e || next;   // (no foe of their own: the nearest)
  if (!e && !close && !guns) return null;   // (nothing to choose for)
  if (close >= D.many) now.crowd = Math.min(1, 0.6 + (close - D.many) * 0.2);
  else if (e && e.ff) now.duel = 1;
  if (guns && close < D.many) now.shots = Math.min(1, 0.4 + guns * 0.2) * (close ? 0.5 : 1);
  if (e && e.t && e.t.heavy && !e.ff) now.big = 1;
  if (a.hp < a.maxHp * D.low) now.hurt = 0.9;
  return { now, foe: e && e.ff ? e.ff : null };
}

/* every frame while they stand: true when they have just changed form. `busy`: mid-cut or in the air, so not yet */
export function choosePadawanForm(a, dt, busy){
  const had = P.form, form = padawanForm();
  if (had !== form) return true;   // (your slots changed under them, or they've only just come)
  if ((P.thinkT -= dt) > 0 || busy) return false;
  P.thinkT = D.think;
  if (G.gt - P.at < D.hold) return false;
  const R = lookRound(a);
  if (!R) return false;
  if (G.gt >= P.moodAt){ P.moodAt = G.gt + rand(D.moodFor[0], D.moodFor[1]); P.mood = {}; }
  let best = form, top = -9, why = '';
  for (const id of padawanForms()){
    const tag = FORMS[id].tag;
    let s = (P.mood[id] ??= Math.random() * D.mood) + (id === form ? D.stick : 0) + (R.foe ? formEdge(id, R.foe) * D.edge : 0);
    let most = 0, w = '';
    for (const k in R.now){ const v = (D.fit[k][tag] || 0) * R.now[k]; s += v; if (v > most){ most = v; w = k; } }
    if (s > top){ top = s; best = id; why = w; }
  }
  if (best === form) return false;
  P.form = best; P.why = why; P.at = G.gt;
  if (why && G.gt > P.sayAt){
    P.sayAt = G.gt + rand(D.say[0], D.say[1]);
    const L = LINES[why]; bark(a.group, L[(Math.random() * L.length) | 0], { who: a.name, color: '#bfe8ff' });
  }
  return true;
}
export const padawanFormNow = () => ({ form: P.form, why: P.why, three: padawanForms() });   // (tools and tests)
