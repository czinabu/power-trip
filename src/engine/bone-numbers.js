// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// BONE NUMBERS GO TO THE CARD AS DECIMALS. Every corner of a jointed body carries the numbers of the four bones that hold it, and they are made as
// whole numbers. On Windows the card can't hand a whole number to a program that asks for a decimal, so the browser wrote each such program a second
// time and built it on the spot, the first time it drew a body: long after the program had been called ready, so neither the warm-up nor
// engine/links.js could see it coming. Measured on an RTX 5070: 58 ms a program, and under 1 ms with the same numbers as decimals.
// So however a shape is given its bone numbers, this is how it keeps them. (Whoever reads them back gets the same numbers.)

import * as THREE from 'three';

const give = THREE.BufferGeometry.prototype.setAttribute;
function decimals(a){
  const { array, stride = a.itemSize } = a.isInterleavedBufferAttribute ? a.data : a, first = a.offset || 0;
  if (a.normalized || array instanceof Float32Array) return a;
  const to = new Float32Array(a.count * a.itemSize);
  for (let i = 0, p = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) to[p++] = array[i * stride + first + j];
  return new THREE.BufferAttribute(to, a.itemSize);
}
THREE.BufferGeometry.prototype.setAttribute = function(name, a){ return give.call(this, name, name === 'skinIndex' ? decimals(a) : a); };
