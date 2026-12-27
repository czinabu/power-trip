// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT CAN BE MOVED TO ANOTHER KEY (Settings · KEYS AND BUTTONS). Each entry is [the game's own key for it, its name]. The
// game's own keys are the ones engine/input.js answers to: engine/rebind.js turns the key you picked into that one, so nothing
// else has to know. 'm0' 'm1' 'm2' 'm3' are the left, middle, right and side mouse buttons.
// Change a key in engine/input.js and its entry here moves with it.
export const SHARED_KEYS = [   // the same for every hero, and changed for all three at once
  ['w', 'Move forward'], ['s', 'Move back'], ['a', 'Move left'], ['d', 'Move right'], [' ', 'Jump'], ['alt', 'Strafe'],
  ['o', 'Look to the objective'], ['m', 'Map / music'], ['n', 'Ping'], ['h', 'Squad orders (trooper) / your clones (Jedi)'], ['j', 'Squad stance (trooper)'],
];
export const HERO_KEYS = {
  jedi: [
    ['m0', 'Saber cut'], ['m2', 'Block and parry'], ['m1', 'Lock on'], ['e', 'Kick'], ['shift', 'Roll / dash'], ['control', 'Force slide'], ['q', 'Run / walk'],
    ['f', 'Force Push / interact'], ['c', 'Force Pull and Grasp'], ['v', 'Barrier'], ['x', 'Jump attack / Mend'], ['r', 'Judgement / Repulse'],
    ['1', 'Saber form 1'], ['2', 'Saber form 2'], ['3', 'Saber form 3'], ['g', 'Switch grip'], ['4', 'Holster / team-up'], ['z', 'Ignite / retract'], ['t', 'Call your Padawan'],
  ],
  mando: [
    ['m0', 'Fire'], ['m2', 'Guard, brace, scope'], ['e', 'Close quarters'], ['r', 'Vent heat'], ['shift', 'Dive / boost'], ['c', 'Slide'],
    ['q', 'Wrist rocket'], ['f', 'Flamethrower / interact'], ['x', 'Grapple / Jetpack Slam'], ['v', 'Birds / Detonator'], ['g', 'Bacta stim'], ['z', 'Jetpack missile'], ['t', 'Dead Eye'],
    ['1', 'Sidearm'], ['2', 'Primary'], ['3', 'Signature weapon'], ['4', 'Holster / team-up'], ['5', 'Darksaber on / off'], ['k', 'Swap shoulder'], ['m3', 'Swap shoulder (mouse)'],
  ],
  trooper: [
    ['m0', 'Fire'], ['m2', 'Aim'], ['m1', 'Squad orders (mouse)'], ['e', 'Rifle bash'], ['r', 'Vent'], ['shift', 'Roll / sprint'], ['c', 'Take cover'],
    ['g', 'Frag grenade'], ['f', 'Ion / breach / interact'], ['q', 'Recon scan'], ['v', 'Bubble shield'], ['z', 'Artillery barrage'], ['x', 'Gunship run'], ['t', 'Battlefield call'], ['y', 'Coordinated Fire'],
    ['1', 'DC-15 rifle'], ['2', 'Twin DC-17s'], ['3', 'AT launcher'], ['4', 'Team-up'], ['k', 'Swap shoulder'], ['m3', 'Swap shoulder (mouse)'],
  ],
};
// keys that keep their job whatever else moves: pause, the sandbox panel, graphics, and the team-up's second key
export const FIXED_KEYS = { escape: 'pause', tab: 'pause', enter: 'the menus', b: 'the sandbox panel', p: 'graphics', u: 'the team-up', f2: 'photo mode', meta: 'your computer', contextmenu: 'your computer' };
// a controller's buttons that keep theirs: MENU pauses, and LB opens the second layer
export const FIXED_PADS = ['MENU', 'LB'];
