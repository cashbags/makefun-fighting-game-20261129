[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/cashbags/makefun-fighting-game-20261129/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/cashbags/makefun-fighting-game-20261129/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

# WOK CLASH — 4 chefs, 3 stages, 12 moves, 9 combos, best-of-3 duels

Rival food-cart chefs duel with their own tools on a night-market pier.
A complete two-player fighting game that plays offline in a desktop
browser, from its own static files — no network, no library, plain canvas 2D.

[Play the competition entry on make.fun](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

## The chefs

| Chef | Title | Dish | Style |
|---|---|---|---|
| Sari | Wok Whirlwind | Nasi goreng api besar | All-rounder, best special range |
| Bimo | Skewer Rush | Sate ayam 40 tusuk | Fastest walk, longest light chain |
| Lilis | Chili Queen | Sambal level neraka | Slowest walk, hardest hits |
| Agus | Noodle Pull | Mie tarik 2 meter | Longest reach on every move |

## The fight

- **Best-of-3 rounds, 60-second timer.** Win two rounds to take the duel.
- **12 moves:** each chef has a light jab, a heavy slam and a meter special
  with real startup / active / recovery frames, ranges and cooldowns.
- **9 named combos:** chain light → heavy → special in order (for example
  Sari's *Wok Toss* or Agus's *Long Pull*) and the finisher deals bonus
  damage and prints its name.
- **Blocking, meter, hitstun, knockback, KO slow-mo and winner poses.**
  Landing hits fills the meter that fires specials (50 meter each).
- **3 stages:** Night-Market Pier, Floating Lantern Dock, Chili Alley —
  same pier, different hour and mood.
- **Sound:** every thud, whoosh and gong is synthesized with WebAudio.
  No audio files, no network, ever.

## Controls — one keyboard, two players

| | Player 1 | Player 2 |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Light | F | , |
| Heavy | G | . |
| Special | H | / |

Menus: arrow keys / A D to choose, Enter to lock in, Esc to go back.

## Play it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.mjs   # serves game/ on http://localhost:8080
```

(Use any static server; the game loads nothing from outside `game/`.)

## Build

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with the
vendored `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Credits

Built for the [make.fun](https://make.fun/r/qrg7fvky) competition
*Make the best two-player fighting game*. Original idea, art, sounds and
names — no commercial game is copied.
