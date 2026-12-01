# Handoff

## Session 2: 2026-11-18 to 2026-11-30 (Claude Code)

### Branches (all on GitHub)

- `main`: the Google AI Studio version (time-of-day lighting, sword glints, blood splatter). Untouched.
- `swashbuckler-balance`: combat rules plus playtest 1 tuning. Untouched since.
- `combined-version`: **the working branch.** Both of the above merged, plus the new graphics. Work here.
  Do not send changes to this branch from AI Studio; only one tool should edit it.

### Done

1. Playtest 1 tuning for Sir Aldric (longer windups, fewer blocks) and the early-retreat fix. See `docs/BALANCE.md`.
2. Merged the AI Studio work with the swashbuckler work on `combined-version`. 19 tests pass.
3. Graphics upgrade, level 1 only, in the style of the Brazen Head oracle (turned plates, brass trim, rivets, emblems):
   - Sir Aldric rebuilt in full plate: `src/engine/knightModel.ts`, toolkit in `src/engine/armorKit.ts`.
   - Castle Courtyard dressing: `src/engine/castleDetails.ts` (dark gatehouse behind him for a readable silhouette,
     banners, torches, pennant, props, dueling circle, dust).
   - Hammered steel and chainmail textures in `src/engine/textures.ts`.
   - Readability rule: the opponent must stand out from the wall behind him in every lighting preset (checked at Noon and Midnight).
   - 60 fps on desktop. **Not yet tested on a phone.**

### Done 2026-11-30: the other three opponents (rooms not yet)

- Captain Vane (`src/engine/pirateModel.ts`): Black Sails captain. No hat, long dark hair and beard, linen shirt,
  oxblood waistcoat, long leather greatcoat with a swinging tail, red sash with two flintlocks, baldric, folded boots.
- Duchess Isolde (`src/engine/duchessModel.ts`): Musketeer / Scarlet Pimpernel. Plumed cavalier hat, velvet domino
  mask, chestnut curls, lace collar and cuffs, plum doublet with gold frogging, half-cloak, sash with bow, bucket boots.
- Warden Kael (`src/engine/wardenModel.ts`): wolf-fur mantle, bare mighty arms with bracers and silver rings,
  laced jerkin, kilt with fur hem, fur boots, red-gold hair, braided beard, circlet with a glowing ice gem.
- Shared pieces in `src/engine/costumeKit.ts` (faces, hair, beards, sleeves, boots, capes); fur texture in `textures.ts`.
- All four opponents checked readable at Midnight; strikes land on each model tested.
- Frame rate for the three new models not measured (browser pane was hidden). Phone untested.

### Done 2026-11-30: all four rooms dressed

- Pirate Ship Deck (`src/engine/shipDetails.ts`): dark cabin door behind Vane, balustrade, stairs, wheel, cannons on
  carriages, shrouds and ratlines, fighting top, billowed sail, Jolly Roger, lanterns with flames, props, rolling sea, distant ship.
- Medieval Street (`src/engine/streetDetails.ts`): half-timbering, shuttered windows with flower boxes, arched doors,
  lit shop windows, chimneys, swinging tavern and fencing-master signs, iron lanterns, puddles, cart, washing line, arch, moon.
- Icy Caverns (`src/engine/cavernDetails.ts`): glowing rune circle, crystal clusters, ruined columns in ice, rune-stone,
  boulders and drifts, tripod brazier with flames and embers, falling snow, a cool rim light behind Kael.
- Shared props in `src/engine/propsKit.ts`. Every room checked at Midnight: opponents read clearly.
- 60 fps measured on the title screen only; each new room not measured separately. Phone untested.

### Next

- Playtest all four levels, on desktop and phone.
- Sir Aldric: make him slower and easier to suit his heavy armor (combat numbers: ask first, then run tests and sim).
- Roadmap 1: visible blade clash.

### Original brief for the three opponents

Vincent's art direction (2026-11-30). Sir Aldric stays in heavy plate on purpose: it suits a slow, easier first opponent.
The other three should feel like swashbuckler films: Musketeers, Errol Flynn, Tyrone Power, Zorro.
Light costume, not plate armor.

- **Captain Vane (Pirate Ship Deck):** the feel of the TV show *Black Sails*. Weathered Golden Age pirate captain.
- **Duchess Isolde (Medieval Street):** derring-do, Musketeers or *The Scarlet Pimpernel*.
- **Warden Kael (Icy Caverns):** fur trim on his costume, a beard and mighty arms.

Approach: dress each in its own file like `knightModel.ts`, keeping the same skeleton, hit zones and animation
(`duelistModel.ts` routes by `level.environment`). Then enrich each room the way `castleDetails.ts` does.

### Open items

- Sir Aldric's difficulty: Vincent won once and still finds it hard. Plan: make him slower and easier to match his heavy armor.
- W parries: Vincent misses many. No bug found (W is handled like every other guard). Next playtest, note which word
  flashes on a miss: BLOCKED (too early or held), WRONG GUARD, or HIT! (too late).
- Phone test of the new graphics.
- Roadmap 1 (visible blade clash) is still the top gameplay item.

---

## Session 1: 2026-11-18 (from a Claude chat session to Claude Code)

## What happened

1. Reviewed the first iteration across four areas: visuals, mobile play, parry versus strike balance, and assets.
   Findings are folded into `docs/ROADMAP.md`.
2. Built `scripts/simulate.ts`, a bot simulator, and measured the original balance (too easy, too short).
3. Implemented the swashbuckler combat rules on branch `swashbuckler-balance`. Details in `docs/BALANCE.md`.
4. Added `react-is` to dependencies. The original project failed `npm run build` without it (recharts needs it).
5. Added `npm test` and `npm run sim` scripts.

## State

- Type-check passes, 11 of 11 tests pass (4 new), production build succeeds.
- Nothing has been playtested by a human yet.

## Next step

Vincent plays the branch (`npm run dev`) on desktop and phone, then tunes with the knobs in `docs/BALANCE.md`.
After that, the highest-value item is the visible blade clash (Roadmap 1), because the new rally rules
are invisible without it.

## Files changed on this branch

- `src/game/combat.ts` : new constants, rally logic, enemy parry and counter-parry, feints, parry read check
- `src/game/levels.ts` : new per-level fields (`enemyParryChance`, `enemyCounterParryChance`, `enemyFeintChance`), retuned block chances
- `src/game/types.ts` : new fields and event types
- `src/engine/FencingScene.ts` : sound and sparks for clashes, held-guard bug fix
- `src/game/combat.test.ts` : two tests updated for the new rules, four added
