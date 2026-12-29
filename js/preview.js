// Shop thumbnails, rendered once from the real 3D models.
import * as THREE from 'three';
import { FURNITURE } from './furniture.js';
import { PETS, makeCat } from './pets.js';
import { HELPERS } from './katulong.js';
import { makeCharacter } from './characters.js';
const cache = {};
let r;
// Pass `model` for things that are not in the furniture catalog (the kubo's).
export function preview(id, model) {
  if (cache[id]) return cache[id];
  const face = PETS[id] || HELPERS[id]; // living things are pictured from the front
  try {
    if (!r) { r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(360, 360, false); }
    const scene = new THREE.Scene(), g = model ? model.clone() : new THREE.Group();
    if (model) { g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.visible = true; }
    else FURNITURE[id].build(g, []);
    const hidden = []; g.traverse(o => { if (!o.visible) hidden.push(o); }); hidden.forEach(o => o.removeFromParent()); // or they shrink the picture
    const sun = new THREE.DirectionalLight(0xfff0cc, 2.2); sun.position.set(3, 6, 5);
    scene.add(g, sun, new THREE.HemisphereLight(0xfff6e0, 0x8a7a55, 1.6));
    const ball = new THREE.Box3().setFromObject(g).getBoundingSphere(new THREE.Sphere()), s = ball.radius * 1.05;
    const cam = new THREE.OrthographicCamera(-s, s, s, -s, .1, 100);
    const dir = face ? new THREE.Vector3(.4, .25, 1) : FURNITURE[id]?.wall ? new THREE.Vector3(.35, .3, 1) : new THREE.Vector3(1, 1.05, 1.15);
    cam.position.copy(ball.center).addScaledVector(dir.normalize(), 20); cam.lookAt(ball.center);
    r.render(scene, cam);
    return (cache[id] = r.domElement.toDataURL());
  } catch { return ''; }
}

// Pictures for the Friends page.
export const portrait = id => cache[id] || preview(id, PETS[id] ? makeCat(id).mesh : makeCharacter(new THREE.Group(), HELPERS[id].look));
