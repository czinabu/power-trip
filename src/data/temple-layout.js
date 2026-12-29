// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Authored physical layout for the connected Hidden Temple.
const rooms={
  hall:{x:-116,z:0,half:48},
  archives:{x:-232,z:0,half:36},
  training:{x:0,z:0,half:38},
  council:{x:-116,z:116,half:32},
  trophies:{x:-232,z:116,half:32},
  forge:{x:0,z:116,half:28},
  landing:{x:-116,z:216,half:32}
};
export const TEMPLE_LAYOUT=Object.freeze(Object.fromEntries(Object.entries(rooms).map(([k,v])=>[k,Object.freeze(v)])));
const links=[
 ['hall','training','x',-65,-41,0,3.1],
 ['archives','hall','x',-193,-167,0,2.6],
 ['hall','council','z',51,81,-116,3.1],
 ['archives','trophies','z',39,81,-232,2.6],
 ['training','forge','z',41,85,0,3.1],
 ['trophies','council','x',-197,-151,116,2.6],
 ['council','forge','x',-81,-31,116,3.1],
 ['council','landing','z',151,182.5,-116,3.1]
];
export const TEMPLE_PASSAGES=Object.freeze(links.map(([a,b,axis,lo,hi,along,half])=>Object.freeze({a,b,axis,lo,hi,along,half})));
const point=(p,axis)=>axis==='x'?p.x:p.z;
const across=(p,axis)=>axis==='x'?p.z:p.x;
export function linkedRoomAtPosition(pos,current,passages=TEMPLE_PASSAGES,feetCeiling=6.7){
  if(!pos||![pos.x,pos.z,pos.y].every(Number.isFinite)||pos.y>feetCeiling)return current;
  for(const c of passages){
    if(current!==c.a&&current!==c.b)continue;
    const t=point(pos,c.axis), span=across(pos,c.axis);
    if(t<c.lo-.25||t>c.hi+.25||Math.abs(span-c.along)>c.half+.25)continue;
    const split=(c.lo+c.hi)/2;
    if(current===c.a&&t>=split+.25)return c.b;
    if(current===c.b&&t<=split-.25)return c.a;
  }
  return current;
}
export function distanceToPort(pos,wing,passage){
  if(!pos||![pos.x,pos.z].every(Number.isFinite)||!(wing===passage.a||wing===passage.b))return Infinity;
  const t=point(pos,passage.axis), v=across(pos,passage.axis);
  // Distance to the actual doorway aperture, not its room centre. Near
  // perpendicular but far down the corridor still counts as approaching.
  const edge=wing===passage.a?passage.lo:passage.hi;
  return Math.hypot(Math.abs(t-edge),Math.max(0,Math.abs(v-passage.along)-passage.half));
}
