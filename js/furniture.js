// Furniture catalog, meshes and placement rules.
// To add a piece: add one entry to FURNITURE. Meshes are built around their own origin.
// Floor pieces: w x d is the footprint. Wall pieces: w wide, between heights y0 and y1.
import * as THREE from 'three';
import { box, ball, cyl, cone, group, mat, breadMesh } from './kit.js';
import { layoutFor } from './layout.js';

export const CATEGORIES = { functional: 'Functional (gives buffs)', decor: 'Decorative', premium: 'Premium collections' };
// Buffs count placed furniture only, and are capped so more is not always better.
export const BUFFS = {
  capacity: { per: 1, max: 2, text: n => `customers buy up to +${n} bread` },
  storage: { per: 30, max: 60, text: n => `+${n} bread stock` },
  seats: { per: 1, max: 2, text: n => `+${n} customer spot(s)` },
  patience: { per: 20, max: 40, text: n => `+${n}s patience` },
};

const mesh = (g, geo, color, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, color.isMaterial ? color : mat(color));
  m.position.set(x, y, z); g.add(m); return m;
};
const chair = (g, x, ry) => {
  const c = group(g, x, 0, 0, ry);
  box(c, .5, .1, .5, 0x5f8f6a, 0, .48, 0); box(c, .5, .6, .09, 0x5f8f6a, 0, .84, -.22);
  for (const a of [-.18, .18]) for (const b of [-.18, .18]) box(c, .07, .48, .07, 0x8a5636, a, .24, b);
};
const parol = (g, y, anim) => {
  const m = mat(0xffd23f, { emissive: 0xffa022, emissiveIntensity: .6 }), star = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? .24 : .58; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const l = group(g, 0, y, .1);
  mesh(l, new THREE.ExtrudeGeometry(star, { depth: .1, bevelEnabled: true, bevelSize: .04, bevelThickness: .04 }), m);
  mesh(l, new THREE.TorusGeometry(.65, .04, 8, 36), 0xe8584e, 0, 0, .05);
  anim.push(t => { l.rotation.z = Math.sin(t * 1.4) * .07; });
};
const mats = (g, colors) => colors.forEach((c, i) => { cyl(g, 1.3 - i * .3, 1.3 - i * .3, .03 + i * .005, c, 0, .015 + i * .003, 0, 40).scale.z = .75; });

