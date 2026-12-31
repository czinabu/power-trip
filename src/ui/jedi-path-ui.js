// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE JEDI'S PATH on the profile's OVERVIEW (data/jedi-paths.js, game/jedi-path.js): a triangle with a path at each corner and
// a stone where this Jedi stands between them, their title, and what it gives. Drawn, not told.

import { PATHS, PATH_IDS } from '../data/jedi-paths.js';
import { pathOf, pathShares } from '../game/jedi-path.js';
import { recordOf } from '../state.js';
import { addHomeTile, addWhoLine } from './profile-ui.js';

const AT = { guardian: [26, 96], consular: [150, 96], sentinel: [88, 14] };   // the corners
const css = (id) => '#' + PATHS[id].col.toString(16).padStart(6, '0');

function drawing(at){
  const S = pathShares(), mid = [88, 68.7];
  // (a new Jedi stands in the middle and walks out as they fight; the pull is stretched, since nobody only ever does one thing)
  const pos = [0, 1].map(k => mid[k] + S.full * PATH_IDS.reduce((n, id) => n + Math.max(0, Math.min(1, S[id] * 1.5 - 1 / 6)) * (AT[id][k] - mid[k]), 0));
  const tri = PATH_IDS.map(id => AT[id].join(',')).join(' ');
  const corner = (id) => '<path d="M' + AT[id][0] + ' ' + (AT[id][1] - 6) + 'l6 6-6 6-6-6z" fill="' + (at.id === id ? css(id) : 'none') + '" stroke="' + css(id) + '" stroke-width="1.6"/>';
  const label = (id, dy) => '<text x="' + AT[id][0] + '" y="' + (AT[id][1] + dy) + '"' + (at.id === id ? ' class="on"' : '') + '>' + PATHS[id].nm + '</text>';
  return '<svg class="jp-tri" viewBox="-14 -8 204 130" role="img" aria-label="' + (at.id ? PATHS[at.id].title : 'No path yet') + '">' +
    '<polygon points="' + tri + '" class="jp-edge"/>' + PATH_IDS.map(id => '<path class="jp-ray" d="M' + mid.join(' ') + 'L' + AT[id].join(' ') + '"/>').join('') +
    PATH_IDS.map(corner).join('') + label('guardian', 22) + label('consular', 22) +
    '<text x="102" y="18" class="side' + (at.id === 'sentinel' ? ' on' : '') + '">SENTINEL</text>' +
    '<circle class="jp-you" cx="' + pos[0].toFixed(1) + '" cy="' + pos[1].toFixed(1) + '" r="5.5"' + (at.id ? ' style="fill:' + css(at.id) + '"' : '') + '/></svg>';
}

addWhoLine((h) => { const at = pathOf(); return h === 'jedi' && at.id ? '<div class="jp-title" style="color:' + css(at.id) + '">' + PATHS[at.id].title + '</div>' : ''; });

addHomeTile((h) => {
  if (recordOf(h) !== 'jedi') return '';   // (the three paths are the Jedi's, not Six's)
  const at = pathOf(), P = at.id && PATHS[at.id];
  const words = P ? '<b style="color:' + css(at.id) + '">' + P.title + '</b><ul><li>' + P.lean + '</li><li class="' + (at.deep ? '' : 'wait') + '">' + P.deep + (at.deep ? '' : '<em>Deeper on this path</em>') + '</li></ul>'
    : '<b>NO PATH YET</b><p>It follows from how you fight.</p>';
  return '<div class="pf-tile jp-tile"><h4>YOUR PATH</h4><div class="jp-row">' + drawing(at) + '<div class="jp-say">' + words + '</div></div></div>';
});
