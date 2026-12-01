<p align="center">
  <img src="docs/banner.svg" alt="En Garde: Blades of Honor" width="100%">
</p>

<p align="center">
  <b>A first-person 3D fencing duel for the browser, in the spirit of the great swashbuckler films.</b><br>
  Read your opponent. Parry. Riposte. Win the rally.
</p>

<p align="center">
  <img alt="Status: in development" src="https://img.shields.io/badge/status-in%20development-c9973f?style=for-the-badge">
  <img alt="Three.js" src="https://img.shields.io/badge/three.js-3D-1d1d1d?style=for-the-badge&logo=threedotjs">
  <img alt="React" src="https://img.shields.io/badge/react-19-20232a?style=for-the-badge&logo=react">
  <img alt="TypeScript" src="https://img.shields.io/badge/typescript-strict-3178c6?style=for-the-badge&logo=typescript&logoColor=white">
</p>

> ⚔️ **Work in progress.** En Garde is playable but still being tuned and built. Expect balance changes,
> rough edges and new features between versions. Nothing here is final.

<p align="center">
  <img src="docs/screenshots/castle-courtyard-midnight.jpg" alt="Sir Aldric at midnight in the Castle Courtyard" width="80%">
</p>

## The idea

Think Errol Flynn on the castle stairs, Zorro in the moonlight, the Musketeers holding the alley.
The best play is not to swing the hardest: it is to **read** the attack, **parry** it, and strike back
before your opponent recovers. Button mashing loses ground. Long blade-to-blade rallies pay off.

## Your opponents

| | Arena | Duelist |
|---|---|---|
| I | **Castle Courtyard** | **Sir Aldric**, a knight in full plate. Slow, steady, overhead chops and thrusts. |
| II | **Pirate Ship Deck** | **Captain Vane**, a hard-bitten pirate captain in a leather greatcoat. Aggressive flank cuts. |
| III | **Medieval Street** | **Duchess Isolde**, a masked, plumed Musketeer-style duelist. Rapid thrusts and feints. |
| IV | **Icy Caverns** | **Warden Kael**, a fur-mantled northern grandmaster. Relentless, every line at once. |

<table>
  <tr>
    <td><img src="docs/screenshots/pirate-ship-midnight.jpg" alt="Captain Vane on the pirate ship at midnight"></td>
    <td><img src="docs/screenshots/medieval-street.jpg" alt="Duchess Isolde in the lantern-lit alley"></td>
  </tr>
  <tr>
    <td align="center"><i>Captain Vane, Pirate Ship Deck</i></td>
    <td align="center"><i>Duchess Isolde, Medieval Street</i></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/icy-caverns-midnight.jpg" alt="Warden Kael in the icy caverns at midnight"></td>
    <td><img src="docs/screenshots/castle-courtyard-noon.jpg" alt="Sir Aldric in the castle courtyard at noon"></td>
  </tr>
  <tr>
    <td align="center"><i>Warden Kael, Icy Caverns</i></td>
    <td align="center"><i>Sir Aldric, Castle Courtyard at noon</i></td>
  </tr>
</table>

## How to fight

| Input | Action |
|---|---|
| **Click** one of six zones on your opponent | Strike: head, chest, shoulders or hips |
| **W** | High guard (answers overhead chops) |
| **A / D** | Left or right guard (answers side cuts) |
| **S** | Step back (answers the chest thrust) |
| **Esc** | Pause |

**The swashbuckler rules**

- **Parry, don't turtle.** Raise the right guard *during* the enemy's wind-up and it's a parry: free, and it restores your breath. Holding a guard up early only blocks, and blocking is tiring.
- **Riposte.** A parry opens a window to strike back for extra damage.
- **Rallies.** Your opponent can turn your riposte aside and fire straight back. Parry again and the rally grows. Every clash makes the final touch hit harder.
- **Feints.** Later duelists switch their line mid-swing. Watch the blade, not the banner.
- **Four lights.** Fight at Noon, Sunset, Midnight or in Fog.

## Run it locally

Needs [Node.js](https://nodejs.org/) 20 or newer.

```bash
npm install --legacy-peer-deps
npm run dev
```

Then open http://localhost:3000. Phones on the same Wi-Fi can join at your computer's local address, port 3000.

| Command | What it does |
|---|---|
| `npm test` | Combat rule tests |
| `npm run sim` | Balance simulator: bot players fight 250 duels per level |
| `npm run lint` | TypeScript type-check |
| `npm run build` | Production build |

## How it's made

Everything you see is built in code: no imported 3D models or image files.

- **Characters** are sculpted from turned plates, trims, rivets and emblems, then dressed in armor, coats, lace and fur.
- **Textures** (hammered steel, chainmail, fur, stone, wood, ice) are painted procedurally at load time.
- **Sound** is synthesized live with the Web Audio API.
- **Combat rules** live in `src/game/`, separate from rendering, so they can be unit tested and simulated.

Built with [Three.js](https://threejs.org/), [React](https://react.dev/), [Vite](https://vite.dev/) and [Tailwind CSS](https://tailwindcss.com/).

## Roadmap

- [x] Swashbuckler combat: parries, ripostes, rallies, enemy parries and feints
- [x] Four lighting presets
- [x] Detailed duelists and dressed arenas
- [ ] Visible blade-on-blade clashes
- [ ] Difficulty tuning from playtests (Sir Aldric slower and friendlier)
- [ ] Phone play polish

See [`docs/ROADMAP.md`](docs/ROADMAP.md) and [`docs/BALANCE.md`](docs/BALANCE.md) for the details.

---

<p align="center"><i>Touché.</i></p>
