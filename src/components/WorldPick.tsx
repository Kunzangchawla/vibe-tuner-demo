import { motion } from 'framer-motion'
import type { World } from '../lib/vibe'
import { WORLDS } from '../lib/vibe'
import { vibeGradient } from './HotelImage'

// Neutral preview vibe per world so each tile reads distinctly.
const PREVIEW: Record<World, { light: number; energy: number; polish: number }> = {
  coastal: { light: 0.5, energy: 0.4, polish: 0.55 },
  city: { light: 0.6, energy: 0.7, polish: 0.7 },
  nature: { light: 0.35, energy: 0.25, polish: 0.45 },
  nightlife: { light: 0.92, energy: 0.9, polish: 0.65 },
}

export function WorldPick({
  city,
  onPick,
  onExpress,
}: {
  city: string
  onPick: (w: World) => void
  onExpress: () => void
}) {
  return (
    <div className="flex h-full w-full flex-col p-6">
      <div className="pt-10">
        <p className="text-xs text-muted">{city}</p>
        <h2 className="mt-1 font-display text-2xl text-mist">pick a world to start from</h2>
      </div>

      <div className="mt-6 grid flex-1 grid-cols-2 gap-3">
        {WORLDS.map((w, i) => (
          <motion.button
            key={w.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onPick(w.id)}
            className="relative overflow-hidden rounded-3xl text-left"
            style={{ background: vibeGradient(PREVIEW[w.id]) }}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
            <div className="relative flex h-full flex-col justify-end p-4">
              <span className="font-display text-xl text-mist">{w.label}</span>
              <span className="text-xs text-mist/70">{w.line}</span>
            </div>
          </motion.button>
        ))}
      </div>

      <button
        onClick={onExpress}
        className="mt-5 w-full py-2 text-center text-sm text-mist/60 underline-offset-4 hover:underline"
      >
        already know the vibe?
      </button>
    </div>
  )
}
