// The panaderya's own equipment: where each piece sits, and how moving it moves
// its work spot, its collision box and the customer queue.
import { layoutFor } from './layout.js';
import { FURNITURE, rectOf, reachable } from './furniture.js';

// home: original spot. rect: footprint around it. spot: where the baker stands.
export const FIXTURES = {
  counter: { name: 'Selling Counter', home: [.15, 1], rect: [-2.75, 2.75, -.5, .5], station: 'counter', spot: [-.05, -1.15] },
  oven0: { name: 'Pugon', home: [-4.6, -4.3], rect: [-1, 1, -.7, .7], station: 'oven0', spot: [0, 1.3] },
  oven1: { name: 'Second Pugon', home: [-2.6, -4.3], rect: [-1, 1, -.7, .7], station: 'oven1', spot: [0, 1.3] },
  table: { name: 'Work Table', home: [0, -4.55], rect: [-.9, .9, -.45, .45], station: 'catalog', spot: [0, 1.05] },
  pantry: { name: 'Pantry', home: [4.3, -4.6], rect: [-1.7, 1.7, -.4, .5], station: 'pantry', spot: [0, 1.1] },
};

const shop = layoutFor(2);
const fixed = shop.blockers.slice(4); // fences and the parked jeepney
const queues = [shop.queue, shop.extraQueue].map(list => list.map(p => ({ ...p })));

export const spotOf = (moved, id) => {
  const [x, z] = FIXTURES[id].home;
  return { x, z, ...moved?.[id] };
};
export const rectAt = (id, { x, z }) => {
  const [a, b, c, d] = FIXTURES[id].rect;
  return [x + a, x + b, z + c, z + d];
};

export function applyFixtures(moved) {
  shop.blockers = [...Object.keys(FIXTURES).map(id => rectAt(id, spotOf(moved, id))), ...fixed];
  for (const [id, f] of Object.entries(FIXTURES)) {
    const at = spotOf(moved, id);
    Object.assign(shop.stations[f.station], { x: at.x + f.spot[0], z: at.z + f.spot[1] });
  }
  const c = spotOf(moved, 'counter'), [cx, cz] = FIXTURES.counter.home;
  [shop.queue, shop.extraQueue].forEach((list, n) => list.forEach((p, i) => Object.assign(p, { x: queues[n][i].x + c.x - cx, z: queues[n][i].z + c.z - cz })));
  shop.ovenTags.forEach((tag, i) => {
    const at = spotOf(moved, 'oven' + i);
    Object.assign(tag, { x: at.x, z: at.z });
  });
}

const cross = (a, b) => a[0] < b[1] - .01 && a[1] > b[0] + .01 && a[2] < b[3] - .01 && a[3] > b[2] + .01;

export function fitsFixture(id, at, moved, furniture) {
  const r = rectAt(id, at);
  if (r[0] < -6 || r[1] > 6 || r[2] < -5.05 || r[3] > 5) return false;
  if (cross(r, [2.4, 3, 1.7, 5.3])) return false; // keep the doorway clear
  if (Object.keys(FIXTURES).some(o => o !== id && cross(r, rectAt(o, spotOf(moved, o))))) return false;
  const solid = furniture.filter(i => i.placed && FURNITURE[i.id] && !FURNITURE[i.id].wall && !FURNITURE[i.id].flat);
  if (solid.some(i => cross(r, rectOf(i)))) return false;
  applyFixtures({ ...moved, [id]: at });
  const inFurniture = p => solid.some(i => cross([p.x - .25, p.x + .25, p.z - .25, p.z + .25], rectOf(i)));
  const ok = ![...Object.values(shop.stations), ...shop.queue].some(inFurniture) && reachable(furniture.filter(i => i.placed));
  applyFixtures(moved);
  return ok;
}
