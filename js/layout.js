// Where things are, per home. STAGES: 0 kaldero, 1 lata oven, 2 panaderya.
export const STAGES = [
  { name: 'Lumang Kubo', tool: 'Kaldero sa uling' },
  { name: 'Lumang Kubo', tool: 'Lata oven', cost: 200, level: 2,
    pitch: 'A biscuit tin turned oven. Bigger, faster batches than the kaldero.' },
  { name: 'Panaderya', tool: 'Brick pugon', cost: 1000, level: 4,
    pitch: 'Move into a real shop: a brick pugon, Spanish bread, ensaymada and decorations.' },
];

import { VENDORS, TOWNSFOLK } from './town.js';

const HOME_GRID = { minx: -5.7, minz: -4.6, maxx: 8.8, maxz: 6.7 };
const PARKED = [7.7, 11.1, 4.2, 5.65]; // the jeepney
const SAKAY = { x: 8.4, z: 6.2, face: Math.PI, label: 'Ride to the bayan' };
const OX = 100;
const BAYAN = {
  grid: { minx: OX - 13, minz: -8, maxx: OX + 13, maxz: 9 },
  stations: {
    uwi: { x: OX, z: 8.8, face: 0 },
    ...Object.fromEntries(Object.entries(VENDORS).map(([id, v]) => ['stall_' + id, { x: OX + v.x, z: -1.9, face: Math.PI }])),
    ...Object.fromEntries(Object.entries(TOWNSFOLK).map(([id, p]) => ['talk_' + id, { x: OX + p.x + .55, z: p.z + .75, face: -2.5 }])),
  },
  blockers: [
    [OX - 9.3, OX - 4.7, -3.3, 1.3], // monument
    [OX + 1, OX + 11.4, -4.6, -2.55], // stalls
    [OX - 2.3, OX - .5, -6.6, -5.9],
    ...Object.values(TOWNSFOLK).map(p => [OX + p.x - .15, OX + p.x + .15, p.z - .15, p.z + .15]),
  ],
  queue: [], ovenTags: [], start: { x: OX + 3.2, z: 7.4 },
};
const KUBO = {
  grid: HOME_GRID,
  stations: {
    oven0: { x: -2.2, z: -1.3, face: Math.PI, label: 'Cooker' },
    catalog: { x: 0, z: -1.6, face: Math.PI, label: 'Upgrade' },
    pantry: { x: 2.2, z: -1.6, face: Math.PI, label: 'Supplies' },
    counter: { x: 0, z: .1, face: 0, label: 'Table' },
    sakay: SAKAY,
  },
  blockers: [
    [-3.8, -3.4, -3.3, 2.4], [-3.8, 3.4, -3.3, -2.9], // walls
    [-2.8, -1.6, -2.9, -2], [1.5, 3, -2.9, -2.3], [-1.1, 1.1, .7, 1.5], PARKED,
  ],
  queue: [{ x: 0, z: 2.2 }, { x: -1.3, z: 2.5 }, { x: 1.3, z: 2.7 }],
  ovenTags: [{ x: -2.2, z: -2.4, y: 1.7 }],
  start: { x: 0, z: -.6 },
};
const SHOP = {
  grid: HOME_GRID,
  stations: {
    oven0: { x: -4.6, z: -3, face: Math.PI, label: 'Oven' },
    oven1: { x: -2.6, z: -3, face: Math.PI, label: 'Second oven' },
    pantry: { x: 4.3, z: -3.5, face: Math.PI, label: 'Pantry' },
    counter: { x: .1, z: -.15, face: 0, label: 'Counter' },
    catalog: { x: 0, z: -3.5, face: Math.PI, label: 'Decorate' },
    sakay: SAKAY,
  },
  blockers: [
    [-5.6, -1.6, -5, -3.6], [-.9, .9, -5, -4.1], [2.6, 6, -5, -4.1], [-2.6, 2.9, .5, 1.5], [-6, -5.1, -2.4, 1.4],
    [-5.9, 1.55, 4.95, 5.15], [3.85, 6.1, 4.95, 5.15], // front fence
    PARKED,
  ],
  queue: [{ x: .1, z: 2.15 }, { x: -1.3, z: 2.35 }, { x: 1.3, z: 2.55 }],
  // Spots opened up by dining sets.
  extraQueue: [{ x: -2.6, z: 2.5 }, { x: -3.9, z: 2.5 }],
  ovenTags: [{ x: -4.6, z: -4.3, y: 2.45 }, { x: -2.6, z: -4.3, y: 2.45 }],
  start: { x: .1, z: -1.4 },
};
export const layoutFor = (stage, area = 'home') => (area === 'bayan' ? BAYAN : stage >= 2 ? SHOP : KUBO);
export const RETURN_AT = { x: SAKAY.x, z: SAKAY.z };
