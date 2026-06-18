# Photoreal asset pack — Vibe Tuner hero world (`city-terrace`)

*A ready-to-run generation/sourcing pack for taking the demo from procedural to photoreal. The engine is already wired: any manifest slot with a `src` loads the real file; slots without one fall back to the procedural generator. So you can drop assets in **one at a time** and watch the scene upgrade. When the set is complete, rename `manifest.photoreal.json` → `manifest.json` to go fully live.*

> Read this with the two existing briefs: `VIBE-TUNER-realism-handover.md` (the engine + craft) and `VIBE-TUNER-asset-and-deploy-brief.md` (the asset principles). This pack is the concrete, file-by-file checklist that turns those into images.

---

## 0. The non-negotiable rules (why most photoreal attempts fail)

1. **Every asset is generated/shot under FLAT, EVEN, NEUTRAL light** — bright overcast, no directional sun, no color cast, no baked shadows. The engine imposes time-of-day via its global grade; an asset baked at golden hour can only ever be golden hour and will clash everywhere else.
2. **No baked contact shadows on cutouts.** The engine draws a soft procedural contact shadow under every person and prop. Bake one in and the light direction locks and breaks under relighting.
3. **One camera, locked.** Eye-level ~1.5 m, ~35 mm-equivalent, gentle straight-on perspective, **horizon/eye-line at 58 % of frame height**. Every person and prop must be authored to this eye-line or it floats.
4. **One style, one seed.** Generate `base.webp` first, then use it as a style/IP-adapter reference for everything else so grain, palette, and finish cohere. Cohesion comes from forcing every asset through the same style block below.
5. **Realism is grading + shadows + depth + grain — not resolution.** The engine already does those passes. Your job is to feed it neutral, registered, clean-alpha layers.

---

## 1. Style bible — PREPEND VERBATIM to every generation prompt

```
STYLE: cinematic editorial travel photography, shot on 35mm film, soft even
overcast lighting, neutral white balance, no harsh directional sun, no strong
color cast, realistic natural materials, muted filmic color palette, fine
natural grain, high detail, photorealistic, shallow-but-not-extreme depth of field.

NEGATIVE: harsh sunlight, hard shadows, baked-in colored lighting, lens flare,
text, watermark, logo, oversaturation, HDR look, plastic skin, cartoon, 3d render look.
```

Use a **fixed seed / style reference** across the whole world. Generate `base.webp` first and reference it for the rest.

---

## 2. The file checklist (exact names the manifest expects)

All under `public/worlds/city-terrace/`. Format: **WebP** for photos/skies, **transparent WebP/PNG** for cutouts and sprites. Keep the whole hero world **under ~7 MB** compressed.

| File | What it is | Status |
|---|---|---|
| `base.webp` | 2048×2560 empty facade + ground + terrace, **sky masked to transparent**, no people, no props | ⬜ |
| `sky_day.webp` / `sky_golden.webp` / `sky_night.webp` | three sky plates (master width, slightly oversized for parallax) | ⬜ |
| `people/p01.webp` … `people/p18.webp` | 18 full-body cutouts, neutral light, clean alpha, feet visible | ⬜ |
| `props_grit/bin_01, crate_01, crate_02, stool_01` | gritty prop cutouts | ⬜ |
| `props_luxe/planter_01, planter_02, parasol_01, table_01, heatlamp_01` | luxe prop cutouts | ⬜ |
| `decals/grime_01, grime_02, graffiti_01, graffiti_02, poster_01` | transparent grunge/graffiti/poster textures | ⬜ |
| `lights/window_glow, bulb_glow, neon_sign, neon_glow, sun, moon` | soft additive sprites on transparent ground | ⬜ |

Anything you haven't produced yet can stay missing — that slot just renders procedurally until the file exists.

---

## 3. Environment layers

