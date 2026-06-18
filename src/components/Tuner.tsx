import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useSpring } from 'framer-motion'
import type { VibeVector, World } from '../lib/vibe'
import { accentForLight, caption, clamp01, WORLDS } from '../lib/vibe'
import { Scene } from './Scene'
import { PhotoScene } from './PhotoScene'

// The hero world is a real-photo scene (photoreal); others use the CSS scene.
const HERO_WORLD: World = 'city'

const SPRING = { stiffness: 260, damping: 32, mass: 0.6 }

export function Tuner({
  world,
  onDone,
  onBack,
  onExpress,
}: {
  world: World
  onDone: (v: VibeVector) => void
  onBack: () => void
  onExpress: () => void
}) {
  // Raw targets the finger sets; springs follow for the buttery feel.
  const light = useSpring(0.5, SPRING)
  const energy = useSpring(0.45, SPRING)
  const polish = useSpring(0.5, SPRING)

  const padRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [snap, setSnap] = useState({ light: 0.5, energy: 0.45, polish: 0.5 })
  const [settled, setSettled] = useState(false)

  // Keep the caption + the app-wide accent on the same clock as the scene.
  useMotionValueEvent(light, 'change', (v) => {
    setSnap((s) => ({ ...s, light: v }))
    document.documentElement.style.setProperty('--accent', accentForLight(v))
  })
  useMotionValueEvent(energy, 'change', (v) => setSnap((s) => ({ ...s, energy: v })))
  useMotionValueEvent(polish, 'change', (v) => setSnap((s) => ({ ...s, polish: v })))

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', accentForLight(0.5))
  }, [])

  const armIdle = () => {
    setSettled(false)
    if (idleTimer.current) clearTimeout(idleTimer.current)
    idleTimer.current = setTimeout(() => setSettled(true), 900)
  }

  const setFromPad = (clientX: number, clientY: number) => {
    const el = padRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = clamp01((clientX - r.left) / r.width)
    const y = clamp01((clientY - r.top) / r.height)
    energy.set(x) // left = calm, right = lively
    light.set(y) // up = day, down = night
  }

  const onPointerDown = (e: React.PointerEvent) => {
    dragging.current = true
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
    setFromPad(e.clientX, e.clientY)
    armIdle()
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current) return
    setFromPad(e.clientX, e.clientY)
    armIdle()
  }
  const onPointerUp = () => {
    dragging.current = false
    armIdle()
  }

  useEffect(
    () => () => {
      if (idleTimer.current) clearTimeout(idleTimer.current)
    },
    [],
  )

  const worldMeta = WORLDS.find((w) => w.id === world)!

  const handleDone = () =>
    onDone({
      world,
      light: light.get(),
      energy: energy.get(),
      polish: polish.get(),
    })

  return (
    <div className="relative h-full w-full select-none">
      {/* The scene IS the drag pad: one finger controls light + energy. */}
      <div
        ref={padRef}
        className="absolute inset-0 touch-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role="application"
        aria-label="Vibe tuner — drag to set the time of day and the energy of the scene"
      >
        {world === HERO_WORLD ? (
          <PhotoScene light={light} energy={energy} polish={polish} />
        ) : (
          <Scene world={world} light={light} energy={energy} polish={polish} />
        )}
      </div>

      {/* Top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-5">
        <button
          onClick={onBack}
          className="pointer-events-auto rounded-full bg-black/30 px-3 py-1.5 text-xs text-mist/80 backdrop-blur-sm"
        >
          ← start over
        </button>
        <span className="font-display text-sm text-mist/70">{worldMeta.label}</span>
        <button
          onClick={onExpress}
          className="pointer-events-auto rounded-full bg-black/30 px-3 py-1.5 text-xs text-mist/80 backdrop-blur-sm"
        >
          already know it?
        </button>
      </div>

      {/* Live caption */}
      <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 flex-col items-center px-6 text-center">
        <p className="font-display text-2xl leading-snug text-mist drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)]">
          {caption(snap)}
        </p>
        <p className="mt-2 text-xs text-mist/60">drag the scene · slide for polish</p>
      </div>

      {/* Bottom controls: polish slider + reveal of "this is it" */}
      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-6">
        <div className="rounded-2xl bg-black/30 p-4 backdrop-blur-md">
          <div className="mb-2 flex justify-between text-[11px] text-mist/60">
            <span>raw</span>
            <span>polish</span>
            <span>luxe</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.5}
            onChange={(e) => {
              polish.set(Number(e.target.value))
              armIdle()
            }}
            aria-label="Polish — from raw to luxe"
            className="vibe-range w-full"
          />
        </div>

        <AnimatePresence>
          {settled && (
            <motion.button
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 14 }}
              transition={{ type: 'spring', stiffness: 300, damping: 26 }}
              onClick={handleDone}
              className="w-full rounded-2xl py-4 text-center font-display text-lg text-ink"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              this is it
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
