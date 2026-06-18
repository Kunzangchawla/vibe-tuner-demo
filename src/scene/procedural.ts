// Procedural, deterministic asset textures drawn to <canvas>. The engine turns
// these into Pixi textures. Everything is authored under FLAT NEUTRAL light so
// the global grade can relight it to any time of day (per the asset brief §1).
// Photoreal cutouts can be dropped into public/worlds/city-terrace/ later and
// referenced from the manifest without touching the engine.

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function cv(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  const ctx = c.getContext('2d')!
  return [c, ctx]
}

// ---- People ---------------------------------------------------------------
// Soft-edged pedestrian SILHOUETTES. In a backlit street the eye reads people
// as dark shapes against the bright background — so a clean silhouette with a
// faint top rim composites into the photo far more convincingly than a detailed
// cartoon figure. The global grade then tints them to the time of day.
// (Photoreal cutout PNGs can replace these via the manifest with no code change.)
export function person(type: 'seated' | 'stand' | 'walk', seed: number): HTMLCanvasElement {
  const r = rng(seed * 97 + 13)
  const W = 240
  const H = 520
  const sil = document.createElement('canvas')
  sil.width = W
  sil.height = H
  const x = sil.getContext('2d')!
  const cx = W / 2
  const build = 0.86 + r() * 0.36
  const feetY = H - 10
  // most figures dark; a few in lighter coats for tonal variety in a crowd
  const tone = r() < 0.22 ? 70 + Math.floor(r() * 26) : 22 + Math.floor(r() * 20)
  const body = `rgb(${tone},${tone + 2},${tone + 6})`

  x.lineJoin = 'round'
  x.lineCap = 'round'
  x.fillStyle = body
  x.strokeStyle = body

  const headR = 26 * build
  let hipY: number
  let legSpread = 0
  if (type === 'seated') hipY = feetY - 160
  else {
    hipY = feetY - 236
    legSpread = type === 'walk' ? 30 : 12
  }
  const shoulderY = hipY - 156 * build
  const headCy = shoulderY - headR - 10

  // legs
  x.lineWidth = 32 * build
  if (type === 'seated') {
    x.beginPath()
    x.moveTo(cx - 15, hipY); x.lineTo(cx - 17, hipY + 74); x.lineTo(cx - 19, feetY)
    x.moveTo(cx + 15, hipY); x.lineTo(cx + 17, hipY + 74); x.lineTo(cx + 21, feetY)
    x.stroke()
  } else {
    x.beginPath()
    x.moveTo(cx - 7, hipY); x.lineTo(cx - 7 - legSpread, feetY)
    x.moveTo(cx + 7, hipY); x.lineTo(cx + 7 + legSpread * 0.5, feetY)
    x.stroke()
  }
  // feet
  const foot = (fx: number) => x.fillRect(fx - 12, feetY - 7, 26, 11)
  if (type === 'seated') { foot(cx - 22); foot(cx + 22) }
  else { foot(cx - 7 - legSpread); foot(cx + 7 + legSpread * 0.5) }

  // torso
  const sw = 62 * build
  x.beginPath()
  x.moveTo(cx - sw / 2, shoulderY)
  x.quadraticCurveTo(cx, shoulderY - 8, cx + sw / 2, shoulderY)
  x.lineTo(cx + sw / 2 - 8, hipY)
  x.lineTo(cx - sw / 2 + 8, hipY)
  x.closePath()
  x.fill()

  // arms
  x.lineWidth = 21 * build
  if (type === 'walk') {
    x.beginPath()
    x.moveTo(cx - sw / 2 + 6, shoulderY + 8); x.lineTo(cx - sw / 2 - 16, shoulderY + 92)
    x.moveTo(cx + sw / 2 - 6, shoulderY + 8); x.lineTo(cx + sw / 2 + 20, shoulderY + 72)
    x.stroke()
  } else {
    x.beginPath()
    x.moveTo(cx - sw / 2 + 6, shoulderY + 8); x.lineTo(cx - sw / 2 - 4, hipY - 6)
    x.moveTo(cx + sw / 2 - 6, shoulderY + 8); x.lineTo(cx + sw / 2 + 4, hipY - 6)
    x.stroke()
  }

  // neck + head + hair (all one silhouette tone)
  x.fillRect(cx - 7, headCy + headR - 6, 14, 20)
  x.beginPath(); x.ellipse(cx, headCy, headR * 0.8, headR, 0, 0, 7); x.fill()
  if (r() > 0.5) { x.beginPath(); x.ellipse(cx, headCy - headR * 0.2, headR * 0.92, headR * 0.7, 0, Math.PI, 0); x.fill() }

  // faint top rim so they don't read as pure cutouts
  x.globalCompositeOperation = 'source-atop'
  const rim = x.createLinearGradient(0, headCy - headR, 0, shoulderY + 40)
  rim.addColorStop(0, 'rgba(255,245,230,0.16)')
  rim.addColorStop(1, 'rgba(255,245,230,0)')
  x.fillStyle = rim
  x.fillRect(0, 0, W, H)
  x.globalCompositeOperation = 'source-over'

  // soften edges so they sit IN the frame, not pasted on top
  const [out, ox] = cv(W, H)
  ox.filter = 'blur(0.8px)'
  ox.drawImage(sil, 0, 0)
  return out
}

