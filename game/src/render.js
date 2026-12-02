// All drawing for Prism Panic: the starfield, the falling shards, the prism with its
// coloured faces, the HUD (score on top, lives in the corner, the wave number), and the
// title, pause and game-over screens. Nothing here changes the game; it only reads it.

import { COLOUR, FACES, FLOOR_Y, PRISM_Y, SCORE, VIEW } from './config.js';
import { makeRandom } from './random.js';

// A fixed starfield, the same on every load: two depths of stars over a nebula wash.
const stars = (() => {
  const rng = makeRandom(20261201);
  const list = [];
  for (let i = 0; i < 150; i++) {
    list.push({ x: rng.range(0, VIEW.width), y: rng.range(0, VIEW.height), r: rng.range(0.6, 2.1), depth: rng.pick([0.3, 0.6, 1]) });
  }
  return list;
})();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function diamond(ctx, x, y, r, angle) {
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = angle + (i * Math.PI) / 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function star(ctx, x, y, r, angle) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.48;
    const a = angle + (i * Math.PI) / 5 - Math.PI / 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function draw(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const m = world.shake * 14;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  drawBackground(ctx, world);
  drawShards(ctx, world);
  drawPrism(ctx, world);
  drawParticles(ctx, world);
  drawFloor(ctx);
  drawFloaters(ctx, world);
  drawHud(ctx, world);
  if (world.banner && world.time < world.banner.until && world.state === 'playing') drawBanner(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'paused') drawPaused(ctx);
  if (world.state === 'over') drawGameOver(ctx, world);
  ctx.restore();
  if (world.flash > 0) {
    ctx.strokeStyle = `rgba(255, 60, 90, ${Math.min(0.8, world.flash)})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(0, 0, VIEW.width, VIEW.height);
  }
}

function drawBackground(ctx, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, COLOUR.sky);
  grad.addColorStop(0.7, '#141a38');
  grad.addColorStop(1, COLOUR.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Nebula washes in violet and teal, far behind everything.
  for (const [x, y, r, colour] of [[190, 150, 260, 'rgba(155, 93, 229, 0.16)'], [790, 210, 300, 'rgba(23, 195, 178, 0.12)'], [520, 560, 340, 'rgba(255, 56, 96, 0.07)']]) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, colour);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (const s of stars) {
    const twinkle = 0.55 + 0.45 * Math.sin(world.time * (0.6 + s.depth) + s.x);
    ctx.globalAlpha = 0.35 + 0.5 * s.depth * twinkle;
    ctx.fillStyle = '#dfe6ff';
    ctx.beginPath();
    ctx.arc(s.x, (s.y + world.time * 4 * s.depth) % VIEW.height, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloor(ctx) {
  const grad = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW.height);
  grad.addColorStop(0, 'rgba(61, 74, 138, 0.35)');
  grad.addColorStop(1, 'rgba(11, 14, 26, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);
  ctx.fillStyle = COLOUR.line;
  ctx.fillRect(0, FLOOR_Y, VIEW.width, 3);
  ctx.fillStyle = 'rgba(140, 160, 255, 0.5)';
  ctx.fillRect(0, FLOOR_Y, VIEW.width, 1);
}

function drawShard(ctx, shard) {
  const { x, y } = shard;
  ctx.save();
  ctx.translate(x, y + Math.sin(shard.wobble) * 3);
  if (shard.kind === 'bomb') {
    // A spiky black mine with a pulsing red core: nothing about it says "catch me".
    ctx.rotate(shard.angle * 0.4);
    ctx.fillStyle = '#23263a';
    ctx.strokeStyle = '#565d85';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const rad = i % 2 === 0 ? 21 : 13;
      const a = (i * Math.PI) / 8;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const pulse = 0.6 + 0.4 * Math.sin(shard.wobble * 3);
    ctx.fillStyle = `rgba(255, 60, 80, ${pulse})`;
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (shard.kind === 'star') {
    ctx.shadowColor = '#ffe66d';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffe66d';
    star(ctx, 0, 0, 21, shard.angle);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff6c9';
    star(ctx, 0, 0, 11, shard.angle);
    ctx.fill();
  } else {
    const face = FACES[shard.face];
    const stretch = shard.kind === 'comet' ? 1.55 : 1;
    ctx.scale(1, stretch);
    ctx.shadowColor = face.main;
    ctx.shadowBlur = 14;
    ctx.fillStyle = face.main;
    diamond(ctx, 0, 0, 18, shard.angle);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = face.light;
    diamond(ctx, 0, 0, 10, shard.angle);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    diamond(ctx, 0, 0, 4.5, shard.angle);
    ctx.fill();
  }
  ctx.restore();
}

function drawShards(ctx, world) {
  for (const shard of world.shards) {
    // A short trail so speed reads at a glance.
    ctx.strokeStyle = shard.kind === 'bomb' ? 'rgba(120,130,170,0.35)' : 'rgba(180,195,255,0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(shard.x, shard.y - 26);
    ctx.lineTo(shard.x, shard.y - 8);
    ctx.stroke();
    drawShard(ctx, shard);
  }
}

function drawPrism(ctx, world) {
  const { x, face } = world.prism;
  const y = PRISM_Y;
  const active = FACES[face];
  const prev = FACES[(face + FACES.length - 1) % FACES.length];
  const next = FACES[(face + 1) % FACES.length];
  const opposite = FACES[(face + 2) % FACES.length];

  // The catch light: a soft cone in the active colour, so the colour to match is
  // readable from across the screen, and the danger strip glows inside it.
  const cone = ctx.createLinearGradient(0, y - 190, 0, y);
  cone.addColorStop(0, 'rgba(255,255,255,0)');
  cone.addColorStop(1, active.main + '2e');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 190);
  ctx.lineTo(x + 14, y - 190);
  ctx.lineTo(x + 52, y - 6);
  ctx.lineTo(x - 52, y - 6);
  ctx.closePath();
  ctx.fill();

  // Ground glow and shadow.
  ctx.fillStyle = active.main + '33';
  ctx.beginPath();
  ctx.ellipse(x, FLOOR_Y + 8, 62, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // The crystal: four facets around a centre point. The top facet is the active face,
  // bright and lit; the sides show the colours a turn would bring up.
  const top = [x, y - 42];
  const right = [x + 48, y + 4];
  const bottom = [x, y + 30];
  const left = [x - 48, y + 4];
  const centre = [x, y - 4];
  const facet = (points, colour) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (const p of points.slice(1)) ctx.lineTo(p[0], p[1]);
    ctx.closePath();
    ctx.fill();
  };
  ctx.save();
  ctx.shadowColor = active.main;
  ctx.shadowBlur = 22;
  facet([top, right, bottom, left], active.dark);
  ctx.restore();
  facet([top, centre, left], prev.main);
  facet([top, right, centre], next.main);
  facet([left, centre, bottom], opposite.dark);
  facet([right, bottom, centre], opposite.main);
  // The crown: the active face itself, a bright diamond at the very top.
  ctx.save();
  ctx.shadowColor = active.light;
  ctx.shadowBlur = 16;
  ctx.fillStyle = active.main;
  diamond(ctx, x, y - 30, 15, 0);
  ctx.fill();
  ctx.fillStyle = active.light;
  diamond(ctx, x, y - 30, 8, 0);
  ctx.fill();
  ctx.restore();

  // Turn hints: chevrons in the colours one press away, either side of the prism.
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = prev.main;
  ctx.fillText('‹', x - 66, y - 6);
  ctx.fillStyle = next.main;
  ctx.fillText('›', x + 66, y - 6);
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.colour;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of world.floaters) {
    ctx.globalAlpha = 1 - f.age / f.life;
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  ctx.textBaseline = 'middle';
  // Score, top centre, with the combo multiplier under it.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOUR.dim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('S C O R E', VIEW.width / 2, 24);
  ctx.fillStyle = COLOUR.text;
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.fillText(String(world.score), VIEW.width / 2, 56);
  const mult = world.multiplier();
  const into = world.combo % SCORE.comboStep;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = mult > 1 ? '#ffe66d' : COLOUR.dim;
  ctx.fillText(mult > 1 ? `COMBO ×${mult}` : 'COMBO', VIEW.width / 2, 88);
  ctx.fillStyle = 'rgba(154, 165, 217, 0.3)';
  roundRect(ctx, VIEW.width / 2 - 52, 100, 104, 5, 3);
  ctx.fill();
  ctx.fillStyle = mult >= SCORE.comboMax ? '#ffe66d' : '#7ae7dc';
  roundRect(ctx, VIEW.width / 2 - 52, 100, 104 * (mult >= SCORE.comboMax ? 1 : into / SCORE.comboStep), 5, 3);
  ctx.fill();

  // Lives, top-left corner, as little crystals; a lost life is a hollow outline.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLOUR.dim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('L I V E S', 28, 24);
  for (let i = 0; i < 3; i++) {
    const x = 44 + i * 34;
    const y = 54;
    if (i < world.lives) {
      ctx.fillStyle = FACES[0].main;
      ctx.save();
      ctx.shadowColor = FACES[0].main;
      ctx.shadowBlur = 10;
      diamond(ctx, x, y, 12, 0);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = FACES[0].light;
      diamond(ctx, x, y, 6, 0);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(154, 165, 217, 0.45)';
      ctx.lineWidth = 2;
      diamond(ctx, x, y, 12, 0);
      ctx.stroke();
    }
  }

  // Wave, top-right corner, with the wave clock draining beneath it.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLOUR.dim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('W A V E', VIEW.width - 28, 24);
  ctx.fillStyle = COLOUR.text;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(String(world.wave), VIEW.width - 28, 54);
  ctx.fillStyle = 'rgba(154, 165, 217, 0.3)';
  roundRect(ctx, VIEW.width - 132, 80, 104, 5, 3);
  ctx.fill();
  ctx.fillStyle = '#9b5de5';
  roundRect(ctx, VIEW.width - 132, 80, 104 * (1 - world.waveTime / 26), 5, 3);
  ctx.fill();

  if (world.best > 0 && world.state !== 'over') {
    ctx.textAlign = 'right';
    ctx.fillStyle = COLOUR.dim;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText(`BEST ${world.best}`, VIEW.width - 28, 108);
  }
  if (world.sound.muted) {
    ctx.textAlign = 'left';
    ctx.fillStyle = COLOUR.dim;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('MUTED (M)', 28, 108);
  }
}

function drawBanner(ctx, world) {
  const left = world.banner.until - world.time;
  const scale = left > 1.25 ? 1 + (left - 1.25) * 1.6 : 1;
  ctx.save();
  ctx.translate(VIEW.width / 2, 210);
  ctx.scale(scale, scale);
  ctx.globalAlpha = Math.min(1, left * 2.4);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillStyle = world.banner.colour;
  ctx.shadowColor = world.banner.colour;
  ctx.shadowBlur = 24;
  ctx.fillText(world.banner.text, 0, 0);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(8, 10, 22, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Title, split across the prism's own colours.
  ctx.font = '800 84px system-ui, sans-serif';
  ctx.fillStyle = '#17c3b2';
  ctx.shadowColor = '#17c3b2';
  ctx.shadowBlur = 30;
  ctx.fillText('PRISM', VIEW.width / 2 - 118, 168);
  ctx.fillStyle = '#ff3860';
  ctx.shadowColor = '#ff3860';
  ctx.fillText('PANIC', VIEW.width / 2 + 128, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLOUR.text;
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillText('Turn the prism. Catch each shard on its own colour.', VIEW.width / 2, 232);

  // The legend: one shard of each face, with its name.
  FACES.forEach((face, i) => {
    const x = VIEW.width / 2 + (i - 1.5) * 120;
    drawShard(ctx, { kind: 'gem', face: i, x, y: 300, angle: world.time * 1.4 + i, wobble: 0 });
    ctx.fillStyle = face.light;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(face.name.toUpperCase(), x, 344);
  });
  drawShard(ctx, { kind: 'star', face: 0, x: VIEW.width / 2 - 60, y: 402, angle: world.time * 2, wobble: 0 });
  ctx.fillStyle = '#ffe66d';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('wild — any colour catches it', VIEW.width / 2 - 34, 402);
  drawShard(ctx, { kind: 'bomb', face: 0, x: VIEW.width / 2 - 60, y: 448, angle: world.time, wobble: 1 });
  ctx.fillStyle = '#ff8fa3';
  ctx.fillText('a bomb — never catch it, let it fall', VIEW.width / 2 - 34, 448);
  ctx.textAlign = 'center';

  ctx.fillStyle = COLOUR.dim;
  ctx.font = '500 17px system-ui, sans-serif';
  ctx.fillText('Move: mouse or ← → · Turn: ↑ / ↓, W / S, Space or click · Late catches pay double', VIEW.width / 2, 512);
  ctx.fillText('Wrong colour or a bomb costs a life. Three lives. Every wave is faster.', VIEW.width / 2, 540);

  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#5df2b8';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO PLAY', VIEW.width / 2, 606);
  ctx.globalAlpha = 1;
  if (world.best > 0) {
    ctx.fillStyle = COLOUR.dim;
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(`BEST ${world.best}`, VIEW.width / 2, 648);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8, 10, 22, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLOUR.text;
  ctx.font = '800 52px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 330);
  ctx.fillStyle = COLOUR.dim;
  ctx.font = '500 18px system-ui, sans-serif';
  ctx.fillText('Press P to keep playing', VIEW.width / 2, 380);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(8, 10, 22, 0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff5470';
  ctx.shadowColor = '#ff5470';
  ctx.shadowBlur = 26;
  ctx.font = '800 68px system-ui, sans-serif';
  ctx.fillText('GAME OVER', VIEW.width / 2, 218);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLOUR.dim;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('F I N A L   S C O R E', VIEW.width / 2, 292);
  ctx.fillStyle = COLOUR.text;
  ctx.font = '800 76px system-ui, sans-serif';
  ctx.fillText(String(world.finalScore), VIEW.width / 2, 348);
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillStyle = COLOUR.dim;
  ctx.fillText(`You reached wave ${world.finalWave} · Best ${world.best}`, VIEW.width / 2, 420);
  if (world.finalScore >= world.best && world.finalScore > 0) {
    ctx.fillStyle = '#ffe66d';
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillText('★ NEW BEST ★', VIEW.width / 2, 458);
  }
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#5df2b8';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO PLAY AGAIN', VIEW.width / 2, 540);
  ctx.globalAlpha = 1;
}
