// Real-photo scene bank for the hero world. Each entry is an actual photograph
// tagged with its vibe vector. As the sliders move, the scene shows the nearest
// real photo (crossfaded), with a light, continuous grade on top for smoothness.
// Every frame the user sees is a real photograph — no illustrated compositing.

export interface ScenePhoto {
  src: string
  label: string
  light: number // 0 bright midday → 1 deep night
  energy: number // 0 empty → 1 packed
  polish: number // 0 gritty → 1 luxe
}

const DIR = '/worlds/city-terrace/photos'

export const PHOTO_BANK: ScenePhoto[] = [
  { src: `${DIR}/day_calm.webp`, label: 'quiet daylight', light: 0.16, energy: 0.12, polish: 0.5 },
  { src: `${DIR}/day_busy.webp`, label: 'midday rush', light: 0.26, energy: 0.68, polish: 0.5 },
  { src: `${DIR}/luxe_day.webp`, label: 'café terrace', light: 0.34, energy: 0.4, polish: 0.9 },
  { src: `${DIR}/golden_busy.webp`, label: 'golden crowd', light: 0.6, energy: 0.92, polish: 0.5 },
  { src: `${DIR}/neon_lively.webp`, label: 'electric', light: 0.66, energy: 0.95, polish: 0.55 },
  { src: `${DIR}/grit_day.webp`, label: 'backstreet', light: 0.3, energy: 0.25, polish: 0.08 },
  { src: `${DIR}/grit_night.webp`, label: 'after dark, raw', light: 0.78, energy: 0.2, polish: 0.06 },
  { src: `${DIR}/night_calm.webp`, label: 'neon, hushed', light: 0.96, energy: 0.2, polish: 0.5 },
  { src: `${DIR}/night_busy.webp`, label: 'neon, alive', light: 0.92, energy: 0.85, polish: 0.55 },
  { src: `${DIR}/luxe_night.webp`, label: 'rooftop, late', light: 0.9, energy: 0.45, polish: 0.9 },
]

// Light is the most salient axis, so weight it a little heavier.
const W_LIGHT = 1.3
const W_ENERGY = 1.0
const W_POLISH = 1.1

export function nearestPhoto(light: number, energy: number, polish: number): number {
  let best = 0
  let bestD = Infinity
  for (let i = 0; i < PHOTO_BANK.length; i++) {
    const p = PHOTO_BANK[i]
    const dl = (p.light - light) * W_LIGHT
    const de = (p.energy - energy) * W_ENERGY
    const dp = (p.polish - polish) * W_POLISH
    const d = dl * dl + de * de + dp * dp
    if (d < bestD) {
      bestD = d
      best = i
    }
  }
  return best
}
