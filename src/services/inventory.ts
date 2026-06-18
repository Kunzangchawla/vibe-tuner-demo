import hotelsData from '../data/hotels.json'
import type { VibeVector, World, Vibe } from '../lib/vibe'
import { whyMatched } from '../lib/vibe'

export interface Hotel {
  id: string
  name: string
  city: string
  area: string
  world: World
  vibe: Vibe
  pricePerNight: number
  currency: string
  image: string
  blurb: string
  tags: string[]
}

export interface Match extends Hotel {
  distance: number
  why: string
}

const HOTELS = hotelsData as Hotel[]

// How strongly a different "world" is penalised. Same-world hotels win heavily,
// but a great cross-world match can still sneak in if the feeling is right.
const WORLD_PENALTY = 0.9

function vibeDistance(a: Vibe, b: Vibe): number {
  const dl = a.light - b.light
  const de = a.energy - b.energy
  const dp = a.polish - b.polish
  return Math.sqrt(dl * dl + de * de + dp * dp)
}

/**
 * Return the curated shortlist for a vibe vector.
 *
 * ── PRODUCTION SEAM ───────────────────────────────────────────────────────
 * Everything below is MOCK. In production this function is replaced by a call
 * to the Rewards360 inventory API:
 *   - `vibe` (world/light/energy/polish) becomes query parameters / filters
 *   - `city` + `dates` check REAL availability for those nights
 *   - the response is real bookable inventory, not hotels.json
 *   - the `Book` action later fires a real reservation + loyalty-points event
 * The tuner, the feed UI, and the booking UI all stay exactly the same — only
 * this module changes. Keep the `Match[]` shape stable across the swap.
 * ──────────────────────────────────────────────────────────────────────────
 */
export function getMatches(
  vibe: VibeVector,
  _city: string,
  _dates?: { start: string; end: string },
  limit = 6,
): Match[] {
  const scored = HOTELS.map((h) => {
    const worldCost = h.world === vibe.world ? 0 : WORLD_PENALTY
    const distance = vibeDistance(h.vibe, vibe) + worldCost
    return { ...h, distance, why: whyMatched(h.vibe) }
  })

  scored.sort((a, b) => a.distance - b.distance)
  return scored.slice(0, limit)
}
