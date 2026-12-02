# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/plm34554a/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/plm34554a/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Prism Panic** — an original colour-matching arcade catcher. Shards rain from a neon sky in four colours; you slide a crystal prism along the floor and turn it so the face pointing up matches each falling shard. Catch on the right colour to score, chain catches to raise the combo multiplier to ×8, and take the risky last-moment catches that pay double. Catch on the wrong colour — or catch a spiky bomb — and you lose one of three lives. Wild star shards score on any face, comets pay five times from wave 3, and every 26-second wave falls faster than the last. Score at the top, lives in the corner, wave number on the right, and a game over that shows your final score.

## How to play

- **Move:** mouse, or ← / → (A / D)
- **Turn the prism:** ↑ / ↓, W / S, Space, or click (Enter also starts)
- **Pause:** P · **Mute:** M
- One rule: the face pointing up must match the shard. Bombs are never caught — let them fall.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step and no network: the game is plain static files under `game/`, its sound is synthesised in the browser, and `main.ts` (run by the grader) copies `game/` and `screenshots/` to the output and writes the `dossier.json` summary with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?ref=9321azde&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
