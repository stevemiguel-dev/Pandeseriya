// The starting home: patched sawali walls, nipa eaves and makeshift kitchen things.
import * as THREE from 'three';
import { box, ball, cyl, cone, group, mat, textPanel } from './kit.js';

function weave() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    g.fillStyle = (i + j) % 2 ? '#b89460' : '#cdab74'; g.fillRect(i * 16, j * 16, 16, 16);
    g.fillStyle = '#0002'; g.fillRect(i * 16, j * 16 + 14, 16, 2);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 2); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 1 });
}

export function buildKubo(root, cooker, tag) {
  const k = group(root), sawali = weave();
  // bamboo slat floor
  for (let i = 0; i < 20; i++) box(k, .33, .1, 5.4, i % 3 ? 0xc3a164 : 0xae8c52, -3.23 + i * .34, -.05, -.3, .04);
  box(k, 7, 2.5, .14, sawali, 0, 1.25, -3.05, .02);
  box(k, .14, 2.5, 5.4, sawali, -3.55, 1.25, -.35, .02);
  for (const [x, z] of [[-3.5, -3], [0, -3], [3.5, -3], [-3.5, -.3], [-3.5, 2.35]]) cyl(k, .11, .12, 2.75, 0x9c7b42, x, 1.37, z, 8);
  // shaggy nipa along the wall tops
  for (let i = 0; i < 46; i++) {
    const c = i % 2 ? 0x9a7b45 : 0xb0915a;
    cone(k, .17, .65 + (i % 4) * .08, c, -3.6 + i * .16, 2.55 - (i % 3) * .04, -2.93, 5).rotation.x = Math.PI - .25;
    if (i < 34) cone(k, .17, .65 + (i % 3) * .1, c, -3.43, 2.55, -2.9 + i * .16, 5).rotation.z = Math.PI + .25;
  }
  cyl(k, .09, .09, 7.3, 0x8a6a38, 0, 2.85, -3.05, 8).rotation.z = Math.PI / 2;
  // rusty patch and a propped window
  box(k, 1.1, .8, .04, 0x9a7d6c, 1.9, 1.75, -2.96, .01).rotation.z = .06;
  for (let i = 0; i < 6; i++) box(k, .05, .8, .03, 0x8b5a3c, 1.45 + i * .18, 1.75, -2.93, .01);
  box(k, .06, 1, 1.3, 0x5a4327, -3.47, 1.45, .5, .02);
  box(k, .5, .07, 1.45, 0x9a7b45, -3.25, 2.05, .5).rotation.z = -.4;
  const sign = textPanel(k, 'PANDESAL PO', 1.5, .42, '#b58b5a', '#3d2618', -1.45, 1.9, -2.95); sign.rotation.z = -.05;

  // cooker: kaldero on three stones, later a lata oven
  const stove = group(k);
  const fire = mat(0x3b2018, { emissive: 0xff6a12, emissiveIntensity: 0 });
  for (const [x, z] of [[-.3, .2], [.3, .2], [0, -.3]]) ball(stove, .2, 0x8d877d, x, .14, z, 1, .8, 1);
  for (let i = 0; i < 7; i++) ball(stove, .09, i % 2 ? fire : 0x2b2422, Math.sin(i * 2.4) * .2, .08, Math.cos(i * 2.4) * .18);
  const pot = group(stove);
  cyl(pot, .42, .34, .42, 0x55565c, 0, .52, 0); cyl(pot, .45, .45, .07, 0x6a6b72, 0, .77, 0); ball(pot, .08, 0x3a2a20, 0, .85, 0);
  for (const x of [-.47, .47]) box(pot, .12, .07, .14, 0x3a2a20, x, .62, 0);
  const lata = group(stove);
  box(lata, .95, .75, .7, 0xaeb4b8, 0, .72, 0, .05); box(lata, .7, .46, .05, 0x555a60, 0, .72, .36);
  box(lata, .54, .3, .04, fire, 0, .72, .39); box(lata, .97, .12, .72, 0xc4523c, 0, 1.02, 0, .02);
  const cook = cooker(stove, fire, { x: 0, y: 1, z: 0 }, 1.25);
  tag(stove, 'oven0');
  for (let i = 0; i < 9; i++) ball(k, .1, 0x26201e, -3.05 + (i % 3) * .14, .08 + (i > 5 ? .12 : 0), -1.7 + Math.floor(i / 3) * .12);

  // supplies: crates and a sack
  const crates = group(k);
  box(crates, 1.3, .55, .6, 0xa87c4a, 0, .28, 0, .03); box(crates, .8, .45, .55, 0xbd8f56, -.2, .78, 0, .03);
  for (const y of [.18, .4]) box(crates, 1.34, .04, .62, 0x7b5631, 0, y, 0, .01);
  ball(crates, .28, 0xe9dcc0, .55, .83, 0, 1, 1.15, .85); ball(crates, .1, 0xcdbb95, .55, 1.17, 0);
  cyl(crates, .12, .12, .26, 0xf0c36a, -.4, 1.14, 0); cyl(crates, .1, .1, .2, 0xf6f2e6, -.05, 1.11, .05);
  tag(crates, 'pantry');

  // calendar and notebook of dreams (upgrades)
  const corner = group(k, 0, 0, -2.6);
  box(corner, .7, .09, .5, 0x8a5636, 0, .55, 0); for (const x of [-.28, .28]) cyl(corner, .05, .05, .55, 0x7b4b2e, x, .27, 0, 8);
  box(corner, .34, .06, .26, 0xc4523c, -.1, .63, 0); cyl(corner, .09, .09, .2, 0x8fb4c4, .2, .7, 0);
  box(corner, .55, .7, .03, 0xfff6e1, .9, 1.45, -.36, .01); box(corner, .55, .18, .04, 0xc4523c, .9, 1.72, -.35, .01);
  tag(corner, 'catalog');

  // rickety table where neighbors buy
  const table = group(k);
  box(table, 1.9, .1, .75, 0xa87c4a, 0, .82, 0, .03).rotation.z = .012;
  for (const x of [-.8, .8]) for (const z of [-.27, .27]) cyl(table, .06, .07, .8, 0x7b5631, x, .4, z, 8).rotation.z = x * .06;
  box(table, .5, .04, .5, 0xd65b45, .5, .89, 0, .01);
  cyl(table, .42, .36, .08, 0xc9a65a, -.4, .92, 0);
  cyl(table, .13, .13, .2, 0x9aa0a6, .55, 1, 0); // lata for coins
  const tray = group(table, -.4, .96, 0);
  tag(table, 'counter');

  // odds and ends
  cyl(k, .25, .2, .42, 0x4f8fc0, 2.9, .21, -.6); cyl(k, .22, .22, .02, 0xbfe6f2, 2.9, .41, -.6);
  const broom = group(k, -3.2, 0, 1.9); cyl(broom, .025, .025, 1.3, 0x8a6a38, 0, .8, 0, 6).rotation.z = .18; cone(broom, .2, .45, 0xc9a65a, .12, .22, 0, 8);
  const banig = group(k); box(banig, 1.6, .05, 1, 0x8fae6a, 0, .025, 0, .02); box(banig, .5, .14, .7, 0xe7d9c4, .5, .1, 0, .06); tag(banig, 'bed');
  const plant = group(k); cyl(plant, .24, .18, .4, 0xc8714f, 0, .2, 0); for (let i = 0; i < 5; i++) ball(plant, .2, i % 2 ? 0x4f9a50 : 0x6fb257, Math.sin(i * 1.3) * .14, .55 + (i % 3) * .13, Math.cos(i * 1.3) * .14);
  const rug = group(k); box(rug, 2, .02, 1.5, 0xd9b36a, 0, .012, 0, .01); box(rug, 1.5, .025, 1, 0xc4523c, 0, .014, 0, .01);
  const parts = { kaldero: stove, crates, mesa: table, banig, halaman: plant, rug };
  for (const id in parts) parts[id].traverse(o => (o.userData.uid = id));
  cyl(k, .1, .13, .08, 0x6a6b72, -3.1, .95, -.8); box(k, .5, .06, .4, 0x8a5636, -3.3, .88, -.8);
  const flame = ball(k, .08, mat(0xffd27a, { emissive: 0xffa022, emissiveIntensity: 1 }), -3.1, 1.1, -.8, .8, 1.3, .8);
  const lamp = new THREE.PointLight(0xffb050, 2, 5); lamp.position.set(-2.9, 1.3, -.8); k.add(lamp);

  const pose = (g, it) => { g.position.set(it.x, 0, it.z); g.rotation.y = it.r * Math.PI / 2; };
  const layer = {
    root: { children: Object.values(parts) }, pose, objects: new Map(Object.entries(parts).map(([id, g]) => [id, { g }])),
    sync: items => items.forEach(it => { parts[it.id].visible = it.placed; pose(parts[it.id], it); }),
  };
  return { group: k, layer, cook, pot, lata, tray, update(t, night) { flame.scale.y = 1.2 + Math.sin(t * 9) * .2; lamp.intensity = .3 + night * 4; } };
}
