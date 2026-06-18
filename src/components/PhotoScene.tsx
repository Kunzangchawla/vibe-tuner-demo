import { useEffect, useRef, useState } from 'react'
import type { MotionValue } from 'framer-motion'
import { PHOTO_BANK, nearestPhoto } from '../scene/photoBank'
import { clamp01, lerp } from '../lib/vibe'

// Real-photo scene: shows the nearest real photograph for the current vibe,
// crossfaded on change, with a subtle continuous grade for between-photo
// feedback. No idle animation — it only moves when you drag.

function gradeFor(light: number) {
  // tint colour: cool day → warm golden → deep indigo night
  let tint: string
  let tintA: number
  if (light < 0.6) {
    const t = light / 0.6
    tint = `rgba(${Math.round(lerp(150, 232, t))}, ${Math.round(lerp(178, 150, t))}, ${Math.round(
      lerp(205, 78, t),
    )}, 1)`
    tintA = lerp(0.05, 0.16, t)
  } else {
    const t = (light - 0.6) / 0.4
    tint = `rgba(${Math.round(lerp(232, 36, t))}, ${Math.round(lerp(150, 30, t))}, ${Math.round(
      lerp(78, 86, t),
    )}, 1)`
    tintA = lerp(0.16, 0.34, t)
  }
  const darken = clamp01((light - 0.55) / 0.45) * 0.34
  return { tint, tintA, darken }
}

export function PhotoScene({
  light,
  energy,
  polish,
  onReady,
}: {
  light: MotionValue<number>
  energy: MotionValue<number>
  polish: MotionValue<number>
  onReady?: () => void
}) {
  const [loaded, setLoaded] = useState(false)
  const [progress, setProgress] = useState(0)
  const [active, setActive] = useState(0)
  const tintRef = useRef<HTMLDivElement>(null)
  const darkRef = useRef<HTMLDivElement>(null)
  const activeRef = useRef(0)

  // preload the whole bank before revealing
  useEffect(() => {
    let cancelled = false
    let done = 0
    Promise.all(
      PHOTO_BANK.map(
        (p) =>
          new Promise<void>((res) => {
            const img = new Image()
            img.onload = img.onerror = () => {
              done++
              if (!cancelled) setProgress(done / PHOTO_BANK.length)
              res()
            }
            img.src = p.src
          }),
      ),
    ).then(() => {
      if (cancelled) return
      setActive(nearestPhoto(light.get(), energy.get(), polish.get()))
      setLoaded(true)
      onReady?.()
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // drive selection + continuous grade from the sliders
  useEffect(() => {
    let raf = 0
    const loop = () => {
      const l = light.get()
      const idx = nearestPhoto(l, energy.get(), polish.get())
      if (idx !== activeRef.current) {
        activeRef.current = idx
        setActive(idx)
      }
      const g = gradeFor(l)
      if (tintRef.current) {
        tintRef.current.style.backgroundColor = g.tint
        tintRef.current.style.opacity = String(g.tintA)
      }
      if (darkRef.current) darkRef.current.style.opacity = String(g.darken)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="absolute inset-0 overflow-hidden bg-ink">
      {PHOTO_BANK.map((p, i) => (
        <img
          key={p.src}
          src={p.src}
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
          style={{
            opacity: loaded && i === active ? 1 : 0,
            transition: 'opacity 320ms ease',
          }}
        />
      ))}

      {/* continuous grade for between-photo feedback (updated via refs) */}
      <div
        ref={tintRef}
        className="pointer-events-none absolute inset-0"
        style={{ mixBlendMode: 'soft-light', opacity: 0 }}
      />
      <div ref={darkRef} className="pointer-events-none absolute inset-0 bg-[#0a0a16]" style={{ opacity: 0 }} />

      {/* static cohesion: vignette (no animation) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 110% at 50% 42%, transparent 55%, rgba(8,6,14,0.5) 100%)',
        }}
      />

      {!loaded && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-ink">
          <p className="font-display text-xl text-mist/80">setting the scene…</p>
          <div className="h-[3px] w-40 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full transition-[width] duration-300"
              style={{ width: `${progress * 100}%`, backgroundColor: 'var(--accent)' }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
