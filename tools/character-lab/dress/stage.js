// THE LAB'S STAGE: today's Jedi and the new man in copies of the same clothes, side by side in the game's own light, materials, ink and cloth, both playing the same recorded moves.
// It runs in the game's line-up page (tools/shots/lineup), served by vite.config.mjs. It changes nothing in the game.
import * as THREE from 'three';
const { buildHeroModel, buildSaberModel } = await import('/src/player/model/index.js'), { makeStyle } = await import('/src/player/model/styles.js'), { resolveLook } = await import('/src/player/model/appearance.js'), { MOUTH } = await import('/src/player/model/jedi.js');
const { mergeHero, namedByTarget } = await import('/src/player/model/merge.js'), { heroWear } = await import('/src/player/model/wear.js'), { makeCloth, stepCloth, settleCloth, resetCloth } = await import('/src/player/model/cloth.js'), { wearTrim } = await import('/src/player/model/trim.js');
const { stepWind } = await import('/src/fx/wind.js');
const { renderer, camera, composer, renderPass, sun, setSceneGlow } = await import('/src/engine/renderer.js');
const raw = q => { const s = atob(q.b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return q.t === 'f4' ? new Float32Array(u.buffer) : q.t === 'i2' ? new Int16Array(u.buffer) : q.t === 'u1' ? u : new Uint32Array(u.buffer); };
const scene = renderPass.scene, S8 = [0, 1, 2, 3, 4, 5, 6, 7];

/* the new man: his own joints, all of them unturned at rest, his clothes hung on them with the game's kit (model/index.js dress does the same) */
function build(him, lookIn, tune = {}){
  const look = resolveLook(lookIn), S = makeStyle(look.style, { ...look.jedi.palette, ...look.mando.palette }), vis = new THREE.Group(), J = {}, bones = [], parts = [], T = { vis, cloth: [], hair: [], unmirrored: true };
  for (const q of him.joints){ const o = new THREE.Group(); o.position.fromArray(q.t); J[q.n] = o; bones.push(o); (q.p < 0 ? vis : bones[q.p]).add(o); }
  vis.updateMatrixWorld(true);
  for (const p of him.pieces){
    const P = raw(p.P), n = P.length / 3, geo = new THREE.BufferGeometry(), bi = raw(p.i), bw = raw(p.w), at = new Map(), Q = 2e4;
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setIndex(new THREE.BufferAttribute(raw(p.T), 1));
    if (p.N){ geo.setAttribute('normal', new THREE.BufferAttribute(raw(p.N), 3)); geo.userData.ownNormals = true; } else geo.computeVertexNormals();
    for (const [k, m] of [['color', 3], ['inkWide', 1], ['inkBias', 1]]) if (p[k]) geo.setAttribute(k, new THREE.BufferAttribute(raw(p[k]), m));
    const key = (x, y, z) => x * 73856093 + y * 19349663 * 4096 + z * 83492791 * 65536; for (let i = 0; i < n; i++) for (const c of S8){ const k = key(...[0, 1, 2].map(a => Math.floor(P[i * 3 + a] * Q) + (c >> a & 1))); if (!at.has(k)) at.set(k, i); }
    const weigh = (x, y, z) => { const i = at.get(key(Math.round(x * Q), Math.round(y * Q), Math.round(z * Q))); if (i === undefined){ T.lost = (T.lost || 0) + 1; return [[0, 1]]; } return [0, 1, 2, 3].filter(k => bw[i * 4 + k] > 0).map(k => [bi[i * 4 + k], bw[i * 4 + k]]); };
    const piece = p.name.split('__')[2], mat = piece === 'maw' ? MOUTH : /-matte$/.test(p.name.split('__')[1]) ? S.mat(p.name.split('__')[1].slice(0, -6), { noRim: 1, shade: 1.25 }) : p.mat;
    parts.push(S.addSkinned(geo, mat, vis, vis, bones, weigh, { outline: !/film$/.test(piece) && p.ink }));
  }
  // the loose cloth, the game's own: pinned to a joint under the sash, laid on his legs, hips, arms and hands
  const skirt = new THREE.Group(); skirt.position.fromArray(him.skirt); J.hips.add(skirt); J.skirt = skirt;
  const end = ([n, o]) => { if (!o) return J[n]; const g = new THREE.Group(); g.position.fromArray(o); J[n].add(g); return g; }, off = tune.off ?? 0.012, cap = (n, by = off, by2 = by) => { const [a, b, r, q] = him.solids[n]; return [end(a), end(b), r + by, q + by2]; };
  const core = [J.hips, J.chest, 0.13], legs = ['front thighL', 'back thighL', 'front shinL', 'front thighR', 'back thighR', 'front shinR'], more = Object.keys(him.solids).filter(n => /^hip /.test(n)), limbs = ['footL', 'footR', 'upperL', 'upperR', 'foreL', 'foreR', 'handL', 'handR'], gap = n => /^hip /.test(n) ? [tune.hip ?? 0.008, tune.hip ?? 0.008] : /thigh/.test(n) ? [tune.top ?? 0.024, tune.leg ?? 0.03] : [0.02, 0.02], ground = [...legs, ...more].map(n => cap(n, ...gap(n))), over = [...legs, ...more].map(n => cap(n, ...gap(n).map(x => x + (tune.over ?? 0.018))));
  him.cloth.forEach((q, i) => {
    const P = raw(q.P), W = q.W, H = q.H, col = q.color, front = P[2] > 0, cell = (u, v) => Math.round(v * (H - 1)) * W + Math.round((u + 1) / 2 * (W - 1));
    const C = makeCloth({ anchor: skirt, W, Hn: H, root: vis, thick: q.thick, pull: i ? (front ? tune.tabPull ?? 0.02 : q.pull) : tune.pull ?? q.pull, passes: i ? q.passes : tune.passes ?? 6, part: i ? q.part : tune.part ?? legs.length, over: q.over < 0 ? null : T.cloth[q.over], belt: true, mirrored: false, slack: i ? (front ? tune.tabF ?? 1.2 : tune.tabB ?? 0.45) : tune.slack ?? 0.58, loose: i ? 0 : tune.loose ?? 0,
      rest: (u, v) => Array.from(P.subarray(cell(u, v) * 3, cell(u, v) * 3 + 3)), paint: (u, v) => { const k = cell(u, v); return col[k]; }, material: S.mat(q.mat, { paint: 1 }), outlineMaterial: S.outline(),
      capsules: i ? [...over, ...limbs.filter(n => !front || !/^(upper|fore|hand)/.test(n)).map(n => cap(n)), [...core.slice(0, 2), 0.15]] : [...ground, ...limbs.map(n => cap(n)), core] });
    // (the skirt's front may ride up over a raised thigh, his is fuller than the old one, while the back keeps close: `front` is how far, of its own length)
    if (!i){ const f = tune.front ?? 1.2, b = tune.slack ?? 0.58; for (let k = 0; k < C.n; k++){ const u = Math.abs((k % W) / (W - 1) * 2 - 1), t = Math.max(0, Math.min(1, (u - 0.35) / 0.35)), e = t * t * (3 - 2 * t); C.reach[k] = (C.reach[k] - 0.01) * (1 + (f / b - 1) * e) + 0.01; } }
    wearTrim({ parts: { robetrim: 'plain' }, mat: S.mat }, C, 'robetrim', q.mat, 'trim', i ? { scale: 0.8, sides: false } : { sides: false, under: true });      // (the stitched hem)
    T.cloth.push(C); parts.push(C.mesh);
  });
  T.worn = (him.worn || []).map(q => wear(q, S, vis)); parts.push(...T.worn.map(w => w.mesh));
  const saber = buildSaberModel(lookIn), hold = new THREE.Group(); hold.add(saber.bladeRoot); saber.bladeRoot.rotation.set(0, 0, 0); saber.bladeRoot.position.set(0, -0.044, 0); (J.saber || J['hand.R']).add(hold); T.saberHand = hold;
  if (look.jedi.saber != null) for (const o of [saber.glow.material, saber.light]) o.color.setHex(look.jedi.saber);
  vis.scale.setScalar(1.18); vis.updateMatrixWorld(true); mergeHero(T, vis, parts, namedByTarget({ ...T, rig: {} })); T.wearU = [heroWear(parts, look.jedi.wear ?? 0.4)];
  const group = new THREE.Group(); group.add(vis); return Object.assign(T, { group, J, parts, named: him.pieces.map((p, i) => [p.name.split('__')[2], parts[i]]) });
}
/* clothes whose fall was worked out beforehand (cloth/wear.py): every point's place at every frame. A cloth with a thickness has an inside and closed edges, as the game's cloth has */
function wear(q, S, vis){
  const T = raw(q.T), n = Object.values(q.clips)[0].n[1], two = q.thick > 0, geo = new THREE.BufferGeometry(), at = new Float32Array(n * (two ? 2 : 1) * 3), idx = Array.from(T), col = new Float32Array(at.length).fill(q.shade ?? 1), still = new Float32Array(at.length);
  if (two){ for (let i = 0; i < T.length; i += 3) idx.push(T[i] + n, T[i+2] + n, T[i+1] + n); for (const L of q.rims) L.forEach((a, i) => { const b = L[(i + 1) % L.length]; idx.push(b, a, n + a, b, n + a, n + b); }); col.fill(0.6, n * 3); }
  { const R = raw(q.rest); still.set(R); if (two) still.set(R, n * 3); }
  geo.setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(at.length), 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('still', new THREE.BufferAttribute(still, 3)); geo.setIndex(idx);
  // (the weave and the wear are drawn by where a spot lies on the cloth as it was cut, so they go with it)
  const mat = S.mat(q.mat, { paint: 1, worn: 1 }), before = mat.onBeforeCompile; if (!mat.userData.worn){ mat.userData.worn = 1; const key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : ''; mat.onBeforeCompile = (sh, r) => { before && before.call(mat, sh, r); sh.vertexShader = 'attribute vec3 still;\n' + sh.vertexShader.replace('vDetP = position;', 'vDetP = still;'); }; mat.customProgramCacheKey = () => key + ' worn'; }
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.frustumCulled = false; const o = q.ink === false ? null : S.outline(); if (o){ const hull = new THREE.Mesh(geo, o); hull.frustumCulled = false; mesh.add(hull); } vis.add(mesh);
  const clips = {}; for (const [k, c] of Object.entries(q.clips)) clips[k] = { P: raw(c), u: c.u, f: c.n[0], S: c.paint ? raw(c.paint) : null }; const N = new Float32Array(n * 3);
  return { mesh, name: q.name, show(clip, k){
    const c = clips[clip]; if (!c){ mesh.visible = false; return; } mesh.visible = true; const o = Math.min(k, c.f - 1) * n * 3, P = c.P, u = c.u; for (let i = 0; i < n * 3; i++) at[i] = P[o + i] * u; N.fill(0);
    for (let t = 0; t < T.length; t += 3){ const a = T[t] * 3, b = T[t+1] * 3, d = T[t+2] * 3, ux = at[b] - at[a], uy = at[b+1] - at[a+1], uz = at[b+2] - at[a+2], vx = at[d] - at[a], vy = at[d+1] - at[a+1], vz = at[d+2] - at[a+2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const i of [a, b, d]){ N[i] += x; N[i+1] += y; N[i+2] += z; } }
    const G = geo.attributes.normal.array; for (let i = 0; i < n * 3; i += 3){ const l = Math.hypot(N[i], N[i+1], N[i+2]) || 1; for (let j = 0; j < 3; j++){ G[i+j] = N[i+j] / l; if (two){ G[n * 3 + i + j] = -G[i+j]; at[n * 3 + i + j] = at[i+j] - G[i+j] * q.thick; } } }
    if (c.S){ const s = Math.min(k, c.f - 1) * n; for (let i = 0; i < n; i++) { const v = c.S[s + i] / 200, w = Math.min(v, 1); for (let j = 0; j < 3; j++){ const x = j ? v * (j > 1 ? w ** .9 : w ** .35) : v; col[i * 3 + j] = x; if (two) col[(n + i) * 3 + j] = x * 0.6; } } geo.attributes.color.needsUpdate = true; }      // (the shade in a fold is a little warmer than the cloth)
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; } };
}
// today's hero, as the line-up builds him, with the places of all his joints
function hero(lookIn){
  const T = { cloth: [] }, vis = buildHeroModel(T, lookIn, 'jedi'), group = new THREE.Group(), R = T.rig, at = {}; group.add(vis); for (const m of T.headBare) m.visible = true;
  for (const k of ['darksaberMesh']) if (T[k]) T[k].visible = false; if (T.pistols) T.pistols.L.visible = T.pistols.R.visible = false; if (T.offSaber) T.offSaber.node.visible = false; vis.traverse(o => { if (o.userData.weapon) o.visible = false; });
  for (const n of ['hips', 'waist', 'torso', 'chest', 'head', 'skirt']) at[n] = R[n]; for (const s of ['L', 'R']){ for (const k of ['arm', 'leg']) for (const [n, o] of Object.entries(R[k + s])) if (o && o.isObject3D) at[`${k}${s}.${n}`] = o; for (const [n, o] of Object.entries(R['arm' + s].wr.userData.bodyFingers || {})) at[n] = o; }
  for (const [n, o] of Object.entries(vis.userData.bodyHelpers || {})) at[n] = o; vis.traverse(o => { for (const [n, g] of Object.entries(o.userData.faceJoints || {})) if (!at[n]) at[n] = g; });
  T.saberHand.visible = false; const saber = buildSaberModel(lookIn), hold = new THREE.Group(); hold.add(saber.bladeRoot); saber.bladeRoot.rotation.set(0, 0, 0); group.add(hold); hold.scale.setScalar(1.18); if (T.look.jedi.saber != null) for (const o of [saber.glow.material, saber.light]) o.color.setHex(T.look.jedi.saber);
  const list = [], cloths = new Set((T.cloth || []).map(c => c.mesh)); let k = 0; for (const p of T.headBare) p.traverse(m => { if (m.isMesh && !cloths.has(m) && !(m.material.side === THREE.BackSide && m.material.isMeshBasicMaterial) && !m.userData.mergedHero) list.push(m); });
  const named = []; for (const m of list){ const n = m.geometry.attributes.position.count; let q = k; while (q < D.todayParts.length && D.todayParts[q][1] !== n) q++; if (q < D.todayParts.length){ named.push([D.todayParts[q][0], m]); k = q + 1; } }
  return Object.assign(T, { group, at, hold, named });
}
let M, D, H, clip, len, cache = new Map(); const arr = q => { if (!cache.has(q)) cache.set(q, raw(q)); return cache.get(q); }, up = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3();
function pose(i){
  const c = D.clips[clip], t = D.today[clip], n = c.n, k = Math.min(i, n - 1), g = arr(t.g); len = n;
  const place = [(g[k * 3] - g[0]), 0, g[k * 3 + 2] - g[2]]; for (const o of [M, H]) o.group.position.set(place[0] + o.x, 0, place[2]);
  for (const [j, q] of Object.entries(c.q)){ const o = M.J[j]; if (o) o.quaternion.fromArray(arr(q), k * 4).set(arr(q)[k * 4 + 1], arr(q)[k * 4 + 2], arr(q)[k * 4 + 3], arr(q)[k * 4]); }
  M.J.hips.position.fromArray(arr(c.root), k * 3); M.saberHand.visible = c.armed; const s = arr(c.skirt); M.J.skirt.quaternion.set(s[k * 7], -s[k * 7 + 1], -s[k * 7 + 2], s[k * 7 + 3]); M.J.skirt.scale.set(s[k * 7 + 4], s[k * 7 + 5], s[k * 7 + 6]);      // (the hero is drawn mirrored)
  for (const w of M.worn) w.show(clip, k);
  const l = arr(t.l), e = t.every; e.forEach((n, j) => { const o = H.at[n], p = (k * e.length + j) * 10; if (!o) return; o.position.fromArray(l, p); o.quaternion.set(l[p + 3], l[p + 4], l[p + 5], l[p + 6]); o.scale.set(l[p + 7], l[p + 8], l[p + 9]); });
  H.vis.matrixAutoUpdate = false; H.vis.matrix.fromArray(arr(t.vis), k * 16); H.vis.matrixWorldNeedsUpdate = true;
  H.hold.visible = c.armed; if (c.armed){ const B = arr(t.blade), q = k * 6; a.fromArray(B, q); b.fromArray(B, q + 3); a.set(a.x - g[k * 3], a.y - g[k * 3 + 1], a.z - g[k * 3 + 2]); b.set(b.x - g[k * 3], b.y - g[k * 3 + 1], b.z - g[k * 3 + 2]); b.sub(a).normalize(); H.hold.quaternion.setFromUnitVectors(up, b); H.hold.position.copy(a).addScaledVector(b, -0.175 * 1.18); }
  for (const o of [M, H]) o.group.updateMatrixWorld(true);
}
// a hero's legs as they stand now, in the world: triangles, nine numbers each
function legs(o){
  if (!o.legs){
    const top = o === M ? ['thigh.L', 'thigh.R'].map(n => M.J[n]) : ['L', 'R'].map(s => H.rig['leg' + s].hip || H.rig['leg' + s].th), of = b => { for (let q = b; q; q = q.parent) if (top.includes(q)) return true; return false; }; o.legs = [];
    o.vis.traverse(m => { if (!m.isSkinnedMesh || !m.userData.mergedHero || m.material.side === THREE.BackSide) return; const on = m.skeleton.bones.map(of), I = m.geometry.attributes.skinIndex, W = m.geometry.attributes.skinWeight, ix = m.geometry.index.array, k = i => { let s = 0; for (let j = 0; j < 4; j++) if (on[I.getComponent(i, j)]) s += W.getComponent(i, j); return s > 0.5; }, use = new Map(), T = []; for (let t = 0; t < ix.length; t += 3) if (k(ix[t]) && k(ix[t+1]) && k(ix[t+2])) for (let j = 0; j < 3; j++){ const i = ix[t+j]; if (!use.has(i)) use.set(i, use.size); T.push(use.get(i)); } if (T.length) o.legs.push({ m, use: [...use.keys()], T }); });
  }
  const out = []; for (const { m, use, T } of o.legs){ m.skeleton.update(); const P = new Float32Array(use.length * 3); use.forEach((i, k) => { m.getVertexPosition(i, a); a.applyMatrix4(m.matrixWorld).toArray(P, k * 3); }); for (const i of T) out.push(P[i*3], P[i*3+1], P[i*3+2]); }
  return Float32Array.from(out);
}
const slab = C => { const P = C.pos, W = C.W, out = []; for (let r = 0; r < C.Hn - 1; r++) for (let c = 0; c < W - 1; c++) for (const i of [0, 1, W, 1, W + 1, W]){ const k = (r * W + c + i) * 3; out.push(P[k], P[k+1], P[k+2]); } return Float32Array.from(out); };
// how many squares of a cloth have an edge that goes through one of these triangles
function cut(C, T){
  const P = C.pos, W = C.W, hit = new Uint8Array(W * C.Hn); let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = 0; i < C.n * 3; i += 3){ x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); y0 = Math.min(y0, P[i+1]); y1 = Math.max(y1, P[i+1]); z0 = Math.min(z0, P[i+2]); z1 = Math.max(z1, P[i+2]); }
  const E = []; for (let r = 1; r < C.Hn; r++) for (let c = 0; c < W; c++){ const i = r * W + c; if (c < W - 1) E.push([i, i + 1, [i - W, r < C.Hn - 1 ? i : -1]]); if (r > 1) E.push([i - W, i, [c < W - 1 ? i - W : -1, c ? i - W - 1 : -1]]); }
  for (let t = 0; t < T.length; t += 9){
    const ax = T[t], ay = T[t+1], az = T[t+2], bx = T[t+3], by = T[t+4], bz = T[t+5], cx = T[t+6], cy = T[t+7], cz = T[t+8], tx0 = Math.min(ax, bx, cx), tx1 = Math.max(ax, bx, cx), ty0 = Math.min(ay, by, cy), ty1 = Math.max(ay, by, cy), tz0 = Math.min(az, bz, cz), tz1 = Math.max(az, bz, cz); if (tx0 > x1 || tx1 < x0 || ty0 > y1 || ty1 < y0 || tz0 > z1 || tz1 < z0) continue;
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const [i, j, S] of E){
      const px = P[i*3], py = P[i*3+1], pz = P[i*3+2], qx = P[j*3], qy = P[j*3+1], qz = P[j*3+2]; if ((px < tx0 && qx < tx0) || (px > tx1 && qx > tx1) || (py < ty0 && qy < ty0) || (py > ty1 && qy > ty1) || (pz < tz0 && qz < tz0) || (pz > tz1 && qz > tz1)) continue;
      const dx = qx - px, dy = qy - py, dz = qz - pz, d = nx * dx + ny * dy + nz * dz; if (Math.abs(d) < 1e-14) continue; const s = (nx * (ax - px) + ny * (ay - py) + nz * (az - pz)) / d; if (s < 0 || s > 1) continue;
      const hx = px + dx * s - ax, hy = py + dy * s - ay, hz = pz + dz * s - az, uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, hu = hx * ux + hy * uy + hz * uz, hv = hx * vx + hy * vy + hz * vz, k = uu * vv - uv * uv, g = (vv * hu - uv * hv) / k, h = (uu * hv - uv * hu) / k; if (g < 0 || h < 0 || g + h > 1) continue;
      for (const q of S) if (q >= 0) hit[q] = 1;
    }
  }
  let n = 0; for (const h of hit) n += h; if (C.map) hit.forEach((h, i) => { C.map[i] += h; }); return n;
}
/* WHAT COMES THROUGH WHAT. For each pair [what lies under, what lies over it], the points covered when he stands (from), and how many of them stand out of the cover later on */
const PAIRS = [['tunic', 'tab', 'the tunic through the tabards'], ['tunic|tab|inner', 'obi', 'the tunic and tabards through the sash'], ['obi', 'belt', 'the sash through the belt'], ['body|hands|tunic', 'bracer', 'arms and sleeves through the bracers'], ['trousers', 'shaft|band', 'the trousers through the boots'], ['body', 'tunic|tab|inner', 'his skin through the tunic']];
const stand = m => { const n = m.geometry.attributes.position.count, P = new Float32Array(n * 3); if (m.isSkinnedMesh) m.skeleton.update(); for (let i = 0; i < n; i++){ m.isSkinnedMesh ? m.getVertexPosition(i, a) : a.fromBufferAttribute(m.geometry.attributes.position, i); a.applyMatrix4(m.matrixWorld).toArray(P, i * 3); } return P; };
function layer(o, re){ const ms = o.named.filter(([n]) => new RegExp(`^(${re})`).test(n) && !/film$/.test(n)).map(q => q[1]); return { ms, at(){ const L = ms.map(stand), n = L.reduce((s, q) => s + q.length, 0), P = new Float32Array(n); let k = 0; for (const q of L){ P.set(q, k); k += q.length; } return P; }, T: (() => { const T = []; let k = 0; for (const m of ms){ const ix = m.geometry.index, n = m.geometry.attributes.position.count; if (ix) for (const i of ix.array) T.push(i + k); else for (let i = 0; i < n; i++) T.push(i + k); k += n; } return Uint32Array.from(T); })() }; }
// signed distance of p to triangle t (along its face, out +), or null when p doesn't lie over it
function over1(P, i, O, T, t, sgn, slop){ const A = T[t * 3] * 3, B = T[t * 3 + 1] * 3, C = T[t * 3 + 2] * 3, ux = O[B] - O[A], uy = O[B+1] - O[A+1], uz = O[B+2] - O[A+2], vx = O[C] - O[A], vy = O[C+1] - O[A+1], vz = O[C+2] - O[A+2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return null; const wx = P[i] - O[A], wy = P[i+1] - O[A+1], wz = P[i+2] - O[A+2], uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, wu = wx * ux + wy * uy + wz * uz, wv = wx * vx + wy * vy + wz * vz, k = uu * vv - uv * uv, g = (vv * wu - uv * wv) / k, h = (uu * wv - uv * wu) / k; if (g < -slop || h < -slop || g + h > 1 + slop) return null; return sgn * (wx * nx + wy * ny + wz * nz) / l; }
function cover(o, [un, ov]){
  const U = layer(o, un), O = layer(o, ov); if (!U.ms.length || !O.ms.length) return null; const P = U.at(), Q = O.at(), T = O.T, nt = T.length / 3, cell = 0.05, grid = new Map(), key = (x, y, z) => (x + 500) * 1e6 + (y + 500) * 1e3 + z + 500, sgn = Math.sign(o.vis.matrixWorld.determinant()) || 1;
  for (let t = 0; t < nt; t++){ const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (let j = 0; j < 3; j++) for (let c = 0; c < 3; c++){ const x = Q[T[t * 3 + j] * 3 + c]; lo[c] = Math.min(lo[c], x); hi[c] = Math.max(hi[c], x); } for (let x = Math.floor(lo[0] / cell); x <= Math.floor(hi[0] / cell); x++) for (let y = Math.floor(lo[1] / cell); y <= Math.floor(hi[1] / cell); y++) for (let z = Math.floor(lo[2] / cell); z <= Math.floor(hi[2] / cell); z++){ const k = key(x, y, z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(t); } }
  const pts = [], tris = []; for (let i = 0; i < P.length; i += 3){ const c = [0, 1, 2].map(k => Math.floor(P[i + k] / cell)), near = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++){ const g = grid.get(key(c[0] + x, c[1] + y, c[2] + z)); if (g) for (const t of g) if (!near.includes(t)) near.push(t); } const d = near.map(t => [over1(P, i, Q, T, t, sgn, .02), t]).filter(q => q[0] !== null && Math.abs(q[0]) < .05).sort((x, y) => Math.abs(x[0]) - Math.abs(y[0])); if (!d.length || d[0][0] > -.0002) continue; pts.push(i); tris.push([...new Set([...d.slice(0, 4).map(q => q[1]), ...near.map(t => { const A = T[t*3]*3, B = T[t*3+1]*3, C = T[t*3+2]*3; return [((Q[A]+Q[B]+Q[C])/3-P[i])**2 + ((Q[A+1]+Q[B+1]+Q[C+1])/3-P[i+1])**2 + ((Q[A+2]+Q[B+2]+Q[C+2])/3-P[i+2])**2, t]; }).sort((x, y) => x[0] - y[0]).slice(0, 10).map(q => q[1])])]); }
  return { U, O, pts, tris, T, sgn };
}
function out(c){ const P = c.U.at(), Q = c.O.at(); let n = 0, far = 0; c.pts.forEach((i, k) => { let best = null; for (const t of c.tris[k]){ const d = over1(P, i, Q, c.T, t, c.sgn, .15); if (d !== null && (best === null || Math.abs(d) < Math.abs(best))) best = d; } if (best !== null && best > .0014){ n++; far = Math.max(far, best); } }); return [n, far]; }
window.__stage = {
  build(him, { look = {}, gap = 1.5, back = 0x767b82, floor = 0x868b92, light = [-9, 14, 16], tune = {}, bright = .8 } = {}){
    setSceneGlow(bright);      // the blade's glow eased off as the game does in a bright place (world/atmosphere.js)
    D = him; for (const q of [...window.__items]) scene.remove(q.g); window.__items.length = 0; document.querySelectorAll('body > div').forEach(d => { if (/fixed/.test(d.style.cssText)) d.style.display = 'none'; });
    H = hero(look); M = build(him, look, this.tune = tune || {}); H.x = -gap / 2; M.x = gap / 2; scene.add(H.group, M.group); scene.background = new THREE.Color(back); scene.traverse(o => { if (o.isMesh && o.geometry.type === 'CircleGeometry') o.material.color.setHex(floor); });
    for (const o of [H, M]) o.group.traverse(m => { if (m.isMesh && !m.userData.mergedHero && m.material.side !== THREE.BackSide) m.castShadow = !!m.castShadow; });
    if (sun){ const at = sun.target ? sun.target.position : new THREE.Vector3(); sun.position.set(at.x + light[0], at.y + light[1], at.z + light[2]); this._sun = sun.position.clone(); }
    return { lost: M.lost || 0, parts: M.parts.length, clips: Object.keys(D.clips).map(n => [n, D.clips[n].n]) };
  },
  get him(){ return D; },
  pose(k){ pose(k); },
  start(name, at = 0, settle = 1.5){ clip = name; pose(at); for (const o of [H, M]) settleCloth(o, settle); return len; },
  step(i, dt = 1 / 60){ pose(i); stepWind(dt); for (const o of [H, M]) stepCloth(o, dt, 0.01); },
  show(which){ H.group.visible = which !== 'new'; M.group.visible = which !== 'old'; },
  /* how badly cloth and legs run into each other: the squares of the skirt and the tails that a leg cuts through, and the squares of the tails that the skirt does, out of all of them */
  legs(o){ return legs(o); },
  covers(){ return [H, M].map(o => PAIRS.map(p => cover(o, p))); }, PAIRS, out,
  torn(){ return [H, M].map(o => { const L = legs(o); return o.cloth.map((C, i) => [cut(C, L), i ? cut(C, slab(o.cloth[0])) : 0, (C.W - 1) * (C.Hn - 1)]); }); },
  // how far the skirt stands up over its own top edge where it shows (cm): outside the sash, by the nearest point of that edge. A raised thigh pushes it there when the solids are too full by the hip
  rise(){ return [H, M].map(o => { const C = o.cloth[0], P = C.pos, W = C.W, e = C.anchor.matrixWorld.elements; let most = 0; for (let i = W; i < C.n; i++){
    const x = P[i*3] - e[12], z = P[i*3+2] - e[14], l = Math.hypot(x, z) || 1; let far = 9, k = 0; for (let c = 0; c < W; c++){ const u = P[c*3] - e[12], v = P[c*3+2] - e[14], d = Math.hypot(u - x * .24 / l, v - z * .24 / l); if (d < far){ far = d; k = c; } }
    if (l > Math.hypot(P[k*3] - e[12], P[k*3+2] - e[14]) + .026) most = Math.max(most, P[i*3+1] - P[k*3+1]); } return most * 71; }); },
  // how far down the skirt hangs, of its full length: columns of the front, the sides and the back
  hang(){ return [H, M].map(o => { const C = o.cloth[0], W = C.W, out = [0, 0, 0], n = [0, 0, 0]; for (let c = 0; c < W; c++){ const u = Math.abs(c / (W - 1) * 2 - 1), k = u > .66 ? 0 : u > .33 ? 1 : 2, i = ((C.Hn - 1) * W + c) * 3; out[k] += (C.pos[c * 3 + 1] - C.pos[i + 1]) / (C.tether[(C.Hn - 1) * W + c] * C.scale); n[k]++; } return out.map((x, k) => x / n[k]); }); },
  shoot({ eye, at, fov = 28, follow = true, w, h, turn = 0, q = 0.9 }){
    if (w && (renderer.domElement.width !== w || renderer.domElement.height !== h)){ renderer.setPixelRatio(1); renderer.setSize(w, h, false); composer.setPixelRatio && composer.setPixelRatio(1); composer.setSize(w, h); }
    const z = follow ? M.group.position.z : 0; for (const o of [H, M]){ o.group.rotation.y = turn; o.group.updateMatrixWorld(true); }
    camera.fov = fov; camera.aspect = w / h; camera.updateProjectionMatrix(); camera.position.set(eye[0], eye[1], eye[2] + z); camera.lookAt(at[0], at[1], at[2] + z);
    if (sun){ sun.position.z += z - (this._z || 0); if (sun.target){ sun.target.position.z += z - (this._z || 0); sun.target.updateMatrixWorld(); } this._z = z; }
    composer.render(); return renderer.domElement.toDataURL('image/jpeg', q);
  }, get M(){ return M; }, get H(){ return H; }, scene, THREE,
};
window.__stageReady = true;
