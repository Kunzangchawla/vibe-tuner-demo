import { useState } from 'react'
import { motion } from 'framer-motion'

export function Landing({
  onStart,
}: {
  onStart: (city: string, dates: { start: string; end: string }) => void
}) {
  const [city, setCity] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')

  return (
    <div className="flex h-full w-full flex-col justify-between p-7">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="pt-16"
      >
        <p className="text-xs uppercase tracking-[0.3em] text-muted">crossroads</p>
        <h1 className="mt-4 font-display text-4xl leading-tight text-mist">
          don't describe
          <br />
          the trip.
          <br />
          <span style={{ color: 'var(--accent)' }}>tune it.</span>
        </h1>
        <p className="mt-4 max-w-[260px] text-sm leading-relaxed text-mist/60">
          shape a feeling with your hands — we'll find the few places that match.
        </p>
      </motion.div>

      <div className="flex flex-col gap-3">
        <label className="block">
          <span className="mb-1 block text-xs text-muted">where to?</span>
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="lisbon, tokyo, anywhere…"
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-mist placeholder:text-muted/70 focus:border-[color:var(--accent)]"
          />
        </label>
        <div className="flex gap-3">
          <label className="flex-1">
            <span className="mb-1 block text-xs text-muted">in</span>
            <input
              type="date"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-mist focus:border-[color:var(--accent)]"
            />
          </label>
          <label className="flex-1">
            <span className="mb-1 block text-xs text-muted">out</span>
            <input
              type="date"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-mist focus:border-[color:var(--accent)]"
            />
          </label>
        </div>

        <button
          onClick={() => onStart(city.trim() || 'anywhere', { start, end })}
          className="mt-2 w-full rounded-xl py-4 font-display text-lg text-ink"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          find the vibe
        </button>
      </div>
    </div>
  )
}
