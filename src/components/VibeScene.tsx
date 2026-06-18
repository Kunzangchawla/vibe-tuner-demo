import { useEffect, useRef, useState } from 'react'
import type { MotionValue } from 'framer-motion'
import { VibeEngine } from '../scene/VibeEngine'
import type { Manifest } from '../scene/types'

export function VibeScene({
  world,
  light,
  energy,
  polish,
  onReady,
}: {
  world: string
  light: MotionValue<number>
  energy: MotionValue<number>
  polish: MotionValue<number>
  onReady?: () => void
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<VibeEngine | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    let cancelled = false
    let engine: VibeEngine | null = null
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const getter = () => ({ light: light.get(), energy: energy.get(), polish: polish.get() })

    ;(async () => {
      setProgress(0.15)
      const manifest: Manifest = await fetch(`/worlds/${world}/manifest.json`).then((r) => r.json())
      if (cancelled || !canvasRef.current) return
      setProgress(0.4)

      engine = await VibeEngine.create(canvasRef.current, manifest, getter, reduce)
      if (cancelled) {
        engine.destroy()
        return
      }
      engineRef.current = engine
      // size to wrapper
      const el = wrapRef.current!
      engine.resize(el.clientWidth, el.clientHeight)
      setProgress(1)
      // brief beat so the first graded frame is composited before reveal
      requestAnimationFrame(() => {
        if (cancelled) return
        setLoaded(true)
        onReady?.()
      })
    })()

    return () => {
      cancelled = true
      engineRef.current?.destroy()
      engineRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world])

  // resize
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      if (el.clientWidth && el.clientHeight) engineRef.current?.resize(el.clientWidth, el.clientHeight)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // parallax from pointer
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1
      const ny = ((e.clientY - r.top) / r.height) * 2 - 1
      engineRef.current?.setParallax(nx, ny)
    }
    el.addEventListener('pointermove', onMove)
    return () => el.removeEventListener('pointermove', onMove)
  }, [])

  return (
    <div ref={wrapRef} className="absolute inset-0 overflow-hidden bg-ink">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" style={{ touchAction: 'none' }} />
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
