// Multiplayer connection: joins the bayan room and passes news to remotes.js. No game rules here.
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const LIVE_URL = ''; // after deploying: 'wss://pandeseriya-mp.YOUR-NAME.workers.dev/room/bayan'
const URL_ = LOCAL ? 'ws://localhost:8787/room/bayan' : LIVE_URL;
const EVERY = .1; // seconds between position updates

export function createNet(remotes) {
  let ws = null, joined = false, wait = 0, delay = 2, timer = 0, sent = '', sentLook = '';
  const send = m => ws.send(JSON.stringify(m));

  function close() {
    const old = ws;
    ws = null; joined = false; sent = '';
    remotes.clear();
    old?.close();
  }

  function retry(seconds) {
    close();
    wait = seconds ?? delay;
    delay = Math.min(30, delay * 2);
  }

  function receive(m) {
    if (m.type === 'welcome') { delay = 2; m.players.forEach(remotes.add); }
    else if (m.type === 'join') remotes.add(m);
    else if (m.type === 'move') remotes.move(m);
    else if (m.type === 'look') remotes.look(m);
    else if (m.type === 'leave') remotes.remove(m.id);
    else if (m.type === 'full') retry(30);
  }

  function open(me) {
    let sock;
    try { sock = new WebSocket(URL_); } catch { return retry(); }
    ws = sock;
    sock.onopen = () => {
      if (ws !== sock) return;
      const { player, look } = me();
      sentLook = JSON.stringify(look);
      send({ type: 'join', look, x: player.position.x, z: player.position.z, ry: player.rotation.y });
      joined = true;
    };
    sock.onmessage = e => { if (ws === sock) try { receive(JSON.parse(e.data)); } catch (err) { console.warn('multiplayer', err); } };
    sock.onclose = () => { if (ws === sock) retry(); };
  }

  let latest;
  const me = () => latest;

  // Call every frame. `here` is true while you're standing in the bayan.
  function update(dt, state) {
    latest = state;
    remotes.update(dt);
    if (!URL_) return;
    if (!state.here) { if (ws) close(); wait = 0; delay = 2; return; }
    if (!ws) { wait -= dt; if (wait <= 0) open(me); return; }
    timer += dt;
    if (!joined || ws.readyState !== 1 || timer < EVERY) return;
    timer = 0;
    const look = JSON.stringify(state.look);
    if (look !== sentLook) { sentLook = look; send({ type: 'look', look: state.look }); }
    const { x, z } = state.player.position;
    const move = JSON.stringify({ type: 'move', x: +x.toFixed(2), z: +z.toFixed(2), ry: +state.player.rotation.y.toFixed(2), moving: state.moving });
    if (move !== sent) { sent = move; ws.send(move); }
  }

  return { update };
}