### `base.webp` (generate first — get it right before anything else)
```
[STYLE] An empty city street bar-terrace, low building facade with a street-level
café, large windows and a doorway, empty paved terrace and sidewalk in the
foreground, brick-and-render walls, no people, no furniture, no signage text,
soft even neutral light, eye-level 35mm view, horizon at 58% of frame height,
sky area plain and blown-out for easy masking. Portrait 4:5, 2048x2560.
```
**Post:** mask the sky to transparent (so the sky plates show through). Keep architecture + ground only. Neutralize any residual color cast. It is a *stage*, not a finished shot.

### Skies — `sky_day` / `sky_golden` / `sky_night`
Generate as standalone skies matching the upper region of the framing. Each carries its era's color (the engine crossfades day→golden→night across the Light slider).
```
[STYLE] {clear soft daytime sky, pale cool blue, soft high clouds}   -> sky_day
[STYLE] {golden-hour sky, warm amber to soft pink gradient, low sun glow} -> sky_golden
[STYLE] {deep night sky, dark indigo, faint warm city-glow along the horizon, sparse stars} -> sky_night
```
Make them slightly oversized so the engine can parallax them behind the base.

### Decals — `decals/`
Transparent, neutral, isolated on transparent ground. They don't need to register to specific wall features; the engine lays them over the wall with multiply/normal at `opacity = 1 − polish`.
```
[STYLE] {large transparent grime / water-stain texture}          -> grime_01, grime_02 (blend: multiply)
[STYLE] {isolated street graffiti piece, transparent background}  -> graffiti_01, graffiti_02
[STYLE] {torn weathered street poster, transparent background}    -> poster_01
```

