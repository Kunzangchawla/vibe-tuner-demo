// The vibe-space shared by the tuner and the hotel dataset.

export type World = 'coastal' | 'city' | 'nature' | 'nightlife'

export interface Vibe {
  light: number // 0 = bright midday, 1 = deep night
  energy: number // 0 = serene/empty, 1 = buzzing/alive
  polish: number // 0 = raw/gritty, 1 = designed/luxe
}

export interface VibeVector extends Vibe {
  world: World
}

export const WORLDS: { id: World; label: string; line: string }[] = [
  { id: 'coastal', label: 'coastal', line: 'salt air, slow water' },
  { id: 'city', label: 'city', line: 'streets that hum' },
  { id: 'nature', label: 'nature', line: 'green, quiet, vast' },
  { id: 'nightlife', label: 'nightlife', line: 'the night is the point' },
]

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

// --- Live caption: name the feeling without judging it ----------------------

function lightWord(v: number): string {
  if (v < 0.2) return 'bright noon'
  if (v < 0.42) return 'open afternoon'
  if (v < 0.62) return 'golden hour'
  if (v < 0.82) return 'last light'
  return 'deep night'
}

function energyWord(v: number): string {
  if (v < 0.2) return 'hushed'
  if (v < 0.42) return 'easy'
  if (v < 0.62) return 'awake'
  if (v < 0.82) return 'lively'
  return 'electric'
}

function polishWord(v: number): string {
  if (v < 0.25) return 'raw'
  if (v < 0.5) return 'lived-in'
  if (v < 0.75) return 'a little polished'
  return 'luxe'
}

// e.g. "golden hour · easy · a little polished"
export function caption(v: Vibe): string {
  return `${lightWord(v.light)} · ${energyWord(v.energy)} · ${polishWord(v.polish)}`
}

// Short, human "why it matched" line for a result card.
export function whyMatched(v: Vibe): string {
  return `${lightWord(v.light)}, ${energyWord(v.energy)}, ${polishWord(v.polish)} — this is the one.`
}

// --- Light-reactive accent --------------------------------------------------
// Cool at midday → amber at golden hour → magenta-ish at night.
// The whole app shifts onto the same clock as the scene.

const NOON_RGB = [191, 216, 230] // --noon
const GOLD_RGB = [232, 162, 76] // --golden
const NIGHT_RGB = [182, 95, 209] // --night

function mix(a: number[], b: number[], t: number): number[] {
  return a.map((c, i) => Math.round(lerp(c, b[i], t)))
}

export function accentForLight(light: number): string {
  let rgb: number[]
  if (light < 0.6) {
    rgb = mix(NOON_RGB, GOLD_RGB, clamp01(light / 0.6))
  } else {
    rgb = mix(GOLD_RGB, NIGHT_RGB, clamp01((light - 0.6) / 0.4))
  }
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`
}
