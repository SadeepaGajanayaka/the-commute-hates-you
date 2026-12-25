# The Commute Hates You 🚌💀

**▶ [Play Live in Your Browser](https://sadeepagajanayaka.github.io/the-commute-hates-you/)**

A 3D low-poly **rage-comedy** walking simulator inspired by *Trees Hate You*, built with **Three.js**, **Vite**, and a zero-asset procedural **Web Audio** sound engine.

All you have to do is walk to the bus stop across **30 levels** and **6 themed districts**. *Nothing could possibly go wrong.*

![The Commute Hates You — Level 1 Sunny Suburbia](screenshots/suburbia-gameplay.png)

## Screenshots

| Title Screen | 30-Level Campaign Select |
| :---: | :---: |
| ![Title Screen](screenshots/title.png) | ![30-Level Select](screenshots/level-select.png) |

| Chapter 4: Rainy Evening | Chapter 5: Neon Night Shift |
| :---: | :---: |
| ![Rainy Evening Gameplay](screenshots/rainy-evening.png) | ![Neon Night Shift Gameplay](screenshots/neon-night.png) |

## Features

- **30 Handcrafted Levels across 6 Districts:**
  1. **Sunny Suburbia (Levels 1–5)** — White picket fences, pastel houses, HOA hostility
  2. **Downtown Rush Hour (Levels 6–10)** — Skyscrapers, taxis, double-van crosswalks, pigeon squads
  3. **Sunset Construction (Levels 11–15)** — Cranes, scaffolding, wet cement, industrial wind tunnels
  4. **Rainy Evening (Levels 16–20)** — Moody dusk atmosphere with 3D falling rain and hydrant crossfires
  5. **Neon Night Shift (Levels 21–25)** — Deep indigo skyline, glowing neon towers, overnight express traps
  6. **Dawn of Pure Spite (Levels 26–30)** — Peak-speed chaos culminating in the 221m **Level 30 Grand Finale**
- **15+ Slapstick 3D Traps:** Spring-loaded sidewalk slabs, petty fire hydrants, lying manhole signs, homicidal mailboxes, baseball-bat streetlights, slamming barrier gates, impatient delivery vans, falling ambush pine trees, fake golden checkpoints over wet cement, dive-bombing pigeons, collapsing sinkhole pavers, runaway tires, giant leaf blowers, sentient traffic cones, falling AC units, catapult speed bumps, and a cheeky runaway bus!
- **30-Level Select & Progression:** Per-level Best Time, Fewest Deaths, and Commute Grades (`S+` to `C`) saved locally, plus an **Unlock All 30** toggle.
- **Procedural Cartoon Audio & Particle Bursts:** No external audio or texture files needed.

## Controls

| Key / Touch | Action |
| --- | --- |
| `W A S D` / Arrow Keys / **Left Virtual Stick** | Move (push stick to edge to sprint) |
| `Space` / **Right JUMP Button** | Jump (also Next Level / Retry) |
| `Shift` | Sprint |
| `Q` / `E` or Click/Touch-Drag | Rotate Camera |
| `R` | Quick Retry at Checkpoint |
| `L` | Open Level Select |
| `M` | Mute / Unmute Audio |

## Run Locally

```bash
npm install
npm run dev
```

Then open http://127.0.0.1:5173/ in your browser.

## Production Build

```bash
npm run build
npm run preview
```
