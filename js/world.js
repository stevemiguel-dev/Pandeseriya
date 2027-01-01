// The scene: bakery interior, street, neighbors' houses, decor and lighting.
// Layout: floor x -6..6, z -5..5. Back walls at -x and -z, front cut away toward camera.
import * as THREE from 'three';
import { box, ball, cyl, cone, group, mat, textPanel, breadMesh } from './kit.js';
import { PAINTS, RECIPES } from './data.js';

import { buildKubo } from './kubo.js';
import { buildBayan } from './bayan.js';
import { applyFixtures, spotOf } from './fixtures.js';
import { makeJeepney } from './jeepney.js';
import { passBy } from './audio.js';
import { createFurnitureLayer } from './furniture.js';

export function buildWorld(scene) {
  const root = group(scene);
  const animated = [], pickables = [];
  const wallMat = mat(PAINTS.cream.hex, {});
  const shop = group(root);
  const tag = (g, id) => { g.traverse(o => (o.userData.station = id)); pickables.push(g); return g; };

  // ---------- ground & street ----------
  box(root, 116, .4, 116, 0x9cc46c, 0, -.3, 0, 0);
  box(root, 116, .06, 4.8, 0x8d8780, 0, -.09, 9.3, 0);
  for (let x = -56; x < 57; x += 2.4) box(root, 1.1, .02, .14, 0xf2e3a6, x, -.05, 9.3, 0);
  box(root, 116, .1, 1.7, 0xd8c6a5, 0, -.07, 6, .03);
  box(root, 4.6, .1, 2.2, 0xd8c6a5, 9.2, -.071, 5.05, .03); // jeepney parking
  // floor: warm tiles
  for (let i = 0; i < 12; i++) for (let j = 0; j < 10; j++)
    box(shop, .98, .1, .98, (i + j) % 2 ? 0xd9a873 : 0xe6bd89, -5.5 + i, -.05, -4.5 + j, .02);

  // ---------- walls ----------
  box(shop, 12.4, 3.4, .3, wallMat, 0, 1.7, -5.15);
  box(shop, .3, 3.4, 10, wallMat, -6.15, 1.7, 0);
  box(shop, 12.4, .7, .34, 0xa86f46, 0, .35, -5.14);
  box(shop, .34, .7, 10, 0xa86f46, -6.14, .35, 0);
  box(shop, 12.8, .22, .5, 0x8a5636, 0, 3.45, -5.15);
  box(shop, .5, .22, 10.2, 0x8a5636, -6.15, 3.45, .1);
  // low front fence, gap at the door (x 1.6..3.8)
  for (let x = -5.8; x <= 6; x += .42) if (x < 1.5 || x > 3.9) box(shop, .1, .5, .1, 0xc79a5e, x, .25, 5.05, .04);
  box(shop, 7.4, .09, .14, 0x9b6c3f, -2.25, .52, 5.05);
  box(shop, 2, .09, .14, 0x9b6c3f, 4.95, .52, 5.05);
  for (const x of [1.55, 3.85]) { cyl(shop, .11, .13, 1, 0x8a5636, x, .5, 5.05); ball(shop, .15, 0xf2c14e, x, 1.08, 5.05); }

  // capiz windows
  const capiz = (p, x, y, z, ry, w = 1.8, h = 1.3) => {
    const g = group(p, x, y, z, ry);
    box(g, w + .2, h + .2, .08, 0x7b4b2e);
    const glow = mat(0xfff3cf, { emissive: 0xffd58a, emissiveIntensity: .15 });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++)
      box(g, w / 4 - .05, h / 3 - .05, .04, glow, -w / 2 + w / 8 + i * w / 4, -h / 2 + h / 6 + j * h / 3, .06, .01);
    box(g, w + .5, .1, .3, 0x9b6c3f, 0, -h / 2 - .14, .08);
    return glow;
  };
  const windowMats = [capiz(shop, 1.75, 2.1, -4.98, 0, 1.5), capiz(shop, -5.98, 2.3, 2.9, Math.PI / 2)];
  // signboard
  box(shop, 4.4, .95, .14, 0x7b4b2e, -.9, 3.95, -5.1);
  textPanel(shop, 'PANDESERYA', 4.1, .75, '#fff1cf', '#8a3f24', -.9, 3.95, -5.02);
  // menu chalkboard
  const menu = textPanel(shop, 'Mainit na Pandesal ₱5', 3, .6, '#3f5a48', '#fdf3d6', 0, 0, 0);
  menu.position.set(-5.98, 2.7, -.5); menu.rotation.y = Math.PI / 2;
  // wall clock
  const clock = group(shop, 3.4, 2.75, -4.95);
  const face = cyl(clock, .36, .36, .08, 0x7b4b2e, 0, 0, 0, 24); face.rotation.x = Math.PI / 2;
  const dial = cyl(clock, .3, .3, .1, 0xfffaf0, 0, 0, 0, 24); dial.rotation.x = Math.PI / 2;
  const hand = (len, w) => { const g = group(clock, 0, 0, .07); box(g, w, len, .02, 0x3a2a20, 0, len / 2, 0, .005); return g; };
  const hourHand = hand(.15, .04), minHand = hand(.23, .025);

  // ---------- cookers: fire, smoke and finished bread ----------
  function cooker(g, fire, vent, readyY) {
    const ready = group(g, 0, readyY, .2);
    const smoke = [0, 1, 2].map(() => ball(g, .16, mat(0xffffff, { transparent: true, opacity: .5 }), vent.x, vent.y, vent.z));
    smoke.forEach(s => (s.castShadow = false));
    let shown = null;
    return (o, t, now) => {
      const baking = o && now < o.end;
      fire.emissiveIntensity = baking ? .9 + Math.sin(t * 13) * .25 : o ? .35 : 0;
      smoke.forEach((s, n) => {
        const k = (t * .45 + n / 3) % 1;
        s.visible = !!baking; s.position.set(vent.x + k * .35, vent.y + k * 1.1, vent.z); s.scale.setScalar(.5 + k);
        s.material.opacity = .6 * (1 - k);
      });
      const want = o && !baking ? o.recipe : null;
      if (want !== shown) {
        ready.clear(); shown = want;
        if (want) for (let n = 0; n < 3; n++) breadMesh(ready, want, -.35 + n * .35, 0, .3, 1.4);
      }
      ready.position.y = readyY + Math.sin(t * 4) * .07;
    };
  }

  // ---------- ovens (pugon) ----------
  const ovens = [-4.6, -2.6].map((x, i) => {
    const g = group(shop, x, 0, -4.3);
    const body = group(g);
    box(body, 1.7, 1.15, 1.2, 0xc4664a, 0, .58, 0, .12);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++)
      box(body, .34, .18, .03, r % 2 ^ c % 2 ? 0xb4573e : 0xd1765a, -.58 + c * .39, .18 + r * .25, .61, .02);
    ball(body, .85, 0xd9896a, 0, 1.12, 0, 1, .62, .72);
    const fire = mat(0x3b2018, { emissive: 0xff7a1a, emissiveIntensity: 0 });
    box(body, .9, .55, .08, 0x4a2f25, 0, .72, .63, .2);
    box(body, .72, .4, .06, fire, 0, .72, .67, .15);
    cyl(body, .17, .2, 1.1, 0x9a4f3a, .45, 1.85, -.3);
    tag(g, 'oven' + i);
    return { g, update: cooker(body, fire, { x: .45, y: 2.45, z: -.3 }, 1.65) };
  });
  const oven2Slot = group(shop, -2.6, 0, -4.3);
  box(oven2Slot, 1.7, .08, 1.2, 0xb08a62, 0, .04, 0);
  textPanel(oven2Slot, 'Oven 2: buy in Decorate', 1.5, .35, '#f6e3bf', '#7b4b2e', 0, .35, .6);

  // ---------- work table with dough (opens Decorate) ----------
  const table = group(shop, 0, 0, -4.55);
  box(table, 1.7, .14, .85, 0xb57a48, 0, .9, 0);
  for (const x of [-.72, .72]) for (const z of [-.3, .3]) box(table, .12, .85, .12, 0x8a5636, x, .43, z);
  ball(table, .24, 0xf3ddb0, -.35, 1.06, 0, 1.2, .65, 1);
  const pin = cyl(table, .07, .07, .65, 0xd9a86c, .3, 1.04, .1); pin.rotation.z = Math.PI / 2; pin.rotation.y = .5;
  box(table, .4, .06, .3, 0x5f8f6a, .5, 1, -.2);
  tag(table, 'catalog');

  // ---------- pantry ----------
  const pantry = group(shop, 4.3, 0, -4.6);
  box(pantry, 3, 2.3, .14, 0x8a5636, 0, 1.15, -.3);
  for (const x of [-1.5, 1.5]) box(pantry, .14, 2.3, .8, 0x9b6c3f, x, 1.15, 0);
  for (const y of [.12, .85, 1.55, 2.3]) box(pantry, 3.1, .1, .8, 0xb57a48, 0, y, 0);
  for (const x of [-1, -.25]) { ball(pantry, .32, 0xf1e6cc, x, .45, .05, 1, 1.1, .8); ball(pantry, .12, 0xd9c9a3, x, .8, .05); }
  for (let i = 0; i < 4; i++) { cyl(pantry, .2, .2, .42, [0xf6f2e6, 0xf0c36a, 0xe9dcc2, 0xf2d98a][i], -1.05 + i * .7, 1.12, 0); cyl(pantry, .22, .22, .08, 0xc4523c, -1.05 + i * .7, 1.37, 0); }
  for (const x of [-.95, -.45, .05]) { ball(pantry, .2, 0x7a5230, x, 1.79, .05); }
  box(pantry, .6, .3, .4, 0xf4cf4d, .85, 1.75, 0);
  ball(pantry, .3, 0xf1e6cc, .8, .45, .05, 1.2, 1.05, .8);
  tag(pantry, 'pantry');

  // ---------- counter with display ----------
  const counter = group(shop, .15, 0, 1);
  box(counter, 5.4, .92, .9, 0xc98d55, 0, .46, 0);
  for (let i = 0; i < 9; i++) box(counter, .48, .66, .05, 0xdda96c, -2.36 + i * .59, .46, .46, .02);
  box(counter, 5.6, .14, 1.05, 0x8a5636, 0, .99, 0);
  const trays = group(counter);
  [-1.85, -.75].concat([.95, 2.05]).forEach(x => box(trays, .95, .08, .7, 0xe9e1cf, x, 1.1, 0, .03));
  const till = group(counter, .1, 1.06, -.1);
  box(till, .5, .25, .4, 0x5f8f6a, 0, .12, 0); box(till, .36, .2, .08, 0x3f5a48, 0, .34, -.08);
  const display = group(counter);
  tag(counter, 'counter');

  const fixtures = { counter, table, pantry, oven0: ovens[0].g, oven1: ovens[1].g };
  let lastStock = '';
  function showStock(bread) {
    const cases = [...furniture.objects.values()].map(o => o.g.getObjectByName('stock')).filter(Boolean);
    const key = JSON.stringify(bread) + cases.map(c => c.uuid);
    if (key === lastStock) return;
    lastStock = key; display.clear(); kubo.tray.clear();
    let k = 0;
    for (const id of Object.keys(RECIPES)) for (let n = 0; n < Math.min(bread[id], 6) && k < 10; n++, k++)
      breadMesh(kubo.tray, id, (k % 4) * .17 - .26, Math.floor(k / 8) * .1, Math.floor((k % 8) / 4) * .2 - .1, .75);
    // Display cases are filled first (30 each); the rest stays on the counter and shelf.
    cases.forEach(c => c.clear());
    const left = { ...bread };
    let used = 0;
    for (const id of Object.keys(RECIPES)) for (; left[id] > 0 && used < cases.length * 30; left[id]--, used++) {
      const c = cases[Math.floor(used / 30)], n = used % 30;
      breadMesh(c, id, -.64 + (n % 5) * .32, [.57, .9, 1.2][Math.floor(n / 10)], Math.floor(n / 5) % 2 ? .16 : -.16, .85);
    }
    cases.forEach(c => c.traverse(m => (m.userData.uid = c.parent.children[0].userData.uid)));
    const slots = [-1.85, -.75, .95, 2.05];
    Object.keys(RECIPES).filter(id => left[id] > 0).slice(0, slots.length).forEach((id, i) => {
      for (let n = 0; n < Math.min(left[id], 9); n++)
        breadMesh(display, id, slots[i] - .28 + (n % 3) * .28, 1.14, -.2 + Math.floor(n / 3) * .2, .9);
    });
  }

  // ---------- neighborhood ----------
  const house = (x, z, wall, roof, ry = 0) => {
    const g = group(root, x, 0, z, ry);
    box(g, 3.6, 1.1, 2.8, 0xcfc3b0, 0, .55, 0);           // concrete ground floor
    box(g, 3.9, 1.5, 3, wall, 0, 1.85, 0);                // wooden upper floor
    const top = group(g, 0, 3.25, 0); top.scale.z = .8;
    cone(top, 3, 1.35, roof, 0, 0, 0, 4).rotation.y = Math.PI / 4;
    capiz(g, -.85, 1.9, 1.52, 0, 1.2, .9); capiz(g, .85, 1.9, 1.52, 0, 1.2, .9);
    box(g, .75, .95, .08, 0x7b4b2e, .9, .48, 1.42);
    return g;
  };
  house(-8.5, -9.5, 0xf3b6a0, 0xa5503c); house(-2.8, -10, 0xa9d3c2, 0x4f7f8c);
  house(3.2, -9.6, 0xf6d98b, 0x9a5b3f); house(-11.5, -2.5, 0xc7b8e0, 0x8c4a4a, Math.PI / 2);
  house(9.5, -10, 0xe9c4d0, 0x5d7a55);

  // outskirts, so the neighborhood carries on when zoomed out
  house(-19, -9, 0xf6d98b, 0x8c4a4a, Math.PI / 2); house(-19, 1, 0xa9d3c2, 0x9a5b3f, Math.PI / 2);
  house(-15, -17, 0xe9c4d0, 0x4f7f8c); house(-6, -18, 0xc7b8e0, 0x5d7a55); house(3, -17.5, 0xf3b6a0, 0x9a5b3f);
  house(12, -18, 0xf6d98b, 0xa5503c); house(18, -9, 0xa9d3c2, 0x8c4a4a); house(19, 1, 0xf3b6a0, 0x4f7f8c);
  house(-17, 16, 0xe9c4d0, 0x5d7a55); house(14, 16, 0xc7b8e0, 0xa5503c); house(23, 15, 0xf6d98b, 0x4f7f8c);

  // looban: a small informal settlement across the road
  const barong = (x, z, wall, tin, ry = 0) => {
    const g = group(root, x, 0, z, ry);
    box(g, 2, 1.3, 1.7, wall, 0, .65, 0, .04);
    box(g, .8, .7, .06, 0x8a5636, -.55, .75, .87, .02);                     // plywood patch
    box(g, .55, .95, .08, 0x5a3b28, .45, .48, .87, .02);                    // door
    box(g, .08, .4, .5, 0x3d2c25, 1.02, .8, 0, .02);                        // window
    const roof = group(g, 0, 1.42, 0); roof.rotation.x = .14;
    box(roof, 2.35, .09, 2.1, tin, 0, 0, 0, .02);
    for (let i = -4; i <= 4; i++) box(roof, .05, .04, 2.1, 0x8d8780, i * .26, .06, 0, .01);
    box(roof, .8, .05, .7, 0xa45f3c, .5, .08, -.4, .02);                    // rust patch
    for (const [tx, tz] of [[-.65, .4], [.55, .55]]) {                      // tires hold the roof down
      const tire = new THREE.Mesh(new THREE.TorusGeometry(.2, .08, 8, 16), mat(0x2e2a28));
      tire.position.set(tx, .14, tz); tire.rotation.x = Math.PI / 2; roof.add(tire);
    }
  };
  barong(-5, 13.4, 0xb58b5a, 0x9aa7ad); barong(-2.4, 13.9, 0x7fa6b5, 0xb8734f, -.12);
  barong(.3, 13.3, 0xc9a65a, 0xaeb6b9, .1); barong(-3.8, 16.4, 0xa9b89a, 0xb8734f, .08); barong(-.8, 16.6, 0xb57a48, 0x9aa7ad, -.1);
  for (const x of [1.9, 3.7]) cyl(root, .05, .05, 1.5, 0x8a7560, x, .75, 14.6);
  box(root, 1.8, .02, .02, 0x6b5a48, 2.8, 1.45, 14.6, 0);
  [0xf08ab0, 0xffffff, 0x4f8fc0].forEach((c, i) => box(root, .4, .5, .03, c, 2.25 + i * .55, 1.18, 14.6, .01));
  for (const [x, c] of [[-6.5, 0x3f86b8], [1.6, 0xd8503c]]) cyl(root, .3, .3, .75, c, x, .38, 14.1);

  // sari-sari store
  const ss = group(root, 8.1, 0, -4.5);
  ss.scale.setScalar(.82);
  box(ss, 3, 2.2, 2.2, 0x7fc0c9, 0, 1.1, 0);
  box(ss, 3.4, .16, 3, 0xd65b45, 0, 2.45, .25).rotation.x = .12;
  box(ss, 2.4, 1.05, .08, 0x3d2c25, 0, 1.3, 1.12);
  for (let x = -1.1; x <= 1.15; x += .24) box(ss, .035, 1.05, .04, 0xd9d2c3, x, 1.3, 1.19, .01);
  for (let i = 0; i < 16; i++) box(ss, .17, .26, .1, [0xf2c14e, 0xe8584e, 0x6fae62, 0xf08ab0][i % 4], -.98 + (i % 8) * .28, 1.62 - Math.floor(i / 8) * .42, 1.15, .03);
  box(ss, 2.6, .12, .35, 0x9b6c3f, 0, .72, 1.25);
  textPanel(ss, "ALING NENA'S STORE", 2.7, .45, '#ffdf6b', '#b23a2a', 0, 2.1, 1.14);
  for (const x of [-.9, -.3]) { cyl(ss, .14, .14, .38, 0xf4efe2, x, .2, 1.55); cyl(ss, .15, .15, .06, 0xc4523c, x, .42, 1.55); }

  // trees
  const palm = (x, z, h = 3.6) => {
    const g = group(root, x, 0, z);
    for (let i = 0; i < 6; i++) cyl(g, .13, .17, h / 6 + .06, i % 2 ? 0x9a7248 : 0x8a6440, i * i * .012, h / 12 + i * h / 6, 0, 8);
    const crown = group(g, .35, h, 0);
    for (let i = 0; i < 7; i++) {
      const a = group(crown, 0, 0, 0, i / 7 * Math.PI * 2);
      const l1 = ball(a, .5, 0x4f9a50, .5, .08, 0, 1.3, .12, .42); l1.rotation.z = .2;
      const l2 = ball(a, .45, 0x61ad57, 1.35, -.14, 0, 1.3, .1, .36); l2.rotation.z = -.45;
    }
    for (const dx of [-.15, .15]) ball(crown, .17, 0x8a6a35, dx, -.18, .1);
    animated.push(t => { crown.rotation.z = Math.sin(t * .9 + x) * .045; });
  };
  palm(-8.6, 3.5); palm(-7.8, -6.8, 4.2); palm(7.4, -7, 4); palm(12.5, 2, 3.2); palm(-13, 12.3); palm(10, 12);
  const bush = (x, z, s = 1, flower) => {
    const g = group(root, x, 0, z); g.scale.setScalar(s);
    ball(g, .45, 0x5c9e4c, 0, .3, 0); ball(g, .34, 0x6fb257, .35, .22, .15); ball(g, .3, 0x4f8f45, -.34, .2, .1);
    if (flower) for (let i = 0; i < 12; i++) ball(g, .07, flower, Math.sin(i * 2.4) * .42, .4 + (i % 4) * .1, Math.cos(i * 2.4) * .36);
  };
  bush(6.8, 4.6, 1, 0xe64d8a); bush(7, 3.2, .8); bush(-7, 4.5, 1.1, 0xe64d8a); bush(7.2, -1.2, 1, 0xf2784b);
  bush(12, -5.5, 1, 0xf4d03f); bush(-7.2, 1, .9); bush(-7.2, -2.5, 1, 0xffffff); bush(-6.8, 12.4, 1.2); bush(3, 12.4, 1, 0xf2784b); bush(12.3, 3.9, .7, 0xffffff);
  palm(-23, -4); palm(-13, -14, 4.2); palm(8, -14.5); palm(16, -14, 4); palm(23, -4); palm(-10, 17, 4); palm(8, 16.5); palm(19, 11.5);
  for (const [x, z] of [[-22, -14], [-15, -6], [-10, -14], [0, -14], [22, -13], [15, 4], [22, 3.5], [-21, 3.5], [-15, 13], [6, 13.5], [11, 12.5], [-8, 14]]) bush(x, z, 1.1);
  for (let i = 0; i < 900; i++) { // grass tufts & tiny flowers
    const x = ((i * 7.31) % 80) - 40, z = ((i * 3.77 + i * i * .13) % 76) - 38;
    if ((Math.abs(x) < 7 && z > -6 && z < 7) || (z > 4.9 && z < 11.8)) continue;
    const m = i % 9 ? cone(root, .07, .2, 0x7fae52, x, 0, z, 5) : ball(root, .07, i % 2 ? 0xfff3a0 : 0xffb3c6, x, -.02, z);
    m.castShadow = false;
  }
  // electric post + laundry
  cyl(root, .09, .12, 5, 0x8a7560, -7.4, 2.5, 6.6); box(root, 1, .08, .08, 0x6b5a48, -7.4, 4.7, 6.6);
  for (const x of [-11.2, -8.8]) cyl(root, .05, .05, 1.7, 0x8a7560, x, .85, 2.6);
  box(root, 2.4, .02, .02, 0x6b5a48, -10, 1.65, 2.6, 0);
  [0xffffff, 0xe8584e, 0x4f8fc0, 0xf2c14e].forEach((c, i) => {
    const s = box(root, .42, .55, .03, c, -10.85 + i * .57, 1.36, 2.6, .01);
    animated.push(t => { s.rotation.x = Math.sin(t * 2 + i) * .12; });
  });

  // tricycle driving along the street
  const trike = group(root, -16, 0, 8.1);
  const wheel = (x, z) => { const w = cyl(trike, .28, .28, .16, 0x2e2a28, x, .28, z); w.rotation.x = Math.PI / 2; const h = cyl(trike, .1, .1, .18, 0xd9d2c3, x, .28, z); h.rotation.x = Math.PI / 2; };
  wheel(.75, -.45); wheel(-.55, -.45); wheel(-.3, .65);
  box(trike, .9, .3, .25, 0xd8503c, .2, .6, -.45); box(trike, .25, .55, .2, 0xd8503c, .7, .65, -.45);
  box(trike, 1.35, .7, .8, 0x3f86b8, -.25, .7, .28, .2);
  box(trike, .9, .4, .82, 0xfff1d6, -.15, 1.22, .28, .05);
  box(trike, 1.7, .12, 1.45, 0xf2c14e, 0, 1.75, -.05, .06);
  for (const [x, z] of [[-.65, .55], [.4, .55], [.55, -.45]]) cyl(trike, .03, .03, .8, 0x777168, x, 1.35, z, 6);
  ball(trike, .19, 0xa86f48, .05, 1.35, -.45); cyl(trike, .16, .2, .4, 0x6fae62, .05, 1, -.45); ball(trike, .2, 0x2f4f80, .05, 1.46, -.45, 1, .6, 1);
  animated.push(t => { trike.position.y = Math.abs(Math.sin(t * 17)) * .025; });

  // more traffic: jeepneys and motorbikes, two lanes going opposite ways
  const motor = color => {
    const g = group(root);
    for (const x of [-.45, .45]) cyl(g, .24, .24, .12, 0x2e2a28, x, .24, 0).rotation.x = Math.PI / 2;
    box(g, .85, .22, .24, color, 0, .48, 0, .08); box(g, .45, .1, .22, 0x2e2a28, -.18, .64, 0);
    cyl(g, .03, .03, .5, 0x777168, .42, .66, 0, 6); box(g, .08, .06, .5, 0x777168, .42, .92, 0);
    cyl(g, .15, .19, .45, 0x4f8fc0, -.05, .92, 0); ball(g, .18, 0xa86f48, 0, 1.28, 0); ball(g, .2, color, 0, 1.38, 0, 1, .7, 1);
    return g;
  };
  // [vehicle, lane z, speed (negative drives left), starting x, half length]
  const traffic = [
    [trike, 8.1, 2.6, -16, .9],
    [motor(0xd8503c), 8.1, 5.2, -2, .7],
    [makeJeepney(root, 0xf2a13e, 'DIVISORIA'), 8.1, 3.4, 16, 1.85],
    [motor(0x2e2a28), 10.5, -4.6, 8, .7],
    [motor(0x5f8f56), 10.5, -6, 26, .7],
    [makeJeepney(root, 0x5f8f56, 'CUBAO'), 10.5, -3.2, -12, 1.85],
  ].map(([v, z, speed, x, half]) => {
    v.position.set(x, 0, z); v.rotation.y = speed < 0 ? Math.PI : 0;
    return { v, z, half, dir: Math.sign(speed), max: Math.abs(speed) };
  });
  let ear; // where the player is standing
  const LOOP = 58; // the road runs from x -24 to 34, then wraps around
  const wrap = n => ((n % LOOP) + LOOP) % LOOP;
  animated.push((t, dt) => {
    for (const a of traffic) {
      let gap = Infinity; // bumper to bumper, to the next vehicle ahead in this lane
      for (const b of traffic) if (b !== a && b.z === a.z)
        gap = Math.min(gap, wrap((b.v.position.x - a.v.position.x) * a.dir) - a.half - b.half);
      const ease = Math.min(1, Math.max(0, (gap - .8) / 3)); // brake as we close in
      const step = Math.min(a.max * ease * dt, Math.max(0, gap - .8));
      a.v.position.x = wrap(a.v.position.x + 24 + step * a.dir) - 24;
      if (!ear) continue;
      const side = Math.sign(a.v.position.x - ear.x);
      // whoosh as it reaches the player (the distance check skips the wrap-around)
      if (step > 0 && a.side === -a.dir && side !== a.side && Math.abs(a.v.position.x - ear.x) < 2)
        passBy(a.v === trike ? 'trike' : a.half > 1 ? 'jeep' : 'motor', a.dir, 1 / (1 + Math.abs(a.z - ear.z) * .2));
      a.side = side;
    }
  });

  // sleeping aso
  const dog = group(root, 6.3, 0, 6.1, -.6);
  ball(dog, .3, 0xd9a35f, 0, .22, 0, 1.4, .8, 1); ball(dog, .2, 0xe2b374, .42, .27, .1);
  ball(dog, .08, 0x8a5a35, .42, .43, .02, .8, 1.3, .6); ball(dog, .05, 0x2a1b14, .6, .27, .15);
  animated.push(t => { dog.scale.y = 1 + Math.sin(t * 2) * .03; });

  // strays (askal and pusakal), all kept outside the shop
  const stray = (cat, coat, patch, [x1, z1], [x2, z2], pace = 0) => {
    const g = group(root, x1, 0, z1); g.scale.setScalar(cat ? .7 : .9);
    const body = group(g); // faces +x
    ball(body, .24, coat, 0, .38, 0, 1.5, .85, .85);
    ball(body, .1, patch, -.08, .53, .08, 1.3, .6, 1);
    ball(body, .18, coat, .4, .58, 0);
    ball(body, .08, patch, .54, .53, 0, 1.2, .8, 1);
    for (const z of [-.1, .1]) {
      ball(body, .025, 0x2a1b14, .56, .63, z * .7);
      if (cat) cone(body, .07, .15, coat, .39, .7, z, 4);
      else ball(body, .08, patch, .34, .68, z * 1.6, .7, 1.4, .6);
    }
    const legs = [[.22, .12], [.22, -.12], [-.22, .12], [-.22, -.12]].map(([x, z]) => {
      const hip = group(body, x, .3, z);
      cyl(hip, .045, .045, .3, coat, 0, -.15, 0, 6);
      return hip;
    });
    const tail = group(body, -.34, .42, 0);
    cyl(tail, .03, .045, .4, coat, 0, .18, 0, 6);
    tail.rotation.z = cat ? .3 : .9;

    const face = (dx, dz) => Math.atan2(-dz, dx);
    g.rotation.y = face(x2 - x1, z2 - z1);
    const len = Math.hypot(x2 - x1, z2 - z1);
    let at = 0, way = 1, rest = 1 + Math.random() * 3;
    animated.push((t, dt) => {
      tail.rotation.x = Math.sin(t * (cat ? 2 : 7) + x1) * .35;
      const walking = pace > 0 && rest <= 0;
      legs.forEach((leg, i) => (leg.rotation.z = walking ? Math.sin(t * 9 + (i % 3 ? Math.PI : 0)) * .5 : 0));
      if (!pace) { body.scale.y = 1 + Math.sin(t * 2 + x1) * .025; return; }
      if (rest > 0) { rest -= dt; return; }
      g.rotation.y = face((x2 - x1) * way, (z2 - z1) * way);
      at = Math.min(1, Math.max(0, at + way * pace * dt / len));
      g.position.set(x1 + (x2 - x1) * at, 0, z1 + (z2 - z1) * at);
      if (at === 0 || at === 1) { way = -way; rest = 2 + Math.random() * 5; }
    });
  };
  // sidewalk in front
  stray(false, 0xc98a4b, 0x8a5a35, [-12, 6.2], [-3.5, 6.2], .9);
  stray(true, 0xf2a13e, 0xfff1d6, [-2.5, 5.6], [-.5, 5.6]);
  stray(true, 0x2e2a28, 0xf4efe2, [4.6, 5.8], [6, 6.5], .5);
  // side yards
  stray(false, 0x4a3b32, 0xd9a35f, [-7.6, -1], [-8, 2], .7);
  stray(true, 0xd9d2c3, 0x8d8780, [7.4, -2.4], [7.6, .6], .6);
  // looban, across the road
  stray(false, 0xf4efe2, 0xc98a4b, [-6, 12.3], [2, 12.2], 1.1);
  stray(false, 0x8d8780, 0x4a3b32, [1.8, 15.4], [3.4, 15]);
  stray(true, 0x9a7248, 0xf4efe2, [-2, 15], [1, 15.2], .5);

  const furniture = createFurnitureLayer(shop);

  const kubo = buildKubo(root, cooker, tag);

  const stop = group(root, 9.2, 0, 4.9);
  makeJeepney(stop, 0xd8503c, 'BAYAN');
  tag(stop, 'sakay');
  const post = group(root, 7.4, 0, 5.7); cyl(post, .05, .05, 1.8, 0x6b5a48, 0, .9, 0, 8); textPanel(post, 'SAKAYAN', 1.1, .32, '#fff1a8', '#4b2e22', 0, 1.8, .06);
  const bayan = buildBayan(scene, tag);

  function applyState(S) {
    applyFixtures(S.fixtures);
      for (const [id, g] of Object.entries(fixtures)) { const at = spotOf(S.fixtures, id); g.position.x = at.x; g.position.z = at.z; }
      oven2Slot.position.copy(ovens[1].g.position);
      shop.visible = S.stage >= 2; kubo.group.visible = S.stage < 2;
    kubo.pot.visible = S.stage === 0; kubo.lata.visible = S.stage === 1;
    furniture.sync(S.furniture); kubo.layer.sync(S.kubo);
    ovens[1].g.visible = !!S.owned.oven2;
    oven2Slot.visible = !S.owned.oven2;
    wallMat.color.setHex(PAINTS[S.paint].hex);
  }

  return {
    fixtures,
    pickables, ovens, applyState, showStock, furniture, home: kubo.layer,
    update(t, dt, S, night, player) {
      if (S.area === 'bayan') return bayan.update(t, dt, night, player);
      ear = player;
      animated.forEach(f => f(t, dt));
      furniture.update(t, dt);
      const d = new Date();
      hourHand.rotation.z = -((d.getHours() % 12) + d.getMinutes() / 60) / 12 * Math.PI * 2;
      minHand.rotation.z = -d.getMinutes() / 60 * Math.PI * 2;
      windowMats.forEach(m => (m.emissiveIntensity = .12 + night * .7));
      const now = Date.now();
      if (S.stage >= 2) ovens.forEach((o, i) => o.update(S.ovens[i], t, now));
      else { kubo.cook(S.ovens[0], t, now); kubo.update(t, night); }
      showStock(S.bread);
    },
  };
}
