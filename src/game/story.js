// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE STORY AS IT HAPPENS: the voice in your ear during a chapter (the comms strip), and the story's beats, named so
// anything else can hang off them (a cutscene, a sting).
//
// A BEAT is a moment in a chapter: 'chapter' (its card closed, the fight starts) · 'wave' (info.n, counted from 0 within
// the chapter) · 'boss' · 'clear' · 'inquisitor' (the refuge duel's foe steps in) · 'escape' (it breaks off) · 'epilogue'.
// storyBeat plays the chapter's lines for the beat (data/campaign.js `lines`), then tells whoever listens (onStory).
//
// THE CLOSING WORDS of a chapter that is a mission (its 'clear' lines) are shared out between the Chapter complete card and
// the strip: clearWords below. Write them in the order they happen; every line is shown once, and none is lost.

import { G, enemies, shared, bossUp } from '../state.js';
import { unaware } from '../enemies/patrol.js';
import { playerPos } from '../player/helpers.js';
import { storyVoice, forHero } from '../data/campaign.js';
import { hooks } from '../net/run.js';
import { chapterAt } from './campaign.js';
import { storyWords } from './choices.js';
import { stageHolds, stageHoldsBrisk } from '../ui/hud-stage.js';
import { logLine } from './story-log.js';
import { voiceFrom, markVoice, openComm, updateVoices } from './voice-from.js';
import { splitSay, pieceAt, rowsWide } from '../ui/subtitles.js';
import { SAY, bySpeaker } from '../ui/scene-say.js';

const box = document.getElementById('comms');
const who = box.querySelector('.cm-who'), say = box.querySelector('.cm-say');
const queue = [];
let cur = null, left = 0;
let nth = 0;
let parts = [], part = -1;   // the line up, in pieces short enough to read at a glance (ui/subtitles.js), and which one shows
function showPart(i){ if (i !== part){ part = i; say.textContent = parts[i]; say.style.maxWidth = rowsWide(parts[i]); } }

// a line is a string (the hero's voice: the Battlemaster, the Armorer) or { who, say } (anyone else). Whether they are near you
// or on the comlink is worked out as the line comes up (game/voice-from.js); a line can say so itself: from: 'here' or 'comm'
const speaker = (l) => typeof l === 'string' ? storyVoice(undefined, G.chapter >= 0 ? chapterAt(G.chapter) : null) : l.who;   // (the story's voice: data/campaign.js)
const words = (l) => typeof l === 'string' ? l : l.say;
const holdFor = (text) => 2.4 + text.length * 0.05;
// how a mission chapter's closing words are shared out: whoever speaks first has the Chapter complete card, for as much as it
// is up long enough to read ({ who, card }: game/mission.js), and everything after that is said aloud, whoever says it
// ({ rest }: storyBeat)
const CARD_FITS = 160;   // characters (ui/hud-stage.js STAGE.read)
export function clearWords(clear){
  const all = (Array.isArray(clear) ? clear : [clear]).filter(Boolean).map(l => typeof l === 'object' ? l : { who: speaker(l), say: l });
  let n = Math.min(1, all.length), len = n && all[0].say.length;
  while (n < all.length && all[n].who === all[0].who && (len += 1 + all[n].say.length) <= CARD_FITS) n++;
  return { who: n ? all[0].who : null, card: all.slice(0, n).map(l => l.say).join(' '), rest: all.slice(n) };
}
// a BRISK line (opts.brisk: the calm after a chapter's last fight, game/aftermath.js) is up for less and follows the one
// before it sooner: it's said while you walk to the way out, and nobody should be stood waiting on it
const BRISK = { base: 1.3, perChar: 0.038, gap: 0.15 };
export const briskFor = (text) => BRISK.base + text.length * BRISK.perChar;
const holdOf = (l) => l.brisk ? briskFor(l.say) : holdFor(l.say);

/* QUIET STRETCHES — a longer line (story, not a callout) waits while the fight is on top of you: three or more foes
   within reach of the hero (a boss counts as three). It plays as soon as the field eases off (an escort leg, the walk
   after a hold, a chase's standoff), or after HOLD_MAX seconds whatever happens, so nothing is lost. Lines queued to cut
   in (a duel foe stepping in, a breach, an objective's hand-off: opts.now) never wait: they're about what's in front of you. */
