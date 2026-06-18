import {
  Application,
  Assets,
  Container,
  Sprite,
  Texture,
  ColorMatrixFilter,
  Rectangle,
  TilingSprite,
} from 'pixi.js'
import type { Manifest, PersonSlot, PropSlot, LightSlot, DecalSlot } from './types'
import {
  contactShadow,
  decal,
  glow,
  grain,
  neonGlow,
  person,
  prop,
  stars,
  windowGlow,
  type PropKind,
} from './procedural'
import { darkness, gradeMatrix, lerp, smoothstep } from './grade'

interface PersonNode {
  root: Container
  shadow: Sprite
  slot: PersonSlot
  cur: number // current eased alpha
}
interface SlotNode<T> {
  sprite: Sprite
  shadow?: Sprite
  slot: T
}

const GRADED_BLEND = (s: Sprite, b: 'add' | 'multiply' | 'normal') => (s.blendMode = b)

export class VibeEngine {
  app: Application
  private manifest: Manifest
  private W = 1
  private H = 1
  private dpr: number

  private world = new Container() // everything that receives the global grade
  private root = new Container() // ungraded overlays (grain, vignette)
  private grade = new ColorMatrixFilter()

  private base!: Sprite
  private skyDay?: Sprite
  private skyGolden?: Sprite
  private skyNight?: Sprite
  private hasSky = false
  private nightWash!: Sprite
  private starSprite!: Sprite
  private luminary!: Sprite
  private moon!: Sprite
  private activity!: Sprite
  private grainSprite!: TilingSprite
  private vignette!: Sprite
  private wet: Sprite[] = []

  private decals: SlotNode<DecalSlot>[] = []
  private gritProps: SlotNode<PropSlot>[] = []
  private luxeProps: SlotNode<PropSlot>[] = []
  private lights: (SlotNode<LightSlot> & { glowSprite?: Sprite })[] = []
  private people: PersonNode[] = []

  private shadowTex!: Texture
  private reduceMotion = false
  private parallax = { x: 0, y: 0 }

  // live vibe + getters
  private get: () => { light: number; energy: number; polish: number }

  constructor(
    app: Application,
    manifest: Manifest,
    getter: () => { light: number; energy: number; polish: number },
    reduceMotion: boolean,
  ) {
    this.app = app
    this.manifest = manifest
    this.get = getter
    this.dpr = app.renderer.resolution
    this.reduceMotion = reduceMotion
  }

  static async create(
    canvas: HTMLCanvasElement,
    manifest: Manifest,
    getter: () => { light: number; energy: number; polish: number },
    reduceMotion: boolean,
  ): Promise<VibeEngine> {
    const app = new Application()
    await app.init({
      canvas,
      width: canvas.clientWidth || 390,
      height: canvas.clientHeight || 700,
      backgroundAlpha: 0,
      antialias: true,
      resolution: Math.min(2, window.devicePixelRatio || 1),
      autoDensity: true,
      powerPreference: 'high-performance',
    })
    const engine = new VibeEngine(app, manifest, getter, reduceMotion)
    await engine.build()
    return engine
  }

  private texFromCanvas(c: HTMLCanvasElement): Texture {
    return Texture.from(c)
  }

  // Resolve a slot's texture: load the real asset if `src` is given, else draw
  // the procedural fallback. This is the single seam that makes the engine
  // asset-source-agnostic (procedural demo today, photoreal cutouts tomorrow).
  private async tex(src: string | undefined, fallback: () => HTMLCanvasElement): Promise<Texture> {
    if (src) return (await Assets.load(`/worlds/${this.manifest.world}/${src}`)) as Texture
    return this.texFromCanvas(fallback())
  }

