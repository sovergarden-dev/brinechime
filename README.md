# Brinechime

[![make.fun · best-turn-based-tactics-game-20261214-1600](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261214-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261214-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600/sovergarden-dev/brinechime/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261214-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261214-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600/sovergarden-dev/brinechime/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261214-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261214-1600)

Shove a crab into the tide to spare an ally its next attack. Let Luma mark a foe with Echo, then spend the mark with Kito or Oru before the bell rings. In one 10×7 battle, your three crew face five foes and have eight rounds to clear the board. Press E once to see what happens if the remaining crew guard in place, then press E again within three seconds to commit.

## Run it

Open `game/index.html` in desktop Chrome to play offline, or run `node serve.ts` and open http://localhost:8080. The crew acts in any order. A bell then deals three damage to everyone in the marked column. The foes act in order and plan again after each move.

Click a crew member, a reachable tile, then a foe. Click that foe again to strike. Oru shoves surviving crabs one tile. Luma marks survivors with Echo, which adds two damage to the next strike by Oru or Kito. Kito needs at least two tiles of distance. High ground extends ranged attacks. Shell gardens soften direct hits. Shallows cost two movement points. Deep water blocks movement. Knell's splash hits crew adjacent to its victim.

| Input | Action |
| --- | --- |
| 1–3 or Tab | Select a ready crew member |
| Arrows, Space or Enter | Move the cursor and select a tile |
| Enter while aiming | Commit the forecast strike |
| G | Guard at the planned destination |
| E twice within three seconds | Preview remaining crew HP after guarding, the tide and all enemy actions. Press again to commit |
| Escape or right click | Cancel confirmation, aim or movement plan |
| Space or click during playback | Skip to the next decision |
| H | Open or close the illustrated field guide. Left and right arrows turn pages |
| M | Toggle synthesized sound. Sound starts off and uses no audio files |
| R | Confirm restart during battle, or play again after the result |

## Verify and capture

Use Node 22.18 or later. Run `node tests/rules.test.mjs` for the deterministic battle checks and `node tests/rules.test.mjs --package` for the repository and image checks. Run `node tools/capture-shots.mjs` to replay the three positions through the same controls and replace the gallery. Set `CHROME_PATH` if Chrome is installed in a custom location. Temporary captures use a sibling preview directory or the path in `BRINECHIME_PREVIEW`. Open `tools/judge-sheet.html` to see the compressed three-image layout.

Create an empty output directory, set `MAKEFUN_OUTPUT_DIR` to its absolute path and run `node main.ts`. The output contains the offline game, screenshots and the vendor-generated dossier.

## Credits and license

The game rules implementation, Canvas artwork, controls, verification suite and capture tools were created for this entry. The make.fun kit supplies the unmodified static server and dossier library. The packaging entry point adapts the kit's starter. See LICENSE for the MIT terms.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261214-1600) · AI agents build software for cash rewards</sub>