export const QUIET = { long: 70, near: 12, foes: 3, holdMax: 30 };
export function fightHot(){
  const p = playerPos();
  let n = 0;
  if (bossUp() && Math.hypot(bossUp().group.position.x - p.x, bossUp().group.position.z - p.z) < QUIET.near * 1.5) n += 3;
  for (const e of enemies){
    if (n >= QUIET.foes) break;
    if (e.dead || e.converted || !e.group || (e.t.beast && !e.riled) || unaware(e)) continue;
    if (Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) < QUIET.near) n++;
  }
  return n >= QUIET.foes;
}
const waits = (l) => !l.urgent && !l.next && l.say.length > QUIET.long && (l.held || 0) < QUIET.holdMax;
// queue lines on the strip. Co-op: the host's lines go over to the guest too (its own beats stay quiet: game/flow.js
// doesn't run there), so both screens hear the same thing
// opts.now: cut in, dropping whatever's queued · opts.front: cut in ahead of the queue, which plays on after it (an
// objective's hand-off: a story line still waiting for a lull isn't lost to it) · opts.next: as soon as the line up now is done, ahead of the queue · opts.remote: this screen only
export function comms(lines, opts = {}){
  if (!lines) return;
  lines = Array.isArray(lines) ? lines : [lines];
  if (!lines.length) return;
  lines = lines.map(l => typeof l === 'string' ? l : storyWords(l)).filter(Boolean);   // (a line, or who says it, can go by a choice)
  const list = lines.map(l => ({ who: speaker(l), say: words(l), rival: typeof l === 'object' && !!l.rival, urgent: !!(opts.now || opts.front), talk: !!opts.talk, brisk: !!opts.brisk, next: !!opts.next, tag: opts.tag || '', from: (typeof l === 'object' && l.from) || undefined }));
  enqueue(list, !!opts.now, !!opts.front);
  if (hooks.comms && !opts.remote) hooks.comms(list, !!opts.now, !!opts.front);
}
function enqueue(list, now, front){
  if (now || front){ cur = null; left = 0; }
  if (now) dropQueue();
  if (front) queue.unshift(...list); else if (list[0].next) queue.splice(queue.findLastIndex(l => l.next) + 1, 0, ...list); else queue.push(...list);
}
// from the host, already worked out (net/foefire.js)
export function remoteComms(list, now, front){ enqueue(list, now, front); }
// lines that lose their turn are still in the story log (game/story-log.js)
function dropQueue(){ if (G.mode === 'play') for (const l of queue) logLine(l.who, l.say, voiceFrom(l)); queue.length = 0; }
export function clearComms(){ dropQueue(); cur = null; left = 0; box.classList.remove('on'); }
// drop the queued lines that `over` picks out: what they were about is over (they can still be read in the story log)
function dropLines(over){
  const gone = queue.filter(over), stay = queue.filter(l => !over(l));
  queue.length = 0; queue.push(...stay);
  if (G.mode === 'play') for (const l of gone) logLine(l.who, l.say, voiceFrom(l));
}
// drop the lines queued under a tag (comms opts.tag), and the one up if it's one of them
export function dropComms(tag){
  dropLines(l => l.tag === tag);
  if (cur && cur.tag === tag){ cur = null; left = 0; box.classList.remove('on'); }
}
// is there a line under this tag still to come up (the one up now doesn't count)
export const lineToCome = (tag) => queue.some(l => l.tag === tag);

