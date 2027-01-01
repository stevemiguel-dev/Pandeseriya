// Game loop: camera, movement, pathfinding, customers, day cycle.
import * as THREE from 'three';
import { has } from './mastery.js';
import { HELPERS } from './katulong.js';
import * as G from './state.js';
import { createPets } from './pets.js';
import { startCloud } from './cloud.js';
import { NEIGHBORS, RECIPES } from './data.js';
import { buildWorld } from './world.js';
import { FURNITURE, rectOf } from './furniture.js';
import { rectOf as homeRect } from './home.js';
import { createDecorator } from './decorate.js';
import { makeCharacter } from './characters.js';
import { layoutFor, RETURN_AT } from './layout.js';
import { createOutline } from './outline.js';
import { createUI } from './ui.js';
import { BEBANG } from './bebang.js';
import { initAudio, sfx } from './audio.js';

await startCloud();
G.load();
const canvas = document.getElementById('game');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
catch (e) { window.pandeFail?.('This browser could not start 3D graphics (WebGL).'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfe4ea);
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 120);
const camDir = new THREE.Vector3(1, 1.05, 1.15).normalize();
const focus = new THREE.Vector3(0, .8, 0);

const hemi = new THREE.HemisphereLight(0xfff6e0, 0x8a7a55, 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0cc, 2.2);
sun.position.set(7, 14, 9); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 90 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
scene.add(sun, sun.target);

const world = buildWorld(scene);
world.applyState(G.S);

let player, worn;
function dress() { // rebuild the baker only when the look changes
  const key = JSON.stringify(G.S.look);
  if (key === worn) return;
  worn = key;
  const old = player;
  player = makeCharacter(scene, G.S.look);
  if (!old) return;
  player.position.copy(old.position); player.rotation.y = old.rotation.y;
  scene.remove(old); window.pandeserya.player = player;
}
dress();
let layout = layoutFor(G.S.stage, G.S.area), stage = G.S.stage;
player.position.set(layout.start.x, 0, layout.start.z);

// ---------- pathfinding on a small grid ----------
const CELL = .4;
let MINX, MINZ, NX, NZ;
function useGrid() {
  const g = layout.grid;
  MINX = g.minx; MINZ = g.minz; NX = Math.round((g.maxx - g.minx) / CELL) + 1; NZ = Math.round((g.maxz - g.minz) / CELL) + 1;
}
useGrid();
function blocked(x, z) {
  const g = layout.grid;
  if (x < g.minx || x > g.maxx || z < g.minz || z > g.maxz) return true;
  const hit = ([a, b, c, d]) => x > a - .22 && x < b + .22 && z > c - .22 && z < d + .22;
  if (layout.blockers.some(hit)) return true;
  if (G.S.stage < 2 || G.S.area !== 'home') return false;
  return G.S.furniture.some(i => i.placed && !FURNITURE[i.id].wall && !FURNITURE[i.id].flat && hit(rectOf(i)));
}
const cellOf = (x, z) => [Math.max(0, Math.min(NX - 1, Math.round((x - MINX) / CELL))), Math.max(0, Math.min(NZ - 1, Math.round((z - MINZ) / CELL)))];
function findPath(from, to) {
  const [sx, sz] = cellOf(from.x, from.z), [tx, tz] = cellOf(to.x, to.z);
  const prev = new Map([[sx + sz * NX, -1]]), q = [[sx, sz]];
  let best = [sx, sz], bd = Infinity;
  for (let i = 0; i < q.length; i++) {
    const [x, z] = q[i], d = Math.hypot(x - tx, z - tz);
    if (d < bd) { bd = d; best = [x, z]; if (!d) break; }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const nx = x + dx, nz = z + dz, k = nx + nz * NX;
      if (nx < 0 || nz < 0 || nx >= NX || nz >= NZ || prev.has(k) || blocked(MINX + nx * CELL, MINZ + nz * CELL)) continue;
      if (dx && dz && (blocked(MINX + nx * CELL, MINZ + z * CELL) || blocked(MINX + x * CELL, MINZ + nz * CELL))) continue;
      prev.set(k, x + z * NX); q.push([nx, nz]);
    }
  }
  const path = [];
  for (let k = best[0] + best[1] * NX; prev.get(k) !== -1; k = prev.get(k))
    path.unshift(new THREE.Vector3(MINX + (k % NX) * CELL, 0, MINZ + Math.floor(k / NX) * CELL));
  if (!blocked(to.x, to.z) && bd < 1.5) path.push(new THREE.Vector3(to.x, 0, to.z));
  return path;
}

