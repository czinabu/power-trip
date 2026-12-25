// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT FINISHED ASSIGNMENTS LEAVE ON A HERO'S BELT (data/assignments.js), more of it the more they have finished: the Jedi's
// beads, one tied on for every charge; the Mandalorian's tracking fobs, one for every puck cashed in; the trooper's order
// discs. Each hangs from a pivot at the hip that bounces and lags with the stride (model/life.js gearSway).

import * as THREE from 'three';
import { block } from './shapes.js';

const hang = (R, k, x, y, z, ry, lean = 0) => { const g = k.group(R.hips, [x, y, z], [0, ry, lean]); g.userData.rest = g.rotation.clone(); (R.hips.userData.gear ||= []).push(g); return g; };
const rod = (r, h, n = 8) => new THREE.CylinderGeometry(r, r, h, n);
const FLAT = { outline: false };

/* ---------- the Jedi: beads on a cord ---------- */
// one cord, its beads from the top: [radius, material]. `end`: what it finishes in
const WOOD = ['leather', { shade: 2.6 }], BONE = ['horn', {}], BRASS = ['trim', {}], KYBER = ['glow', { c: 0x9fe4ff, e: 0x58c8ff, ei: 0.7 }];
function cord(k, hung, beads, end){
  const at = k.group(hung, [0, 0, 0]); at.scale.setScalar(1.55); at.rotation.x = -0.24;   // (drawn at a real bead's size, worn big enough to read from the game's camera, and held off the flare of the tunic)
  let y = -0.028;
  const mat = ([key, over]) => k.mat(key, over), gap = 0.0035;
  const long = beads.reduce((n, [r]) => n + r * 1.7 + gap, 0.05);
  k.add(rod(0.0042, long, 6), k.mat('leather', { shade: 1.5 }), at, [0, -long / 2, 0], [0, 0, 0], FLAT);
  for (const [r, m] of beads){
    const g = new THREE.SphereGeometry(r, 12, 9); g.scale(1, 0.85, 1);
    y -= r * 0.85; k.add(g, mat(m), at, [0, y, 0], [0, 0, 0], r > 0.013 ? undefined : FLAT); y -= r * 0.85 + gap;
  }
  if (end === 'tassel'){
    k.add(rod(0.0085, 0.012), mat(BRASS), at, [0, y - 0.004, 0], [0, 0, 0], FLAT);
    k.add(new THREE.CylinderGeometry(0.0075, 0.016, 0.062, 9), 'tabard', at, [0, y - 0.041, 0]);
  }
  if (end === 'token'){   // a brass ring, and a sliver of crystal set in it
    k.add(new THREE.TorusGeometry(0.03, 0.0062, 8, 22), mat(BRASS), at, [0, y - 0.03, 0]);
    const c = new THREE.OctahedronGeometry(0.021); c.scale(0.62, 1.22, 0.4); k.add(c, mat(KYBER), at, [0, y - 0.03, 0], [0, 0, 0], FLAT);
  }
}
const FIRST = [[0.0145, WOOD], [0.0125, BONE], [0.0145, WOOD]];
const MORE = [[0.015, WOOD], [0.012, BONE], [0.015, WOOD], [0.012, BRASS], [0.0165, KYBER], [0.012, BRASS], [0.015, WOOD], [0.012, BONE]];
export const beads = {
  none(){},
  first(R, k){ cord(k, hang(R, k, -0.15, 0.1, 0.172, -0.45), FIRST, 'tassel'); },
  long(R, k){ cord(k, hang(R, k, -0.15, 0.1, 0.172, -0.45), MORE, 'tassel'); },
  full(R, k){
    cord(k, hang(R, k, -0.138, 0.1, 0.18, -0.4, 0.04), [...MORE, [0.0165, KYBER], [0.012, BONE]], 'tassel');
    cord(k, hang(R, k, -0.19, 0.1, 0.138, -0.8, -0.04), [[0.015, WOOD], [0.012, BRASS], [0.015, BONE], [0.012, BRASS], [0.015, WOOD]], 'token');
  },
};

