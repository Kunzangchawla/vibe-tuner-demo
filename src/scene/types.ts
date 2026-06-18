// The asset↔engine contract. Positions are normalized 0–1 (x from left,
// y = the ground-contact point of the element, so perspective scaling keys
// off the eye-line / horizon).

// Any slot may carry an optional `src` (a file under public/worlds/<world>/).
// When present the engine loads that real cutout/photo; when absent it falls
// back to the procedural `kind`/`seed` generator. This is the seam that turns
// the demo photoreal — drop neutral-lit assets in, point `src` at them, done.

export interface Manifest {
  world: string
  master: { w: number; h: number; horizon: number }
  layers: {
    base: { src: string; parallax: number }
    // Optional real sky plates, crossfaded by Light. Omit for the base photo's
    // own sky + procedural night wash (the current default).
    sky: { parallax: number; day?: string; golden?: string; night?: string }
  }
  grit: { decals: DecalSlot[] }
  props_grit: PropSlot[]
  props_luxe: PropSlot[]
  lights: LightSlot[]
  luminary: {
    // Optional real sun/moon sprites; fall back to procedural soft glows.
    sun?: string
    moon?: string
    arc: {
      dayX: number; dayY: number
      goldenX: number; goldenY: number
      nightX: number; nightY: number
    }
  }
  people: PersonSlot[]
}

export interface DecalSlot {
  kind: 'grime' | 'graffiti' | 'poster'
  x: number; y: number; scale: number
  blend: 'multiply' | 'normal' | 'overlay'
  seed: number
  src?: string
}

export interface PropSlot {
  kind: 'bin' | 'crate' | 'stool' | 'planter' | 'parasol' | 'table' | 'heatlamp'
  x: number; y: number; scale: number
  seed: number
  src?: string
}

export interface LightSlot {
  kind: 'window' | 'neon' | 'lamp'
  x: number; y: number; scale: number
  seed: number
  hue?: number
  src?: string
  glow?: string // optional separate additive bloom sprite (e.g. neon glow)
}

export interface PersonSlot {
  x: number; y: number; scale: number
  type: 'seated' | 'stand' | 'walk'
  order: number
  seed: number
  src?: string
}
