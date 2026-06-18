# Build brief — Vibe Tuner hero world: assets, integration, deployment

*For Claude Code. This is the third and final doc. Use it with `VIBE-TUNER-demo-handover.md` (overall flow + match seam) and `VIBE-TUNER-realism-handover.md` (the compositing engine + craft). This doc covers the part those two don't: producing one world's worth of cohesive, registered assets, wiring them to the engine via a manifest, and deploying a real, usable demo. Build ONE world to a deployable, real-looking standard — depth over breadth.*

---

## 0. Decision locked for this brief

- **Hero world:** a **city street bar-terrace at human eye level** — a low building facade with a café/bar at street level and a terrace of tables out front. Chosen because all three axes swing hard here: Light midday → neon night; Energy empty street → packed terrace; Polish gritty graffitied backstreet → luxe cocktail terrace.
- **Look:** **cinematic editorial-travel photography** — photoreal but filmically graded. This is the most forgiving route to cohesive realism: a strong cinematic grade hides minor asset imperfections, and it's the register Gen Z reads as aspirational. (If photoreal asset cohesion proves too hard in practice, the *same engine and same manifest* take a cohesive illustrated asset set instead — swap the style bible in §3, keep everything else. Decide once, before generating; don't mix mediums.)
- **Master framing:** portrait **2048 × 2560 (4:5)** to fill a phone; engine viewports/crops for other ratios. **Horizon/eye-line at 58% of frame height.** Camera at ~1.5m eye height, ~35mm-equivalent lens, gentle straight-on perspective. **Every people/prop asset must be authored to this eye-line** or it floats.

---

## 1. The critical principle for relightable assets

The engine imposes time-of-day; the assets must NOT fight it. Therefore:

**Generate the base plate, all props, and all people under flat, soft, even, neutral light** (think bright overcast, no harsh directional sun, no color cast, minimal baked shadows). Neutral assets can be graded to midday, golden hour, or night convincingly. An asset with baked golden-hour light can only ever be golden hour and will clash under every other setting.

- **Time-of-day color** comes from the **sky layer** + the **global grade**, not from the base plate.
- **Pools of warm light** at night come from **additive practical-light sprites**, not from baked-in glow.
- **Contact shadows** are generated **procedurally by the engine** (soft ellipses under each person/prop, direction and softness driven by the light state) — do NOT bake shadows into cutouts; baked shadows lock the light direction and break under relighting.

This one rule is the difference between a scene that relights believably and a pile of stickers that only look right at one slider position.

---

## 2. Asset manifest (exact files the engine expects)

All assets for the hero world live in `public/worlds/city-terrace/`. Filenames are contractual — the engine's manifest (§6) references them.

```
public/worlds/city-terrace/
  base.webp                 2048×2560, the empty neutral facade+ground+terrace, NO sky, NO people, NO props (alpha where sky shows)
  sky_day.webp              2048×2560 (or wide enough to parallax), clear soft daytime sky
  sky_golden.webp           2048×2560, golden-hour sky
  sky_night.webp            2048×2560, deep night sky w/ faint city glow + sparse stars
  decals/
    grime_01.webp           large transparent grime/water-stain texture (multiply)
    graffiti_01..03.webp     transparent graffiti pieces
    posters_01..02.webp      transparent torn street posters
  props_grit/
    bin_01.webp  crate_01.webp  stool_rough_01.webp  aboard_01.webp  ... (transparent cutouts, neutral light)
  props_luxe/
    parasol_01.webp  planter_01.webp  chair_rattan_01.webp  table_low_01.webp  heatlamp_brass_01.webp  ... (transparent, neutral light)
  people/
    p01.webp .. p18.webp     transparent full-body cutouts, neutral even light, varied (see §5)
  lights/
    window_glow.webp  bulb_glow.webp  neon_sign.webp  neon_glow.webp  sun.webp  moon.webp  (soft additive sprites)
  manifest.json             the asset↔engine contract (§6)
```

Format: **WebP** (and AVIF if easy) for photos/skies; transparent WebP/PNG for cutouts and sprites. Keep the total hero-world payload **under ~7MB** after compression (§9).

---

## 3. Style bible (prepend to EVERY generation prompt)

Cohesion comes from forcing every asset through one style. Prepend this block verbatim to each prompt, then add the per-asset description.

> **STYLE:** cinematic editorial travel photography, shot on 35mm film, soft even overcast lighting, neutral white balance, no harsh directional sun, no strong color cast, realistic natural materials, muted filmic color palette, fine natural grain, high detail, photorealistic, shallow-but-not-extreme depth of field.
> **NEGATIVE:** harsh sunlight, hard shadows, baked-in colored lighting, lens flare, text, watermark, logo, oversaturation, HDR look, plastic skin, cartoon, 3d render look.

For the **illustration alternative**, swap STYLE for: *"cohesive modern editorial illustration, flat-but-textured, hand-finished, consistent muted palette, soft ambient shading, no harsh light"* — and keep the same NEGATIVE minus the photo terms.