function shadeMix(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16)
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt))
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt))
  const b = Math.max(0, Math.min(255, (n & 255) + amt))
  return `rgb(${r},${g},${b})`
}

// ---- Props ----------------------------------------------------------------
export function prop(kind: PropKind, seed: number): HTMLCanvasElement {
  const r = rng(seed * 41 + 7)
  switch (kind) {
    case 'bin': {
      const [c, x] = cv(120, 170)
      x.fillStyle = '#3a3d42'
      x.beginPath(); x.ellipse(60, 150, 42, 14, 0, 0, 7); x.fill()
      const g = x.createLinearGradient(18, 0, 102, 0)
      g.addColorStop(0, '#2c2f34'); g.addColorStop(0.5, '#4a4e54'); g.addColorStop(1, '#2c2f34')
      x.fillStyle = g
      x.fillRect(18, 36, 84, 116)
      x.fillStyle = '#52565c'; x.beginPath(); x.ellipse(60, 36, 44, 14, 0, 0, 7); x.fill()
      x.fillStyle = '#23262b'; x.fillRect(14, 28, 92, 12)
      return c
    }
    case 'crate': {
      const [c, x] = cv(150, 120)
      const wood = `hsl(${28 + r() * 12}, 38%, ${42 + r() * 8}%)`
      x.fillStyle = wood; x.fillRect(14, 18, 122, 96)
      x.strokeStyle = shadeMix('#6b4f30', -24); x.lineWidth = 4
      for (let i = 0; i < 4; i++) { const yy = 24 + i * 26; x.beginPath(); x.moveTo(16, yy); x.lineTo(134, yy); x.stroke() }
      x.strokeRect(14, 18, 122, 96)
      return c
    }
    case 'stool': {
      const [c, x] = cv(120, 160)
      x.strokeStyle = '#5a4634'; x.lineWidth = 8
      x.beginPath(); x.moveTo(30, 70); x.lineTo(20, 150); x.moveTo(90, 70); x.lineTo(100, 150); x.moveTo(60, 72); x.lineTo(60, 150); x.stroke()
      x.fillStyle = '#6b5238'; x.beginPath(); x.ellipse(60, 64, 44, 16, 0, 0, 7); x.fill()
      return c
    }
    case 'planter': {
      const [c, x] = cv(160, 230)
      // stone/terracotta pot
      const pot = x.createLinearGradient(0, 150, 0, 222)
      pot.addColorStop(0, '#9c958c'); pot.addColorStop(1, '#6f6760')
      x.fillStyle = pot
      x.beginPath(); x.moveTo(46, 150); x.lineTo(114, 150); x.lineTo(106, 222); x.lineTo(54, 222); x.closePath(); x.fill()
      x.fillStyle = '#aaa39a'; x.fillRect(42, 144, 76, 12)
      // muted, layered foliage (darker, less cartoonish)
      for (let i = 0; i < 30; i++) {
        const px = 56 + r() * 48, py = 60 + r() * 92
        const dark = 16 + r() * 18
        x.fillStyle = `hsl(${88 + r() * 30}, ${22 + r() * 18}%, ${dark}%)`
        x.beginPath(); x.ellipse(px, py, 9 + r() * 11, 8 + r() * 10, r() * 3, 0, 7); x.fill()
      }
      // a few lighter leaf highlights
      for (let i = 0; i < 8; i++) {
        x.fillStyle = `hsla(${95 + r() * 25}, 35%, ${42 + r() * 12}%, 0.7)`
        x.beginPath(); x.ellipse(58 + r() * 44, 64 + r() * 70, 5 + r() * 6, 4 + r() * 5, 0, 0, 7); x.fill()
      }
      return c
    }
    case 'parasol': {
      const [c, x] = cv(360, 380)
      x.strokeStyle = '#6b5f50'; x.lineWidth = 6; x.beginPath(); x.moveTo(180, 120); x.lineTo(180, 370); x.stroke()
      // canopy with soft shading so it reads as fabric, not a flat wedge
      const cg = x.createLinearGradient(28, 40, 332, 130)
      const base = 74 + r() * 5
      cg.addColorStop(0, `hsl(38, 26%, ${base + 6}%)`)
      cg.addColorStop(0.5, `hsl(38, 24%, ${base}%)`)
      cg.addColorStop(1, `hsl(34, 22%, ${base - 12}%)`)
      x.fillStyle = cg
      x.beginPath(); x.moveTo(34, 124); x.quadraticCurveTo(180, 24, 326, 124); x.quadraticCurveTo(180, 96, 34, 124); x.closePath(); x.fill()
      // rib lines
      x.strokeStyle = 'rgba(80,68,52,0.35)'; x.lineWidth = 2
      for (let i = 0; i < 5; i++) { const sx = 60 + i * 60; x.beginPath(); x.moveTo(180, 56); x.lineTo(sx, 120); x.stroke() }
      // scalloped hem
      x.fillStyle = `hsl(36, 22%, ${base - 8}%)`
      for (let i = 0; i < 6; i++) { const sx = 50 + i * 52; x.beginPath(); x.ellipse(sx, 122, 24, 10, 0, 0, Math.PI); x.fill() }
      return c
    }
    case 'table': {
      const [c, x] = cv(180, 150)
      x.strokeStyle = '#4a4540'; x.lineWidth = 8; x.beginPath(); x.moveTo(90, 60); x.lineTo(90, 140); x.stroke()
      x.fillStyle = '#3e3a36'; x.beginPath(); x.ellipse(90, 138, 40, 12, 0, 0, 7); x.fill()
      const g = x.createLinearGradient(20, 0, 160, 0)
      g.addColorStop(0, '#6b6560'); g.addColorStop(0.5, '#857f78'); g.addColorStop(1, '#6b6560')
      x.fillStyle = g; x.beginPath(); x.ellipse(90, 56, 70, 20, 0, 0, 7); x.fill()
      return c
    }
    case 'heatlamp': {
      const [c, x] = cv(160, 380)
      x.strokeStyle = '#8a7a52'; x.lineWidth = 9; x.beginPath(); x.moveTo(80, 110); x.lineTo(80, 370); x.stroke()
      x.fillStyle = '#b9a25f'; x.beginPath(); x.moveTo(30, 110); x.quadraticCurveTo(80, 60, 130, 110); x.closePath(); x.fill()
      x.fillStyle = '#9c8748'; x.fillRect(64, 104, 32, 18)
      return c
    }
  }
}

