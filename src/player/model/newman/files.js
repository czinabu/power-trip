// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NEW MAN'S FILES (bin/), and which of them are here. He himself with his tunic is one, each thing that goes over that or in its place another, so a game
// starts with what its player wears and no more: player/mesh.js waits for that before it builds him for the first time. The rest comes in as the customizer
// opens or another player joins, or when it is asked for. Each is opened on a thread of its own. On the web they lie beside the page, in any other build
// they are part of it, for a page opened from disk may not fetch what lies next to it (vite.config.js).
//
// Until all that a look needs is here he can't be built in it. Where one is already standing he stays as he is (`onItsWay`), and where none is the old hero
// takes his place; the document hears 'new-man' when more of him is here, and they are built anew. ?body=before in the address leaves him out altogether, and so does ?body=old (body.js).
//
// THE WOMAN (../newwoman) is the customizer's other body (data/customize.js, the `body` row). Her files are of the same kind, her tunic one by itself, and nobody
// fetches them until a look asks for her (`look.jedi.body`): the player's own, or that of somebody they play with. If she can't be had he wears it.

import { resolveLook } from '../appearance.js';
import { openFile } from './file.js';
import { openKits } from './kits.js';
import { addClothes, closet, overOf, overPlates, unmade } from './clothes.js';
import { herPictures } from '../newwoman/look.js';
import Thread from './worker.js?worker&inline';
import cloth from './bin/cloth.bin?url';
import jedi from './bin/jedi.bin?url';
import robe from './bin/robe.bin?url';
import plain from './bin/plain.bin?url';
import armour from './bin/armour.bin?url';
import prizes from './bin/prizes.bin?url';
import suit from './bin/suit.bin?url';
import herself from '../newwoman/bin/her.bin?url';
import herTunic from '../newwoman/bin/tunic.bin?url';
import herRobe from '../newwoman/bin/robe.bin?url';
import herPlain from '../newwoman/bin/plain.bin?url';
import herArmour from '../newwoman/bin/armour.bin?url';
import herPrizes from '../newwoman/bin/prizes.bin?url';

const LATE = 10, AGAIN = 20;      // seconds: the game starts without him after so long; a file that could not be had is asked for again after so long
const REST = ['robe', 'armour', 'plain', 'prizes'], link = typeof location === 'undefined' ? 'before' : new URLSearchParams(location.search).get('body');

/* whoever is drawn from files like these. at: where each lies; files: by name, as they are opened; closet: all there is to put on (clothes.js); ready: what else one of them takes as it is opened */
const body = (on, at, skirt, ready = null) => ({ on, at, files: {}, closet: closet(skirt), ready, coming: {}, failed: {}, asked: new Map(), rest: null });
export const HIS = body(!['before', 'old'].includes(link), { jedi, robe, armour, plain, prizes, suit }, [1.225, 1.195]);
export const HERS = body(HIS.on, { jedi: herself, tunic: herTunic, robe: herRobe, armour: herArmour, plain: herPlain, prizes: herPrizes }, [1.237, 1.207], (name, f) => name === 'jedi' && herPictures(f));
/* whose body a look is drawn with */
export const whose = look => HERS.on && look && look.jedi && look.jedi.body === 'her' ? HERS : HIS;
const needs = (of, parts) => ['jedi', REST.includes(parts.torso) ? parts.torso : of.at.tunic && 'tunic', overOf(parts) && 'robe', (parts.guard === 'battle' || parts.neck === 'scarf') && 'prizes'].filter(Boolean), partsOf = look => resolveLook(look).jedi.parts;

/* what the Mandalorian and the trooper are put on him with (gunner.js): his body, and where the old hero's armour goes on it. The same for every outfit, so it comes along with whatever comes first. If it can't be had the old heroes wear theirs */
const GUNNERS = ['jedi', 'suit'], gunnersHere = () => GUNNERS.every(n => HIS.files[n] || HIS.failed[n]);

