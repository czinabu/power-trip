// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A hero's CREST (data/crest.js) as SVG, for the profile, the results screen, the title's file line and co-op. Flat fills and
// ink edges, like the rest of the hero screens (docs/hero-ui.md). `added` marks the pieces its last level put on, so the
// results screen can bring them in.

import { crestOf, crestPieces, metalOf } from '../data/crest.js';

const INK = '#0b0f14';
export function crestSvg(hero, level, { cls = '', added = 0 } = {}){
  const M = metalOf(level), C = crestOf(hero), fill = { m: M.m, l: M.l, d: M.d, a: C.colour, w: '#f7f9fb', k: INK };
  const fresh = new Set(added > 0 ? C.grow.slice(Math.max(0, level - 1 - added), level - 1).flat() : []);
  const one = (x, flip) => {
    const t = (flip ? 'translate(120 0) scale(-1 1) ' : '') + 'translate(' + x.at.join(' ') + ')' + (x.turn ? ' rotate(' + x.turn + ')' : '') + (x.k && x.k !== 1 ? ' scale(' + x.k + ')' : '');
    return '<path d="' + x.d + '" transform="' + t + '" fill="' + fill[x.mat] + '"' + (x.thin ? '' : ' stroke="' + INK + '" stroke-width="' + (Math.round(24 / (x.k || 1)) / 10) + '" stroke-linejoin="round"') + '/>';
  };
  const body = crestPieces(hero, level).map(x => '<g' + (fresh.has(x) ? ' class="new"' : '') + '>' + (x.two ? one(x, true) : '') + one(x, false) + '</g>').join('');
  return '<svg class="crest ' + cls + '" viewBox="-1 -1 122 124" aria-hidden="true" fill-rule="evenodd">' + body + '</svg>';
}