/* ---------- the Mandalorian: tracking fobs, each still blinking for someone it has already found ---------- */
function fob(R, k, x, y, z, ry, size = 1){
  const g = hang(R, k, x, y, z, ry), s = size, red = k.mat('glow', { c: 0xff4a30, e: 0xff2a14, ei: 1.3 });
  k.add(block(0.016 * s, 0.03 * s, 0.01 * s, 0.3), 'strap', g, [0, -0.012 * s, 0], [0, 0, 0], FLAT);
  k.add(block(0.056 * s, 0.07 * s, 0.024 * s, 0.32), 'gunDark', g, [0, -0.06 * s, 0]);
  k.add(block(0.042 * s, 0.018 * s, 0.006 * s, 0.3), 'beskar', g, [0, -0.04 * s, 0.0125 * s], [0, 0, 0], FLAT);
  k.add(new THREE.CylinderGeometry(0.0115 * s, 0.0115 * s, 0.008 * s, 14), red, g, [0, -0.07 * s, 0.0125 * s], [Math.PI / 2, 0, 0], FLAT);
  for (const sx of [-1, 1]) k.add(rod(0.0026 * s, 0.03 * s, 5), 'beskar', g, [0.019 * s * sx, -0.014 * s, 0], [0, 0, -0.16 * sx], FLAT);
}
const FOBS = [[0.098, 0.05, 0.158, 0.25], [0.2, 0.055, 0.02, 1.35], [-0.205, 0.055, 0.045, -1.25], [-0.1, 0.05, 0.158, -0.25], [0.18, 0.05, -0.085, 2.2]];
const fobs = (n) => (R, k) => { for (const f of FOBS.slice(0, n)) fob(R, k, ...f); };
export const fobRow = { none(){}, one: fobs(1), three: fobs(3), five: fobs(5) };

/* ---------- the trooper: order discs in their clips, and a command cylinder for whoever is trusted to write them ---------- */
function discs(R, k, n, x, z, ry){
  const g = k.group(hang(R, k, x, 0.05, z, ry), [0, 0, 0]); g.scale.setScalar(1.3);
  k.add(block(0.03, 0.026, 0.014, 0.3), 'grey', g, [0, -0.01, 0]);
  for (let i = 0; i < n; i++){
    const at = k.group(g, [(i - (n - 1) / 2) * 0.034, -0.052 + Math.abs(i - (n - 1) / 2) * 0.01, 0.009 * i - 0.004], [0, 0, (i - (n - 1) / 2) * 0.32]);
    k.add(new THREE.CylinderGeometry(0.033, 0.033, 0.0065, 24), 'gunMetal', at, [0, 0, 0], [Math.PI / 2, 0, 0]);
    k.add(new THREE.TorusGeometry(0.0225, 0.0032, 6, 24), 'mark', at, [0, 0, 0.0035], [0, 0, 0], FLAT);
    k.add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.009, 14), k.mat('glow', {}), at, [0, 0, 0.0005], [Math.PI / 2, 0, 0], FLAT);
  }
}
function cylinder(R, k, x, z, ry){
  const g = hang(R, k, x, 0.05, z, ry);
  k.add(block(0.024, 0.03, 0.012, 0.3), 'grey', g, [0, -0.01, -0.004]);
  k.add(rod(0.0125, 0.088, 14), 'gunMetal', g, [0, -0.044, 0.006]);
  for (const y of [-0.02, -0.066]) k.add(rod(0.0142, 0.008, 14), 'mark', g, [0, y, 0.006], [0, 0, 0], FLAT);
  k.add(rod(0.0095, 0.006, 12), k.mat('glow', {}), g, [0, -0.09, 0.006], [0, 0, 0], FLAT);
}
export const discRow = {
  none(){},
  one(R, k){ discs(R, k, 1, -0.165, 0.14, -0.7); },
  three(R, k){ discs(R, k, 3, -0.165, 0.14, -0.7); },
  command(R, k){ discs(R, k, 3, -0.165, 0.14, -0.7); cylinder(R, k, 0.105, 0.17, 0.28); cylinder(R, k, 0.143, 0.152, 0.45); },
};