let program = null;
async function get(at){ const got = await fetch(at); if (!got.ok) throw new Error(`${at}: ${got.status}`); return got.arrayBuffer(); }
/* A list of numbers out of a message is, to the browser, a list of anything. Once one has gone through the same code as a matrix, it keeps every matrix in the game that way too, and each sum with one takes several times as long. Written down anew, number by number, it is a list of numbers */
const numbers = (v, seen = new Map()) => {
  if (!v || typeof v !== 'object' || ArrayBuffer.isView(v) || v instanceof ArrayBuffer) return v; if (seen.has(v)) return seen.get(v);
  if (Array.isArray(v) && v.length && v.every(n => typeof n === 'number')){ const list = [0.5]; list.length = 0; for (const n of v) list.push(n); seen.set(v, list); return list; }
  seen.set(v, v); for (const k of Object.keys(v)) v[k] = numbers(v[k], seen); return v;
};
/* on a thread of its own; here if there can be none */
const opened = (b, name, cloth) => new Promise((ok, no) => {
  let t = null; const here = () => { if (t) t.terminate(); openKits(b, name, cloth).then(ok, no); };
  try { t = new Thread(); } catch (e){ return here(); }
  t.onmessage = ({ data: d }) => { if (d.failed) return here(); t.terminate(); ok(numbers(d.opened)); }; t.onerror = here; t.postMessage({ open: b, name, cloth });
});
function bring(of, name){
  const { files, coming, failed } = of; if (files[name]) return Promise.resolve();
  return coming[name] ??= (async () => {
    try { program ??= get(cloth).then(b => openFile(b, 'cloth.bin')); const [b, c] = await Promise.all([get(of.at[name]), program]), f = await opened(b, name, c); if (of.ready) await of.ready(name, f); addClothes(of.closet, name, f, c); files[name] = f; }
    catch (e){ program = HIS.files.jedi || HERS.files.jedi ? program : null; failed[name] = true; setTimeout(() => delete failed[name], AGAIN * 1000); throw e; }
    finally { delete coming[name]; }
  })();
}
function bringFor(of, parts){
  const { asked } = of, names = needs(of, parts), key = [...names, parts.plate, overOf(parts)].join(); if (asked.has(key)) return asked.get(key);
  const all = Promise.all([...names.map(n => bring(of, n)), ...GUNNERS.map(n => bring(HIS, n).catch(e => console.warn('the old Mandalorian and trooper are worn: ' + e.message)))]).then(() => overPlates(of.closet, parts)).catch(e => {
    if (of === HERS && !of.files.jedi){ of.on = false; console.warn('the woman did not load; the new man wears this: ' + e.message); return bringFor(HIS, parts); }
    console.warn('the new man did not load; the old hero wears this: ' + e.message);
  }).then(() => { asked.delete(key); document.dispatchEvent(new Event('new-man')); }); asked.set(key, all); return all;
}

/* all that this look puts on him is here */
export const isHere = look => { const of = whose(look); return of.on && needs(of, partsOf(look)).every(n => of.files[n]) && gunnersHere(); };
/* it is not, but it is on its way, and 'new-man' says when. (false as well when it could not be had: then the old hero wears it) */
export function onItsWay(look){
  const of = whose(look); if (!of.on) return false; const parts = partsOf(look), names = needs(of, parts);
  if (names.some(n => of.failed[n]) || names.every(n => of.files[n]) && !unmade(of.closet, parts) && gunnersHere()) return false;
  bringFor(of, parts); return true;
}
/* before he is built for the first time */
export const hisFirst = look => Promise.race([bringFor(whose(look), partsOf(look)), new Promise(r => setTimeout(r, LATE * 1000))]);
/* ...and before he is shown in something he has not worn yet: as soon as all of it is here */
export const onceHere = look => onItsWay(look) ? hisFirst(look) : Promise.resolve();
/* all he could put on, one after another. look: of whoever wears this, or nobody in particular */
export function bringRest(look){ const of = whose(look); if (of.on) of.rest ??= (async () => { for (const n of REST) await bring(of, n).catch(() => {}); })(); }
