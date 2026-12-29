// The kubo you set up yourself: Lola's things can go wherever you like.
import { layoutFor } from './layout.js';

// front: where you stand, measured from the item (negative = behind it)
export const ITEMS = {
  kaldero: { name: 'Kaldero', w: 1, d: 1, station: 'oven0', label: 'Cooker', front: 1.1 },
  crates: { name: 'Supply crates', w: 1.5, d: .7, station: 'pantry', label: 'Supplies', front: .9 },
  mesa: { name: 'Selling table', w: 2, d: .8, station: 'counter', label: 'Table', front: -.9 },
  banig: { name: 'Banig (your bed)', w: 1.6, d: 1, flat: true, station: 'bed', label: 'Sleep', front: .9 },
  halaman: { name: 'Lola’s halaman', w: .6, d: .6 },
  rug: { name: 'Woven mat', w: 2, d: 1.5, flat: true },
};
const DEFAULTS = { kaldero: [-2, -2], crates: [2, -2.5], mesa: [0, 1], banig: [2.5, .5], halaman: [-3, 2], rug: [-1.5, -.5] };
export const newKubo = placed => Object.entries(DEFAULTS).map(([id, [x, z]]) => ({ uid: id, id, x, z, r: 0, placed }));

const turn = (r, x, z) => [[x, z], [z, -x], [-x, -z], [-z, x]][((r % 4) + 4) % 4];
const at = (it, x, z) => { const [a, b] = turn(it.r, x, z); return { x: it.x + a, z: it.z + b }; };
export function rectOf(it) {
  const f = ITEMS[it.id], odd = it.r % 2, w = odd ? f.d : f.w, d = odd ? f.w : f.d;
  return [it.x - w / 2, it.x + w / 2, it.z - d / 2, it.z + d / 2];
}
const stationOf = it => { const f = ITEMS[it.id]; return { ...at(it, 0, f.front), face: it.r * Math.PI / 2 + (f.front > 0 ? Math.PI : 0), label: f.label }; };
const queueOf = it => [at(it, 0, 1.1), at(it, -1.2, 1.4), at(it, 1.2, 1.6)];

const BASE = layoutFor(0), FIXED = [...BASE.blockers.slice(0, 2), [-.4, 1.2, -2.9, -2.3], BASE.blockers.at(-1)];
const solid = items => [...FIXED, ...items.filter(i => i.placed && !ITEMS[i.id].flat).map(rectOf)];

// Point the kubo's stations, queue and collisions at wherever things stand now.
export function syncHome(items) {
  const L = BASE, placed = items.filter(i => i.placed);
  L.stations = { catalog: { x: 0, z: -1.6, face: Math.PI, label: 'Upgrade' }, sakay: L.stations.sakay };
  L.queue = []; L.ovenTags = [{ x: 0, z: 0, y: -9 }];
  for (const it of placed) {
    const f = ITEMS[it.id];
    if (f.station) L.stations[f.station] = stationOf(it);
    if (it.id === 'mesa') L.queue = queueOf(it);
    if (it.id === 'kaldero') L.ovenTags = [{ x: it.x, z: it.z, y: 1.7 }];
  }
  L.blockers = solid(items);
}

export function fitsHome(next, all) {
  const items = [...all.filter(i => i.uid !== next.uid), { ...next, placed: true }].filter(i => i.placed);
  const r = rectOf(next), flat = !!ITEMS[next.id].flat;
  if (r[0] < -3.5 || r[1] > 3.5 || r[2] < -3 || r[3] > 2.6) return false;
  const cross = b => r[0] < b[1] - .01 && r[1] > b[0] + .01 && r[2] < b[3] - .01 && r[3] > b[2] + .01;
  if (FIXED.some(cross) || items.some(o => o.uid !== next.uid && !!ITEMS[o.id].flat === flat && cross(rectOf(o)))) return false;
  // every work spot must stay walkable from the middle of the room
  const walls = solid(items), C = .25;
  const free = (x, z) => x > -3.3 && x < 5 && z > -2.8 && z < 5 && !walls.some(([a, b, c, d]) => x > a - .2 && x < b + .2 && z > c - .2 && z < d + .2);
  const seen = new Set(), q = [[0, -1.6]], reached = [];
  for (let i = 0; i < q.length; i++) {
    const [x, z] = q[i]; reached.push(q[i]);
    for (const [dx, dz] of [[C, 0], [-C, 0], [0, C], [0, -C]]) {
      const n = [x + dx, z + dz], k = n.join();
      if (!seen.has(k) && free(...n)) { seen.add(k); q.push(n); }
    }
  }
  const spots = items.flatMap(i => [...(ITEMS[i.id].station ? [stationOf(i)] : []), ...(i.id === 'mesa' ? queueOf(i) : [])]);
  return spots.every(s => reached.some(([x, z]) => Math.hypot(x - s.x, z - s.z) < .4));
}
