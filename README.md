# Vibe Tuner — demo

A front-end demo of one mechanic: you describe the trip you want **without typing it**.
You reshape a living scene with your hands — dragging the light from noon to neon, the
energy from empty to buzzing, sliding the texture from raw to luxe — and when it *feels
right*, you stop. The app reads that final state and hands you a short, bookable
shortlist of hotels.

## Run it

```bash
npm install
npm run dev
```

Then open the printed local URL (designed for ~390px wide — on a laptop it renders inside
a phone frame; try your browser's device toolbar for the full feel).

## The flow (~90 seconds)

1. **Landing** — city + dates (anything goes; they only flavor copy).
2. **Pick a world** — coastal / city / nature / nightlife (sets the base scene).
3. **The Vibe Tuner** — drag the scene to set *light* (up/down) and *energy* (left/right)
   at once; slide for *polish*. A live caption names the feeling. Pause and "this is it"
   appears. (Or take the express lane: pick one energy word + one texture word.)
4. **Results feed** — a finite, full-screen, vertical-scroll shortlist of 5–8 matched
   hotels. It *ends* — no infinite feed. Swipe a card left (or tap **book →**) to open it.
5. **Booking** — one hotel, the "why it matched" line, one-tap **book**.
6. **Confirmation** — *"you're booked. you just show up."*

## What's real vs faked

- **Real:** the tuner (CSS-driven scene morph at 60fps, no generative AI), the feed UI,
  the swipe-to-book gesture, the booking/confirmation flow.
- **Faked:** hotel inventory (`src/data/hotels.json`), the match (nearest-neighbour in
  vibe-space, `src/services/inventory.ts`), and the booking (no payment).

## Where production plugs in

`src/services/inventory.ts → getMatches()` is the seam. Today it reads `hotels.json` and
does a distance match. In production it's replaced by a call to the Rewards360 inventory
API (vibe vector → filters, real availability for the dates, `book` → real reservation +
loyalty event). The tuner, feed, and booking UI stay the same.

## The photoreal hero world (real-photo scenes)

Picking the **city** world routes the tuner to a **real-photo scene**: every frame
the user sees is an actual photograph, so it reads as a real place rather than an
illustration. A curated bank of real street/terrace photos is tagged in vibe-space
(`src/scene/photoBank.ts`); as the three sliders move, the scene shows the **nearest
real photograph** (crossfaded on change), with a subtle continuous grade layered on
top so dragging Light still feels alive between photo swaps.

- **Light** (day → golden → deep night) and **Energy** (empty → packed) and **Polish**
  (gritty → luxe) together pick the closest of ten real photos: quiet daylight, midday
  rush, café terrace, golden-hour crowd, electric neon, raw backstreet, after-dark
  alley, hushed neon night, neon-alive night, and a late rooftop.
- **No idle animation** — the scene is still and only changes when you drag (a short
  photo crossfade plus the live grade tint). `prefers-reduced-motion` is respected.

Photos live in `public/worlds/city-terrace/photos/` (~3.2MB total, under the 7MB
budget) and **preload behind a "setting the scene…" loader** so nothing pops in
half-loaded. Component: `src/components/PhotoScene.tsx`. To add or re-tag scenes, edit
`photoBank.ts` — drop a photo in the folder and give it a `{light, energy, polish}`
vector. The other three worlds use the lightweight CSS scene (`src/components/Scene.tsx`).

**Also included — a PixiJS relighting engine (alternative path).** `src/scene/`
(`VibeEngine.ts`, `grade.ts`, `procedural.ts`, `types.ts`) + `VibeScene.tsx` contain a
full WebGL compositing/relighting engine that morphs a single base plate continuously
across all three axes (cinematic grade, additive practical lights, contact shadows,
grain — the realism-handover §5 craft passes). It's wired to a manifest with optional
`src` slots so neutral-lit cutout PNGs can be dropped in for fully-composited
photorealism. It isn't the active hero (the real-photo route was chosen for guaranteed
photorealism without an asset-production pass) and is tree-shaken out of the bundle, but
it's kept as the drop-in path if you later produce a registered cutout asset set.

## Deploy

No backend — static hosting is all you need.

```bash
npm run build      # → dist/
```

- **Vercel** — import the repo (auto-detected; `vercel.json` included) or `vercel deploy`.
- **Netlify** — drag `dist/` onto the dashboard, or connect the repo (`netlify.toml` included).

## Stack

Vite · React · TypeScript · Tailwind CSS · Framer Motion (PixiJS v8 is present for the
alternative relighting engine but tree-shaken out of the shipped bundle). Single-page,
no backend. Mobile-first; keyboard focus + `prefers-reduced-motion` respected.

## Handover docs

This build follows three briefs, kept in `docs/`:
`VIBE-TUNER-demo-handover.md` (flow + match seam), `VIBE-TUNER-realism-handover.md`
(the compositing engine + craft), and `VIBE-TUNER-asset-and-deploy-brief.md`
(one hero world's assets, manifest, deployment).