// ---------- customers ----------
const customers = [];
let spawnIn = 2.5, lastId = null;
const queueSpots = () => [...layout.queue, ...(layout.extraQueue || []).slice(0, G.buff('seats'))];
function spawnCustomer(forceId) {
  if (!G.hasItem('mesa')) return;
  const slot = queueSpots().findIndex((_, i) => !customers.some(c => c.slot === i));
  if (slot < 0) return;
  const here = new Set(customers.map(c => c.npc.id));
  const pool = NEIGHBORS.filter(n => !here.has(n.id) && n.id !== lastId);
  const npc = NEIGHBORS.find(n => n.id === forceId) || pool[Math.random() * pool.length | 0];
  if (!npc) return;
  lastId = npc.id;
  const known = Object.keys(RECIPES).filter(G.unlocked);
  const recipe = G.S.served > 0 && known.includes(npc.likes) && Math.random() < (has(G.S, 'request') ? .75 : .55) ? npc.likes
    : G.S.served === 0 ? 'pandesal' : known[Math.random() * known.length | 0];
  const max = recipe === 'ensaymada' ? 2 : recipe === 'pandesal' ? 5 : 3;
  const qty = G.S.served === 0 ? 3 : 1 + (Math.random() * Math.min(max + G.buff('capacity') + (has(G.S, 'favorite') ? 2 : 0), G.batchOf(recipe)) | 0);
  const mesh = makeCharacter(scene, npc.look);
  const side = Math.random() < .5 ? -1 : 1;
  mesh.position.set(side * 11, 0, 6.4);
  const spot = queueSpots()[slot];
  customers.push({
    npc, recipe, qty, slot, mesh, state: 'arriving', patience: (G.S.served < 2 ? 200 : 80) + (has(G.S, 'pasensya') ? 40 : 0) + (has(G.S, 'kilala') ? 20 : 0) + (has(G.S, 'mainit') ? 20 : 0) + G.buff('patience'),
    line: npc.hello[Math.random() * npc.hello.length | 0],
    path: [new THREE.Vector3(2.7, 0, 6.4), new THREE.Vector3(2.7, 0, 3.9), new THREE.Vector3(spot.x, 0, spot.z)],
  });
}
// Every so often a stranger buys for a whole crowd.
const BULK = [
  ['Kuya Jun', 'Pakain sa mga walang tirahan', 'Pakakainin ko yung mga natutulog sa may simbahan.'],
  ['Tita Baby', 'May handaan', 'Birthday ng apo ko! Damihan mo, ha.'],
  ['Kap. Romy', 'Fiesta ng barangay', 'Fiesta bukas. Kailangan ng tinapay para sa lahat!'],
  ['Ma’am Liza', 'Teacher', 'Recognition day ng mga bata. Pang-meryenda sana.'],
  ['Mang Ben’s cousin', 'Lamay sa kanto', 'May lamay kami. Pang-kape ng mga bisita.'],
];
// One chance per day, from the late morning on, once you have a few sales behind you.
function spawnBulk() {
  if (G.S.bulkDay === G.S.day || G.S.served < 5 || G.S.clock < .2 || !G.hasItem('mesa')) return;
  const slot = queueSpots().findIndex((_, i) => !customers.some(c => c.slot === i));
  if (slot < 0) return;
  G.S.bulkDay = G.S.day; G.save();
  if (Math.random() > .4) return; // not today
  const [name, role, line] = BULK[Math.random() * BULK.length | 0];
  const known = Object.keys(RECIPES).filter(id => G.unlocked(id) && !RECIPES[id].uses);
  const recipe = known[Math.random() * known.length | 0];
  const most = Math.max(10, Math.min(30, Math.floor(G.stockCap() * .6)));
  const qty = 10 + (Math.random() * (most - 9) | 0);
  const mesh = makeCharacter(scene, NEIGHBORS[Math.random() * NEIGHBORS.length | 0].look), spot = queueSpots()[slot];
  mesh.position.set(-11, 0, 6.4);
  customers.push({
    npc: { id: 'bulk', name, role, thanks: ['Maraming salamat! Ang dami nilang matutuwa.'] },
    recipe, qty, slot, mesh, line, state: 'arriving', patience: 300,
    path: [new THREE.Vector3(2.7, 0, 6.4), new THREE.Vector3(2.7, 0, 3.9), new THREE.Vector3(spot.x, 0, spot.z)],
  });
  ui.toast(`Big order! ${name} needs ${qty} ${RECIPES[recipe].name}.`, true);
}
// Every third day, after the morning rush starts. She never counts as a normal sale.
function spawnBebang() {
  if ((G.S.maritesDay && G.S.day - G.S.maritesDay < 3) || !G.hasItem('mesa')) return;
  const slot = queueSpots().findIndex((_, i) => !customers.some(c => c.slot === i));
  if (slot < 0) return;
  G.S.maritesDay = G.S.day; G.save();
  const mesh = makeCharacter(scene, BEBANG.look), spot = queueSpots()[slot];
  mesh.position.set(-11, 0, 6.4);
  customers.push({
    npc: BEBANG, bratty: true, slot, mesh, state: 'arriving', patience: 150,
    line: BEBANG.hello[Math.random() * BEBANG.hello.length | 0],
    path: [new THREE.Vector3(2.7, 0, 6.4), new THREE.Vector3(2.7, 0, 3.9), new THREE.Vector3(spot.x, 0, spot.z)],
  });
  ui.toast('Uh oh. Aling Bebang is coming…', true);
}
function leave(c, happy) {
  c.state = 'leaving'; c.happy = happy;
  c.path = [new THREE.Vector3(2.7, 0, 3.9), new THREE.Vector3(2.7, 0, 6.4), new THREE.Vector3(Math.random() < .5 ? -13 : 13, 0, 6.6)];
}
function serve(c, mult) {
  if (c.state !== 'waiting') return;
  const res = G.sell(c.npc.id, c.recipe, c.qty, mult);
  if (!res) { sfx('no'); ui.toast(`You need ${c.qty} ${RECIPES[c.recipe].name}. Bake some first!`); return; }
  sfx('coin');
  ui.float(c.mesh.position, `+₱${res.total}${res.tip ? ' ♥' : ''}`);
  ui.toast(`${c.npc.name}: “${c.npc.thanks[Math.random() * c.npc.thanks.length | 0]}”`);
  ui.xp(res.xp, res.up);
  leave(c, true); ui.refresh();
}
function decline(c) { if (c.state === 'waiting') { sfx('click'); ui.toast(`${c.npc.name}: “Sige, balik na lang ako.”`); leave(c, false); ui.refresh(); } }