export const FURNITURE = {
  // ----- functional -----
  cabinet: { name: 'Display Cabinet', icon: '🗄️', cat: 'functional', price: 280, level: 2, w: 1.4, d: .6, buff: 'capacity',
    build(g) { box(g, 1.4, .5, .6, 0x8a5636, 0, .25, 0); box(g, 1.3, .7, .5, mat(0xcfe8ef, { transparent: true, opacity: .4 }), 0, .85, 0); box(g, 1.4, .1, .6, 0x8a5636, 0, 1.25, 0);
      for (const x of [-.4, 0, .4]) breadMesh(g, 'pandesal', x, .5, 0, 1); } },
  estante: { name: 'Estante ng Tinapay', icon: '🥖', cat: 'functional', price: 400, level: 2, w: 1.8, d: .8, buff: 'storage',
    build(g) { const wood = 0x8a5636, light = 0xb57a48, glass = mat(0xcfe8ef, { transparent: true, opacity: .2, depthWrite: false });
      box(g, 1.8, .55, .8, wood, 0, .275, 0); for (let i = 0; i < 4; i++) box(g, .34, .36, .03, light, -.6 + i * .4, .29, .41);
      box(g, 1.7, .9, .72, glass, 0, 1, 0); box(g, 1.8, .08, .8, wood, 0, 1.49, 0);
      for (const x of [-.87, .87]) for (const z of [-.37, .37]) box(g, .05, .9, .05, wood, x, 1, z);
      for (const y of [.86, 1.16]) box(g, 1.68, .03, .68, light, 0, y, 0);
      group(g).name = 'stock'; } },
  table: { name: 'Kape Dining Set', icon: '🪑', cat: 'functional', price: 150, level: 1, w: 2.4, d: 1.4, buff: 'seats',
    build(g) { cyl(g, .65, .65, .1, 0xb57a48, 0, .8, 0); cyl(g, .08, .25, .8, 0x7b4b2e, 0, .4, 0); chair(g, -.92, Math.PI / 2); chair(g, .92, -Math.PI / 2);
      cyl(g, .09, .07, .14, 0xfffaf0, -.2, .92, -.1); breadMesh(g, 'pandesal', .25, .86, .15, .9); } },
  clock: { name: 'Wall Clock', icon: '🕰️', cat: 'functional', price: 200, level: 2, wall: true, w: .8, y0: 1.9, y1: 2.7, buff: 'patience',
    build(g) { cyl(g, .36, .36, .08, 0x7b4b2e, 0, 2.3, .05, 24).rotation.x = Math.PI / 2; cyl(g, .3, .3, .1, 0xfffaf0, 0, 2.3, .06, 24).rotation.x = Math.PI / 2;
      box(g, .04, .18, .02, 0x3a2a20, 0, 2.38, .13); box(g, .22, .03, .02, 0x3a2a20, .09, 2.3, .13); } },
  // ----- decorative -----
  halaman: { name: 'Potted Halaman', icon: '🪴', cat: 'decor', price: 40, level: 1, w: .7, d: .7,
    build(g) { cyl(g, .28, .2, .45, 0xc8714f, 0, .23, 0); for (let i = 0; i < 7; i++) { const l = ball(g, .24, i % 2 ? 0x4f9a50 : 0x6fb257, Math.sin(i) * .2, .65 + (i % 3) * .17, Math.cos(i) * .2, .6, 1.2, .3); l.rotation.set(Math.cos(i) * .5, i, -Math.sin(i) * .5); } } },
  bangko: { name: 'Bamboo Bangko', icon: '🎋', cat: 'decor', price: 110, level: 1, w: 2.3, d: .55,
    build(g) { for (let i = 0; i < 4; i++) box(g, 2.3, .09, .13, 0xc9a65a, 0, .5, -.22 + i * .15); for (const x of [-1, 1]) for (const z of [-.2, .2]) cyl(g, .06, .06, .5, 0xa8873f, x, .25, z, 8); } },
  rug: { name: 'Banig Mat', icon: '🧶', cat: 'decor', price: 90, level: 1, w: 2.6, d: 2, flat: true, build(g) { mats(g, [0xd9b36a, 0xc4523c, 0xe9cc85]); } },
  lamp: { name: 'Floor Lamp', icon: '💡', cat: 'decor', price: 100, level: 2, w: .6, d: .6,
    build(g) { cyl(g, .25, .28, .08, 0x5b4033, 0, .04, 0); cyl(g, .035, .035, 1.4, 0x5b4033, 0, .75, 0); cone(g, .32, .36, mat(0xfff0c0, { emissive: 0xffc060, emissiveIntensity: .6 }), 0, 1.55, 0); } },
  fan: { name: 'Electric Fan', icon: '🌀', cat: 'decor', price: 120, level: 1, w: .9, d: .7,
    build(g, anim) { cyl(g, .32, .36, .1, 0x5b8fb0, 0, .05, 0); cyl(g, .05, .05, 1.2, 0xd9d2c3, 0, .65, 0); ball(g, .15, 0x5b8fb0, 0, 1.3, -.08);
      const b = group(g, 0, 1.3, .1); for (let i = 0; i < 3; i++) { const a = group(b); a.rotation.z = i * 2.094; ball(a, .16, 0xa9d3d6, 0, .2, 0, .85, 1.35, .12); }
      mesh(g, new THREE.TorusGeometry(.44, .025, 6, 28), 0xd9d2c3, 0, 1.3, .12); anim.push((t, dt) => { b.rotation.z += dt * 14; }); } },
  muning: { name: 'Muning the Cat', icon: '🐈', cat: 'decor', price: 250, level: 3, w: .7, d: .9,
    build(g, anim) { ball(g, .27, 0xf2a24e, 0, .25, 0, 1, .95, 1.2); ball(g, .21, 0xf6b060, 0, .55, .2);
      for (const x of [-.12, .12]) { cone(g, .08, .16, 0xf2a24e, x, .77, .19, 4); ball(g, .028, 0x2a1b14, x * .7, .58, .4); }
      const tail = group(g, 0, .15, -.3); for (let i = 0; i < 5; i++) ball(tail, .075, 0xf2a24e, i * .09, i * i * .012, -i * .03); anim.push(t => { tail.rotation.y = Math.sin(t * 2.3) * .5; }); } },
  shelf: { name: 'Jar Shelf', icon: '🫙', cat: 'decor', price: 130, level: 1, wall: true, w: 1.8, y0: 1.5, y1: 2.15,
    build(g) { box(g, 1.8, .09, .4, 0x8a5636, 0, 1.6, .2); [0xd9a05b, 0xe8584e, 0x8fcf7a, 0xf2c14e].forEach((c, i) => { cyl(g, .17, .17, .36, c, -.66 + i * .44, 1.83, .2); cyl(g, .18, .18, .07, 0xc4523c, -.66 + i * .44, 2.05, .2); }); } },
  radio: { name: 'Old Radio', icon: '📻', cat: 'decor', price: 140, level: 2, wall: true, w: 1, y0: 1.95, y1: 2.9,
    build(g) { box(g, .9, .06, .4, 0x8a5636, 0, 2, .2); box(g, .7, .42, .3, 0xa45f3c, 0, 2.25, .2); ball(g, .14, 0x3f322a, -.15, 2.25, .36, 1, 1, .3); cyl(g, .012, .012, .55, 0xd9d2c3, .25, 2.7, .2, 5).rotation.z = -.5; } },
  banderitas: { name: 'Banderitas', icon: '🎏', cat: 'decor', price: 100, level: 1, wall: true, w: 4, y0: 3.06, y1: 3.42,
    build(g, anim) { const f = []; for (let i = 0; i < 9; i++) { const c = cone(g, .16, .34, [0xe8584e, 0xf2c14e, 0x4f8fc0, 0x6fae62, 0xf08ab0][i % 5], -1.8 + i * .45, 3.27 - Math.sin(i / 8 * Math.PI) * .12, .2, 3); c.rotation.x = Math.PI; c.scale.z = .15; f.push(c); }
      anim.push(t => f.forEach((c, i) => { c.rotation.z = Math.sin(t * 3 + i * .7) * .14; })); } },
  // ----- premium: looks only, never a buff -----
  parol: { name: 'Parol', icon: '⭐', cat: 'premium', set: 'Pasko', price: 450, level: 3, wall: true, w: .9, y0: 2.45, y1: 3.38, build(g, anim) { const s = group(g, 0, 2.95, 0); s.scale.setScalar(.6); parol(s, 0, anim); } },
  xmasrug: { name: 'Pasko Rug', icon: '🎄', cat: 'premium', set: 'Pasko', price: 380, level: 3, w: 2.6, d: 2, flat: true, build(g) { mats(g, [0x2f6b45, 0xc4343c, 0xf2c14e]); } },
  capizlamp: { name: 'Capiz Lamp', icon: '🏮', cat: 'premium', set: 'Capiz', price: 500, level: 4, w: .7, d: .7,
    build(g) { cyl(g, .28, .32, .1, 0x7b4b2e, 0, .05, 0); cyl(g, .05, .05, 1, 0x7b4b2e, 0, .55, 0); ball(g, .34, mat(0xfff3cf, { emissive: 0xffd58a, emissiveIntensity: .7 }), 0, 1.3, 0); mesh(g, new THREE.TorusGeometry(.35, .025, 6, 24), 0x7b4b2e, 0, 1.3, 0); } },
};