Use a **fixed seed/style reference per world** so all assets share grain, palette, and finish. Generate base first; use it as a style/IP-adapter reference for props and people so they cohere.

---

## 4. Generation specs — environment layers

**`base.webp` (the anchor — generate first, get it right before anything else):**
> [STYLE] An empty city street bar-terrace at dusk-neutral, low building facade with a street-level café, large windows and a doorway, empty paved terrace and sidewalk in foreground, brick-and-render walls, **no people, no furniture, no signage text**, soft even neutral light, eye-level 35mm view, horizon at 58% height, sky area plain/blown-out for masking. Portrait 4:5.
- Post: mask out the sky to transparent (so sky layers show through). Keep architecture + ground only. Clean, neutral, "set-dressing removed" — it's a stage, not a finished shot.

**Skies (`sky_day`, `sky_golden`, `sky_night`):** generate as standalone skies matching the framing's upper region; each carries its era's color. Night sky includes faint warm city-glow along the horizon and sparse stars. Make them slightly oversized so the engine can parallax them behind the base.

**Decals (grime, graffiti, posters):** transparent textures, neutral. These are forgiving — they don't need to register to specific wall features; the engine places them over the wall region with multiply/overlay at `opacity = 1 - polish`. Generate graffiti as isolated pieces on transparent ground.

**Light sprites (`lights/`):** soft, additive. `window_glow`/`bulb_glow` = soft warm radial falloff (no hard edge). `neon_sign` = a stylized bar sign (sentence-case word like "Bar" or just abstract neon) with `neon_glow` as its separate bloom. `sun` = soft warm disc+bloom; `moon` = small cool disc+faint halo. All on transparent ground, designed for additive blending.

---

## 5. Generation specs — people roster

You need ~18 cutouts. Don't write 18 unique prompts; use one template plus enforced variation, then place via the slot table.

**Template:**
> [STYLE] Full-length candid photo of {person}, {pose}, wearing {summer-evening outfit}, relaxed natural body language, soft even neutral lighting, plain light background for easy cutout, eye-level 35mm, photoreal. Portrait.

**Enforce variation across the roster** (this kills the "clones" tell): age 18–35 mix; varied ethnicity; varied build; outfit colors spread across the palette; ~6 seated (at tables, leaning, mid-conversation), ~5 standing (chatting in pairs, holding drinks), ~7 walking/foreground (mid-stride, varied direction). A few in pairs/groups so the crowd reads as social, not a lineup.

**Post per person:** background-remove to clean alpha (use a quality matting model; check hair/edges), trim, store at consistent DPI so on-canvas scale is predictable. **No baked shadow** (engine adds it). Lighting must be neutral/even so night silhouetting and day grading both work.

**Acceptance per person:** clean alpha edges, neutral even light, full body with feet visible (feet = ground-contact anchor), no harsh baked shadow, reads believably at the eye-line.

---

## 6. The asset↔engine contract — `manifest.json`

This file is how the assets meet the engine. The engine reads it and composes the scene; artists/Claude Code tune positions here without touching code. All positions normalized 0–1 (x from left, y = the **ground-contact point** of the element, so perspective scaling keys off the eye-line at 0.58).

```json
{
  "world": "city-terrace",
  "master": { "w": 2048, "h": 2560, "horizon": 0.58 },
  "layers": {
    "sky":   { "day": "sky_day.webp", "golden": "sky_golden.webp", "night": "sky_night.webp", "parallax": 0.15 },
    "base":  { "src": "base.webp", "parallax": 0.4 }
  },
  "grit": {
    "decals": [
      { "src": "decals/grime_01.webp", "x": 0.5, "y": 0.45, "scale": 1.0, "blend": "multiply" },
      { "src": "decals/graffiti_01.webp", "x": 0.22, "y": 0.5, "scale": 0.6, "blend": "normal" }
    ]
  },
  "props_grit": [
    { "src": "props_grit/bin_01.webp", "x": 0.12, "y": 0.74, "scale": 0.9 },
    { "src": "props_grit/crate_01.webp", "x": 0.46, "y": 0.78, "scale": 0.8 }
  ],
  "props_luxe": [
    { "src": "props_luxe/parasol_01.webp", "x": 0.3, "y": 0.72, "scale": 1.1 },
    { "src": "props_luxe/planter_01.webp", "x": 0.16, "y": 0.8, "scale": 0.9 }
  ],
  "lights": [
    { "src": "lights/window_glow.webp", "x": 0.35, "y": 0.4, "scale": 1.0 },
    { "src": "lights/neon_sign.webp",  "x": 0.5, "y": 0.2, "scale": 1.0, "glow": "lights/neon_glow.webp" }
  ],
  "luminary": { "sun": "lights/sun.webp", "moon": "lights/moon.webp",
                "arc": { "dayX": 0.25, "dayY": 0.12, "goldenX": 0.78, "goldenY": 0.42, "nightX": 0.82, "nightY": 0.14 } },
  "people": [
    { "src": "people/p01.webp", "x": 0.30, "y": 0.66, "scale": 0.72, "type": "seated", "order": 4 },
    { "src": "people/p10.webp", "x": 0.18, "y": 0.92, "scale": 1.25, "type": "walk",   "order": 0 }
  ]
}
```

