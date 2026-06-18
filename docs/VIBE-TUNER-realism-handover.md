# Build handover — Vibe Tuner, the realistic build

*For Claude Code. The mechanic is proven (three sliders — Light, Energy, Polish — that morph a single scene). This doc is about making it look real instead of like a sketch, without losing the morph. Read §0 first; it's the whole strategy.*

---

## 0. The one hard truth, and how we resolve it

Realism and "all three axes morph in real time" are in tension:

- **Photographs** look real but are frozen — you cannot fade real people into a real photo or turn a real photographed wall from gritty to luxe. Filtering is all a photo allows, which is exactly why the first build could move the light and nothing else.
- **Drawn scenes** morph freely (that's why the proof-of-concept worked) but read as illustration.

**Resolution: don't render a picture — run a compositing/relighting engine over a stack of image layers, and make the engine indifferent to whether those layers are photographs or high-craft illustrations.** Each visual element (sky, building, ground, a person, a parasol, a grime overlay) is its own layer. The three sliders drive *opacity, crossfade, relighting, and spawn* across those layers. Build the engine once; the realism then comes entirely from the **quality of the layer assets and the relighting/grading craft (§5)** — not from anything structural.

This matters because it de-risks the whole thing: the engine is identical whether you feed it photoreal assets or beautifully art-directed illustration. So we build the engine, then push the assets as far toward realism as the timeline allows, and we can swap asset quality up later without touching the code.

**The critical architectural rule that makes realism possible:** there is **one base plate** per world (the architecture + ground, neutral light, no people, no props). Every variation is produced by the engine *on top of that single base* — relight it for time of day, layer decals on it for grit, crossfade prop sets, fade in people. We do **not** use separate photos for day/night or gritty/luxe (separate shots never register pixel-perfectly and crossfades ghost). One base, many engine-driven states. This is the difference between a real composite and a pasted-together mess.

---

## 1. What "realistic" actually requires (the craft, not the assets)

A scene reads as amateur for specific, fixable reasons. The realism is 80% in these and 20% in the raw assets. Every one of these is non-negotiable (full checklist in §5):

- **Grade cohesion** — one global color grade per light state, applied to *every* layer so they sit in the same world. Pasted-looking composites are almost always layers that weren't graded together.
- **Grounded elements with contact shadows** — people and props that don't cast a soft shadow where they meet the ground look like stickers.
- **Depth: parallax + atmospheric perspective** — near layers move/scale slightly more; far layers are hazier and desaturated.
- **Soft practical lighting** — window/lamp light is bloom, not a hard bright circle.
- **A unifying grain/texture pass** over the whole frame.

If Claude Code nails these five and uses even decent assets, it will look real. If it skips them, photoreal assets will still look like a collage.

---

## 2. Tech stack

Use **PixiJS (WebGL 2D)** as the compositor. It's the right tool: layered sprites, real blend modes, color-matrix filters (for grading and day↔night), displacement and bloom filters, and it updates continuously at 60fps as sliders drag. It's far simpler than Three.js and far more capable than Canvas2D for this.

- **PixiJS v8** for the scene compositor.
- The rest of the app stays as-is (Vite + React + TS + Tailwind from the earlier handover). Mount the Pixi canvas inside the Tuner React component; React owns the sliders and UI chrome, Pixi owns the scene.
- Sliders write three values (0–1) into a store; a single `renderScene(light, energy, polish)` pushes them into the Pixi layer stack each frame.
- Fallback if WebGL is a problem: Canvas2D with `globalCompositeOperation` + `filter`. Lower ceiling on bloom/grading quality; use only if Pixi is blocked.

Do **not** attempt runtime generative AI for the scene. Everything is pre-made layers + real-time compositing. (Generative AI is a *build-time* tool for producing assets — see §6 — never a runtime dependency. A tuner that waits on inference is dead.)

---

## 3. The layer stack (z-order, back to front)

Per world, the compositor stacks these. Each is a sprite/container the engine manipulates.

1. **Sky** — swappable/crossfaded by Light (day / golden / night sky images, or a graded gradient + star sprite layer). Drives the dominant ambient color.
2. **Sun/moon + sky bloom** — additive sprite; position arcs with Light, color shifts warm→cool, soft bloom halo.
3. **Far background** (distant skyline/horizon) — strong atmospheric haze; minimal parallax.
4. **Base plate** — THE single architectural+ground plate for this world. Neutral midday, empty, no props. This is the anchor everything else relights against.
5. **Grit decals** — grime, water stains, graffiti, cracks, posters. Opacity = `(1 - polish)`. Multiply/overlay blend so they sit *into* the surface, not on top.
6. **Practical-light sprites** — window glows, lamp glows, signage glow, string lights. Additive blend; opacity ramps in with darkness (driven by Light). Soft bloom, never hard discs.
7. **Prop set — gritty** (bins, crates, rough stools, taped signage). Opacity = `(1 - polish)`.
8. **Prop set — luxe** (parasols, planters, clean furniture, brass details). Opacity = `polish`.
9. **People layer** — depth-sorted person cutouts, each with its own contact shadow, faded in by Energy (§4).
10. **Activity glow** — warm low-opacity light pooling on the terrace when it's both busy and dark. Opacity = `energy × darkness`. Sells "buzzing."
11. **Global grade** — a color-matrix filter applied to the *entire stage* (or a graded overlay) representing the light state. The cohesion layer. (§5)
12. **Atmosphere + grain** — subtle fog/haze for depth, then a fine film-grain overlay across everything to unify. Low opacity.

---

## 4. How each slider drives the engine

### Light (0 = bright midday → 1 = deep night)
The macro move is a **crossfade of the graded base** through day → golden → night, done as a **global color-matrix** on the base plate and a **sky crossfade**, plus **additive practical lights** ramping in. Specifically:
- Drive a color-matrix toward: neutral/cool-bright (midday) → warm low-sun (golden, ~0.55) → dark cool-blue with crushed midtones (night).
- Crossfade the sky layer across the three states.
- Arc the sun/moon sprite and shift its color/size; bloom intensifies at golden hour.
- Ramp practical-light sprites (windows, lamps, signage) from 0 to full as `darkness = smoothstep(0.45, 1.0, light)`.
- Drop overall scene luminance with darkness.
This combination (graded base + sky crossfade + additive practicals) is what makes relighting read as *real* light rather than a tint. Continuous and cheap — must stay 60fps under drag.

### Energy (0 = empty → 1 = packed)
- A roster of ~16–24 **person cutouts** placed at fixed, depth-sorted slots (seated at terrace tables, standing, walking in foreground — foreground larger).
- `visibleCount = round(energy × roster.length)`; reveal in a pre-set spread order so the crowd fills in believably, not left-to-right.
- Fade each in over ~400ms with a tiny upward settle and scale so they don't pop.
- **Every person carries a soft contact shadow** sprite beneath them (this is what grounds them — do not skip).
- People receive the same global grade as everything else, and darken under night so they read as silhouettes with rim light at night.
- Vary the roster: poses, clothing color, scale, slight horizontal jitter. Repetition is the tell.

### Polish (0 = gritty → 1 = luxe)
Be clear-eyed: material/era change is **fundamentally a two-state crossfade, not a smooth gradient** — and that's correct, not a compromise. Drive it as a blended crossfade between a gritty state and a luxe state:
- Grit decals (§3.5) opacity = `1 - polish`; luxe is the clean base showing through.
- Gritty prop set opacity = `1 - polish`; luxe prop set opacity = `polish` (they crossfade as you slide).
- A secondary grade shift: gritty = slightly cooler, desaturated, higher local contrast; luxe = warmer, cleaner, gentle lift. Apply as a small additional color-matrix blended by polish.
- Optionally swap signage (neon "Bar" ↔ elegant script) as crossfaded sprites.
Smooth enough to feel continuous, honest about being a state transition underneath.

---

## 5. Realism craft checklist (the anti-"third-grader" pass)

Claude Code must implement all of these. This is where realism actually lives.

1. **One global grade per light state, applied to the whole stage.** Every layer must share it. This single thing fixes most "pasted" looks.
2. **Contact shadows** under every person and freestanding prop — soft, slightly offset toward the light direction, opacity tied to how strong the light is.
3. **Consistent light direction.** Pick a sun direction per light state; rim-light/shade people and props to match. Inconsistent shadow directions scream fake.
4. **Atmospheric perspective.** Distant layers: lower contrast, desaturated, slight blue/haze. Near layers: crisp, saturated.
5. **Parallax.** On subtle pointer/scroll/tilt, near layers shift a few px more than far layers. Tiny amounts — overdone parallax looks like a toy.
6. **Bloom, not discs, for all practical lights.** Soft additive falloff. At night, light should bleed slightly onto nearby surfaces.
7. **Wet-ground reflections at night** (especially nightlife world) — faint mirrored, blurred light sprites on the ground. Huge realism-per-effort.
8. **Film grain + very subtle chromatic aberration** at the frame edges, unifying overlay, low opacity. Ties disparate layers into one captured image.
9. **No pure flat fills and no pure black.** Real scenes have texture and lifted shadows. Even "empty" surfaces need subtle variation.
10. **Ease everything.** Slider→scene changes run through spring/ease, never linear snaps. The *fluidity* of response is half the perceived quality.
11. **Respect `prefers-reduced-motion`** (disable parallax/ambient drift; keep instant state changes) and keep the canvas crisp on retina (devicePixelRatio).

---

## 6. Asset pipeline & manifest

The engine needs assets. Two routes; the engine doesn't care which, but the **single-base rule (§0) applies to both**.

**Per world, produce:**
- `base.webp` — architecture + ground, neutral midday, **empty, no props**, the anchor plate. (Transparent or full-frame.)
- `sky_day.webp`, `sky_golden.webp`, `sky_night.webp` — sky only (or generate night stars as a sprite layer).
- `decals_grit.webp` — grime/graffiti/cracks/posters registered to the base (transparent PNG/WebP).
- `props_grit/` — individual cutout sprites (bins, crates, stools…), transparent, with their own baked soft shadow or a separate shadow sprite.
- `props_luxe/` — individual cutout sprites (parasols, planters, clean tables, brass…), same treatment.
- `people/` — ~16–24 transparent cutout people (mix of seated/standing/walking, varied), each ideally lit neutrally so the engine can grade them; separate soft contact-shadow sprite per person (or generate one procedurally in Pixi).
- `sun.webp`, `moon.webp`, `window_glow.webp`, `lamp_glow.webp` — soft additive sprites.

**Asset source options:**
- **Photoreal route:** stock cutouts (people, props) + a generated/photographed base plate. Highest realism ceiling. Cost: sourcing consistent cutouts and a clean base; the registration discipline of §0 is essential.
- **High-craft illustration route:** generate the base + cutouts as cohesive, art-directed illustration (one consistent style across all layers). Lower realism in the photographic sense, but "realistic" in craft, far easier to keep cohesive, and zero registration pain. **For a demo on a tight timeline, this is often the better choice** — a beautifully art-directed illustrated scene that morphs perfectly beats a photoreal one that ghosts and looks pasted.

Use a **build-time image model** to generate base plates, decals, and cutouts. Keep one consistent style/seed across a world's assets so they cohere. **Never** generate at runtime.

**Hard registration rule:** every variant layer (decals, props, people, skies) must be authored against the exact framing/perspective of `base.webp`. If a decal or prop is drawn for a different camera angle, it will float. Lock the camera/framing per world before generating anything.

---

## 7. Performance budget

- **Light and Energy must stay 60fps under continuous drag** — they're the primary play. Grading is a single color-matrix (cheap on GPU); people fades are sprite opacity (cheap). Pre-load all sprites; never load during interaction.
- **Polish** can afford slightly heavier work (decal/prop crossfades) since it's adjusted less continuously, but keep it smooth.
- Cap people roster so total sprites stay reasonable (~40 including shadows). Use a sprite sheet/atlas.
- Target devicePixelRatio-aware canvas, but cap at 2x to avoid melting low-end phones.

---

## 8. Recommended approach + decision

**Build the engine first and prove it with the illustration route, then upgrade assets toward photoreal if the timeline allows.** Reasoning: the engine + craft passes (§4, §5) are where the quality and the risk live, and they're asset-source-agnostic. Get a *cohesive, well-graded, properly-shadowed* scene working with consistent illustrated assets — that alone clears the "third-grader" bar by a mile because the craft, not the medium, was the problem. Swapping in photoreal cutouts later is a drop-in if the engine and registration discipline are right.

Lead with **one world** (recommend a coastal terrace or a city nightlife street — both show all three axes dramatically). Get it genuinely beautiful before adding the other worlds.

---

## 9. Build order

1. **Pixi scene scaffold** mounted in the Tuner React component; sliders → `renderScene(light, energy, polish)` wired; one flat placeholder layer responding to Light, at 60fps.
2. **Light axis, fully** — base plate + sky crossfade + global color-matrix + additive practical lights + sun/moon arc + bloom. Get day→golden→night looking *real* before anything else. This is the hardest realism win; do it first.
3. **Craft pass on Light** — §5 items 1, 4, 6, 8 (grade cohesion, atmospheric perspective, bloom, grain). Confirm it reads as a real photograph/render of one moment.
4. **Energy axis** — people roster, depth sorting, contact shadows, spread-order fade-in, night silhouetting.
5. **Polish axis** — grit decals + prop-set crossfade + secondary grade + signage swap.
6. **Full craft pass** — remaining §5 items (parallax, wet reflections, light-direction consistency, easing). Self-critique against §5 line by line.
7. **Second world**, reusing the engine; only assets change.
8. Wire the existing results-feed/booking flow to the "This is it" action (unchanged from the earlier handover).

After each milestone, screenshot and critique against §5 — realism is iterative; the first pass of any layer will look pasted until graded and shadowed.

---

## 10. Integration & the seam to real data

- The Tuner outputs the same vibe vector as before: `{ world, light, energy, polish }`. Nothing downstream changes — the results feed, swipe-to-book, and the `inventory.ts` seam to real Rewards360 inventory all stay exactly as specified in the earlier handover. This work is purely the front-end scene; it does not touch matching.
- Keep the scene component isolated (`<VibeScene />`) so it can be iterated on (or its assets swapped) without disturbing app logic.

---

## 11. The one thing to nail

The earlier build failed because it was a sketch. The risk now is the opposite: pouring effort into photoreal *assets* while skipping the *craft* (§5), and ending up with expensive layers that still look pasted. **Realism is grading, shadows, depth, and light — not resolution.** Tell Claude Code, in order of priority: get the engine morphing all three axes at 60fps, then spend the real effort on §5. A well-graded illustrated scene with proper contact shadows beats a photoreal collage every time. The medium is negotiable; the craft is not.