// ---------- placement ----------
export const SNAP = .5;
export const WALL = { back: -4.98, left: -5.98 };
// Wall space already taken: [wall (0 back, 1 left), from, to, y0, y1]
const WALL_FIXED = [
  [0, -5.6, -1.6, 0, 2.42], [0, .9, 2.6, 1.4, 2.8], [0, 2.75, 5.9, 0, 2.4], [0, 3, 3.8, 2.35, 3.15],
  [1, 1.9, 3.9, 1.6, 3.05], [1, -2, 1, 2.35, 3.05],
];
export const quarter = r => ((r % 4) + 4) % 4;
export function rectOf(it) {
  const f = FURNITURE[it.id], odd = quarter(it.r) % 2;
  const w = odd ? f.d : f.w, d = odd ? f.w : f.d;
  return [it.x - w / 2, it.x + w / 2, it.z - d / 2, it.z + d / 2];
}
const cross = (a, b) => a[0] < b[1] - .01 && a[1] > b[0] + .01 && a[2] < b[3] - .01 && a[3] > b[2] + .01;
// Keep the door path, queue and work spots free.
function clearZones() {
  const L = layoutFor(2), spot = (p, s) => [p.x - s, p.x + s, p.z - s, p.z + s];
  return [[2.4, 3, 1.7, 5.3], ...L.queue.map(p => spot(p, .3)), ...Object.entries(L.stations).filter(([k]) => k !== 'sakay').map(([, p]) => spot(p, .25))];
}
export function fits(it, all) {
  const f = FURNITURE[it.id], others = all.filter(o => o.placed && o.uid !== it.uid);
  if (f.wall) {
    const a = it.x - f.w / 2, b = it.x + f.w / 2, side = it.r;
    if (side ? (a < -5 || b > 4.9) : (a < -5.9 || b > 5.9)) return false;
    const taken = [...WALL_FIXED, ...others.filter(o => FURNITURE[o.id].wall).map(o => { const g = FURNITURE[o.id]; return [o.r, o.x - g.w / 2, o.x + g.w / 2, g.y0, g.y1]; })];
    return !taken.some(([s, c, d, y0, y1]) => s === side && a < d - .01 && b > c + .01 && f.y0 < y1 && f.y1 > y0);
  }
  const r = rectOf(it);
  if (r[0] < -6 || r[1] > 6 || r[2] < -5 || r[3] > 6.6) return false;
  if (!f.flat && (layoutFor(2).blockers.some(b => cross(r, b)) || clearZones().some(z => cross(r, z)))) return false;
  if (others.some(o => { const g = FURNITURE[o.id]; return !g.wall && !g.flat === !f.flat && cross(r, rectOf(o)); })) return false;
  return f.flat || reachable([...others, it]);
}
// Nothing may wall off a work spot.
export function reachable(items) {
  const L = layoutFor(2), g = L.grid, C = .4, m = .22;
  const solid = [...L.blockers, ...items.filter(i => !FURNITURE[i.id].wall && !FURNITURE[i.id].flat).map(rectOf)];
  const free = (x, z) => x >= g.minx && x <= g.maxx && z >= g.minz && z <= g.maxz && !solid.some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m);
  const start = [Math.round((L.start.x - g.minx) / C), Math.round((L.start.z - g.minz) / C)];
  const seen = new Set([start.join()]), q = [start];
  for (let i = 0; i < q.length; i++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const n = [q[i][0] + dx, q[i][1] + dz];
    if (!seen.has(n.join()) && free(g.minx + n[0] * C, g.minz + n[1] * C)) { seen.add(n.join()); q.push(n); }
  }
  const points = q.map(([x, z]) => [g.minx + x * C, g.minz + z * C]);
  return [...Object.values(L.stations), ...L.queue].every(s => points.some(([x, z]) => Math.hypot(x - s.x, z - s.z) < .8));
}
export function findSpot(it, all) {
  const f = FURNITURE[it.id];
  if (f.wall) {
    for (const r of [0, 1]) for (let x = -5.5; x <= 5.5; x += SNAP) if (fits({ ...it, x, z: 0, r }, all)) return { x, z: 0, r };
    return null;
  }
  const cells = [];
  for (let x = -5.5; x <= 5.5; x += SNAP) for (let z = -4; z <= 4.5; z += SNAP) cells.push([x, z]);
  cells.sort((a, b) => Math.hypot(a[0], a[1] - 3) - Math.hypot(b[0], b[1] - 3));
  for (const [x, z] of cells) if (fits({ ...it, x, z, r: 0 }, all)) return { x, z, r: 0 };
  return null;
}

