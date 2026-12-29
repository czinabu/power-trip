// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// How ordinary saber forms spend their existing attack turns. These shape the
// choice of timing and string length, never the tell minimum, hit timing, rank
// cap, stamina cost or damage. Named/story opponents and elite traits keep
// their authored cadence.
const FORM_CADENCE = {
  ataru: 'pressure', juyo: 'pressure', staff: 'pressure', jarkai: 'pressure',
  soresu: 'patient', vaapad: 'counter', djemso: 'counter', shien: 'counter',
  makashi: 'deceptive',
};
export const cadenceOf = e => !e || e.net || e.converted || e.champion || e.boss || e.warbringer ||
  e.named || e.packCadence || e.sparring || e.elite || e.dummy || e.aiHold ? null : FORM_CADENCE[e.ff] || null;
// Preserve one RNG draw wherever a uniform draw was made, but weight the same
// bounded range. The patient opens with a longer measure and shorter strings;
// pressure closes promptly and follows through. Counter-pressure forms wait
// a little for an opening, but retain their normal string and riposte. A fencer's long and short
// measures make its already-telegraphed feints less rhythmically predictable.
const low = u => Math.pow(u, 1.7);
const high = u => 1 - low(1 - u);
const broken = u => u < 0.5 ? 0.5 * Math.pow(u * 2, 2) : 1 - 0.5 * Math.pow((1-u)*2, 2);
export function cadenceDraw(style, purpose, u){
  if (purpose === 'measure'){
    if (style === 'pressure') return low(u);
    if (style === 'patient') return high(u);
    if (style === 'counter') return (u + high(u)) * 0.5;
    if (style === 'deceptive') return broken(u);
  }
  if (purpose === 'hold' && style === 'deceptive') return broken(u);
  if (purpose === 'string'){
    if (style === 'pressure') return high(u);
    if (style === 'patient') return low(u);
  }
  return u;
}
// No retreat after a finisher remains a rule in the caller. A patient fighter
// clears space after a normal string; a pressure fighter is more likely to
// stay near enough for the next exchange, once the usual recovery is over.
export const retreatChance = style => style === 'patient' ? 0.8 : style === 'pressure' ? 0.4 : 0.6;
