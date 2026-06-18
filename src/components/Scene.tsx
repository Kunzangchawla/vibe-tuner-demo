import { useMemo } from 'react'
import {
  motion,
  useMotionTemplate,
  useTransform,
  type MotionValue,
} from 'framer-motion'
import type { World } from '../lib/vibe'

// One well-chosen base scene per world. CSS does all the morphing on top.
const WORLD_BASE: Record<World, string> = {
  coastal:
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
  city: 'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=1200&q=80',
  nature:
    'https://images.unsplash.com/photo-1426604966848-d7adac402bff?auto=format&fit=crop&w=1200&q=80',
  nightlife:
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80',
}

interface SceneProps {
  world: World
  light: MotionValue<number>
  energy: MotionValue<number>
  polish: MotionValue<number>
}

// A single bokeh point-light. Its own hook keeps the loop in Scene clean.
function Bokeh({
  energy,
  x,
  y,
  size,
  threshold,
  max,
  drift,
}: {
  energy: MotionValue<number>
  x: number
  y: number
  size: number
  threshold: number
  max: number
  drift: number
}) {
  // Lights switch on progressively as energy climbs past each threshold.
  const opacity = useTransform(energy, [threshold, threshold + 0.25, 1], [0, max, max])
  const scale = useTransform(energy, [threshold, 1], [0.6, 1])
  return (
    <motion.span
      aria-hidden
      style={{
        position: 'absolute',
        left: `${x}%`,
        top: `${y}%`,
        width: size,
        height: size,
        borderRadius: '50%',
        opacity,
        scale,
        background:
          'radial-gradient(circle, rgba(255,224,170,0.95) 0%, rgba(255,180,120,0.35) 40%, transparent 70%)',
        filter: 'blur(1px)',
        ['--drift' as string]: `${drift}s`,
        animation: 'bokeh-drift var(--drift) ease-in-out infinite alternate',
      }}
    />
  )
}

export function Scene({ world, light, energy, polish }: SceneProps) {
  // Base image grade — darker & cooler toward night; richer & cleaner toward luxe.
  const brightness = useTransform(light, [0, 0.6, 1], [1.18, 0.78, 0.42])
  const saturate = useTransform(polish, [0, 1], [0.82, 1.25])
  const contrast = useTransform(polish, [0, 1], [1.14, 0.98])
  const baseFilter = useMotionTemplate`brightness(${brightness}) saturate(${saturate}) contrast(${contrast})`

  // Sky wash — pale daylight → golden hour → deep indigo/violet night.
  const skyColor = useTransform(
    light,
    [0, 0.45, 0.7, 1],
    ['#aecbe0', '#d7d3c6', '#e8a24c', '#241a3c'],
  )
  const skyOpacity = useTransform(light, [0, 0.5, 1], [0.22, 0.34, 0.66])

  // A neon magenta breath that only shows up at night.
  const neonOpacity = useTransform(light, [0.72, 1], [0, 0.4])

  // Sun by day, moon by night — tracks the vertical drag.
  const orbTop = useTransform(light, [0, 1], ['14%', '72%'])
  const orbColor = useTransform(
    light,
    [0, 0.6, 1],
    ['#fff7e6', '#ffd49a', '#cdd6ff'],
  )
  const orbGlow = useTransform(light, [0, 0.6, 1], [34, 26, 20])
  const orbShadow = useMotionTemplate`0 0 ${orbGlow}px 8px currentColor`

  // Polish grade overlays.
  const grainOpacity = useTransform(polish, [0, 1], [0.2, 0.03])
  const vignetteOpacity = useTransform(polish, [0, 1], [0.12, 0.5])

  const energyOpacity = useTransform(energy, [0, 1], [0, 0.95])

  // Deterministic bokeh field (no Math.random — stable across renders).
  const dots = useMemo(() => {
    const seeds = [
      [12, 78], [22, 64], [31, 82], [41, 70], [52, 86], [62, 68],
      [70, 80], [78, 66], [86, 84], [18, 88], [48, 60], [58, 90],
      [35, 58], [74, 92],
    ]
    return seeds.map(([x, y], i) => ({
      x,
      y,
      size: 8 + ((i * 7) % 18),
      threshold: (i % 5) * 0.14,
      max: 0.55 + ((i * 13) % 40) / 100,
      drift: 3 + (i % 4),
    }))
  }, [])

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Base scene image */}
      <motion.div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url(${WORLD_BASE[world]})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: baseFilter,
          willChange: 'filter',
        }}
      />

      {/* Sky wash */}
      <motion.div
        aria-hidden
        style={{ position: 'absolute', inset: 0, backgroundColor: skyColor, opacity: skyOpacity, mixBlendMode: 'soft-light' }}
      />
      <motion.div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          opacity: skyOpacity,
          background:
            'linear-gradient(to bottom, rgba(0,0,0,0) 30%, rgba(10,8,20,0.55) 100%)',
        }}
      />

      {/* Sun / moon */}
      <motion.div
        aria-hidden
        style={{
          position: 'absolute',
          right: '18%',
          top: orbTop,
          width: 64,
          height: 64,
          borderRadius: '50%',
          backgroundColor: orbColor,
          color: orbColor,
          boxShadow: orbShadow,
          willChange: 'top',
        }}
      />

      {/* Energy: crowd of warm point-lights */}
      <motion.div aria-hidden style={{ position: 'absolute', inset: 0, opacity: energyOpacity }}>
        {dots.map((d, i) => (
          <Bokeh key={i} energy={energy} {...d} />
        ))}
      </motion.div>

      {/* Neon night breath */}
      <motion.div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          opacity: neonOpacity,
          mixBlendMode: 'screen',
          background:
            'radial-gradient(120% 80% at 80% 100%, rgba(182,95,209,0.55), transparent 60%)',
        }}
      />

      {/* Polish: vignette + grain */}
      <motion.div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          opacity: vignetteOpacity,
          background: 'radial-gradient(120% 120% at 50% 45%, transparent 55%, rgba(0,0,0,0.85) 100%)',
        }}
      />
      <motion.div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          opacity: grainOpacity,
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          mixBlendMode: 'overlay',
        }}
      />
    </div>
  )
}