### Light sprites — `lights/` (additive; soft falloff, never hard discs)
```
window_glow : soft warm radial falloff, no hard edge
bulb_glow   : small soft warm point glow (street lamp / café bulb)
neon_sign   : a stylized bar sign — sentence-case word like "Bar" or abstract neon shape
neon_glow   : the sign's separate soft bloom halo (also reused as the wet-ground reflection)
sun         : soft warm disc + gentle bloom
moon        : small cool disc + faint halo
```
All on transparent ground, designed for additive blending. (If you skip these, the engine's procedural glows are already good — these are an upgrade, not a requirement.)

---

## 4. People roster — 18 cutouts, variation enforced

Use **one template + enforced variation**, then post each to clean alpha. The slot `type` (from the manifest) sets the pose family; the per-row variation kills the "clones" tell.

**Template:**
```
[STYLE] Full-length candid photo of {person}, {pose}, wearing {summer-evening outfit},
relaxed natural body language, soft even neutral lighting, plain light background for
easy cutout, eye-level 35mm, photoreal, full body with feet visible. Portrait.
```

**Roster (matches the slots in `manifest.photoreal.json`):**

| File | Pose family | Suggested person / pose / outfit (vary these) |
|---|---|---|
| p01 | stand | woman, late 20s, standing holding a drink, olive linen shirt |
| p02 | walk | man, early 30s, mid-stride toward camera, navy tee + chinos |
| p03 | walk | woman, early 20s, walking left-to-right, rust slip dress |
| p04 | stand | man, mid 30s, standing in conversation, grey overshirt |
| p05 | seated | woman, late 20s, seated at a table mid-laugh, cream knit |
| p06 | walk | man, early 20s, walking away, denim jacket |
| p07 | stand | woman, 30s, standing checking phone, sage trousers + tank |
| p08 | seated | man, late 20s, seated leaning back, terracotta shirt |
| p09 | stand | woman, early 30s, standing in a pair, black jumpsuit |
| p10 | walk | man, mid 20s, mid-stride foreground, mustard tee |
| p11 | seated | woman, mid 20s, seated cross-legged, blue midi dress |
| p12 | stand | man, early 30s, standing holding a glass, white tee |
| p13 | walk | woman, late 20s, walking toward camera, khaki dress |
| p14 | seated | man, 30s, seated at table talking, charcoal henley |
| p15 | walk | woman, early 20s, mid-stride, soft pink blouse |
| p16 | stand | man, late 20s, standing relaxed, sand linen shirt |
| p17 | walk | woman, mid 30s, walking foreground large, plum dress |
| p18 | walk | man, early 20s, mid-stride foreground, teal tee |

Spread across the roster: ages 18–35, varied ethnicity, varied build, outfit colors spread across the muted palette, a few in pairs/groups so the crowd reads social, not a lineup. Foreground people (higher `y` in the manifest) are authored larger.

**Post per person:** background-remove to clean alpha (check hair/feet edges with a quality matting model), trim, store at consistent DPI, max ~1024 px tall. **No baked shadow.** Neutral even light so night silhouetting and day grading both work.

**Acceptance:** clean alpha, neutral light, full body with feet visible (feet = the ground-contact anchor), reads believably at the eye-line.

---

## 5. Props — gritty and luxe sets

Transparent cutouts, neutral light, no baked shadow, feet/base flat for grounding.
```
props_grit/bin_01     : dented metal street bin
props_grit/crate_01-02: rough wooden crate
props_grit/stool_01   : rough wooden/metal stool
props_luxe/planter_01-02: clean planter with greenery
props_luxe/parasol_01 : elegant café parasol
props_luxe/table_01   : low rattan/marble café table
props_luxe/heatlamp_01: brass patio heat lamp
```
Polish crossfades grit set (`opacity = 1 − polish`) against luxe set (`opacity = polish`), so the two sets should read as the *same terrace* dressed two ways.

---

## 6. Post-processing pipeline (per asset)

1. **Background-remove** all cutouts (people, props, graffiti, light sprites) — good matting model, check edges on hair/feet.
2. **Sky-mask** the base plate.
3. **Neutralize** residual color cast on base/people/props (the grade controls color).
4. **Trim + consistent scaling** so manifest `scale` values behave predictably.
5. **Compress** to WebP/AVIF; people ≤ ~1024 px tall, skies at master width, keep edges crisp.
6. Keep the world total **under ~7 MB**.

---

## 7. If you can't generate — stock fallback (keeps momentum)

- **Base/sky:** Unsplash city-street + sky photos (free, hotlinkable for a demo).
- **People cutouts:** free CC0 transparent-PNG people libraries ("transparent png person walking cutout").
- **Props:** free PNG cutouts (bins, parasols, planters, chairs).
- **Decals:** free grunge/graffiti/grime texture PNGs.
- **Light sprites:** skip them — the engine's procedural glows already look good.

Mixed sources cohere worse, so lean on the global grade + grain. Use this only to keep moving; the generated set is the real path.

---

## 8. Go-live + tuning

1. Drop assets into `public/worlds/city-terrace/` using the exact names in §2.
2. Test incrementally with the dev server (`npm run dev`) — each file you add replaces its procedural slot live; missing files keep falling back, so nothing breaks mid-way.
3. **Tune by eye in `manifest.photoreal.json`:** nudge each slot's `x` / `y` (y = the element's ground-contact point) and `scale` so feet sit on the ground plane and props land naturally. No code changes — this file *is* the art-direction surface.
4. When it reads right, **rename `manifest.photoreal.json` → `manifest.json`** (back up the procedural one first, e.g. `manifest.procedural.json`).
5. Build + deploy: `npm run build` → `dist/` → Vercel/Netlify. Preload is already handled behind the "setting the scene…" loader.

**Definition of done:** on a phone, dragging Light takes the street midday → golden → neon night with windows and signage genuinely lighting up; Energy fills the terrace with grounded, believable people; Polish transforms gritty backstreet → luxe cocktail terrace — and a stranger says *"wait, that's not real?"*

---

## 9. What changed in the engine (for reference)

`src/scene/types.ts` — every slot (sky/decal/prop/light/person) plus `luminary.sun`/`luminary.moon` now accept an optional `src` (and lights an optional `glow`).

`src/scene/VibeEngine.ts` — a single resolver, `tex(src, fallback)`, loads the real asset when `src` is present and otherwise draws the procedural canvas. Added day/golden/night **sky-plate crossfade** driven by Light, optional real **sun/moon** sprites, neon **glow/wet-reflection** from real assets, and sky parallax. All craft passes (global grade, contact shadows, atmospheric depth, bloom, grain, easing, reduced-motion) are unchanged and apply to the real assets automatically.