function walk(obj, path, speed, dt) {
  if (!path.length) return false;
  let left = speed * dt;
  while (path.length && left > 0) {
    const d = path[0].clone().sub(obj.position); d.y = 0;
    const len = d.length();
    if (len > .001) turn(obj, Math.atan2(d.x, d.z), dt);
    if (len <= left) { obj.position.x = path[0].x; obj.position.z = path[0].z; path.shift(); left -= len; }
    else { obj.position.addScaledVector(d, left / len); left = 0; }
  }
  return true;
}
function turn(obj, angle, dt) {
  const d = Math.atan2(Math.sin(angle - obj.rotation.y), Math.cos(angle - obj.rotation.y));
  obj.rotation.y += d * Math.min(1, dt * 14);
}

// ---------- player control ----------
let playerPath = [], pending = null, arrivedFace = null;
const keys = new Set();
function goTo(id) {
  const s = layout.stations[id];
  if (!s) return;
  if (id === 'oven1' && !G.S.owned.oven2) id = 'catalog';
  const st = layout.stations[id];
  pending = id; arrivedFace = null;
  playerPath = findPath(player.position, st);
}
function use(id) {
  const st = layout.stations[id];
  arrivedFace = st.face;
  if (id.startsWith('oven')) {
    const i = +id[4], o = G.S.ovens[i], before = G.stockCount(), got = G.collect(i);
    if (got) { sfx('pop'); ui.float(player.position, `+${G.stockCount() - before} ${RECIPES[got].name}`); ui.refresh(); }
    else if (o && Date.now() >= o.end) { sfx('no'); ui.toast(`Bread stock is full (${G.stockCap()}). Sell some or get an Estante ng Tinapay.`); }
    else ui.open('bake');
  } else if (id === 'pantry') ui.open('pantry');
  else if (id === 'catalog') ui.open('decor');
  else if (id === 'bed') sleep();
  else if (id === 'sakay') travel('bayan');
  else if (id === 'uwi') travel('home');
  else if (id.startsWith('stall_')) ui.open('stall', id.slice(6));
  else if (id.startsWith('talk_')) ui.open('talk', id.slice(5));
  else {
    const c = customers.filter(c => c.state === 'waiting').sort((a, b) => a.slot - b.slot)[0];
    c ? ui.open('serve', c) : ui.open('stock');
  }
}
function nearest() {
  let best = null, bd = 1.25;
  for (const [id, s] of Object.entries(layout.stations)) {
    if (id === 'oven1' && !G.S.owned.oven2) continue;
    const d = Math.hypot(player.position.x - s.x, player.position.z - s.z);
    if (d < bd) { bd = d; best = id; }
  }
  return best;
}
const interact = () => { if (decorator.active) return; const id = nearest(); if (id) { playerPath = []; pending = null; use(id); } };

