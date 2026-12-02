// The screenshot scenes behind ?shot=start|play|end (with &seed=N).
// Each one runs the real rules forward from a seeded start, so a scene is a genuine
// moment of the game — the title screen, a mid-wave catch streak, and the game over
// the careless pilot earns — never a hand-arranged picture.

import { FACES, PRISM_Y, VIEW } from './config.js';
import { makeRandom } from './random.js';

/** The pilot for the play scene: chase the lowest catchable shard, face matched,
 *  but break off and flee when a bomb is about to land on the prism. */
function carefulPilot(world) {
  for (const shard of world.shards) {
    if (shard.kind === 'bomb' && shard.y > PRISM_Y - 180 && Math.abs(shard.x - world.prism.x) < 92) {
      return { targetX: shard.x + (world.prism.x <= shard.x ? -200 : 200) };
    }
  }
  let target = null;
  for (const shard of world.shards) {
    if (shard.kind === 'bomb') continue;
    if (!target || shard.y > target.y) target = shard;
  }
  if (!target) return { targetX: VIEW.width / 2 };
  return { targetX: target.x, face: target.kind === 'star' ? world.prism.face : target.face };
}

/** The pilot for the end scene: eager, sloppy, and far too fond of bombs. */
function carelessPilot(rng) {
  return (world) => {
    let target = null;
    for (const shard of world.shards) {
      if (!target || shard.y > target.y) target = shard;
    }
    if (!target) return { targetX: VIEW.width / 2 };
    if (target.kind === 'bomb') {
      // Usually dodges; sometimes wanders straight under it.
      return { targetX: rng.chance(0.45) ? target.x : target.x + 220 };
    }
    const face = rng.chance(0.55) ? target.face : (target.face + rng.int(1, FACES.length - 1)) % FACES.length;
    return { targetX: target.x, face };
  };
}

export function stageShot(world, which, seed) {
  world.rng = makeRandom(seed * 7919 + 101);
  if (which === 'start') {
    world.state = 'title';
    world.time = 2.4; // let the starfield and title pulse settle into a lively frame
    return;
  }
  world.startGame();
  world.banner = null;
  if (which === 'play') {
    // Half a minute of careful play: into wave 2, combo up, all three lives kept.
    // A run that drops a life — or freezes on a sparse, HUD-cluttered frame — is
    // played again from a different seed; the last run stands if none is cleaner.
    for (let attempt = 0; attempt < 6; attempt++) {
      if (attempt > 0) {
        world.rng = makeRandom(seed * 7919 + 101 + attempt * 131);
        world.startGame();
      }
      world.simulate(31, carefulPilot);
      const clean = world.shards.every((s) => s.y > 120);
      if (world.state === 'playing' && world.lives === 3 && world.shards.length >= 4 && world.multiplier() >= 3 && clean) break;
    }
    world.banner = null;
  } else if (which === 'end') {
    // A good run first — the careful pilot builds a score worth showing — then a
    // careless one takes over and spends the lives, and the scene settles so the
    // game-over screen is read clean.
    world.simulate(35, carefulPilot);
    if (world.state === 'playing') world.simulate(240, carelessPilot(world.rng));
    if (world.state !== 'over') {
      // The pilot survived against the odds: spend the last lives honestly, on bombs.
      world.simulate(150, (w) => {
        const bomb = w.shards.find((s) => s.kind === 'bomb');
        return { targetX: bomb ? bomb.x : VIEW.width / 2 };
      });
    }
    const idle = { pointerX: null, axis: () => 0, takePresses: () => 0 };
    for (let i = 0; i < 80; i++) world.update(1 / 60, idle);
  }
}