  private async build() {
    const m = this.manifest
    this.shadowTex = this.texFromCanvas(contactShadow())

    // sky plates (optional) — sit at the very back and crossfade with Light.
    // Only used when the manifest provides them AND the base plate has its sky
    // masked to transparent; otherwise the base photo's own sky is used.
    const sky = m.layers.sky
    if (sky.day || sky.golden || sky.night) {
      this.hasSky = true
      const mk = async (src?: string) => {
        if (!src) return undefined
        const s = new Sprite((await Assets.load(`/worlds/${m.world}/${src}`)) as Texture)
        s.anchor.set(0.5)
        this.world.addChild(s)
        return s
      }
      this.skyDay = await mk(sky.day)
      this.skyGolden = await mk(sky.golden)
      this.skyNight = await mk(sky.night)
    }

    // base photographic plate (the single anchor everything relights against)
    const baseTex = await Assets.load(`/worlds/${m.world}/${m.layers.base.src}`)
    this.base = new Sprite(baseTex)
    this.base.anchor.set(0.5)
    this.world.addChild(this.base)

    // night wash — deepens the scene and kills the photo's bright sky as night falls
    this.nightWash = new Sprite(this.texFromCanvas(this.makeNightWash()))
    this.nightWash.alpha = 0
    this.world.addChild(this.nightWash)

    // stars + luminary (additive, sit over the sky region)
    this.starSprite = new Sprite(this.texFromCanvas(stars(m.master.w, m.master.h)))
    this.starSprite.blendMode = 'add'
    this.starSprite.alpha = 0
    this.world.addChild(this.starSprite)

    this.luminary = new Sprite(await this.tex(m.luminary.sun, () => glow(640, 'hsl(38,90%,72%)')))
    this.luminary.anchor.set(0.5)
    this.luminary.blendMode = 'add'
    this.world.addChild(this.luminary)

    this.moon = new Sprite(await this.tex(m.luminary.moon, () => glow(360, 'hsl(214,60%,86%)')))
    this.moon.anchor.set(0.5)
    this.moon.blendMode = 'add'
    this.moon.alpha = 0
    this.world.addChild(this.moon)

    // grit decals
    for (const slot of m.grit.decals) {
      const s = new Sprite(await this.tex(slot.src, () => decal(slot.kind, slot.seed)))
      s.anchor.set(0.5)
      GRADED_BLEND(s, slot.blend === 'multiply' ? 'multiply' : 'normal')
      this.world.addChild(s)
      this.decals.push({ sprite: s, slot })
    }

    // practical lights (additive bloom, ramp in with darkness)
    for (const slot of m.lights) {
      const tex = await this.tex(slot.src, () => {
        if (slot.kind === 'window') return windowGlow(slot.seed)
        if (slot.kind === 'neon') return neonGlow(slot.hue ?? 320)
        return glow(320, 'hsl(42,90%,70%)')
      })
      const s = new Sprite(tex)
      s.anchor.set(0.5)
      s.blendMode = 'add'
      s.alpha = 0
      this.world.addChild(s)
      this.lights.push({ sprite: s, slot })
    }

    // wet-ground reflections (night) — stretched neon glows on the road
    for (const slot of m.lights.filter((l) => l.kind === 'neon')) {
      const s = new Sprite(await this.tex(slot.glow, () => neonGlow(slot.hue ?? 320)))
      s.anchor.set(0.5, 0)
      s.blendMode = 'add'
      s.alpha = 0
      this.world.addChild(s)
      this.wet.push(s)
    }

    // gritty prop set
    for (const slot of m.props_grit) this.gritProps.push(await this.addProp(slot))
    // luxe prop set
    for (const slot of m.props_luxe) this.luxeProps.push(await this.addProp(slot))

    // people (each with its own contact shadow), depth-sorted by ground y
    const ppl = [...m.people].sort((a, b) => a.y - b.y)
    for (const slot of ppl) {
      const shadow = new Sprite(this.shadowTex)
      shadow.anchor.set(0.5, 0.5)
      this.world.addChild(shadow)
      const node = new Container()
      const fig = new Sprite(await this.tex(slot.src, () => person(slot.type, slot.seed)))
      fig.anchor.set(0.5, 1)
      node.addChild(fig)
      node.alpha = 0
      this.world.addChild(node)
      this.people.push({ root: node, shadow, slot, cur: 0 })
    }

    // activity glow — warm pool when busy + dark
    this.activity = new Sprite(this.texFromCanvas(glow(900, 'hsl(34,80%,62%)')))
    this.activity.anchor.set(0.5)
    this.activity.blendMode = 'add'
    this.activity.alpha = 0
    this.world.addChild(this.activity)

    // grade applies to the whole world container
    this.world.filters = [this.grade]
    this.root.addChild(this.world)

    // atmosphere + grain (ungraded, ties the frame together)
    this.vignette = new Sprite(this.texFromCanvas(this.makeVignette()))
    this.root.addChild(this.vignette)

    this.grainSprite = new TilingSprite({
      texture: this.texFromCanvas(grain()),
      width: 10,
      height: 10,
    })
    this.grainSprite.alpha = 0.05
    this.grainSprite.blendMode = 'overlay'
    this.root.addChild(this.grainSprite)

    this.app.stage.addChild(this.root)

    this.resize(this.app.renderer.width / this.dpr, this.app.renderer.height / this.dpr)

    // render loop
    this.app.ticker.add((t) => this.tick(t.deltaTime))
  }

