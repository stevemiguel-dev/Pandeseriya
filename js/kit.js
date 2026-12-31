// Small helpers for building soft, rounded toy-like geometry.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const mats = new Map(), geos = new Map();
export function mat(color, opts) {
  if (opts) return new THREE.MeshStandardMaterial({ color, roughness: .85, ...opts });
  if (!mats.has(color)) mats.set(color, new THREE.MeshStandardMaterial({ color, roughness: .85 }));
  return mats.get(color);
}
const geo = (key, make) => geos.get(key) || geos.set(key, make()).get(key);

function place(parent, g, color, x, y, z, opts) {
  const m = new THREE.Mesh(g, color.isMaterial ? color : mat(color, opts));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  parent.add(m); return m;
}
export const box = (p, w, h, d, c, x = 0, y = 0, z = 0, r = .08) =>
  place(p, geo(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01))), c, x, y, z);
export const ball = (p, r, c, x, y, z, sx = 1, sy = 1, sz = 1) => {
  const m = place(p, geo(`s${r}`, () => new THREE.SphereGeometry(r, 16, 12)), c, x, y, z);
  m.scale.set(sx, sy, sz); return m;
};
export const cyl = (p, rt, rb, h, c, x, y, z, seg = 16) =>
  place(p, geo(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), c, x, y, z);
export const cone = (p, r, h, c, x, y, z, seg = 16) =>
  place(p, geo(`k${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg)), c, x, y, z);
export function group(parent, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g;
}
export function textPanel(parent, text, w, h, bg, fg, x, y, z) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(12, 12, c.width - 24, c.height - 24);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = c.height * .55;
  do { g.font = `800 ${size}px Gaegu, system-ui, sans-serif`; size -= 2; } while (g.measureText(text).width > c.width - 60);
  g.fillText(text, c.width / 2, c.height / 2 + 3);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: .8 }));
  m.position.set(x, y, z); parent.add(m); return m;
}

// Each bread has its own silhouette.
export function breadMesh(parent, id, x, y, z, s = 1) {
  const g = group(parent, x, y, z); g.scale.setScalar(s);
  if (id === 'pandesal') {
    ball(g, .13, 0xd39a55, 0, .07, 0, 1.25, .75, .95);
    box(g, .2, .012, .025, 0xf0cf93, 0, .17, 0, .005);
  } else if (id === 'pandecoco') {
    ball(g, .15, 0xbd7a38, 0, .08, 0, 1, .7, 1);
    ball(g, .05, 0xf3e3bd, 0, .17, 0, 1, .5, 1);
  } else if (id === 'spanish') {
    const r = cyl(g, .085, .085, .3, 0xe2ad60, 0, .085, 0, 10); r.rotation.z = Math.PI / 2;
    for (const e of [-.17, .17]) ball(g, .06, 0xc98d45, e, .08, 0);
  } else if (id === 'malunggay') {
    ball(g, .13, 0xd39a55, 0, .07, 0, 1.25, .75, .95);
    for (const [a, b] of [[-.07, .02], [.02, -.04], [.08, .03]]) ball(g, .025, 0x4f8a3c, a, .16, b);
  } else if (id === 'kalihim') {
    box(g, .28, .12, .2, 0xd9a05b, 0, .07, 0, .04);
    box(g, .2, .03, .12, 0xc0392b, 0, .14, 0, .01);
  } else if (id === 'ubecheese') {
    ball(g, .13, 0x8e62a8, 0, .07, 0, 1.25, .75, .95);
    ball(g, .05, 0xffd24d, 0, .16, 0, 1.2, .5, 1);
  } else if (id === 'eggpie') {
    cyl(g, .17, .13, .08, 0xd39a55, 0, .05, 0, 12);
    cyl(g, .14, .14, .03, 0xa8611f, 0, .1, 0, 12);
  } else {
    ball(g, .16, 0xeebd62, 0, .07, 0, 1, .55, 1);
    ball(g, .11, 0xf3c974, 0, .14, 0, 1, .6, 1);
    ball(g, .065, 0xfff2b8, 0, .2, 0, 1, .6, 1);
  }
  return g;
}
