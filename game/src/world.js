// The world of Prism Panic: state, spawning, falling, catching and scoring.
// One rule, learned in seconds: turn the prism so the face pointing up matches the
// falling shard's colour, and be under it when it lands. Wrong colour or a bomb costs
// a life; a shard that hits the floor only breaks your combo. Catches made at the last
// moment pay double, and every sixth catch raises the combo multiplier.

import { FACES, FLOOR_Y, PRISM_HALF, PRISM_SPEED, PRISM_Y, SCORE, SHARD, START_LIVES, VIEW, WAVE_SECONDS } from './config.js';
import { PRESS } from './input.js';
import { makeRandom } from './random.js';

let shardId = 0;

export class World {
  constructor(sound) {
    this.sound = sound;
    this.rng = makeRandom((Date.now() % 2147483647) + 1);
    this.state = 'title'; // title | playing | paused | over
    this.best = 0;
    this.shake = 0;
    this.flash = 0; // red edge flash after a lost life, seconds left
    this.banner = null; // { text, colour, until } centre announcements
    this.time = 0;
    this.reset();
  }

  reset() {
    this.score = 0;
    this.lives = START_LIVES;
    this.wave = 1;
    this.waveTime = 0;
    this.combo = 0;
    this.catches = 0;
    this.shards = [];
    this.particles = [];
    this.floaters = [];
    this.spawnIn = 0.5;
    this.prism = { x: VIEW.width / 2, face: 0, shown: 0, turnIn: 0 };
    this.overAt = 0;
    this.finalScore = 0;
    this.finalWave = 1;
  }

  startGame() {
    this.reset();
    this.state = 'playing';
    this.sound.ensure();
    this.sound.start();
    this.sound.startMusic();
    this.announce('WAVE 1', '#f4f6ff');
  }

  announce(text, colour) {
    this.banner = { text, colour, until: this.time + 1.4 };
  }

  multiplier() {
    return Math.min(SCORE.comboMax, 1 + Math.floor(this.combo / SCORE.comboStep));
  }

  fallSpeed() {
    return SHARD.baseFall + (this.wave - 1) * SHARD.fallPerWave;
  }

  spawnInterval() {
    return Math.max(SHARD.spawnMin, SHARD.spawnStart - (this.wave - 1) * SHARD.spawnPerWave);
  }

  spawnShard() {
    const roll = this.rng.next();
    const bombP = SHARD.bombChance + (this.wave - 1) * SHARD.bombPerWave;
    let kind = 'gem';
    if (roll < bombP) kind = 'bomb';
    else if (roll < bombP + SHARD.starChance) kind = 'star';
    else if (this.wave >= SHARD.cometFromWave && roll < bombP + SHARD.starChance + SHARD.cometChance) kind = 'comet';
    const speed = this.fallSpeed() * this.rng.range(0.88, 1.14) * (kind === 'comet' ? 1.65 : 1);
    this.shards.push({
      id: shardId++,
      kind,
      face: this.rng.int(0, FACES.length - 1),
      x: this.rng.range(48, VIEW.width - 48),
      y: -30,
      vy: speed,
      spin: this.rng.range(-1.6, 1.6),
      angle: this.rng.range(0, Math.PI * 2),
      wobble: this.rng.range(0, Math.PI * 2),
    });
  }