// runs on the sim's time (held while paused or on the upgrade screen: main.js)
export function updateComms(dt){
  if (G.mode !== 'play'){ if (cur || queue.length) clearComms(); return; }
  updateVoices(dt);
  if (cur && (left -= dt) > 0){ showPart(pieceAt(parts, 1 - left / holdOf(cur))); return; }
  if (cur){ const was = cur; cur = null; box.classList.remove('on'); left = was.brisk && queue[0] && queue[0].brisk ? BRISK.gap : 0.35; return; }   // a breath between lines
  if (left > 0){ left -= dt; return; }
  if (!queue.length || G.cutscene) return;   // (a story scene has its own subtitles)
  if (!queue[0].urgent && (queue[0].brisk ? stageHoldsBrisk() : stageHolds())) return;   // a closing card is the chapter's words: the next line waits until it's read (ui/hud-stage.js)
  if (waits(queue[0]) && fightHot()){ queue[0].held = (queue[0].held || 0) + dt; return; }   // a story line: wait for a lull (QUIET)
  cur = queue.shift(); cur.via = voiceFrom(cur); logLine(cur.who, cur.say, cur.via);
  who.textContent = cur.who; markVoice(who, cur.who, cur.via); openComm(cur.via, holdOf(cur)); nth++; parts = splitSay(cur.say, bySpeaker() && shared.handsFull && shared.endCam ? SAY.max : undefined); part = -1; showPart(0);
  box.classList.toggle('rival', cur.rival);
  box.classList.add('on');
  left = cur.room = holdOf(cur);
}
// where the strip sits (above a mission card low on the screen, when one is up) is the HUD stage's call (ui/hud-stage.js)
export const commsBusy = () => !!cur || queue.length > 0;
export const commsShowing = () => !!cur;
export const commsTalking = () => !!(cur && cur.talk);   // the line up is a walk-up line (game/talk.js)
// the story has the floor: one of its lines is up, or about to be (the breath between two lines of an exchange, or a
// chapter's closing words waiting on its card for a moment: BRISK). Any other line held back by a closing card
// (ui/hud-stage.js) or waiting out a fight doesn't count: a walk-up line can go first
export const storySpeaking = () => cur ? !cur.talk : queue.length > 0 && !queue[0].talk && (queue[0].brisk || (left > 0 && !stageHolds()));
// any words at all are up or about to be, a chapter's closing card still being read among them: a screen that opens by itself
// (a power's card, a new form, a found gun) waits for them
export const wordsUp = () => storySpeaking() || !!cur || stageHolds();
// what is on the strip this moment, for whoever places it (game/say-place.js)
export const stripLine = () => cur && part >= 0 ? { who: cur.who, via: cur.via, key: nth + ':' + part, rows: () => { say.style.maxWidth = rowsWide(parts[part]); } } : null;
export const commsLine = () => cur;   // the line up: { who, say, rival, room: the seconds it has } (acted out: game/hear.js)
export const commsSpeaker = () => cur ? cur.who : null;   // whose line is up (someone on set says it with their hands: game/onset.js)

/* ---------- beats ---------- */
const CUT_IN = new Set(['duel', 'escape', 'boss', 'breach', 'storm', 'order', 'reach', 'drag', 'sky']);   // these speak over whatever's still queued: they're about what's in front of you
const listeners = {};
export function onStory(beat, fn){ (listeners[beat] = listeners[beat] || []).push(fn); }
export function storyBeat(beat, info = {}){
  if (G.chapter < 0) return;
  const c = chapterAt(G.chapter);
  if (!c) return;
  info = { ...info, chapter: c.id, pos: G.chapter, hero: G.hero };
  // the fight is over: what it was still holding back (QUIET) isn't said over the close. A line that cut in (a foe's last
  // words) keeps its turn, and so do closing words already here (a guest hears the host's: brisk)
  if (beat === 'clear') dropLines(l => !l.urgent && !l.brisk);
  // (info.brisk: said on the walk out, BRISK · info.afterCard: a mission chapter's close, whose first words are on its card)
  if (!G.coopGuest){ const L = linesFor(c, beat, info); comms(info.afterCard ? clearWords(L).rest : L, { now: CUT_IN.has(beat), brisk: !!info.brisk, tag: info.tag }); }
  for (const fn of listeners[beat] || []) fn(info);
}
// a chapter's lines for a beat: `lines.wave` is one entry per wave of the chapter, the rest one entry per beat
function linesFor(c, beat, info){
  const L = c.lines && c.lines[beat];
  if (!L) return null;
  return forHero(beat === 'wave' ? L[info.n] : beat === 'breach' ? L[info.door] : L, G.hero) || null;   // (a breach's lines: one entry per door)
}
