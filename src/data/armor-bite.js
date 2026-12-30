// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT A LIGHTSABER FEELS AND DOES IN WHAT A FOE WEARS (enemies/armor.js judges it). A normal soldier takes as many cuts as he
// ever did: his armour only changes how the cut feels and looks. Two kinds of armour also ask WHERE you cut:
//   soft     flesh, cloth, robes, droids: nothing slows the blade
//   plate    a trooper's: the blade drags for two or three frames, sparks fly, the edges glow
//   heavy    a brute's: a light cut on the plates glances and burns a line in them; a strong cut, or one at the legs, the head
//            or the back, goes through. Worn down (`worn`), the plates stop nothing any more
//   beskar   turns the blade with a ring. Its gaps are the legs, the back, and anywhere at all once he is staggered
export const ARMOR = {
  // by the body it is drawn with (data/enemies.js model); a model not named here is soft. A dress may say its own (`wear`: data/named-looks.js)
  model: { purge: 'plate', storm: 'plate', jet: 'plate', riot: 'plate', grenadier: 'plate', lancer: 'plate', scout: 'plate', clone: 'plate', commander: 'plate', marshal: 'plate',
           heavy: 'heavy', mandalorian: 'beskar', magistrate: 'beskar' },
  // how long the blade drags, × the form's own bite (data/poses.js SWING_STYLE)
  drag: { soft: 0, plate: 1, heavy: 1.7, beskar: 1.7 },
  // glance, stop: what is left of a cut the plates took · gap: what one that found its way in is worth · worn: the share of his health the plates last to
  heavy:  { glance: 0.6, gap: 1.2, worn: 0.5 },
  beskar: { stop: 0.4, gap: 1.4 },
  tells: 2,            // times one foe's plates say where to cut, before they only say what happened
};
