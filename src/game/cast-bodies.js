// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHO OF THE CAST WEARS THE PLAYERS' NEW BODY (data/cast.js `body`): their look with it put in, and the files it is made of (player/model/newman/files.js),
// fetched before anybody needs them: a little after the menu has come up, and waited for behind the loading screen of a run (ui/loading.js). Until they
// are here, or if they can't be had, the one they had before stands in.

import { CAST } from '../data/cast.js';
import { mergeLook } from '../player/model/appearance.js';
import { HIS, isHere, hisFirst } from '../player/model/newman/files.js';
import { runHooks } from '../ui/loading.js';

const WAIT = 6, SOON = 5;   // (seconds: a run starts without them after so long; the menu has been up for so long)
// her hair, for what the one before her wore (data/customize.js `herhair`; 'bun' is the cast's alone)
const HAIR = { topknot: 'bun' };

/* the look of a cast entry, with its body */
export function bodied(def, look = def.look){
  if (!def.body || !HIS.on) return look;
  const hair = look.jedi && look.jedi.parts && look.jedi.parts.hair;
  return mergeLook(look, { jedi: { body: def.body, ...(def.body === 'her' ? { parts: { herhair: HAIR[hair] || 'tied' } } : {}) } });
}
let looks = null, all = null;
const missing = () => (looks ??= Object.values(CAST).filter(d => d.body).map(d => bodied(d))).filter(l => !isHere(l));
/* every file the cast's bodies take */
export function castReady(){
  if (!HIS.on || !missing().length) return Promise.resolve();
  return all ??= (async () => { for (const l of missing()) if (!isHere(l)) await hisFirst(l); })().catch(() => {}).finally(() => { all = null; });
}
runHooks.first = () => Promise.race([castReady(), new Promise(r => setTimeout(r, WAIT * 1000))]);
if (typeof window !== 'undefined') setTimeout(castReady, SOON * 1000);