addEventListener('keydown', e => {
  if (e.target.closest?.('button, input') && (e.key === 'Enter' || e.key === ' ')) return;
  const k = e.key.toLowerCase();
  if (k === 'escape') return ui.close();
  if (ui.modal || decorator.active) return;
  if (k === 'e' || k === 'enter' || k === ' ') { e.preventDefault(); if (!e.repeat) interact(); return; }
  if (/^(arrow|[wasd]$)/.test(k)) { keys.add(k); e.preventDefault(); }
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());
addEventListener('pointerdown', () => initAudio(G.S.settings));
addEventListener('keydown', () => initAudio(G.S.settings));

const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const marker = new THREE.Mesh(new THREE.RingGeometry(.18, .27, 28), new THREE.MeshBasicMaterial({ color: 0xfff6d0, transparent: true }));
marker.rotation.x = -Math.PI / 2; marker.visible = false; scene.add(marker);
canvas.addEventListener('pointerdown', e => {
  if (ui.modal || decorator.active) return;
  ptr.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1);
  ray.setFromCamera(ptr, camera);
  for (const c of customers) if (c.state === 'waiting' && ray.intersectObject(c.mesh, true).length) return ui.open('serve', c);
  const hit = ray.intersectObjects(world.pickables, true).find(h => { for (let o = h.object; o; o = o.parent) if (!o.visible) return false; return true; });
  if (hit) return goTo(hit.object.userData.station);
  const p = new THREE.Vector3();
  if (ray.ray.intersectPlane(ground, p)) {
    pending = null; arrivedFace = null; playerPath = findPath(player.position, p);
    if (playerPath.length) { const end = playerPath.at(-1); marker.position.set(end.x, .06, end.z); marker.visible = true; }
  }
});

function travel(to) {
  if (ui.riding) return;
  if (!G.ride(to)) { sfx('no'); ui.toast('Pamasahe is ₱2. Sell some bread first.'); return; }
  sfx('bell');
  playerPath = []; pending = null; arrivedFace = null; keys.clear();
  ui.ride(to, () => {
    customers.splice(0).forEach(c => scene.remove(c.mesh));
    layout = layoutFor(G.S.stage, to); useGrid(); spawnIn = 3;
    const at = to === 'bayan' ? layout.start : RETURN_AT;
    player.position.set(at.x, 0, at.z); player.rotation.y = Math.PI;
    focus.set(at.x, .9, to === 'bayan' ? at.z - 2.8 : at.z * .5);
    resize();
  });
}
const ui = createUI({
  customers, leave, serve, decline, interact, goTo, travel,
  arrange: uid => { if (G.S.area === 'home') decorator.start(uid); },
  changed: () => {
    world.applyState(G.S);
    dress();
    if (G.S.stage === stage) return;
    const moved = layoutFor(G.S.stage) !== layout;
    stage = G.S.stage; layout = layoutFor(stage, G.S.area);
    if (!moved) return;
    useGrid();
    customers.splice(0).forEach(c => scene.remove(c.mesh));
    playerPath = []; pending = null; spawnIn = 3;
    player.position.set(layout.start.x, 0, layout.start.z);
    resize();
  },
});

