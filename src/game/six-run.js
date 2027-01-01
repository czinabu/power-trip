// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT, THE RUN: the campaign from the Sith side (data/campaign-six.js), started, gone on with and stopped where it ends today. It is
// an ordinary run of chapters (game/campaign.js) on the Jedi's body, telling the story 'six' (G.storyHero), as Act IV's tells 'gate':
//   · its save stands beside the Jedi's own (game/saved-runs.js runKey 'jedi:six'), and what Six learns, picks and leans to is kept under
//     Six (state.js recordOf), so neither run changes the other;
//   · the last chapter there is closes like any other: this card, then the menu. The run waits at that close, and goes on from
//     it by itself when there is a next one.

import { G } from '../state.js';
import { pickWho } from '../player/hero.js';
import { resetStory, answer } from './choices.js';
import { startChapter } from './campaign.js';
import { sixSaved, letSixGo } from './saved-runs.js';
import { resumeRun } from './saves.js';
import { LAST_PAGE } from '../data/last-lamp.js';
import { END_PAGE } from '../data/crossed-ends.js';

export function startSix(){
  pickWho('six');
  G.storyLed = false; G.gateKitDue = false; G.actTwo = null; G.storyHero = 'six'; G.ngPlus = 0; G.ngNext = null; G.resumeRun = null;
  letSixGo(); resetStory(); G.levelIdx = 0; G.waveTotal = -1;
  startChapter(0, { fresh: true });
}
// on with the one there is, or from the start
export function playSix(){
  const run = sixSaved(); if (!run) return startSix();
  pickWho('six'); letSixGo(); G.resumeRun = { ...run, hero: 'jedi' }; resumeRun();
}
// THE LAST PAGE. Gone back to the academy, the story has its end (data/last-lamp.js); walked away from it, there is more to come
export const toBeContinuedCard = (party) => answer('wall') === 'away' ? answer('vexis') ? page(party, ...END_PAGE[answer('vexis') === 'vael' ? 'vael' : 'ended']) : page(party, 'To be continued', 'You walked away, and that is as far as this road goes for now. Your place is saved, and it goes on from here when the next chapter comes. If you had gone back, there would be more to play.') : page(party, ...LAST_PAGE[answer('chair') === 'sat' ? 'sat' : 'broke']);
const page = (party, title, words) => '<div class="cc-inner hero-jedi"><div class="cc-act">CROSSED OUT</div><h1 class="cc-title">' + title + '</h1>' +
  '<div class="cc-scene"><p class="nar">' + words + '</p></div>' +
  '<div class="cc-btns"><div class="btn primary go" data-go="home">BACK TO THE ACADEMY</div><div class="btn" data-go="1">MAIN MENU</div>' + (party ? '' : '<div class="btn" data-go="again">PLAY IT AGAIN FROM THE START</div>') + '</div></div>';   // (its first chapters are for one: nobody begins it again in a party)