  private async addProp(slot: PropSlot): Promise<SlotNode<PropSlot>> {
    const shadow = new Sprite(this.shadowTex)
    shadow.anchor.set(0.5, 0.5)
    this.world.addChild(shadow)
    const s = new Sprite(await this.tex(slot.src, () => prop(slot.kind as PropKind, slot.seed)))
    s.anchor.set(0.5, 1)
    this.world.addChild(s)
    return { sprite: s, shadow, slot }
  }

  private makeNightWash(): HTMLCanvasElement {
    const c = document.createElement('canvas')
    c.width = 64
    c.height = 640
    const x = c.getContext('2d')!
    const g = x.createLinearGradient(0, 0, 0, 640)
    g.addColorStop(0, 'rgba(9,11,26,1)')
    g.addColorStop(0.42, 'rgba(11,13,30,0.78)')
    g.addColorStop(0.72, 'rgba(12,12,26,0.42)')
    g.addColorStop(1, 'rgba(14,12,24,0.2)')
    x.fillStyle = g
    x.fillRect(0, 0, 64, 640)
    return c
  }

  private makeVignette(): HTMLCanvasElement {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 640
    const x = c.getContext('2d')!
    const g = x.createRadialGradient(256, 300, 120, 256, 320, 520)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(0.7, 'rgba(0,0,0,0.06)')
    g.addColorStop(1, 'rgba(8,6,14,0.42)')
    x.fillStyle = g
    x.fillRect(0, 0, 512, 640)
    return c
  }

  // ---- layout ------------------------------------------------------------
  resize(w: number, h: number) {
    this.W = w
    this.H = h
    this.app.renderer.resize(w, h)
    this.world.filterArea = new Rectangle(-40, -40, w + 80, h + 80)

    // cover-fit sky plates (sit behind the base)
    for (const s of [this.skyDay, this.skyGolden, this.skyNight]) {
      if (!s) continue
      const t = s.texture
      const sc = Math.max(w / t.width, h / t.height)
      s.scale.set(sc)
      s.position.set(w / 2, h / 2)
    }

    // cover-fit base
    const tx = this.base.texture
    const scale = Math.max(w / tx.width, h / tx.height)
    this.base.scale.set(scale)
    this.base.position.set(w / 2, h / 2)

    this.nightWash.width = w
    this.nightWash.height = h
    this.nightWash.position.set(0, 0)

    this.starSprite.width = w
    this.starSprite.height = h
    this.starSprite.position.set(0, 0)

    this.luminary.width = this.luminary.height = w * 1.0
    this.moon.width = this.moon.height = w * 0.55

    for (const d of this.decals) this.placeCentered(d.sprite, d.slot.x, d.slot.y, d.slot.scale * w * 0.5)
    for (const l of this.lights) this.placeLight(l.sprite, l.slot)
    for (const p of this.gritProps) this.placeGround(p, h * 0.16)
    for (const p of this.luxeProps) this.placeGround(p, h * 0.18)
    for (const p of this.people) this.placePerson(p)

    this.activity.width = this.activity.height = w * 1.3
    this.activity.position.set(w * 0.5, h * 0.86)

    for (let i = 0; i < this.wet.length; i++) {
      const s = this.wet[i]
      const src = this.manifest.lights.filter((l) => l.kind === 'neon')[i]
      s.width = w * 0.18 * src.scale
      s.height = h * 0.28
      s.position.set(src.x * w, src.y * h + h * 0.12)
    }

    this.vignette.width = w
    this.vignette.height = h
    this.grainSprite.width = w
    this.grainSprite.height = h
  }