// ---------- decorating ----------
const decorator = createDecorator({
  canvas, camera, scene, shop: world.furniture, home: world.home, fixtures: world.fixtures, sfx,
  onChange() { world.applyState(G.S); useGrid(); },
  onStart() {
    ui.close(); ui.editing(true); keys.clear(); playerPath = []; pending = null; arrivedFace = null; marker.visible = false;
    customers.splice(0).forEach(c => scene.remove(c.mesh));
  },
  onStop() {
    ui.editing(false); spawnIn = 3;
    if (blocked(player.position.x, player.position.z)) player.position.set(layout.start.x, 0, layout.start.z);
    ui.refresh();
  },
});

// ---------- view ----------
let span = 14;
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  const a = innerWidth / innerHeight;
  span = a > 1.35 ? 12.6 : a > .9 ? 16 / a * 1.05 : Math.min(21, 10 / a);
  if (G.S.area === 'bayan') span *= 1.25;
  else if (G.S.stage < 2) span *= .8;
  camera.top = span / 2; camera.bottom = -span / 2; camera.right = span * a / 2; camera.left = -camera.right;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// zoom: mouse wheel, + / - keys, or pinch
const pinch = new Map();
function zoom(f) {
  camera.zoom = Math.max(.6, Math.min(1.6, camera.zoom * f));
  camera.updateProjectionMatrix();
}
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? .92 : 1.08); }, { passive: false });
addEventListener('keydown', e => {
  if (ui.modal || e.ctrlKey || e.metaKey) return;
  if (e.key === '-') zoom(.9); else if (e.key === '=' || e.key === '+') zoom(1.1);
});
canvas.addEventListener('pointerdown', e => {
  pinch.set(e.pointerId, e);
  if (pinch.size > 1) { playerPath = []; pending = null; }
});
canvas.addEventListener('pointermove', e => {
  if (!pinch.has(e.pointerId)) return;
  const gap = () => { const [a, b] = [...pinch.values()]; return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); };
  const before = pinch.size === 2 ? gap() : 0;
  pinch.set(e.pointerId, e);
  if (before) zoom(gap() / before);
});
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => pinch.delete(e.pointerId));

// ---------- day cycle ----------
const SKY = [
  [0, 0xf7d9c0, 0xffd6a0, 1.8, 'Umaga'], [.25, 0xbfe4ea, 0xfff2d4, 2.3, 'Tanghali'],
  [.6, 0xf4c99a, 0xffb968, 2, 'Hapon'], [.8, 0x6d6a9a, 0xa7a8e8, .9, 'Gabi'], [1, 0xf7d9c0, 0xffd6a0, 1.8, 'Umaga'],
];
const DAY = 420, ca = new THREE.Color(), cb = new THREE.Color();
function daylight(dt) {
  // Time stops at nightfall wherever you are. Past 1 there is no sky colour and the game stops drawing.
  // The clamp also repairs saves that already ran past it.
  G.S.clock = Math.min(END, G.S.clock + (G.S.area === 'home' ? 2 : 1) * dt / DAY);
  const k = G.S.clock, i = SKY.findIndex((s, n) => k >= s[0] && k < SKY[n + 1][0]);
  const a = SKY[i], b = SKY[i + 1], f = (k - a[0]) / (b[0] - a[0]);
  const e = f * f * (3 - 2 * f);
  scene.background.copy(ca.setHex(a[1])).lerp(cb.setHex(b[1]), e);
  sun.color.copy(ca.setHex(a[2])).lerp(cb.setHex(b[2]), e);
  sun.intensity = a[3] + (b[3] - a[3]) * e;
  hemi.intensity = .65 + sun.intensity * .38;
  ui.clockLabel(`Day ${G.S.day} · ${a[4]}`);
  return Math.max(0, Math.min(1, (2 - sun.intensity) / 1.1));
}

