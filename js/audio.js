// Synthesized sound: no audio files. Gentle plucked-string waltz plus small effects.
let ctx, musicBus, sfxBus, timer, step = 0, nextTime = 0, nextStreet = 0;
const hz = m => 440 * 2 ** ((m - 69) / 12);

export function initAudio(settings) {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  musicBus = ctx.createGain(); sfxBus = ctx.createGain();
  musicBus.connect(ctx.destination); sfxBus.connect(ctx.destination);
  applyAudio(settings);
  nextTime = ctx.currentTime + .1;
  timer = setInterval(schedule, 120);
}
export function applyAudio(s) {
  if (!ctx) return;
  musicBus.gain.value = s.music ? .5 : 0;
  sfxBus.gain.value = s.sfx ? .7 : 0;
}
function tone(midi, at, dur, vol, type = 'triangle', bus = sfxBus, slide = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(hz(midi), at);
  if (slide) o.frequency.exponentialRampToValueAtTime(hz(midi + slide), at + dur);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + .012);
  g.gain.exponentialRampToValueAtTime(.001, at + dur);
  o.connect(g).connect(bus); o.start(at); o.stop(at + dur + .02);
}
// I - vi - IV - V in F, 3/4 like a lazy afternoon harana
const CHORDS = [[53, 57, 60], [50, 53, 57], [46, 50, 53], [48, 52, 55]];
const TUNE = [72, 0, 69, 70, 0, 72, 74, 0, 69, 65, 0, 0, 70, 0, 74, 72, 0, 70, 67, 0, 70, 72, 0, 0,
  77, 0, 76, 74, 0, 72, 69, 0, 72, 74, 0, 0, 70, 0, 69, 67, 0, 65, 64, 0, 67, 65, 0, 0];
// Street life: a jeepney "beep beep", a high motorbike horn, or a motor puttering past.
function street(t) {
  const kind = Math.random() * 3 | 0;
  if (kind === 0) for (const [at, dur] of [[0, .14], [.2, .28]]) for (const n of [65, 69]) tone(n, t + at, dur, .045, 'square');
  else if (kind === 1) for (const at of [0, .13]) tone(81, t + at, .1, .035, 'square');
  else for (let i = 0; i < 24; i++) tone(34, t + i * .065, .06, .1 * Math.sin((i + 1) / 25 * Math.PI), 'sawtooth', sfxBus, -3);
}
function schedule() {
  if (ctx.state !== 'running') return;
  if (ctx.currentTime > nextStreet) { if (nextStreet) street(ctx.currentTime + .05); nextStreet = ctx.currentTime + 4 + Math.random() * 7; }
  if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + .05;
  while (nextTime < ctx.currentTime + .4) {
    const chord = CHORDS[Math.floor(step / 6) % 4], beat = step % 6;
    if (beat === 0) tone(chord[0] - 12, nextTime, 1.6, .12, 'sine', musicBus);
    if (beat === 2 || beat === 4) chord.forEach((n, i) => tone(n, nextTime + i * .018, .7, .035, 'triangle', musicBus));
    const n = TUNE[step % TUNE.length];
    if (n) { tone(n, nextTime, 1, .06, 'triangle', musicBus); tone(n + 12, nextTime, .4, .012, 'sine', musicBus); }
    nextTime += .33; step++;
  }
}
// A vehicle going by: rushing air plus an engine that drops in pitch as it passes.
let noise;
const ENGINES = { motor: [110, .05], jeep: [55, .08], trike: [80, .06] };
export function passBy(kind, dir, near = 1) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime, dur = 1.4, mid = t + dur / 2;
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const out = ctx.createGain();
  out.gain.value = near;
  if (ctx.createStereoPanner) { // sweeps from one ear to the other
    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(-.8 * dir, t); pan.pan.linearRampToValueAtTime(.8 * dir, t + dur);
    out.connect(pan).connect(sfxBus);
  } else out.connect(sfxBus);
  const play = (src, filter, vol) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(.001, t);
    g.gain.exponentialRampToValueAtTime(vol, mid);
    g.gain.exponentialRampToValueAtTime(.001, t + dur);
    src.connect(filter).connect(g).connect(out);
    src.start(t); src.stop(t + dur);
  };
  const air = ctx.createBufferSource(), band = ctx.createBiquadFilter();
  air.buffer = noise; band.type = 'bandpass'; band.Q.value = .8;
  band.frequency.setValueAtTime(400, t);
  band.frequency.exponentialRampToValueAtTime(1400, mid);
  band.frequency.exponentialRampToValueAtTime(300, t + dur);
  play(air, band, .12);
  const [freq, vol] = ENGINES[kind];
  const engine = ctx.createOscillator(), low = ctx.createBiquadFilter();
  engine.type = 'sawtooth'; low.type = 'lowpass'; low.frequency.value = 700;
  engine.frequency.setValueAtTime(freq * 1.12, t);
  engine.frequency.setValueAtTime(freq * 1.12, mid - .15);
  engine.frequency.exponentialRampToValueAtTime(freq * .85, mid + .2);
  play(engine, low, vol);
}
// An impatient horn somewhere in the gridlock.
export function honk() {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime, root = [62, 67, 74, 81][Math.random() * 4 | 0];
  for (const at of Math.random() < .5 ? [0] : [0, .16]) for (const n of [root, root + 4]) tone(n, t + at, .12, .03, 'square');
}
export function sfx(name) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const seq = (notes, gap, dur, vol, type) => notes.forEach((n, i) => tone(n, t + i * gap, dur, vol, type));
  if (name === 'tick') seq([95, 95], .12, .09, .12, 'square');
  if (name === 'click') tone(76, t, .08, .1, 'sine');
  if (name === 'coin') seq([83, 88], .08, .35, .14, 'square');
  if (name === 'bake') { tone(48, t, .5, .2, 'sine', sfxBus, 12); seq([60, 64], .1, .2, .1); }
  if (name === 'ready') seq([84, 88, 91], .13, .8, .14, 'sine');
  if (name === 'bell') seq([91, 86], .16, .7, .09, 'sine');
  if (name === 'pop') tone(65, t, .18, .18, 'sine', sfxBus, 14);
  if (name === 'no') seq([55, 51], .13, .22, .14);
  if (name === 'unlock') seq([72, 76, 79, 84, 88], .11, .6, .13);
}