  private placeCentered(s: Sprite, x: number, y: number, sizePx: number) {
    const k = sizePx / s.texture.width
    s.scale.set(k)
    s.position.set(x * this.W, y * this.H)
  }

  private placeLight(s: Sprite, slot: LightSlot) {
    const size =
      (slot.kind === 'window' ? 0.26 : slot.kind === 'neon' ? 0.34 : 0.22) * this.W * slot.scale
    const k = size / s.texture.width
    s.scale.set(k)
    s.position.set(slot.x * this.W, slot.y * this.H)
  }

  private placeGround(node: SlotNode<PropSlot>, baseHpx: number) {
    const { sprite, shadow, slot } = node
    const targetH = baseHpx * slot.scale
    const k = targetH / sprite.texture.height
    sprite.scale.set(k)
    sprite.position.set(slot.x * this.W, slot.y * this.H)
    if (shadow) {
      shadow.width = sprite.width * 1.2
      shadow.height = sprite.width * 0.34
      shadow.position.set(slot.x * this.W, slot.y * this.H)
    }
  }

  private placePerson(p: PersonNode) {
    const fig = p.root.children[0] as Sprite
    const targetH = this.H * 0.34 * p.slot.scale
    const k = targetH / fig.texture.height
    fig.scale.set(k)
    p.root.position.set(p.slot.x * this.W, p.slot.y * this.H)
    p.shadow.width = fig.width * 0.9
    p.shadow.height = fig.width * 0.28
    p.shadow.position.set(p.slot.x * this.W, p.slot.y * this.H)
  }

