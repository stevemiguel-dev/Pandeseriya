// Edit mode: select, drag, rotate and store furniture.
import * as THREE from 'three';
import * as G from './state.js';
import * as F from './furniture.js';
import * as H from './home.js';
import { FIXTURES, spotOf, rectAt, fitsFixture } from './fixtures.js';
import { preview } from './preview.js';
const { SNAP, quarter } = F;

export function createDecorator({ canvas, camera, scene, shop, home, fixtures, sfx, onStart, onStop, onChange }) {
  // The kubo and the panaderya each have their own things and rules.
  const kubo = () => G.S.stage < 2;
  const items = () => (kubo() ? G.S.kubo : G.S.furniture);
  const catalog = () => (kubo() ? H.ITEMS : F.FURNITURE);
  const fits = it => (kubo() ? H.fitsHome(it, items()) : F.fits(it, items()));
  const rectOf = it => (kubo() ? H.rectOf(it) : F.rectOf(it));
  let layer = shop;
  const sync = () => { if (kubo()) H.syncHome(G.S.kubo); layer.sync(items()); onChange(); };
  let active = false, sel = null, drag = null;
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), hitPoint = new THREE.Vector3();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const backWall = new THREE.Plane(new THREE.Vector3(0, 0, 1), 4.98), leftWall = new THREE.Plane(new THREE.Vector3(1, 0, 0), 5.98);
  const grid = new THREE.GridHelper(12, 24, 0xffffff, 0xffffff);
  grid.scale.z = 10 / 12; grid.position.y = .02; grid.material.transparent = true; grid.material.opacity = .35;
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide }));
  scene.add(grid, mark); grid.visible = mark.visible = false;

  const bar = document.body.appendChild(document.createElement('div'));
  bar.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);display:none;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;width:max-content;max-width:95vw;z-index:5';
  bar.innerHTML = '<span class="tagpaper"></span><button class="btn">⟳ Rotate (R)</button><button class="btn ghost">Store</button><button class="btn big">Done</button>';
  const [label, rotateBtn, storeBtn, doneBtn] = bar.children;

  const item = () => items().find(i => i.uid === sel);
  // Shop equipment can be dragged too, but not rotated or stored.
  const isFixture = () => !kubo() && sel in FIXTURES;
  function showFixture(at, ok) {
    label.textContent = FIXTURES[sel].name;
    rotateBtn.disabled = storeBtn.disabled = true;
    const [a, b, c, d] = rectAt(sel, at);
    mark.visible = true; mark.material.color.setHex(ok ? 0x55cc66 : 0xe0483c);
    mark.scale.set(b - a, d - c, 1); mark.position.set((a + b) / 2, .05, (c + d) / 2); mark.rotation.set(-Math.PI / 2, 0, 0);
  }
  function show(it = item(), ok = true) {
    if (isFixture()) return showFixture(spotOf(G.S.fixtures, sel), true);
    label.textContent = it ? catalog()[it.id].name : 'Drag furniture to move it';
    rotateBtn.disabled = storeBtn.disabled = !it;
    mark.visible = !!it;
    if (!it) return;
    const f = catalog()[it.id];
    mark.material.color.setHex(ok ? 0x55cc66 : 0xe0483c);
    mark.rotation.set(0, 0, 0);
    if (f.wall) {
      mark.scale.set(f.w, f.y1 - f.y0, 1);
      mark.position.set(it.r ? -5.96 : it.x, (f.y0 + f.y1) / 2, it.r ? it.x : -4.96);
      mark.rotation.y = it.r ? Math.PI / 2 : 0;
    } else {
      const [a, b, c, d] = rectOf(it);
      mark.scale.set(b - a, d - c, 1); mark.position.set(it.x, .05, it.z); mark.rotation.x = -Math.PI / 2;
    }
  }
  function aim(e) {
    ptr.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1);
    ray.setFromCamera(ptr, camera);
  }
  // Where the pointer is for this kind of piece: floor position, or a spot on the nearest wall.
  function target(f) {
    if (!f.wall) return ray.ray.intersectPlane(floor, hitPoint) ? { x: hitPoint.x, z: hitPoint.z } : null;
    const a = ray.ray.intersectPlane(backWall, new THREE.Vector3()), b = ray.ray.intersectPlane(leftWall, new THREE.Vector3());
    if (a && a.x >= -6) return { x: a.x, z: 0, r: 0 };
    return b ? { x: b.z, z: 0, r: 1 } : null;
  }
  const snap = v => Math.round(v / SNAP) * SNAP;
  function commit(next) {
    Object.assign(item(), next);
    G.save(); sync(); show();
  }

  canvas.addEventListener('pointerdown', e => {
    if (!active || drag) return;
    aim(e);
    const hit = ray.intersectObjects(layer.root.children, true)[0];
    if (!kubo()) {
      const near = ray.intersectObjects(Object.values(fixtures).filter(g => g.visible), true)[0];
      if (near && (!hit || near.distance < hit.distance)) {
        sel = Object.keys(fixtures).find(id => { for (let o = near.object; o; o = o.parent) if (o === fixtures[id]) return true; });
        const at = spotOf(G.S.fixtures, sel), p = ray.ray.intersectPlane(floor, hitPoint);
        drag = { id: e.pointerId, fixture: true, off: p ? { x: at.x - p.x, z: at.z - p.z } : { x: 0, z: 0 }, next: at, ok: true };
        canvas.setPointerCapture(e.pointerId);
        sfx('click'); return show();
      }
    }
    if (!hit) { sel = null; return show(); }
    sel = hit.object.userData.uid;
    const it = item(), f = catalog()[it.id], p = target(f);
    drag = { id: e.pointerId, off: p && (p.r ?? it.r) === it.r ? { x: it.x - p.x, z: f.wall ? 0 : it.z - p.z } : { x: 0, z: 0 }, next: { ...it }, ok: true };
    canvas.setPointerCapture(e.pointerId);
    sfx('click'); show();
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    aim(e);
    if (drag.fixture) {
      if (!ray.ray.intersectPlane(floor, hitPoint)) return;
      // snap in steps from the original spot, so it can always go back exactly
      const [hx, hz] = FIXTURES[sel].home, step = (v, h) => h + Math.round((v - h) / .25) * .25;
      const next = { x: step(hitPoint.x + drag.off.x, hx), z: step(hitPoint.z + drag.off.z, hz) };
      drag.next = next; drag.ok = fitsFixture(sel, next, G.S.fixtures, G.S.furniture);
      fixtures[sel].position.set(next.x, 0, next.z);
      return showFixture(next, drag.ok);
    }
    const it = item(), p = target(catalog()[it.id]);
    if (!p) return;
    const next = { ...it, x: snap(p.x + drag.off.x), z: snap(p.z + drag.off.z), r: p.r ?? it.r };
    drag.next = next; drag.ok = fits(next);
    layer.pose(layer.objects.get(sel).g, next); show(next, drag.ok);
  });
  const drop = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const { next, ok, fixture } = drag; drag = null;
    if (fixture) {
      if (ok && e.type !== 'pointercancel') { G.S.fixtures[sel] = next; G.save(); sfx('pop'); }
      else sfx('no');
      sync(); return show(); // sync puts the piece back if the spot was refused
    }
    if (ok && e.type !== 'pointercancel') { commit(next); sfx('pop'); }
    else { sfx('no'); layer.sync(items()); show(); }
  };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);

  function rotate() {
    const it = item();
    if (!it || drag) return;
    const wall = catalog()[it.id].wall;
    // Wall pieces "rotate" by moving to the other wall.
    for (let k = 1; k < (wall ? 2 : 4); k++) {
      const next = { ...it, r: wall ? 1 - it.r : quarter(it.r + k) };
      if (fits(next)) { commit(next); return sfx('pop'); }
    }
    sfx('no');
  }
  function start(uid = null) {
    active = true; layer = kubo() ? home : shop; sel = uid; bar.style.display = 'flex'; grid.visible = true;
    onStart(); tray(); show();
  }
  function stop() {
    if (drag) { drag = null; sync(); }
    active = false; sel = null; bar.style.display = 'none'; grid.visible = mark.visible = false;
    onStop();
  }
  // Lola's unplaced things wait in a row above the toolbar.
  const box = bar.appendChild(document.createElement('div'));
  box.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:center;gap:6px;width:100%;order:-1';
  function tray() {
    box.innerHTML = '';
    if (!kubo()) return;
    for (const it of G.S.kubo.filter(i => !i.placed)) {
      const b = box.appendChild(document.createElement('button'));
      b.className = 'btn tray-item';
      b.innerHTML = `<img src="${preview('kubo-' + it.id, home.objects.get(it.id).g)}" alt=""><span>+ ${H.ITEMS[it.id].name}</span>`;
      b.onclick = () => {
        for (let z = -2.5; z <= 2; z += .5) for (let x = -2.5; x <= 2.5; x += .5) {
          const next = { ...it, x, z, placed: true };
          if (!fits(next)) continue;
          sel = it.uid; commit(next); tray(); return sfx('pop');
        }
        sfx('no');
      };
    }
  }
  rotateBtn.onclick = () => { rotate(); rotateBtn.blur(); };
  storeBtn.onclick = () => { if (!item() || drag) return; item().placed = false; G.save(); sel = null; sync(); tray(); sfx('pop'); show(); };
  doneBtn.onclick = () => { doneBtn.blur(); stop(); };
  addEventListener('keydown', e => {
    if (!active) return;
    const k = e.key.toLowerCase();
    if (k === 'r') rotate();
    if (k === 'escape') stop();
  });
  return { start, stop, get active() { return active; } };
}
