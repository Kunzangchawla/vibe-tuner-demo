# Build handover — the Vibe Tuner demo

*A spec for Claude Code to build a working, runnable demo of one mechanic: letting a traveler describe the vibe they want **without typing it**, then returning a short, curated, bookable shortlist of hotels. This is a front-end demo with mock data. It is not the full product — it exists to prove one thing feels magical.*

---

## 0. The one thing this demo must nail

A user opens the app, picks a city, and instead of filling out a search form, they **reshape a living scene with their hands until it feels like the trip in their head** — dragging the light from noon to neon, the energy from empty to buzzing, the texture from raw to luxe. When it *feels right*, they stop. The app reads that final state and hands them a short, scrollable set of hotels that match. They flick through, and book the one they want in essentially one tap.

The wow is the **input**: you sculpt a feeling, you never describe it in words, and the world responds live under your finger. If a viewer of the demo says *"wait, do that again"* while dragging the scene, the demo succeeded. Everything else is supporting cast.

**Do not over-build the rest.** The match and the booking can be faked with mock data. The tuner must feel real.

---

## 1. Scope — what's in, what's faked, what's out

**In (build these for real):**
- The **Vibe Tuner**: a full-screen scene that morphs continuously as you drag it. This is the centerpiece — spend your effort here.
- A city + dates entry step (minimal).
- A **finite, vertical, full-screen scrollable results feed** of matched hotels (NOT an infinite feed — see §6).
- A **swipe-left-to-open-booking** gesture on a result, leading to a simple booking page with a one-tap "Book" (mock).
- An express "I already know the vibe" path (the two-word combo, §4.4).

**Faked (stub with mock data, clearly marked):**
- The hotel inventory → a local JSON file of ~25–40 mock hotels, each tagged with the same vibe dimensions the tuner outputs (§7).
- The match → simple nearest-neighbour distance in vibe-space (§5). No ML.
- The booking → a confirmation screen. No payment, no real reservation.
- The "scene morphing" → **simulated with CSS filters + overlays, not generative AI** (§8). This is important; read §8 before building the tuner.

