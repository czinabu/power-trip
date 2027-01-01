// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE APPRENTICE ON THE PROFILE's OVERVIEW: before they've come to you, the way to one as ticked steps (the same steps as
// their post in the hub, allies/apprentice.js apprenticeSteps); once they have, who is waiting and where; and once they're
// yours, how far they've grown. The words: data/apprentices.js.
import { apprenticeDef, apprenticeMet, apprenticeTaken, apprenticeName, apprenticeStage, nextStageNeeds, apprenticeSteps } from '../allies/apprentice.js';
import { recordOf } from '../state.js';
import { addHomeTile } from './profile-ui.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// the steps, the next one to do lit
export function stepsHtml(hero){
  const steps = apprenticeSteps(hero), next = steps.findIndex(s => !s.ok);
  return '<ol class="ap-steps">' + steps.map((s, i) => '<li class="' + (s.ok ? 'ok' : i === next ? 'next' : '') + '"><i>' + (s.ok ? '✓' : i + 1) + '</i><div>' + esc(s.t) + (i === next && s.d ? '<em>' + esc(s.d) + '</em>' : '') + '</div></li>').join('') + '</ol>';
}
export function apprenticeTile(hero){
  const D = apprenticeDef(hero); if (!D || recordOf(hero) === 'six') return '';
  const box = (title, body) => '<div class="pf-tile ap-tile"><h4>' + esc(title) + '</h4>' + body + '</div>';
  if (!apprenticeMet(hero)) return box(D.goal, stepsHtml(hero));   // (what they do for you is said at their post)
  if (!apprenticeTaken(hero)) return box(D.kicker, '<p class="pf-note">' + esc(D.waiting) + '</p>');
  const nx = nextStageNeeds(hero), f = nx ? Math.min(1, nx.xp / Math.max(1, nx.need)) : 1;
  return box(D.kicker, '<p class="pf-big"><b>' + esc(apprenticeName(hero)) + '</b> ' + esc(apprenticeStage(hero).nm.toLowerCase()) + '</p>' +
    '<div class="pf-mbar"><i style="width:' + Math.round(f * 100) + '%"></i></div><p class="pf-note">' + (!nx ? 'Fully grown.' : nx.trial ? (nx.trial === 'won' ? 'The trial is behind them. A braid waits to be cut in the training wing.' : nx.trial === 'ready' ? 'Ready for their trial. It starts at their post in the training wing.' : 'Nearly a <b>Knight</b>. Teach them three lessons in the training wing, and they can face their trial.') : nx.rank ? 'Ready for <b>' + esc(nx.nm) + '</b>: it waits for your own rank to rise.'
      : Math.floor(nx.xp) + ' / ' + nx.need + ' toward <b>' + esc(nx.nm) + '</b>. They grow as they fight beside you.') + '</p>');
}
addHomeTile(apprenticeTile);