// ---------- end of day ----------
const END = .8; // the clock stops at nightfall until the next day starts
const dayBar = document.body.appendChild(document.createElement('div'));
dayBar.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);display:flex;gap:8px;white-space:nowrap';
dayBar.innerHTML = '<button class="btn">Next day ▶</button><button class="btn ghost"></button>';
dayBar.hidden = true;
const [nextBtn, autoBtn] = dayBar.children;
let nightFor = 0;
function sleep() {
  if (G.S.ovens.some(Boolean)) return ui.toast('Take your bread out before sleeping.');
  customers.splice(0).forEach(c => scene.remove(c.mesh));
  const veil = document.body.appendChild(document.createElement('div'));
  veil.style.cssText = 'position:fixed;inset:0;z-index:20;background:#1d1b3a;color:#fff6d0;display:grid;place-items:center;font-size:2rem';
  veil.textContent = 'Zzz… sleeping in the kubo';
  setTimeout(() => { nextDay(); spawnIn = 3; veil.remove(); ui.toast('Magandang umaga!'); }, 1800);
}
function nextDay() { G.S.clock = 0; G.S.day++; const luck = G.payPets(); if (luck) ui.toast(luck, true); const paid = G.payDay(); if (paid) ui.toast(paid, true); G.save(); sfx('bell'); }
nextBtn.onclick = () => { nextDay(); nextBtn.blur(); };
autoBtn.onclick = () => { G.S.settings.autoDay = !G.S.settings.autoDay; G.save(); autoBtn.blur(); };
function endOfDay(dt) {
  const over = G.S.area === 'home' && G.S.clock >= END && !ui.modal && !decorator.active;
  const show = over && !G.S.settings.autoDay && !(G.S.stage < 2 && G.hasItem('banig'));
  nightFor = over && G.S.settings.autoDay ? nightFor + dt : 0;
  if (nightFor > 3) { nightFor = 0; nextDay(); }
  dayBar.hidden = !show;
  dayBar.style.display = show ? 'flex' : 'none';
  autoBtn.textContent = `Auto: ${G.S.settings.autoDay ? 'On' : 'Off'}`;
}

// ---------- katulong ----------
let helper = null, helperId = null, helperWait = 0;
function katulong(dt) {
  if (helperId !== G.S.helper) {
    if (helper) scene.remove(helper);
    helperId = G.S.helper;
    helper = helperId ? makeCharacter(scene, HELPERS[helperId].look) : null;
  }
  if (!helper) return;
  // The ride flips G.S.area to 'home' a moment before the town layout is swapped out,
  // and the town has no counter, so wait for one.
  const at = layout.stations.counter, home = G.S.area === 'home' && !!at;
  helper.visible = home;
  if (!home) return;
  helper.position.set(at.x + 1.2, 0, at.z); helper.userData.animate(dt, false);
  if (ui.challenge || ui.riding || decorator.active || (helperWait += dt) < HELPERS[helperId].every) return;
  helperWait = 0;
  const done = G.S.ovens.findIndex(o => o && Date.now() >= o.end);
  if (!ui.modal && done >= 0 && G.collect(done)) { sfx('pop'); return ui.refresh(); }
  const waiting = customers.filter(c => c.state === 'waiting').sort((a, b) => a.slot - b.slot);
  const sale = waiting.find(c => !c.bratty && G.S.bread[c.recipe] >= c.qty);
  if (sale) return serve(sale, HELPERS[helperId].xp);
  if (ui.modal) return; // while you're busy they only sell, so your ovens stay yours
  // Bake only what has run out and is not already in an oven.
  const out = id => !G.S.bread[id] && !G.S.ovens.some(o => o?.recipe === id) && G.canBake(id);
  const want = waiting.find(c => !c.bratty && out(c.recipe))?.recipe
    || (!Object.values(G.S.bread).some(Boolean) && !G.S.ovens.some(Boolean) && out('pandesal') ? 'pandesal' : null);
  if (want && G.startBake(want, Date.now(), helperId)) { sfx('bake'); ui.toast(`${HELPERS[helperId].name} is baking ${RECIPES[want].name}.`); ui.refresh(); }
}

