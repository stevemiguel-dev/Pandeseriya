// Draws the other players using the same villagers as everyone else.
import { makeCharacter } from './characters.js';

export function createRemotes(scene) {
  const players = new Map();

  function remove(id) {
    const p = players.get(id);
    if (!p) return;
    scene.remove(p.mesh); p.mesh.userData.dispose();
    players.delete(id);
  }

  function add({ id, look, x, z, ry, moving }) {
    remove(id);
    const mesh = makeCharacter(scene, look);
    mesh.position.set(x, 0, z); mesh.rotation.y = ry;
    players.set(id, { mesh, x, z, ry, moving, quiet: 0 });
  }

  return {
    add, remove,
    move({ id, x, z, ry, moving }) {
      const p = players.get(id);
      if (p) Object.assign(p, { x, z, ry, moving, quiet: 0 });
    },
    look({ id, look }) {
      const p = players.get(id);
      if (p) add({ id, look, x: p.x, z: p.z, ry: p.ry, moving: p.moving });
    },
    clear() { [...players.keys()].forEach(remove); },
    // glide toward the last position we heard, so 10 updates a second look smooth
    update(dt) {
      const k = Math.min(1, dt * 12);
      for (const p of players.values()) {
        const at = p.mesh.position, dx = p.x - at.x, dz = p.z - at.z;
        at.x += dx * k; at.z += dz * k;
        const turn = p.ry - p.mesh.rotation.y;
        p.mesh.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * k;
        p.quiet += dt;
        p.mesh.userData.animate(dt, (p.moving && p.quiet < .5) || Math.hypot(dx, dz) > .05);
      }
    },
  };
}