Rules the engine applies from this:
- People/props **scale by depth**: an element's effective scale = `scale × depthFactor(y)`, where lower y (further from camera, nearer horizon) shrinks. Tune `scale` per slot so feet sit on the ground plane.
- `order` = the reveal sequence for Energy (lower = appears first); spread the early ones across the frame so the crowd fills believably.
- `parallax` per layer drives subtle pointer/tilt depth.
- The engine generates a **procedural soft contact shadow** under every person/prop, offset and softened per the current light direction.

Provide a starter `manifest.json` with all 18 people and all props slotted; positions get refined by eye during the craft pass.

---

## 7. Post-processing pipeline (per asset)

1. **Background removal** for all cutouts (people, props, graffiti, light sprites) — use a good matting model; manually check edges on people (hair, feet).
2. **Sky masking** on the base plate.
3. **Neutralize** any residual color cast on base/people/props (so the grade controls color).
4. **Trim + consistent scaling** so manifest `scale` values behave predictably.
5. **Compress** to WebP/AVIF; size people to max ~1024px tall, props as needed, skies to master width. Keep edges crisp.
6. **(Optional) pack** people+props into a texture atlas for fewer GPU uploads; or just preload individually for a single-world demo.

---

## 8. Fallback so the demo always builds (no image-gen on hand)

If generation isn't available, the demo must still come together from stock:
- **Base/sky:** Unsplash city-street and sky photos (free, hotlinkable for a demo).
- **People cutouts:** free transparent-PNG people libraries (e.g. CC0 cutout sets) — search "transparent png person walking cutout", "people png free".
- **Props:** free PNG cutouts of bins, parasols, planters, chairs.
- **Decals/grunge:** free grunge/graffiti/grime texture PNGs.
- **Light sprites:** generate procedurally in the engine (soft radial gradients as additive sprites) — no asset needed.
Quality will be lower and cohesion harder (mixed sources), so apply the global grade and grain aggressively to unify. Use this only to keep momentum; the generated set is the real path.

---

## 9. Deployment — make it a real, shippable demo

- **Build:** Vite production build (`npm run build`) → static `dist/`. Deploy to **Vercel or Netlify** (drag-and-drop or git). No backend exists, so static hosting is all that's needed.
- **Asset loading:** **preload the entire hero world's assets before showing the tuner**, behind a short branded loading state ("setting the scene…"). A tuner that pops half-loaded layers feels broken. Show a progress indicator if load > ~1s.
- **Weight budget:** keep the hero world under ~7MB total (WebP/AVIF, sized per §7). This loads fast enough on mobile and keeps the demo feeling instant.
- **Performance:** 60fps under continuous Light/Energy drag is the bar. Cap devicePixelRatio at 2. Pre-create all Pixi sprites; never allocate during drag. Test on a mid-range phone, not just a laptop.
- **Responsiveness:** the scene fills the viewport (portrait phone first); UI chrome (sliders, "This is it") overlays the bottom with a scrim so the scene stays full-bleed. Works on desktop with mouse drag.
- **Quality floor:** visible focus states, `prefers-reduced-motion` respected (kill parallax/ambient drift), no console errors, deploys clean.
- **README:** one-paragraph what-it-is, `npm install && npm run dev` to run, `npm run build` to ship, and a note pointing at the other two handover docs + this one.

---

## 10. Definition of done — "real, usable, deployable"

The demo is done when, on a phone, a stranger can:
1. Land on the hero world and see a scene that reads as a **real cinematic photograph**, not a sketch or a collage (grade-cohesive, grounded shadows, atmospheric depth, grain — the §5 checklist in the realism handover).
2. Drag **Light** and watch the street go midday → golden → neon night, smoothly, at 60fps, with windows and signage genuinely lighting up.
3. Drag **Energy** and watch real people fill the terrace and street from empty to packed, grounded and believable.
4. Drag **Polish** and watch the place transform from gritty graffitied backstreet to luxe cocktail terrace.
5. Tap **"This is it"** and flow into the (already-built) results + booking screens.
6. Reach it all from a deployed URL that loads in a few seconds and never janks.

If a viewer drags the sliders and instinctively says "wait, that's not real?" — done. That reaction is the entire goal of this brief.

---

## 11. Honest note on effort

The engine is a few days of code. **The assets are the real work and the real risk** — one cohesive, registered, neutral-lit world is a genuine production task (generate, cut out, neutralize, slot, tune). Do **one world** to a truly real standard rather than four worlds that each look almost-right; one convincing world sells the concept, four mediocre ones kill it. The craft passes (grade, shadows, depth, grain) are non-negotiable — that, not asset resolution, is what separates "deployable and real" from "third-grader." Build the engine, produce one world properly, grade it like a film, ship that.