const draw = createOutline(renderer, scene, camera);
let last = performance.now(), t = 0, slow = 0;
const wasBaking = [false, false];
function frame(now) {
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; t += dt;
  // keyboard movement, relative to the screen
  let mx = 0, mz = 0;
  if (!ui.modal && !decorator.active) {
    const h = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    const v = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
    mx = h * .75 - v * .66; mz = -h * .66 - v * .75;
  }
  let moving = false;
  if (mx || mz) {
    playerPath = []; pending = null; arrivedFace = null;
    const len = Math.hypot(mx, mz), sx = mx / len * 3.8 * dt, sz = mz / len * 3.8 * dt, p = player.position;
    if (!blocked(p.x + sx, p.z)) p.x += sx;
    if (!blocked(p.x, p.z + sz)) p.z += sz;
    turn(player, Math.atan2(mx, mz), dt); moving = true;
  } else moving = walk(player, playerPath, G.S.area === 'bayan' ? 5.6 : 4.2, dt);
  if (!playerPath.length) {
    marker.visible = false;
    if (pending) { const id = pending; pending = null; use(id); }
    if (arrivedFace !== null && !moving) turn(player, arrivedFace, dt);
  }
  player.userData.animate(dt, moving);
  marker.material.opacity = .6 + Math.sin(t * 8) * .3;

  if (!decorator.active) spawnIn -= dt;
  if (!decorator.active && G.S.area === 'home' && G.S.clock < END && spawnIn <= 0 && customers.filter(c => !c.bratty && c.state !== 'leaving').length < (G.S.served < 2 ? 1 : G.S.stage < 2 ? 2 : 3)) {
    spawnCustomer(); spawnIn = 6 + Math.random() * 7 - (G.S.stage >= 2 && G.S.owned.table ? 2 : 0) - (has(G.S, 'balik') ? 1.5 : 0);
  }
  if (!decorator.active && !ui.modal && G.S.area === 'home' && G.S.clock < END) { spawnBebang(); spawnBulk(); }
  for (let i = customers.length - 1; i >= 0; i--) {
    const c = customers[i], m = walk(c.mesh, c.path, 2.5, dt);
    c.mesh.userData.animate(dt, m);
    if (c.state === 'arriving' && !c.path.length) { c.state = 'waiting'; sfx('bell'); ui.refresh(); }
    if (c.state === 'waiting') {
      turn(c.mesh, Math.PI, dt);
      if (!ui.modal) c.patience -= dt;
      if (c.patience <= 0) { if (!has(G.S, 'tampo')) G.S.friends[c.npc.id] = Math.max(0, (G.S.friends[c.npc.id] || 0) - 1); ui.toast(`${c.npc.name}: “Balik ako mamaya, ha.”`); leave(c, false); ui.refresh(); }
    }
    if (c.state === 'leaving' && !c.path.length) { scene.remove(c.mesh); customers.splice(i, 1); }
    if (c.state === 'leaving') c.slot = -1;
  }

  G.S.ovens.forEach((o, i) => {
    const baking = !!o && Date.now() < o.end;
    if (wasBaking[i] && o && !baking) { sfx('ready'); ui.toast(`${RECIPES[o.recipe].name} is ready!`); ui.refresh(); }
    wasBaking[i] = baking;
  });

  const night = daylight(decorator.active ? 0 : dt);
  world.update(t, dt, G.S, night, player.position);
  endOfDay(dt);
  katulong(dt);

  // camera drifts gently toward the player (more on narrow screens)
  const narrow = innerWidth / innerHeight < .9;
  pets(dt, G.S.area === 'home', G.S.pets);
  const goal = G.S.area === 'bayan' ? new THREE.Vector3(player.position.x, .9, player.position.z - 2.8) : new THREE.Vector3(player.position.x * (narrow ? .8 : .12), .9, player.position.z * (narrow ? .5 : .1) + (narrow ? 0 : .2));
  focus.lerp(goal, Math.min(1, dt * 3));
  camera.position.copy(focus).addScaledVector(camDir, 40); camera.lookAt(focus);
  camera.updateMatrixWorld();
  sun.position.set(focus.x + 14, 28, focus.z + 18); sun.target.position.copy(focus);

  ui.tick(camera, decorator.active ? null : nearest(), dt);
  slow += dt;
  if (slow > 2) { slow = 0; if (G.utang()) ui.toast('Aling Nena lent you some supplies. “Bayaran mo na lang ng pandesal!”', true); G.save(); }
  draw();
}
const pets = createPets(scene, layoutFor(0).grid, blocked);
renderer.setAnimationLoop(frame);
addEventListener('pagehide', G.save);

// Debug / future automation hook
window.pandeserya = { travel, G, customers, serve, goTo, spawnCustomer, player, ui };
document.getElementById('loading')?.remove();
if (!G.S.seenIntro) ui.open('intro');
else if (G.S.stage < 2 && !G.S.kubo.some(i => i.placed)) decorator.start();
