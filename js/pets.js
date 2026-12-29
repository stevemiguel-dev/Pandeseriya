// Moksha and Chips: a tribute. They wander the barrio once adopted.
import * as THREE from 'three';
export const PETS = {
  moksha: { name: 'Moksha', note: 'A chonky gray boy', price: 300, speed: .8 },
  chips: { name: 'Chips', note: 'A brown tabby and white girl', price: 300, speed: 1.2 },
};

export function makeCat(id) {
  const g = new THREE.Group(), mo = id === 'moksha';
  const m = c => new THREE.MeshLambertMaterial({ color: c });
  const fur = m(mo ? 0x77767a : 0x857460), white = m(0xf2efe9), dark = m(mo ? 0x5d5c61 : 0x40352c);
  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, parent = g) => {
    const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; parent.add(o); return o;
  };
  const ball = new THREE.SphereGeometry(1, 14, 10), box = new THREE.BoxGeometry(1, 1, 1), cone = new THREE.ConeGeometry(.07, .15, 4);
  const w = mo ? .24 : .17;
  add(ball, fur, 0, .3, -.04, w, mo ? .22 : .16, .32); // body
  if (!mo) { add(ball, white, 0, .25, 0, .165, .13, .3); for (const z of [-.18, -.04, .1]) add(box, dark, 0, .455, z, .2, .015, .04); }
  else add(ball, fur, 0, .31, .14, .2, .2, .16); // fluffy chest
  add(ball, fur, 0, .52, .27, mo ? .18 : .14, mo ? .16 : .13, .14); // head
  add(ball, mo ? m(0xaaa8a8) : white, 0, .48, .39, .075, .05, .04); // muzzle
  add(ball, m(0x2a2528), 0, .5, .43, .022, .016, .012);
  for (const s of [-1, 1]) {
    add(cone, fur, s * .1, .68, .26);
    add(ball, m(mo ? 0xd9da7a : 0xb5b36a), s * .065, .55, .39, .03, .03, .015);
    add(ball, dark, s * .065, .55, .406, .01, .022, .006);
  }
  const legs = [[-1, .14], [1, .14], [-1, -.22], [1, -.22]].map(([s, z]) => {
    const leg = new THREE.Group(); leg.position.set(s * w * .6, .22, z); g.add(leg);
    add(box, mo ? fur : white, 0, -.11, 0, .08, .22, .09, leg); return leg;
  });
  const tail = new THREE.Group(); tail.position.set(0, .34, -.32); tail.rotation.x = -.7; g.add(tail);
  for (let i = 0; i < 5; i++) add(ball, !mo && i % 2 ? dark : fur, 0, i * .09, 0, mo ? .07 : .045, .07, mo ? .07 : .045, tail);
  return { mesh: g, legs, tail };
}

export function createPets(scene, grid, blocked) {
  const cats = {};
  let t = 0;
  const spot = () => {
    for (let i = 0; i < 40; i++) {
      const x = grid.minx + Math.random() * (grid.maxx - grid.minx), z = grid.minz + Math.random() * (grid.maxz - grid.minz);
      if (!blocked(x, z)) return { x, z };
    }
    return { x: 0, z: 3.5 };
  };
  const clear = (a, b) => { for (let k = 1; k <= 20; k++) if (blocked(a.x + (b.x - a.x) * k / 20, a.z + (b.z - a.z) * k / 20)) return false; return true; };
  return function update(dt, home, owned = {}) {
    t += dt;
    for (const id in PETS) {
      let c = cats[id];
      if (!c) {
        if (!home || !owned[id]) continue;
        c = cats[id] = { ...makeCat(id), to: null, rest: 1 };
        const p = spot(); c.mesh.position.set(p.x, 0, p.z); scene.add(c.mesh);
      }
      c.mesh.visible = home && !!owned[id];
      if (!c.mesh.visible) continue;
      const pos = c.mesh.position;
      if (blocked(pos.x, pos.z)) { const p = spot(); pos.set(p.x, 0, p.z); c.to = null; }
      if (!c.to && (c.rest -= dt) <= 0) { const p = spot(); if (clear(pos, p)) c.to = p; else c.rest = .2; }
      if (c.to) {
        const dx = c.to.x - pos.x, dz = c.to.z - pos.z, d = Math.hypot(dx, dz), step = PETS[id].speed * dt;
        if (d <= step || !clear(pos, c.to)) { c.to = null; c.rest = 2 + Math.random() * 5; }
        else { pos.x += dx / d * step; pos.z += dz / d * step; c.mesh.rotation.y = Math.atan2(dx, dz); }
      }
      c.legs.forEach((l, i) => (l.rotation.x = c.to ? Math.sin(t * 9 + (i === 1 || i === 2 ? Math.PI : 0)) * .5 : 0));
      c.tail.rotation.z = Math.sin(t * 2 + (id === 'chips' ? 2 : 0)) * .25;
    }
  };
}
