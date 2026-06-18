// The global color grade — one cohesive look per light state, applied to the
// whole stage so every layer sits in the same world. This single thing fixes
// most "pasted composite" looks (realism handover §5.1).
//
// Pixi ColorMatrixFilter expects a row-major 4×5 matrix (4 output channels,
// each = a·R + b·G + c·B + d·A + e). Offsets (e) are normalized 0–1.

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

type M = number[] // length 20

const DAY: M = [
  1.05, 0, 0, 0, 0.0,
  0, 1.04, 0, 0, 0.0,
  0, 0, 1.12, 0, 0.01,
  0, 0, 0, 1, 0,
]
const GOLDEN: M = [
  1.18, 0.05, 0.02, 0, 0.035,
  0.02, 1.0, 0.0, 0, 0.0,
  0.0, 0.0, 0.72, 0, -0.01,
  0, 0, 0, 1, 0,
]
const NIGHT: M = [
  0.26, 0.02, 0.06, 0, -0.02,
  0.02, 0.3, 0.09, 0, -0.02,
  0.04, 0.07, 0.54, 0, 0.0,
  0, 0, 0, 1, 0,
]

function lerpM(a: M, b: M, t: number): M {
  return a.map((v, i) => lerp(v, b[i], t))
}

// Compose two color matrices: result(v) = a(b(v)).
function compose(a: M, b: M): M {
  const r: number[] = new Array(20).fill(0)
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 5; j++) {
      let sum = 0
      for (let k = 0; k < 4; k++) sum += a[i * 5 + k] * b[k * 5 + j]
      if (j === 4) sum += a[i * 5 + 4]
      r[i * 5 + j] = sum
    }
  }
  return r
}

function saturation(sat: number): M {
  const lr = 0.2126, lg = 0.7152, lb = 0.0722
  return [
    lr * (1 - sat) + sat, lg * (1 - sat), lb * (1 - sat), 0, 0,
    lr * (1 - sat), lg * (1 - sat) + sat, lb * (1 - sat), 0, 0,
    lr * (1 - sat), lg * (1 - sat), lb * (1 - sat) + sat, 0, 0,
    0, 0, 0, 1, 0,
  ]
}

/** Darkness 0→1 as the scene moves into night; gates practical lights. */
export function darkness(light: number): number {
  return smoothstep(0.45, 1.0, light)
}

/** The full grade matrix for the current light + polish state. */
export function gradeMatrix(light: number, polish: number): M {
  // light: day → golden (~0.55) → night
  let base: M
  if (light < 0.55) base = lerpM(DAY, GOLDEN, light / 0.55)
  else base = lerpM(GOLDEN, NIGHT, (light - 0.55) / 0.45)

  // polish secondary grade: gritty = cooler + desaturated; luxe = warmer + cleaner
  const warm = (polish - 0.5) * 0.05
  const polished = base.slice()
  polished[4] += warm // R offset warmer with polish
  polished[14] -= warm * 0.8 // B offset cooler with grit

  const sat = lerp(0.9, 1.08, polish) * lerp(1.0, 0.88, darkness(light))
  return compose(polished, saturation(sat))
}