export type PropKind =
  | 'bin' | 'crate' | 'stool' | 'planter' | 'parasol' | 'table' | 'heatlamp'

// ---- Light sprites (soft, additive) ---------------------------------------
export function glow(size: number, color: string, falloff = 0.0): HTMLCanvasElement {
  const [c, x] = cv(size, size)
  const g = x.createRadialGradient(size / 2, size / 2, size * falloff, size / 2, size / 2, size / 2)
  g.addColorStop(0, color)
  g.addColorStop(0.35, hexA(color, 0.55))
  g.addColorStop(1, hexA(color, 0))
  x.fillStyle = g
  x.fillRect(0, 0, size, size)
  return c
}

export function windowGlow(seed: number): HTMLCanvasElement {
  const r = rng(seed * 17 + 3)
  const w = 180, h = 220
  const [c, x] = cv(w, h)
  // a soft warm rounded rectangle bloom (a lit window), not a hard disc
  const cols = 2, rows = 3
  for (let i = 0; i < cols * rows; i++) {
    if (r() < 0.25) continue
    const cw = w / cols, ch = h / rows
    const px = (i % cols) * cw + cw / 2
    const py = Math.floor(i / cols) * ch + ch / 2
    const g = x.createRadialGradient(px, py, 4, px, py, cw * 0.7)
    const warm = `hsl(${38 + r() * 10}, 85%, 72%)`
    g.addColorStop(0, hexA(warm, 0.95))
    g.addColorStop(0.5, hexA(warm, 0.4))
    g.addColorStop(1, hexA(warm, 0))
    x.fillStyle = g
    x.fillRect(px - cw, py - ch, cw * 2, ch * 2)
  }
  return c
}

export function neonGlow(hue: number): HTMLCanvasElement {
  const w = 260, h = 140
  const [c, x] = cv(w, h)
  const col = `hsl(${hue}, 95%, 62%)`
  // core bar
  const g = x.createLinearGradient(0, h / 2 - 6, 0, h / 2 + 6)
  g.addColorStop(0, hexA(col, 0)); g.addColorStop(0.5, col); g.addColorStop(1, hexA(col, 0))
  // bloom
  const bg = x.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2)
  bg.addColorStop(0, hexA(col, 0.85)); bg.addColorStop(0.4, hexA(col, 0.3)); bg.addColorStop(1, hexA(col, 0))
  x.fillStyle = bg; x.fillRect(0, 0, w, h)
  x.fillStyle = col
  x.fillRect(w * 0.2, h / 2 - 5, w * 0.6, 10)
  void g
  return c
}