// ---------- 3D objects ----------
export function createFurnitureLayer(parent) {
  const root = group(parent), objects = new Map(); // uid -> { g, anim, id }
  function pose(g, it) {
    if (FURNITURE[it.id].wall) { g.position.set(it.r ? WALL.left : it.x, 0, it.r ? it.x : WALL.back); g.rotation.y = it.r ? Math.PI / 2 : 0; }
    else { g.position.set(it.x, 0, it.z); g.rotation.y = it.r * Math.PI / 2; }
  }
  function sync(items) {
    const keep = new Set();
    for (const it of items) {
      if (!it.placed || !FURNITURE[it.id]) continue;
      keep.add(it.uid);
      let o = objects.get(it.uid);
      if (!o) {
        const g = group(root), anim = [];
        // For wall pieces x runs along the wall; the left wall is mirrored by its rotation.
        FURNITURE[it.id].build(g, anim);
        g.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; m.userData.uid = it.uid; });
        objects.set(it.uid, (o = { g, anim }));
      }
      pose(o.g, it);
    }
    for (const [uid, o] of objects) if (!keep.has(uid)) { root.remove(o.g); objects.delete(uid); }
  }
  return { root, sync, pose, objects, update: (t, dt) => objects.forEach(o => o.anim.forEach(f => f(t, dt))) };
}
