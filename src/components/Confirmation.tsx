import { motion } from 'framer-motion'
import type { Match } from '../services/inventory'

export function Confirmation({
  hotel,
  onRestart,
}: {
  hotel: Match
  onRestart: () => void
}) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-6 p-8 text-center">
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 16 }}
        className="flex h-20 w-20 items-center justify-center rounded-full"
        style={{ backgroundColor: 'var(--accent)' }}
      >
        <span className="font-display text-3xl text-ink">✓</span>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <h2 className="font-display text-3xl text-mist">you're booked.</h2>
        <p className="mt-2 font-display text-xl text-mist/70">you just show up.</p>
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="max-w-[260px] text-sm text-mist/60"
      >
        {hotel.name} · {hotel.area}, {hotel.city}. we'll have everything ready.
      </motion.p>

      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        onClick={onRestart}
        className="mt-2 rounded-full border border-white/15 px-6 py-3 text-sm text-mist/80"
      >
        tune another trip
      </motion.button>
    </div>
  )
}