  // ---- per-frame relighting ---------------------------------------------
  private tick(dt: number) {
    const { light, energy, polish } = this.get()
    const dark = darkness(light)

    // global grade
    this.grade.matrix = gradeMatrix(light, polish) as unknown as ColorMatrixFilter['matrix']

    // real sky plates crossfade by Light (day → golden → night), when provided
    if (this.hasSky) {
      const dayA = Math.max(0, 1 - light / 0.55)
      const nightA = Math.max(0, (light - 0.55) / 0.45)
      const goldenA = Math.max(0, 1 - Math.max(dayA, nightA))
      if (this.skyDay) this.skyDay.alpha = dayA
      if (this.skyGolden) this.skyGolden.alpha = goldenA
      if (this.skyNight) this.skyNight.alpha = nightA
    }

    // night wash deepens the frame and suppresses the photo's bright sky.
    // Lighter when real night-sky plates already carry the darkness.
    this.nightWash.alpha = dark * (this.hasSky ? 0.35 : 0.9)

    // luminary arc + colour
    const arc = this.manifest.luminary.arc
    let lx: number, ly: number, lum: number
    if (light < 0.55) {
      const t = light / 0.55
      lx = lerp(arc.dayX, arc.goldenX, t)
      ly = lerp(arc.dayY, arc.goldenY, t)
      lum = lerp(0.35, 0.9, t) // bloom intensifies toward golden hour
    } else {
      const t = (light - 0.55) / 0.45
      lx = lerp(arc.goldenX, arc.nightX, t)
      ly = lerp(arc.goldenY, arc.nightY, t)
      lum = lerp(0.9, 0.0, t)
    }
    this.luminary.position.set(lx * this.W, ly * this.H)
    this.luminary.alpha = lum

    // moon + stars at night
    this.moon.position.set(arc.nightX * this.W, arc.nightY * this.H)
    this.moon.alpha = smoothstep(0.7, 1.0, light) * 0.8
    this.starSprite.alpha = smoothstep(0.62, 1.0, light) * 0.7

    // practical lights ramp in with darkness
    for (const l of this.lights) {
      const intensity = l.slot.kind === 'neon' ? 0.95 : l.slot.kind === 'window' ? 0.8 : 0.7
      let a = dark * intensity
      // subtle neon shimmer (skipped under reduced motion)
      if (l.slot.kind === 'neon' && !this.reduceMotion) {
        a *= 0.9 + 0.1 * Math.sin((this.app.ticker.lastTime + l.slot.seed * 800) * 0.004)
      }
      l.sprite.alpha = a
    }
    for (const s of this.wet) s.alpha = dark * 0.4

    // polish crossfade: grit out, luxe in
    const grit = 1 - polish
    for (const d of this.decals) d.sprite.alpha = grit * (d.slot.kind === 'grime' ? 0.85 : 0.95)
    for (const p of this.gritProps) {
      p.sprite.alpha = grit * 0.9
      if (p.shadow) p.shadow.alpha = grit * lerp(0.45, 0.14, dark)
    }
    for (const p of this.luxeProps) {
      p.sprite.alpha = polish * 0.9
      if (p.shadow) p.shadow.alpha = polish * lerp(0.45, 0.14, dark)
    }

    // energy: reveal people in spread order with eased fade + settle
    const total = this.people.length
    const visible = Math.round(energy * total)
    const k = this.reduceMotion ? 1 : 1 - Math.exp(-dt * 0.18)
    for (const p of this.people) {
      const target = p.slot.order < visible ? 1 : 0
      p.cur += (target - p.cur) * k
      const a = p.cur
      p.root.alpha = a
      // settle upward as they appear
      const fig = p.root.children[0] as Sprite
      fig.y = (1 - a) * this.H * 0.02
      p.shadow.alpha = a * lerp(0.5, 0.18, dark)
    }

    // activity glow — buzzing terrace at night
    this.activity.alpha = energy * dark * 0.55

    // grain drift + parallax (motion, gated by reduced-motion)
    if (!this.reduceMotion) {
      this.grainSprite.tilePosition.x = (this.app.ticker.lastTime * 0.02) % 160
      this.grainSprite.tilePosition.y = (this.app.ticker.lastTime * 0.013) % 160
    }
  }

  setParallax(nx: number, ny: number) {
    if (this.reduceMotion) return
    this.parallax.x = nx
    this.parallax.y = ny
    // near layers (people/props) move more than the base; sky least.
    const px = nx * 14
    const py = ny * 8
    // sky drifts least (furthest), base a little, people most (set below)
    for (const s of [this.skyDay, this.skyGolden, this.skyNight]) {
      if (s) s.position.set(this.W / 2 - px * 0.1, this.H / 2 - py * 0.1)
    }
    this.base.position.set(this.W / 2 - px * 0.3, this.H / 2 - py * 0.3)
    for (const p of this.people) {
      const depth = 0.6 + p.slot.y // foreground moves more
      p.root.x = p.slot.x * this.W - px * depth
      p.shadow.x = p.slot.x * this.W - px * depth
    }
  }

  setReduceMotion(v: boolean) {
    this.reduceMotion = v
  }

  destroy() {
    this.app.destroy(true, { children: true, texture: false })
  }
}