// ---- Decals ---------------------------------------------------------------
export function decal(kind: 'grime' | 'graffiti' | 'poster', seed: number): HTMLCanvasElement {
  const r = rng(seed * 53 + 19)
  if (kind === 'grime') {
    const w = 420, h = 520
    const [c, x] = cv(w, h)
    // vertical water streaks + blotches, dark, for multiply
    for (let i = 0; i < 60; i++) {
      const px = r() * w
      const grad = x.createLinearGradient(px, 0, px, h)
      grad.addColorStop(0, 'rgba(20,16,12,0)')
      grad.addColorStop(0.5, `rgba(28,22,16,${0.05 + r() * 0.12})`)
      grad.addColorStop(1, 'rgba(20,16,12,0)')
      x.fillStyle = grad
      x.fillRect(px, r() * h * 0.4, 2 + r() * 8, h * (0.4 + r() * 0.5))
    }
    for (let i = 0; i < 40; i++) {
      x.fillStyle = `rgba(30,24,18,${0.04 + r() * 0.1})`
      x.beginPath(); x.ellipse(r() * w, r() * h, 10 + r() * 50, 8 + r() * 30, r() * 3, 0, 7); x.fill()
    }
    return c
  }
  if (kind === 'graffiti') {
    const w = 320, h = 200
    const [c, x] = cv(w, h)
    x.lineWidth = 10 + r() * 8
    x.lineCap = 'round'
    x.globalAlpha = 0.7
    for (let s = 0; s < 3; s++) {
      x.strokeStyle = `hsl(${r() * 360}, ${40 + r() * 20}%, ${36 + r() * 10}%)`
      x.beginPath()
      let px = 30 + r() * 60, py = 60 + r() * 80
      x.moveTo(px, py)
      for (let i = 0; i < 5; i++) {
        px += 30 + r() * 50; py += (r() - 0.5) * 90
        x.lineTo(px, py)
      }
      x.stroke()
    }
    return c
  }
  // poster
  const w = 220, h = 300
  const [c, x] = cv(w, h)
  x.fillStyle = `hsl(${r() * 360}, 45%, ${40 + r() * 20}%)`
  x.fillRect(10, 10, w - 20, h - 20)
  for (let i = 0; i < 6; i++) {
    x.fillStyle = `hsla(${r() * 360}, 55%, 60%, ${0.4 + r() * 0.4})`
    x.fillRect(20, 30 + i * 42, (w - 40) * (0.4 + r() * 0.6), 22)
  }
  // torn edge
  x.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 40; i++) { x.fillStyle = '#000'; x.beginPath(); x.arc(r() * w, r() < 0.5 ? r() * 18 : h - r() * 18, 6 + r() * 12, 0, 7); x.fill() }
  return c
}

// ---- Contact shadow, grain, stars, wet streak -----------------------------
export function contactShadow(): HTMLCanvasElement {
  const w = 256, h = 96
  const [c, x] = cv(w, h)
  const g = x.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2)
  g.addColorStop(0, 'rgba(0,0,0,0.55)')
  g.addColorStop(0.5, 'rgba(0,0,0,0.25)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  x.save(); x.translate(w / 2, h / 2); x.scale(1, h / w); x.translate(-w / 2, -h / 2)
  x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore()
  return c
}

export function grain(): HTMLCanvasElement {
  const s = 160
  const [c, x] = cv(s, s)
  const img = x.createImageData(s, s)
  const r = rng(98765)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 110 + Math.floor(r() * 90)
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v
    img.data[i + 3] = 255
  }
  x.putImageData(img, 0, 0)
  return c
}

export function stars(w: number, h: number): HTMLCanvasElement {
  const [c, x] = cv(w, h)
  const r = rng(424242)
  for (let i = 0; i < 130; i++) {
    const a = 0.3 + r() * 0.7
    x.fillStyle = `rgba(255,255,255,${a})`
    x.beginPath(); x.arc(r() * w, r() * h * 0.62, r() * 1.4 + 0.3, 0, 7); x.fill()
  }
  return c
}

function hexA(hsl: string, a: number): string {
  // accept hsl(...) or #hex, return rgba/hsla with alpha
  if (hsl.startsWith('hsl')) return hsl.replace('hsl(', 'hsla(').replace(')', `, ${a})`)
  const n = parseInt(hsl.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}
