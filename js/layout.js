// Where things are, per home. STAGES: 0 kaldero, 1 lata oven, 2 panaderya.
export const STAGES = [
  { name: 'Lumang Kubo', tool: 'Kaldero sa uling' },
  { name: 'Lumang Kubo', tool: 'Lata oven', cost: 120, level: 2,
    pitch: 'A biscuit tin turned oven. Bigger, faster batches than the kaldero.' },
  { name: 'Panaderya', tool: 'Brick pugon', cost: 500, level: 3,
    pitch: 'Move into a real shop: a brick pugon, Spanish bread, ensaymada and decorations.' },
];

const KUBO = {
  stations: {
    oven0: { x: -2.2, z: -1.3, face: Math.PI, label: 'Cooker' },
    catalog: { x: 0, z: -1.6, face: Math.PI, label: 'Upgrade' },
    pantry: { x: 2.2, z: -1.6, face: Math.PI, label: 'Supplies' },
    counter: { x: 0, z: .1, face: 0, label: 'Table' },
  },
  blockers: [
    [-3.8, -3.4, -3.3, 2.4], [-3.8, 3.4, -3.3, -2.9], // walls
    [-2.8, -1.6, -2.9, -2], [1.5, 3, -2.9, -2.3], [-1.1, 1.1, .7, 1.5],
  ],
  queue: [{ x: 0, z: 2.2 }, { x: -1.3, z: 2.5 }, { x: 1.3, z: 2.7 }],
  ovenTags: [{ x: -2.2, z: -2.4, y: 1.7 }],
  start: { x: 0, z: -.6 },
};
const SHOP = {
  stations: {
    oven0: { x: -4.6, z: -3, face: Math.PI, label: 'Oven' },
    oven1: { x: -2.6, z: -3, face: Math.PI, label: 'Second oven' },
    pantry: { x: 4.3, z: -3.5, face: Math.PI, label: 'Pantry' },
    counter: { x: .1, z: -.15, face: 0, label: 'Counter' },
    catalog: { x: 0, z: -3.5, face: Math.PI, label: 'Decorate' },
  },
  blockers: [
    [-5.6, -1.6, -5, -3.6], [-.9, .9, -5, -4.1], [2.6, 6, -5, -4.1], [-2.6, 2.9, .5, 1.5], [-6, -5.1, -2.4, 1.4],
    [-5.9, 1.55, 4.95, 5.15], [3.85, 6.1, 4.95, 5.15], // front fence
  ],
  queue: [{ x: .1, z: 2.15 }, { x: -1.3, z: 2.35 }, { x: 1.3, z: 2.55 }],
  ovenTags: [{ x: -4.6, z: -4.3, y: 2.45 }, { x: -2.6, z: -4.3, y: 2.45 }],
  start: { x: .1, z: -1.4 },
};
export const layoutFor = stage => (stage >= 2 ? SHOP : KUBO);
