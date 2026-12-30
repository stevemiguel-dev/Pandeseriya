// The town: a monument roundabout, the palengke and the jeepney stop. Built far from home.
import * as THREE from 'three';
import { box, ball, cyl, cone, group, mat, textPanel } from './kit.js';
import { makeCharacter } from './characters.js';
import { makeJeepney } from './jeepney.js';
import { VENDORS, TOWNSFOLK } from './town.js';

export const OX = 100;

export function buildBayan(scene, tag) {
  const g = group(scene, OX, 0, 0), animated = [];
  box(g, 80, .4, 80, 0x9cc46c, 0, -.3, 0, 0);
  box(g, 27, .08, 18, 0xd8c6a5, 0, -.08, .5, .02);
  for (let x = -13; x <= 13; x += 2) box(g, .05, .02, 18, 0xc4b08e, x, -.035, .5, 0);
  box(g, 80, .06, 3.6, 0x8d8780, 0, -.04, 11.4, 0);
  for (let x = -30; x < 31; x += 2.4) box(g, 1.1, .02, .14, 0xf2e3a6, x, 0, 11.4, 0);

  // roundabout and monument
  const M = { x: -7, z: -1 };
  cyl(g, 5.2, 5.2, .04, 0x8d8780, M.x, -.02, M.z, 48);
  cyl(g, 2.5, 2.6, .3, 0xe9e1cf, M.x, .12, M.z, 40);
  cyl(g, 2.1, 2.1, .12, 0x7fae52, M.x, .3, M.z, 40);
  for (let i = 0; i < 18; i++) ball(g, .16, [0xe64d8a, 0xf4d03f, 0xffffff][i % 3], M.x + Math.cos(i / 18 * 6.283) * 1.8, .45, M.z + Math.sin(i / 18 * 6.283) * 1.8);
  box(g, 1.7, .5, 1.7, 0xcfc3b0, M.x, .55, M.z, .06); box(g, 1.2, .5, 1.2, 0xe9e1cf, M.x, 1.05, M.z, .06);
  cyl(g, .26, .42, 2.9, 0xf2ead8, M.x, 2.7, M.z, 4).rotation.y = Math.PI / 4;
  // a bronze hero raising a flag
  const hero = group(g, M.x, 4.2, M.z, .6), bronze = 0x8a6a45;
  box(hero, .42, .1, .42, 0xcfc3b0, 0, 0, 0);
  for (const x of [-.09, .09]) cyl(hero, .06, .06, .36, bronze, x, .23, 0, 8);
  cyl(hero, .14, .18, .42, bronze, 0, .6, 0); ball(hero, .16, bronze, 0, .96, 0);
  cyl(hero, .045, .045, .42, bronze, .2, .87, 0, 8).rotation.z = -.55;
  cyl(hero, .02, .02, 1.1, bronze, .33, 1.3, 0, 6);
  const flag = box(hero, .55, .34, .03, 0xc4503c, .62, 1.66, 0, .01);
  animated.push(t => { flag.rotation.y = Math.sin(t * 3) * .25; });

  // palengke stalls
  for (const [id, v] of Object.entries(VENDORS)) {
    const s = group(g, v.x, 0, -3.6);
    box(s, 2.8, .85, .8, 0xb57a48, 0, .43, .55, .05); box(s, 3, .1, .95, 0x8a5636, 0, .9, .55, .03);
    for (const x of [-1.45, 1.45]) cyl(s, .06, .07, 2.6, 0x7b4b2e, x, 1.3, -.55, 8);
    for (let i = 0; i < 8; i++) box(s, .4, .08, 1.5, i % 2 ? 0xfff1d6 : v.awning, -1.4 + i * .4, 2.62, -.45, .02).rotation.x = .2;
    textPanel(s, v.stall, 2.5, .4, '#fff1cf', '#4b2e22', 0, 2.2, -.55);
    const stock = { rosa: [0xf6f2e6, 0xe9dcc0, 0xffffff], ben: [0x7a5230, 0x9a6b43, 0x8a5a35], cora: [0xffd24d, 0xffe9a0, 0xf4cf4d] }[id];
    for (let i = 0; i < 9; i++) {
      const x = -1.15 + (i % 5) * .55 + (i > 4 ? .27 : 0), z = .75 - Math.floor(i / 5) * .4;
      id === 'cora' ? box(s, .34, .2, .26, stock[i % 3], x, 1.07, z, .03) : ball(s, .19, stock[i % 3], x, 1.1, z, 1, id === 'rosa' ? 1.15 : .95, 1);
    }
    const who = makeCharacter(s, v.look); who.position.set(0, 0, -.25);
    animated.push((t, dt) => who.userData.animate(dt, false));
    tag(s, 'stall_' + id);
  }
  // townsfolk
  for (const [id, p] of Object.entries(TOWNSFOLK)) {
    const who = makeCharacter(g, p.look); who.position.set(p.x, 0, p.z); who.rotation.y = .5;
    animated.push((t, dt) => who.userData.animate(dt, false));
    if (id === 'taho') for (const x of [-.55, .55]) { cyl(who, .22, .18, .34, 0xc9d0d4, x, .45, 0); box(who, .55, .04, .04, 0x8a6a38, x / 2, .92, 0); }
    tag(who, 'talk_' + id);
  }
  box(g, 1.8, .1, .5, 0x8a5636, -1.4, .48, -6.2); box(g, 1.8, .5, .1, 0x8a5636, -1.4, .85, -6.45);
  for (const x of [-2.2, -.6]) box(g, .1, .48, .45, 0x4a4a52, x, .24, -6.2);

  // jeepney stop: your ride home
  const stop = group(g, 0, 0, 9.9);
  makeJeepney(stop, 0x3f86b8, 'KALYE');
  tag(stop, 'uwi');
  const post = group(g, 2.4, 0, 8.8); cyl(post, .05, .05, 1.8, 0x6b5a48, 0, .9, 0, 8); textPanel(post, 'SAKAYAN', 1.1, .32, '#fff1a8', '#4b2e22', 0, 1.8, .06);
  tag(post, 'uwi');

  // shophouses, trees, lamps and bunting
  [[-13, -10, 0xf3b6a0], [-8, -10.5, 0xa9d3c2], [-3, -10, 0xf6d98b], [2, -10.5, 0xc7b8e0], [7, -10, 0xe9c4d0], [12, -10.5, 0xa9d3c2]].forEach(([x, z, c], i) => {
    const h = group(g, x, 0, z);
    box(h, 4.4, 2.6 + (i % 2) * .8, 2.6, c, 0, 1.3 + (i % 2) * .4, 0);
    box(h, 4.7, .2, 2.9, 0x9a5b3f, 0, 2.7 + (i % 2) * .8, 0);
    for (const wx of [-1.2, 0, 1.2]) box(h, .8, .7, .08, 0x5d7f8a, wx, 1.9, 1.32);
    box(h, 3.8, .14, .7, i % 2 ? 0xd65b45 : 0x5f8f56, 0, 1.2, 1.6).rotation.x = .25;
  });
  const lampMat = mat(0xfff3cf, { emissive: 0xffc45a, emissiveIntensity: .1 });
  for (const [x, z] of [[-12.5, 8], [-1, -2], [5, 6], [12.5, 8], [12.5, -5]]) { cyl(g, .06, .09, 2.6, 0x4a4a52, x, 1.3, z, 8); ball(g, .18, lampMat, x, 2.7, z); }
  for (const [x, z] of [[-13, 5], [13, 2], [8, 6.5], [-13, -6]]) {
    cyl(g, .16, .22, 1.6, 0x8a6440, x, .8, z, 8); ball(g, 1, 0x5c9e4c, x, 2.2, z); ball(g, .7, 0x6fb257, x + .7, 1.9, z + .3);
  }
  for (let i = 0; i < 24; i++) {
    const f = cone(g, .17, .34, [0xe8584e, 0xf2c14e, 0x4f8fc0, 0x6fae62][i % 4], .8 + i * .48, 3.3 - Math.sin(i / 23 * Math.PI) * .35, -4.4, 3);
    f.rotation.x = Math.PI; f.scale.z = .15;
    animated.push(t => { f.rotation.z = Math.sin(t * 3 + i * .7) * .14; });
  }

  // a jeepney circling the monument; it waits if you're in the way
  const ride = makeJeepney(g, 0xd8503c, 'MONUMENTO');
  ride.scale.setScalar(.8);
  tag(ride, 'uwi'); // tapping the circling jeepney also takes you home
  let angle = 0;
  return {
    update(t, dt, night, player) {
      animated.forEach(f => f(t, dt));
      lampMat.emissiveIntensity = .1 + night * 1.2;
      const ahead = angle + .4;
      if (Math.hypot(player.x - OX - M.x - Math.cos(ahead) * 3.9, player.z - M.z - Math.sin(ahead) * 3.9) > 1.7) angle += dt * .35;
      ride.position.set(M.x + Math.cos(angle) * 3.9, 0, M.z + Math.sin(angle) * 3.9);
      ride.rotation.y = -angle - Math.PI / 2;
    },
  };
}
