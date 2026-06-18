import type { VibeVector, World } from './vibe'

// The express lane: one energy word + one texture word → a vibe vector.
// Energy word sets light + energy; texture word sets world + polish.

export const ENERGY_WORDS = ['sleepy', 'golden', 'electric', 'moody', 'wild'] as const
export const TEXTURE_WORDS = ['coastal', 'hidden', 'polished', 'ancient', 'neon'] as const

export type EnergyWord = (typeof ENERGY_WORDS)[number]
export type TextureWord = (typeof TEXTURE_WORDS)[number]

const ENERGY_MAP: Record<EnergyWord, { light: number; energy: number }> = {
  sleepy: { light: 0.32, energy: 0.12 },
  golden: { light: 0.65, energy: 0.4 },
  electric: { light: 0.92, energy: 0.95 },
  moody: { light: 0.8, energy: 0.45 },
  wild: { light: 0.55, energy: 0.88 },
}

const TEXTURE_MAP: Record<TextureWord, { world: World; polish: number }> = {
  coastal: { world: 'coastal', polish: 0.5 },
  hidden: { world: 'nature', polish: 0.35 },
  polished: { world: 'city', polish: 0.9 },
  ancient: { world: 'city', polish: 0.45 },
  neon: { world: 'nightlife', polish: 0.72 },
}

export function comboToVibe(energy: EnergyWord, texture: TextureWord): VibeVector {
  const e = ENERGY_MAP[energy]
  const t = TEXTURE_MAP[texture]
  return { world: t.world, light: e.light, energy: e.energy, polish: t.polish }
}
