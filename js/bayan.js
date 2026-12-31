// The town: a monument roundabout, the palengke and the jeepney stop. Built far from home.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, ball, cyl, cone, group, mat, textPanel } from './kit.js';
import { makeCharacter } from './characters.js';
import { makeJeepney } from './jeepney.js';
import { VENDORS, TOWNSFOLK } from './town.js';
import { honk } from './audio.js';

export const OX = 100;

// Bake a vehicle's parts into one mesh per material, which cuts draw calls a lot.
function merge(vehicle) {
  vehicle.updateMatrixWorld(true);
  const toLocal = vehicle.matrixWorld.clone().invert(), parts = new Map(), old = [];
  vehicle.traverse(m => {
    if (!m.isMesh || m.material.map) return; // signs keep their own texture
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(toLocal.clone().multiply(m.matrixWorld));
    (parts.get(m.material) || parts.set(m.material, []).get(m.material)).push(g);
    old.push(m);
  });
  old.forEach(m => m.removeFromParent());
  for (const [material, list] of parts) {
    const m = new THREE.Mesh(mergeGeometries(list), material);
    m.castShadow = m.receiveShadow = true; vehicle.add(m);
    list.forEach(g => g.dispose());
  }
  return vehicle;
}

export function buildBayan(scene, tag) {
  const g = group(scene, OX, 0, 0), animated = [];
  box(g, 80, .4, 80, 0x9cc46c, 0, -.3, 0, 0);
  box(g, 48, .08, 42, 0xd8c6a5, 0, -.08, -.5, .02);
  // the rotunda and its approach roads; the north side is left open for the palengke
  const M = { x: 0, z: 0 };
  // [name, direction x, direction z, how far the road runs, how far out its crossing is]
  const ARMS = [['EDSA', 1, 0, 34, 15], ['Rizal Ave', 0, 1, 34, 15], ['Samson Rd', -1, 0, 34, 15]];
  for (const [, dx, dz, far] of ARMS) {
    const mid = (10.5 + far) / 2;
    box(g, dx ? far - 10.5 : 4.2, .06, dz ? far - 10.5 : 4.2, 0x77726d, M.x + dx * mid, -.03, M.z + dz * mid, 0);
    for (let d = 12; d < far - 1; d += 2) box(g, dx ? 1 : .12, .02, dz ? 1 : .12, 0xf2e3a6, M.x + dx * d, .01, M.z + dz * d, 0);
  }
  cyl(g, 11.3, 11.3, .04, 0x77726d, M.x, -.02, M.z, 96);
  for (let i = 0; i < 56; i++) { // lane marking
    const a = i / 56 * 6.283;
    box(g, .08, .02, .55, 0xf4efe2, M.x + Math.cos(a) * 9.25, .01, M.z + Math.sin(a) * 9.25, 0).rotation.y = -a;
  }
  // pedestrian lanes: one on each road, and across the circle north and south
  for (const [, dx, dz, , at] of ARMS) for (let i = -4; i <= 4; i++)
    box(g, dx ? 1.3 : .24, .02, dz ? 1.3 : .24, 0xffffff, M.x + dx * at + (dz ? i * .45 : 0), .02, M.z + dz * at + (dx ? i * .45 : 0), 0);
  for (const side of [-1, 1]) for (let z = 7.6; z < 11.2; z += .55) box(g, 2, .02, .28, 0xffffff, M.x, .025, M.z + z * side, 0);
  cyl(g, 7.2, 7.3, .1, 0xe9e1cf, M.x, .02, M.z, 72);
  cyl(g, 6.7, 6.7, .06, 0x7fae52, M.x, .08, M.z, 72);
  cyl(g, 4.2, 4.2, .06, 0xe9e1cf, M.x, .1, M.z, 48);
  cyl(g, 4.9, 5, .1, 0xe9e1cf, M.x, .02, M.z, 56);
  cyl(g, 4.4, 4.4, .06, 0x7fae52, M.x, .08, M.z, 56);
  cyl(g, 2.5, 2.6, .3, 0xe9e1cf, M.x, .12, M.z, 40);
  cyl(g, 2.1, 2.1, .12, 0x7fae52, M.x, .3, M.z, 40);
  for (let i = 0; i < 18; i++) ball(g, .16, [0xe64d8a, 0xf4d03f, 0xffffff][i % 3], M.x + Math.cos(i / 18 * 6.283) * 1.8, .45, M.z + Math.sin(i / 18 * 6.283) * 1.8);
  box(g, 1.7, .5, 1.7, 0xcfc3b0, M.x, .55, M.z, .06); box(g, 1.2, .5, 1.2, 0xe9e1cf, M.x, 1.05, M.z, .06);
  cyl(g, .26, .42, 2.9, 0xf2ead8, M.x, 2.7, M.z, 4).rotation.y = Math.PI / 4;
  // reflecting pool, and bronze Katipuneros crowding the base
  cyl(g, 1.55, 1.55, .04, 0x5fb3c9, M.x, .38, M.z, 40);
  cyl(g, 1.15, 1.15, .14, 0xcfc3b0, M.x, .42, M.z, 32);
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 6.283, f = group(g, M.x + Math.cos(a) * .92, 1.05, M.z + Math.sin(a) * .92, -a);
    cyl(f, .08, .12, .42, 0x6f5436, 0, -.2, 0, 8); ball(f, .09, 0x6f5436, 0, .09, 0);
    cyl(f, .025, .025, .4, 0x6f5436, .12, .03, 0, 6).rotation.z = -.9;
  }
  // LRT-1 rumbles past behind the shophouses
  box(g, 60, .3, 1.2, 0xbdb7ae, 0, 4.5, -23, .02);
  for (let x = -27; x <= 27; x += 6) box(g, .45, 4.4, .45, 0xa7a199, x, 2.2, -23, .05);
  const train = group(g, -30, 5.15, -23);
  for (let i = 0; i < 3; i++) {
    box(train, 3, .95, .95, 0xf2c14e, i * 3.15, 0, 0, .2);
    box(train, 2.6, .34, .99, 0x2f4652, i * 3.15, .14, 0, .03);
  }
  animated.push((t, dt) => { train.position.x += dt * 5; if (train.position.x > 30) train.position.x = -40; });
  textPanel(g, 'MONUMENTO', 3.2, .55, '#2f6b45', '#ffffff', M.x, 4.5, -22.35);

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
    const s = group(g, v.x, 0, v.z);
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
  // the tambayan bench
  box(g, 1.8, .1, .5, 0x8a5636, 10, .48, -17); box(g, 1.8, .5, .1, 0x8a5636, 10, .85, -17.25);
  for (const x of [9.2, 10.8]) box(g, .1, .48, .45, 0x4a4a52, x, .24, -17);

  // jeepney stop: your ride home, parked at the curb of Rizal Ave
  const stop = group(g, 3, 0, 17.5, Math.PI / 2);
  merge(makeJeepney(stop, 0x3f86b8, 'KALYE'));
  tag(stop, 'uwi');
  const post = group(g, 4.3, 0, 15.2); cyl(post, .05, .05, 1.8, 0x6b5a48, 0, .9, 0, 8); textPanel(post, 'SAKAYAN', 1.1, .32, '#fff1a8', '#4b2e22', 0, 1.8, .06);
  tag(post, 'uwi');

  // shophouses behind the tracks
  [-20, -14, -8, 8, 14, 20].forEach((x, i) => {
    const h = group(g, x, 0, -26);
    box(h, 4.4, 2.6 + (i % 2) * .8, 2.6, [0xf3b6a0, 0xa9d3c2, 0xf6d98b, 0xc7b8e0, 0xe9c4d0, 0xa9d3c2][i], 0, 1.3 + (i % 2) * .4, 0);
    box(h, 4.7, .2, 2.9, 0x9a5b3f, 0, 2.7 + (i % 2) * .8, 0);
    for (const wx of [-1.2, 0, 1.2]) box(h, .8, .7, .08, 0x5d7f8a, wx, 1.9, 1.32);
    box(h, 3.8, .14, .7, i % 2 ? 0xd65b45 : 0x5f8f56, 0, 1.2, 1.6).rotation.x = .25;
  });
  const lampMat = mat(0xfff3cf, { emissive: 0xffc45a, emissiveIntensity: .1 });
  for (const [x, z] of [[-11, -11], [11, -11], [-11, 11], [11, 11], [-22, 3.5], [22, 3.5]]) { cyl(g, .06, .09, 2.6, 0x4a4a52, x, 1.3, z, 8); ball(g, .18, lampMat, x, 2.7, z); }
  for (const [x, z] of [[-22, -18], [22, -18], [-22, 17], [22, 17], [-22, -5], [22, -5], [-12, 16], [12, 16]]) {
    cyl(g, .16, .22, 1.6, 0x8a6440, x, .8, z, 8); ball(g, 1, 0x5c9e4c, x, 2.2, z); ball(g, .7, 0x6fb257, x + .7, 1.9, z + .3);
  }

  // the traffic enforcer: every so often he stops everyone at the pedestrian lanes
  const enforcer = makeCharacter(g, { skin: 0xa86f48, shirt: 0x8fc4d6, pants: 0x35517a, hair: 0x1f1612, style: 'cap', cap: 0xffffff });
  enforcer.position.set(1.7, 0, M.z + 7);
  const paddle = group(enforcer, .5, 1.2, 0);
  cyl(paddle, .03, .03, .4, 0x4a4a52, 0, 0, 0, 6);
  const lamp = ball(paddle, .2, mat(0xd8503c), 0, .3, 0);
  let clock = 0;

  // ---------- rush hour: three lanes of one-way traffic around the monument ----------
  const LANES = [8.5, 10], TAU = 6.283185;
  const motor = color => {
    const m = group(g);
    for (const x of [-.42, .42]) cyl(m, .22, .22, .14, 0x2e2a28, x, .22, 0).rotation.x = Math.PI / 2;
    box(m, .8, .2, .3, color, 0, .45, 0, .08);
    box(m, .25, .5, .34, 0x4f8fc0, -.08, .85, 0, .08); ball(m, .18, 0xf2c14e, -.02, 1.28, 0);
    return merge(m);
  };
  const taxi = () => {
    const c = group(g);
    box(c, 1.6, .4, .85, 0xf4f1ea, 0, .45, 0, .12); box(c, .9, .36, .8, 0x2f4652, -.1, .8, 0, .1);
    box(c, .35, .14, .3, 0xf2c14e, -.1, 1.06, 0, .04);
    for (const x of [-.52, .52]) for (const z of [-.43, .43]) cyl(c, .2, .2, .12, 0x2e2a28, x, .22, z).rotation.x = Math.PI / 2;
    return merge(c);
  };
  const bus = () => {
    const b = group(g);
    box(b, 2.8, 1.25, 1, 0xd8503c, 0, .95, 0, .14); box(b, 2.6, .42, 1.04, 0x2f4652, -.05, 1.2, 0, .03);
    for (const x of [-.9, .9]) for (const z of [-.5, .5]) cyl(b, .26, .26, .14, 0x2e2a28, x, .28, z).rotation.x = Math.PI / 2;
    textPanel(b, 'EDSA CAROUSEL', 2, .24, '#ffffff', '#a52f22', 0, .72, .51);
    return merge(b);
  };
  const jeep = (color, route) => { const j = makeJeepney(g, color, route); j.scale.setScalar(.62); return merge(j); };
  const ride = jeep(0xd8503c, 'MONUMENTO');
  tag(ride, 'uwi'); // tapping this jeepney also takes you home

  // [vehicle, half length] per lane, inner then outer
  const traffic = [
    [[ride, 1.1], [motor(0xd8503c), .55], [taxi(), .8], [jeep(0x5f8f56, 'MALABON'), 1.1], [motor(0x2e2a28), .55], [jeep(0xf2a13e, 'DIVISORIA'), 1.1]],
    [[bus(), 1.45], [jeep(0x5f8f56, 'VALENZUELA'), 1.1], [motor(0xf2a13e), .55], [taxi(), .8], [jeep(0x8e62a8, 'RECTO'), 1.1], [motor(0x3f86b8), .55]],
  ].flatMap((list, lane) => list.map(([v, half], i) => (
    { v, half, lane, r: LANES[lane], a: -i / list.length * TAU, wait: 0, speed: 1.8 + Math.random() * 1.8 })));

  // room (in world units) from a, if it were in this lane, to the next vehicle ahead and behind
  const room = (a, lane) => {
    let ahead = Infinity, behind = Infinity;
    for (const b of traffic) if (b !== a && b.lane === lane) {
      const d = (((a.a - b.a) % TAU) + TAU) % TAU, sum = a.half + b.half;
      ahead = Math.min(ahead, d * LANES[lane] - sum);
      behind = Math.min(behind, (TAU - d) * LANES[lane] - sum);
    }
    return [ahead, behind];
  };
  // Approach roads: in on one side, U-turn at the rotunda, back out on the other.
  const SIDE = 1.05, TURN = Math.PI * SIDE, IN = 12.6;
  const arms = ARMS.map(([, dx, dz, far, at], n) => {
    const run = far - 1 - IN, loop = 2 * (run + TURN);
    const builds = [[() => jeep([0x3f86b8, 0xf2a13e, 0x8e62a8][n], ['CUBAO', 'BLUMENTRITT', 'MEYCAUAYAN'][n]), 1.1], [() => motor(0xd8503c), .55]];
    const cars = builds.map(([build, half], i) => ({ v: build(), half, s: i * loop / builds.length }));
    // where a distance s along the loop is: [out from the monument, sideways, heading out, heading sideways]
    const spot = s => {
      if (s < run) return [far - 1 - s, SIDE, -1, 0];
      if (s < run + TURN) { const a = (s - run) / SIDE; return [IN - Math.sin(a) * SIDE, Math.cos(a) * SIDE, -Math.cos(a), -Math.sin(a)]; }
      if (s < 2 * run + TURN) return [IN + s - run - TURN, -SIDE, 1, 0];
      const a = (s - 2 * run - TURN) / SIDE; return [far - 1 + Math.sin(a) * SIDE, -Math.cos(a) * SIDE, Math.cos(a), Math.sin(a)];
    };
    // the two places on the loop where it meets the pedestrian lane
    const lines = [far - 1 - at, run + TURN + at - IN];
    return { dx, dz, loop, cars, spot, lines };
  });

  let horn = 1;
  return {
    update(t, dt, night, player) {
      animated.forEach(f => f(t, dt));
      lampMat.emissiveIntensity = .1 + night * 1.2;
      let stuck = false;
      const stop = (clock = (clock + dt) % 15) > 9; // 9 s go, 6 s stop
      lamp.material = mat(stop ? 0xd8503c : 0x5f8f56);
      enforcer.userData.animate(dt, false);
      enforcer.rotation.y = stop ? Math.PI / 2 : 0;
      for (const road of arms) for (const c of road.cars) {
        let gap = Infinity;
        for (const b of road.cars) if (b !== c) gap = Math.min(gap, ((b.s - c.s + road.loop) % road.loop) - c.half - b.half);
        if (stop) for (const line of road.lines) {
          const d = ((line - c.s + road.loop) % road.loop) - c.half - .7; // room before the stripes
          if (d > -.3) gap = Math.min(gap, d + .25);
        }
        const place = s => { const [out, side, ho, hs] = road.spot(s % road.loop), { dx, dz } = road;
          return [M.x + dx * out - dz * side, M.z + dz * out + dx * side, dx * ho - dz * hs, dz * ho + dx * hs]; };
        const [nx, nz] = place(c.s + c.half + .4);
        if (Math.hypot(player.x - OX - nx, player.z - nz) >= .9) c.s = (c.s + Math.min(3 * dt, Math.max(0, gap - .25))) % road.loop;
        const [x, z, hx, hz] = place(c.s);
        c.v.position.set(x, 0, z); c.v.rotation.y = Math.atan2(-hz, hx);
      }
      for (const a of traffic) {
        let [gap] = room(a, a.lane);
        // cut into the next lane when boxed in, if there is space
        if (gap < .6 && Math.random() < dt * .8) {
          const lane = 1 - a.lane;
          const [front, back] = room(a, lane);
          if (front > .8 && back > .8) { a.lane = lane; gap = front; }
        }
        // random stops: passengers getting off, somebody blocking the way
        if (a.wait > 0) a.wait -= dt;
        else if (Math.random() < dt * .07) a.wait = .8 + Math.random() * 2.2;
        const next = a.a - (a.half + .4) / a.r;
        const blocked = Math.hypot(player.x - OX - M.x - Math.cos(next) * a.r, player.z - M.z - Math.sin(next) * a.r) < .9;
        let step = a.wait > 0 || blocked ? 0 : Math.min(a.speed * dt, Math.max(0, gap - .25));
        if (stop) { // hold before the lane to the monument
          for (const side of [Math.PI / 2, -Math.PI / 2]) {
            const d = ((((a.a - side) % TAU) + TAU) % TAU) * a.r - a.half - 1.1;
            if (d > -.3) step = Math.min(step, Math.max(0, d));
          }
        }
        if (!step) stuck = true;
        a.a -= step / a.r;
        a.r += (LANES[a.lane] - a.r) * Math.min(1, dt * 4);
        a.v.position.set(M.x + Math.cos(a.a) * a.r, 0, M.z + Math.sin(a.a) * a.r);
        a.v.rotation.y = Math.PI / 2 - a.a;
      }
      if ((horn -= dt) <= 0) { if (stuck) honk(); horn = .5 + Math.random() * 2; }
    },
  };
}