**Out (do not build):**
- Real Rewards360 API integration (note where it slots in, §9, but don't wire it).
- Accounts / login / referral gating / the social "nights" layer / group planning.
- Flights. Restaurants. Real payments. A backend of any kind.

Keep it a single-page client-side app. No server.

---

## 2. Screen flow

```
[1] Landing / City + Dates
        |
        v
[2] Pick a base "world"  (Coastal / City / Nature / Nightlife)
        |
        v
[3] THE VIBE TUNER  <-- the hero. drag to reshape the scene.
        |            (or: "I already know it" -> two-word combo -> skip to 4)
        v
[4] Results feed  (5-8 hotels, finite, full-screen vertical scroll)
        |            swipe left on one ->
        v
[5] Booking page  (one hotel, details, "Book" button)
        |
        v
[6] Confirmation  ("You're booked. You just show up.")
```

Keep navigation dead simple. The whole flow should be completable in under 90 seconds.

---

## 3. The Vibe Tuner — full mechanic spec

This is the part to get exactly right.

### 3.1 The idea

The user is shown **one full-screen scene** representing their chosen world (e.g. a coastal scene). The scene is **not a static photo** — it responds continuously to drag gestures across three dimensions. The user moves things around until the atmosphere matches what's in their head, then taps **"This is it."**

The emotional point: the user feels **authorship** ("*I* tuned this exact feeling"), not selection ("I picked one of your four photos"). That's why this beats image-grids — it's continuous and the user steers it.

### 3.2 The three dimensions and their gestures

Three dimensions is the ceiling — more becomes fiddly. Map them to gestures that are physically intuitive (the gesture should feel like the thing it changes):

| Dimension | Gesture | Low end (0.0) | High end (1.0) | What changes visually |
|---|---|---|---|---|
| **Light / Time** | Vertical drag on scene (up = day, down = night) | Bright midday | Deep night / neon | Scene brightness, warmth, sky gradient overlay, a sun/moon element that moves with the drag |
| **Energy** | Horizontal drag on scene (left = calm, right = lively) | Serene, empty, quiet | Buzzing, crowded, alive | Opacity/intensity of a "crowd + lights" overlay layer; subtle ambient motion |
| **Polish** | A slider at the bottom (or pinch) | Raw, gritty, authentic | Designed, luxe, refined | Contrast/saturation grade + crossfade strength toward a polished treatment |

**Recommended interaction model:** the **scene itself is a 2D drag pad** — a single drag controls Light (y-axis) and Energy (x-axis) *simultaneously*, which feels great. **Polish** is a separate thin slider along the bottom. So: drag the scene around with one finger (two dimensions at once), nudge the polish slider. Two controls, three dimensions, nothing fiddly.

Each dimension outputs a float **0.0–1.0**. The tuner's result is a vector:
```
{ world: "coastal", light: 0.78, energy: 0.34, polish: 0.55 }
```

### 3.3 Live feedback (this is what sells it)

As the user drags, in real time:
- A small, lowercase, **non-judgmental caption** updates to name the current feeling — e.g. `golden hour · easy · a little polished`. This does double duty: it reassures the user the app understands them, and it teaches them what they're tuning. Keep it lowercase, plain, friendly — never a hard label.
- A sun/moon dot tracks the Light value (visually anchors the vertical drag).
- The scene visibly transforms (see §8 for how).

When the user lands somewhere and pauses for ~1s, gently surface the **"This is it"** button (don't show it competing for attention while they're playing).

### 3.4 Don't make it a quiz

The failure mode is this feeling like a BuzzFeed personality quiz. Avoid by: no multiple-choice screens, no "question 2 of 5," no scoring language. It's one continuous play surface. The user is *playing with a world*, not answering questions.

---

## 4. The screens in detail

### 4.1 Landing — city + dates
- One input: "Where to?" (city, free text — for the demo, accept anything; the city only flavors copy and the mock results' location labels).
- Dates (simple date range picker; not functionally used in matching for the demo, but present so it feels real).
- One primary action: "Start" / "Find the vibe."
- Keep this screen quiet and fast. It is not the hero. One sentence of copy max.

### 4.2 Pick a world
- 4 large tappable tiles: **Coastal**, **City**, **Nature**, **Nightlife**. (These set the base scene + bias the results.)
- Each tile is a still preview of that world at a neutral setting.
- This step keeps the asset count manageable and gives the tuner a meaningful starting point.

### 4.3 The Tuner
- As specified in §3. Full screen. The chosen world's scene fills the viewport.
- Persistent: the live caption, the polish slider, the sun/moon indicator.
- Exit action: "This is it" → goes to results.
- Secondary, low-key: a small "start over" to re-pick world.

### 4.4 Express lane — "I already know it"
- A small link on the world-pick or tuner screen: **"Already know the vibe?"**
- Opens a tiny two-column word picker: pick **one energy word** + **one texture word**.
  - Energy words: `sleepy · golden · electric · moody · wild`
  - Texture words: `coastal · hidden · polished · ancient · neon`
- The combo maps directly to a vibe vector (hardcode a small lookup table, e.g. `golden + coastal` → `{world:"coastal", light:0.8, energy:0.35, polish:0.5}`) and skips straight to results.
- This is the fast path for decisive users; the tuner is the default for everyone else.

### 4.5 Results feed
- See §6. Finite, full-screen, vertical scroll of 5–8 matched hotels.

### 4.6 Booking + confirmation
- Booking page: one hotel, big imagery, key facts (name, area, price/night, why-it-matched line), a single **"Book"** button.
- The "why it matched" line is important for trust — e.g. *"golden, easy, a little polished — this is the one."* Show the receipts.
- Confirmation: simple, warm. Tagline moment: **"You're booked. You just show up."**

---

## 5. The match logic (mock, simple, honest)

1. Each mock hotel in the dataset is tagged with `{ world, light, energy, polish }` (same space as the tuner output) plus metadata.
2. On "This is it," compute distance between the user's vector and every hotel's vector. World should be a strong weight (same-world hotels strongly preferred); light/energy/polish are euclidean distance.
3. Sort ascending by distance. Take the top 5–8. That's the feed.
4. For each result, generate the "why it matched" line from the closest dimensions.

That's all. No learning, no persistence, no cleverness. The point of the demo is the *input feeling* and the *finite curated output*, not a real recommender. **Do not build an algorithm more complex than nearest-neighbour** — it's wasted effort for a demo and the mock tags make any sophistication meaningless.

---

## 6. The results feed — finite, not infinite

Critical design constraint, because it's the difference between this product and "TikTok for hotels" (which we explicitly rejected):

- The feed contains **only the matched shortlist (5–8 hotels).** It **ends.** When the user reaches the bottom, show a clear, friendly end state — e.g. *"That's your shortlist. Re-tune for a different feeling?"* with a button back to the tuner. **Never** pad it with random extra hotels to keep it scrolling.
- Each hotel is a **full-screen, immersive card** (image-forward, the TikTok *feel* — one place per screen, vertical scroll between them). This is the right format: immersive, native to how Gen Z consumes.
- Scroll = navigation between the curated few. Scroll ≠ infinite discovery.
- **Swipe left on a card → opens that hotel's booking page.** Make the gesture deliberate enough not to fire by accident, but light. It opens the booking page; it does **not** complete a purchase (confirmation happens on the booking page with the explicit Book button). Provide a visible tappable affordance too (a "Book" / "→" control) so it works on desktop without the swipe.

---

## 7. Mock data model

Create `src/data/hotels.json` with ~25–40 entries spread across the four worlds and across the vibe space (make sure there are hotels in the corners — very calm/very lively, very raw/very luxe — so different tunings return visibly different results). Schema:

```json
{
  "id": "h_001",
  "name": "Casa Lumar",
  "city": "Lisbon",
  "area": "Alfama",
  "world": "coastal",
  "vibe": { "light": 0.8, "energy": 0.35, "polish": 0.5 },
  "pricePerNight": 140,
  "currency": "EUR",
  "image": "https://images.unsplash.com/photo-...",
  "blurb": "Tiled terrace, slow mornings, the sea two streets down.",
  "tags": ["walkable", "terrace", "quiet street", "great light"]
}
```

For images, use stable Unsplash photo URLs (travel/hotel/atmosphere shots). Pick real photo IDs rather than the random-redirect endpoint so they don't change on reload. Aim for images that actually read as the tagged vibe (a luxe-night hotel should look luxe and dark).

---

## 8. How to fake the "morphing scene" — read this before building the tuner

**Do NOT attempt real-time generative image morphing.** It's slow, expensive, and unnecessary. Simulate the morph procedurally with CSS over a base image per world. This actually looks great and runs at 60fps.

For each world, use **one well-chosen base scene image**, then drive the three dimensions with CSS:

- **Light (0=day, 1=night):**
  - `filter: brightness()` ramps down as night approaches.
  - A full-bleed **gradient overlay** whose color interpolates: pale blue/white (midday) → warm amber/pink (golden hour, ~0.7) → deep indigo/violet with a hint of neon magenta (night, ~1.0). Drive its color and opacity off the light value.
  - A small radial "sun/moon" element positioned by the light value (high & white when day, low & warm at golden hour, a cool moon glow at night).
- **Energy (0=calm, 1=lively):**
  - An overlay layer of **warm point-lights / bokeh / faint crowd silhouettes** whose **opacity and count scale with energy.** Empty street at 0, glowing busy scene at 1.
  - Optional: very subtle ambient drift animation that intensifies with energy. Keep it tasteful — respect `prefers-reduced-motion`.
- **Polish (0=raw, 1=luxe):**
  - A grade: low polish = slightly higher contrast, a touch desaturated, grainier (a faint noise overlay); high polish = cleaner, richer saturation, soft vignette, smoother. Interpolate `contrast()`/`saturate()` and the noise-overlay opacity.

Use spring-eased transitions (Framer Motion) so changes feel **fluid and physical**, never steppy. The feeling of the world *responding smoothly* to the finger is the entire magic — prioritize smoothness over realism.

If you want to go further (stretch only): pre-render 2–3 variant images per world and crossfade between them as a base layer under the CSS effects. Not required for the wow.

---

## 9. Where the real Rewards360 API plugs in later (do not build now)

Leave a clear seam so the team can see the path to production. Add a single module `src/services/inventory.ts` with a function like `getMatches(vibeVector, city, dates)` that currently reads `hotels.json` and does the §5 distance match. In production this function is replaced by a call to the Rewards360 inventory API: the vibe vector becomes query parameters / filters, real availability for the dates is checked, and `Book` triggers a real reservation + loyalty-points event. **Comment this clearly** so it's obvious where the mock ends and the real integration would begin. Everything else (the tuner, the feed UI, the booking UI) stays the same.

---

## 10. Tech stack & setup

- **Vite + React + TypeScript.**
- **Tailwind CSS** for styling.
- **Framer Motion** for drag gestures, springs, and the smooth scene transitions. (The drag pad and the swipe-to-book both use Framer Motion's drag handling.)
- No backend, no router library needed (a simple `useState` step machine for the ~6 screens is fine).
- Mobile-first viewport — this is a phone app; design for ~390px width and make sure the tuner drag works with touch. Keep it usable on desktop (mouse drag + click affordances) for demoing on a laptop.
- Quality floor: visible keyboard focus, `prefers-reduced-motion` respected (disable ambient drift, keep instant state changes), responsive.

Deliver it runnable: `npm install && npm run dev` should boot the demo. Include a short README with that command and a one-paragraph description of the flow.

---

## 11. Design direction

Don't ship a generic template look. The subject *is* light and time-of-day and atmosphere — so let the **interface itself live in that world.** The signature element is the tuner; everything around it stays quiet so the tuner is the one thing people remember.

**Concept:** the UI chrome is near-neutral and dark-leaning so the **scene's light is the brightest, most colorful thing on screen** — the product literally revolves around the light you're tuning. The accent color is not fixed; where it makes sense, let a subtle accent **shift with the current Light value** (cool at midday, amber at golden hour, magenta-ish at night), so the whole app feels like it's living on the same clock as the scene. Spend the boldness there; keep buttons, type, and layout disciplined.

**Palette (starting point — adjust deliberately, don't just accept):**
- `--ink: #14141A` (near-black base chrome)
- `--mist: #EDE9E3` (warm off-white text)
- `--noon: #BFD8E6` (cool daylight accent)
- `--golden: #E8A24C` (golden-hour accent)
- `--night: #B65FD1` (deep-night/neon accent)
- `--muted: #6B6B78` (captions, secondary)

Avoid the three AI-default looks (cream + high-contrast serif + terracotta; black + acid-green; broadsheet hairline-rules). This direction is deliberately none of them — it's a dark, light-reactive atmosphere app.

**Type:** pick a characterful but legible display face for the few big moments (the captions, the "This is it," the confirmation line) and a clean modern sans for everything functional. Avoid the default high-contrast-serif cliché; lean toward something with a little warmth/personality that suits a travel/lifestyle Gen Z audience. Use the display face with restraint — most of the UI is small, quiet, functional sans.

**Motion:** the one orchestrated moment is the scene responding to drag — make that buttery. Elsewhere, keep motion minimal; over-animating the chrome will make it feel AI-generated. The scene moves; the furniture stays still.

**Copy:** lowercase, plain, friendly, never salesy. The captions name feelings, not specs. The booking confirmation is the one line allowed to be a little emotional: *"You're booked. You just show up."* No filler, sentence case, active verbs ("Book," not "Submit").

---

## 12. Build order (suggested milestones for Claude Code)

1. **Scaffold** Vite + React + TS + Tailwind + Framer Motion; the 6-screen state machine with placeholder screens; README with run command.
2. **Mock data** — write `hotels.json` (~30 entries, spread across worlds and vibe-corners) and the §5 match function in `inventory.ts`.
3. **The Tuner** (the hard part, do it carefully) — one world first, full §8 CSS morph driven by a 2D drag pad + polish slider, live caption, sun/moon indicator, "This is it." Get this *smooth and delightful* before moving on.
4. Extend the tuner to all four worlds + the world-pick screen.
5. **Results feed** — finite full-screen vertical cards, swipe-left-to-book + visible affordance, end state.
6. **Booking + confirmation** screens, with the "why it matched" line.
7. **Express lane** (two-word combo) + landing (city/dates).
8. **Polish pass** — design direction §11, reduced-motion, focus states, mobile + desktop check. Then a self-critique pass: is the tuner the most memorable thing on screen? If not, quiet everything else further.

---

## 13. The single most important note

The whole demo rests on the tuner *feeling alive*. A clunky, steppy, or ugly tuner kills it no matter how good the rest is — and conversely, if the tuner feels magical, a viewer will forgive rough edges everywhere else. **Spend disproportionate effort on §3 + §8.** Everything else is scaffolding to get the user to that moment and to catch them afterward with a booking.
