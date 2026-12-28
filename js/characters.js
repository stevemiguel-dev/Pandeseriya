// Storybook villagers: cel shading, painted faces, sculpted hair.
import * as THREE from 'three';
import { group } from './kit.js';

const ramp = new THREE.DataTexture(new Uint8Array([150, 215, 255]), 3, 1, THREE.RedFormat);
ramp.needsUpdate = true;
const toons = new Map();
const toon = c => toons.get(c) || toons.set(c, new THREE.MeshToonMaterial({ color: c, gradientMap: ramp })).get(c);

function part(parent, geo, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geo, toon(color));
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true;
  parent.add(m); return m;
}
const sphere = (r, ...a) => new THREE.SphereGeometry(r, 28, 20, ...a);
const capsule = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 16);
const lathe = pts => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 28);
const R = .4;
const hex = n => '#' + n.toString(16).padStart(6, '0');

function faceTexture(look, blink) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.lineCap = 'round';
  const oval = (x, y, rx, ry, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  const curve = (x1, y1, cx, cy, x2, y2, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke(); };
  for (const s of [-1, 1]) {
    const x = 256 + s * 92;
    const blush = g.createRadialGradient(x + s * 34, 318, 4, x + s * 34, 318, 46);
    blush.addColorStop(0, 'rgba(235,90,90,.55)'); blush.addColorStop(1, 'rgba(235,90,90,0)');
    oval(x + s * 34, 318, 46, 32, blush);
    curve(x - 30, 174 + (s < 0 ? 4 : -4), x, 156, x + 30, 174 + (s < 0 ? -4 : 4), 11, look.style === 'bun' && look.glasses && look.elder ? '#a9a19a' : '#4a2e22');
    if (blink) curve(x - 27, 250, x, 272, x + 27, 250, 12, '#33201a');
    else {
      oval(x, 250, 29, 40, '#33201a');
      oval(x, 266, 18, 17, look.iris || '#8a5434');
      oval(x + 9, 232, 11, 13, '#fff');
      oval(x - 11, 268, 5, 6, '#fff');
      curve(x - 34, 236, x, 193, x + 34, 232, 10, '#2a1812');
      if (look.lashes) curve(x + s * 30, 228, x + s * 40, 222, x + s * 46, 210, 8, '#2a1812');
    }
    if (look.elder) curve(x + s * 46, 262, x + s * 58, 266, x + s * 66, 278, 5, 'rgba(90,50,35,.55)');
  }
  curve(249, 300, 256, 307, 264, 300, 7, 'rgba(110,55,35,.6)'); // nose
  g.fillStyle = '#8f3532'; g.beginPath(); g.moveTo(222, 340); g.quadraticCurveTo(256, 346, 290, 340);
  g.quadraticCurveTo(256, 398, 222, 340); g.fill();
  oval(256, 362, 16, 8, '#e87d78');
  if (look.stubble) curve(214, 326, 256, 312, 298, 326, 13, '#3a241a'); // moustache
  if (look.glasses) {
    g.strokeStyle = '#6b4530'; g.lineWidth = 9;
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(256 + s * 92, 250, 58, 56, 0, 0, 7); g.stroke(); }
    curve(222, 240, 256, 224, 290, 240, 9, '#6b4530');
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function hair(head, look) {
  const h = look.hair;
  // crown, tilted back so the forehead shows
  const top = part(head, sphere(R * 1.075, 0, Math.PI * 2, 0, Math.PI * .52), h, 0, .012, -.012);
  top.rotation.x = -.5;
  part(head, sphere(R * 1.065, Math.PI * .92, Math.PI * 1.16, Math.PI * .28, Math.PI * (look.style === 'short' || look.style === 'cap' ? .4 : .48)), h, 0, 0, -.015);
  const lock = (x, y, z, sx, sy, sz, rz = 0, color = h) => {
    const m = part(head, sphere(.12), color, x, y, z, sx, sy, sz); m.rotation.z = rz; return m;
  };
  // swept fringe
  if (look.style !== 'cap') {
    lock(-.15, .29, .27, 1.6, .5, .6, .5);
    lock(.08, .32, .28, 1.5, .46, .55, -.24);
    lock(.23, .26, .25, 1.0, .46, .55, -.72);
  }
  for (const s of [-1, 1]) lock(s * .375, .02, .06, .52, look.style === 'long' ? 2.1 : 1.15, .8, s * .12);
  if (look.style === 'bun') { lock(0, .4, -.2, 1.55, 1.35, 1.45); lock(0, .33, -.18, 1.7, .32, 1.6, 0, 0xe8584e); }
  if (look.style === 'pony') { lock(0, .2, -.45, 1, 1, 1, 0, 0xe8584e); lock(0, .08, -.54, 1.15, 1.8, 1.05); lock(.03, -.13, -.55, .75, 1.3, .75); }
  if (look.style === 'long') {
    part(head, lathe([[.01, -.5], [.3, -.47], [.42, -.28], [.4, 0], [.25, .25], [.01, .3]]), h, 0, 0, -.14, 1, 1, .62);
    lock(.3, .25, .22, .5, .5, .5, 0, 0xfff1c9);
  }
  if (look.style === 'short') { lock(-.02, .43, .08, 1.7, .7, 1.4, .1); lock(.12, .41, .18, 1, .65, 1, -.4); }
  if (look.style === 'cap') {
    const cap = part(head, sphere(R * 1.12, 0, Math.PI * 2, 0, Math.PI * .5), look.cap, 0, .07, -.01, 1, .92, 1);
    cap.rotation.x = -.26;
    const brim = part(head, new THREE.CylinderGeometry(.25, .25, .035, 28), look.cap, 0, .235, .38, 1, 1, .8);
    brim.rotation.x = .08;
    lock(0, .53, -.12, .35, .28, .35);
  }
  if (look.style === 'baker') {
    part(head, new THREE.CylinderGeometry(.27, .25, .19, 28), 0xfffaf0, 0, .43, -.07);
    for (const [x, z] of [[0, 0], [-.17, .02], [.17, .02], [0, .13], [0, -.15]])
      part(head, sphere(.19), 0xfffaf0, x, .58, z - .07, 1, .82, 1);
  }
}

export function makeCharacter(parent, look) {
  const root = group(parent);
  const body = group(root);
  const wide = look.big ? 1.16 : 1;
  const bottom = look.skirt ?? look.pants;
  const legs = [-.11, .11].map(x => {
    const l = group(body, x, .4, 0);
    part(l, capsule(.075, .2), look.skirt ? look.skin : look.pants, 0, -.17, 0);
    part(l, sphere(.1), look.shoes ?? 0x8a4f34, 0, -.34, .035, 1, .6, 1.4);
    return l;
  });
  // hips, then a soft bell-shaped top
  if (look.skirt) part(body, lathe([[.01, .24], [.3, .25], [.27, .34], [.17, .56], [.01, .58]]), bottom, 0, 0, 0, wide, 1, wide * .9);
  else part(body, sphere(.2), bottom, 0, .43, 0, wide, .7, .85);
  part(body, lathe([[.01, .44], [.225, .45], [.235, .53], [.19, .7], [.185, .82], [.13, .93], [.06, .96], [.01, .96]]), look.shirt, 0, 0, 0, wide, 1, wide * .88);
  // collar and buttons
  for (const s of [-1, 1]) {
    const c = part(body, sphere(.07), look.trim ?? 0xfffaf0, s * .065, .91, .13, 1.15, .5, .6); c.rotation.z = s * -.45;
  }
  if (!look.apron) for (const y of [.8, .7, .6]) part(body, sphere(.018), look.trim ?? 0xfffaf0, 0, y, .185 * wide, 1, 1, .6);
  if (look.apron) { // front-only panel that hugs the body
    const panel = new THREE.LatheGeometry([[.268, .36], [.252, .47], [.246, .54], [.203, .7], [.197, .8]].map(([x, y]) => new THREE.Vector2(x, y)), 16, -.85, 1.7);
    part(body, panel, look.apron, 0, 0, 0, wide, 1, wide * .9);
    part(body, capsule(.012, .1), 0xd98c5f, 0, .55, .232, 1, 1, .5).rotation.z = Math.PI / 2;
  }
  const arms = [-1, 1].map(s => {
    const a = group(body, s * .2 * wide, .84, 0);
    a.rotation.z = s * .42;
    part(a, capsule(.07, .07), look.shirt, 0, -.07, 0);
    part(a, capsule(.05, .13), look.skin, 0, -.2, 0);
    part(a, sphere(.068), look.skin, 0, -.31, 0);
    return a;
  });
  if (look.towel) { const t = part(body, capsule(.05, .24), 0xfffdf5, .13, .8, .17, 1.3, 1, .5); t.rotation.z = .12; }
  if (look.bag) {
    part(body, sphere(.2), look.bag, 0, .68, -.23, 1.05, 1.15, .65);
    for (const s of [-1, 1]) part(body, capsule(.022, .26), look.bag, s * .12, .78, .15, 1, 1, .7);
  }

  const head = group(body, 0, 1.3, 0);
  part(head, sphere(R), look.skin, 0, 0, 0, 1.04, .96, 1);
  const open = faceTexture(look, false), shut = faceTexture(look, true);
  const faceMat = new THREE.MeshToonMaterial({ map: open, transparent: true, gradientMap: ramp, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const face = new THREE.Mesh(sphere(R * 1.004, Math.PI / 2 - .92, 1.84, Math.PI / 2 - .84, 1.82), faceMat);
  face.scale.set(1.04, .96, 1); head.add(face);
  for (const s of [-1, 1]) part(head, sphere(.075), look.skin, s * .41, -.04, -.01, .55, 1, .8);
  hair(head, look);

  let t = Math.random() * 9;
  root.userData.animate = (dt, moving) => {
    t += dt;
    const sw = moving ? Math.sin(t * 11) * .7 : 0;
    legs[0].rotation.x = sw; legs[1].rotation.x = -sw;
    arms[0].rotation.x = -sw * .85; arms[1].rotation.x = sw * .85;
    body.position.y = moving ? Math.abs(Math.sin(t * 11)) * .075 : 0;
    body.scale.y = 1 + (moving ? 0 : Math.sin(t * 2.2) * .012);
    body.rotation.z = moving ? Math.sin(t * 11) * .045 : 0;
    head.rotation.z = Math.sin(t * 1.3) * .045;
    faceMat.map = (t % 3.7) < .13 ? shut : open;
  };
  return root;
}