  burst(x, y, colour, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const v = this.rng.range(60, 300);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 80,
        life: this.rng.range(0.3, 0.7),
        age: 0,
        colour,
        size: this.rng.range(2, 5),
      });
    }
  }

  floatText(x, y, text, colour) {
    this.floaters.push({ x, y, text, colour, age: 0, life: 0.9 });
  }

  loseLife(why, x, y) {
    this.lives -= 1;
    this.combo = 0;
    this.shake = 0.35;
    this.flash = 0.5;
    this.sound.wrong();
    this.burst(x, y, '#ff5470', 22);
    this.floatText(x, y - 34, why, '#ff5470');
    if (this.lives <= 0) {
      this.state = 'over';
      this.overAt = this.time;
      this.finalScore = this.score;
      this.finalWave = this.wave;
      this.best = Math.max(this.best, this.score);
      this.sound.over();
      this.sound.stopMusic();
    }
  }

  catchShard(shard) {
    const late = shard.y > PRISM_Y - SCORE.dangerStrip;
    this.combo += 1;
    this.catches += 1;
    const mult = this.multiplier();
    let base = shard.kind === 'comet' ? SCORE.comet : shard.kind === 'star' ? SCORE.star : SCORE.catch;
    let points = base * mult * (late ? SCORE.closeBonus : 1);
    this.score += points;
    const colour = shard.kind === 'star' ? '#ffe66d' : FACES[shard.face].main;
    this.burst(shard.x, PRISM_Y - 10, colour, shard.kind === 'gem' ? 12 : 20);
    this.floatText(shard.x, PRISM_Y - 52, late ? `CLOSE! +${points}` : `+${points}`, late ? '#ffe66d' : '#f4f6ff');
    if (shard.kind === 'star') this.sound.star();
    else this.sound.catch(this.combo);
  }

  resolveShard(shard) {
    // The shard reached the prism's crown line: is the prism under it, and what lands?
    const under = Math.abs(shard.x - this.prism.x) <= PRISM_HALF + 12;
    if (!under) return false; // still falling past the prism
    if (shard.kind === 'bomb') {
      this.loseLife('BOMB!', shard.x, PRISM_Y - 8);
      return true;
    }
    if (shard.kind === 'star' || shard.face === this.prism.face) {
      this.catchShard(shard);
      return true;
    }
    this.loseLife('WRONG COLOUR!', shard.x, PRISM_Y - 8);
    return true;
  }

  update(dt, input) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt);
    this.flash = Math.max(0, this.flash - dt);
    this.updateFx(dt);
    if (this.state === 'title' || this.state === 'over') {
      if (input && (input.takePresses() & (PRESS.confirm | PRESS.rotateCw))) this.startGame();
      return;
    }
    if (this.state === 'paused') {
      if (input && (input.takePresses() & PRESS.pause)) this.state = 'playing';
      return;
    }
    if (this.state !== 'playing') return;

    const presses = input ? input.takePresses() : 0;
    if (presses & PRESS.pause) {
      this.state = 'paused';
      return;
    }
    if (presses & PRESS.mute) this.sound.toggleMute();
    if (presses & PRESS.rotateCw) this.turn(1);
    if (presses & PRESS.rotateCcw) this.turn(-1);

    // Steering: the pointer wins while it is over the canvas, else the held keys.
    if (input && input.pointerX !== null && input.pointerX !== undefined) {
      const dx = input.pointerX - this.prism.x;
      const step = Math.sign(dx) * Math.min(Math.abs(dx), PRISM_SPEED * 1.6 * dt);
      this.prism.x += step;
    } else if (input) {
      this.prism.x += input.axis() * PRISM_SPEED * dt;
    }
    this.prism.x = Math.max(PRISM_HALF, Math.min(VIEW.width - PRISM_HALF, this.prism.x));
    // The shown face eases toward the true face so a turn reads as a quick flip.
    this.prism.shown += (this.prism.face - this.prism.shown) * Math.min(1, dt * 18);

    // Waves: survive the clock, bank the clear bonus, everything gets faster.
    this.waveTime += dt;
    if (this.waveTime >= WAVE_SECONDS) {
      this.waveTime = 0;
      this.wave += 1;
      this.score += SCORE.waveClear;
      this.announce(`WAVE ${this.wave}`, '#ffe66d');
      this.floatText(this.prism.x, PRISM_Y - 90, `WAVE BONUS +${SCORE.waveClear}`, '#5df2b8');
      this.sound.wave();
    }

    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnShard();
      this.spawnIn = this.spawnInterval() * this.rng.range(0.75, 1.25);
    }

    const kept = [];
    for (const shard of this.shards) {
      shard.y += shard.vy * dt;
      shard.angle += shard.spin * dt;
      shard.wobble += dt * 2.2;
      if (shard.y >= PRISM_Y - 6 && shard.y <= PRISM_Y + 26) {
        if (this.resolveShard(shard)) {
          if (this.state !== 'playing') return; // the catch ended the game
          continue;
        }
      }
      if (shard.y > FLOOR_Y + 14) {
        // It hit the floor: a gem or star lost breaks the combo; a bomb dodged is a win.
        if (shard.kind === 'bomb') {
          this.floatText(shard.x, FLOOR_Y - 18, 'DODGED', '#5df2b8');
          this.burst(shard.x, FLOOR_Y, '#8d99c9', 6);
        } else {
          if (this.combo >= 6) this.floatText(shard.x, FLOOR_Y - 18, 'COMBO LOST', '#9aa5d9');
          this.combo = 0;
          this.burst(shard.x, FLOOR_Y, '#5a67a3', 8);
          this.sound.miss();
        }
        continue;
      }
      kept.push(shard);
    }
    this.shards = kept;
  }

  turn(dir) {
    this.prism.face = (this.prism.face + dir + FACES.length) % FACES.length;
  }

  updateFx(dt) {
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 520 * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const f of this.floaters) {
      f.age += dt;
      f.y -= 44 * dt;
    }
    this.floaters = this.floaters.filter((f) => f.age < f.life);
  }

  /** Run the rules forward with a pilot at the controls (used by the screenshot scenes). */
  simulate(seconds, pilot) {
    const step = 1 / 60;
    const fakeInput = {
      pointerX: null,
      axis: () => 0,
      takePresses: () => 0,
    };
    for (let t = 0; t < seconds && this.state === 'playing'; t += step) {
      const move = pilot(this);
      fakeInput.pointerX = move.targetX;
      if (move.face !== undefined && move.face !== this.prism.face) {
        const diff = (move.face - this.prism.face + FACES.length) % FACES.length;
        this.turn(diff === 3 ? -1 : 1);
        this.prism.shown = this.prism.face;
      }
      this.update(step, fakeInput);
    }
  }
}
