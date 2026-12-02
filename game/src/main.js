// Prism Panic — boot, the frame loop, and the screenshot staging.
// ?seed=N fixes the shard pattern. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.

import { VIEW } from './config.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { World } from './world.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 1) || 1;

// In a staged scene there is no player, so the sound board stays silent and inert.
const silentSound = {
  muted: false,
  ensure() {}, start() {}, startMusic() {}, stopMusic() {},
  catch() {}, star() {}, wrong() {}, miss() {}, wave() {}, over() {},
  toggleMute() { return false; },
};

const sound = shot ? silentSound : new Sound();
const world = new World(sound);
const input = shot ? null : new Input(canvas);

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.round(canvas.clientWidth * dpr);
  const h = Math.round(canvas.clientHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
}

let lastStatus = '';
function announceStatus() {
  const text = world.state === 'over'
    ? `Game over. Final score ${world.finalScore}, wave ${world.finalWave}.`
    : `Score ${world.score}, ${world.lives} lives, wave ${world.wave}.`;
  if (text !== lastStatus) {
    lastStatus = text;
    status.textContent = text;
  }
}

function paint() {
  fitCanvas();
  draw(ctx, world);
}

if (shot) {
  stageShot(world, shot, seed);
  paint();
  requestAnimationFrame(() => {
    paint();
    window.__shotReady = true;
  });
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    world.update(dt, input);
    paint();
    announceStatus();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
