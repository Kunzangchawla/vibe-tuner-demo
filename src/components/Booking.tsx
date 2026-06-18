import { motion } from 'framer-motion'
import type { Match } from '../services/inventory'
import { HotelImage } from './HotelImage'

const symbol = (c: string) => (c === 'EUR' ? '€' : c === 'GBP' ? '£' : '$')

export function Booking({
  hotel,
  dates,
  onConfirm,
  onBack,
}: {
  hotel: Match
  dates: { start: string; end: string }
  onConfirm: () => void
  onBack: () => void
}) {
  const hasDates = dates.start && dates.end

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', stiffness: 300, damping: 32 }}
      className="flex h-full w-full flex-col"
    >
      <div className="relative h-[44%] w-full shrink-0 overflow-hidden">
        <HotelImage src={hotel.image} alt={hotel.name} vibe={hotel.vibe} />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-black/30" />
        <button
          onClick={onBack}
          className="absolute left-5 top-6 rounded-full bg-black/40 px-3 py-1.5 text-xs text-mist/90 backdrop-blur-sm"
        >
          ← back
        </button>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <p className="text-xs uppercase tracking-widest text-mist/60">
          {hotel.area} · {hotel.city}
        </p>
        <h2 className="mt-1 font-display text-3xl text-mist">{hotel.name}</h2>

        <p className="mt-3 text-sm leading-relaxed text-mist/75">{hotel.blurb}</p>

        <div
          className="mt-4 rounded-2xl border-l-2 px-4 py-3"
          style={{ borderColor: 'var(--accent)', background: 'rgba(255,255,255,0.04)' }}
        >
          <p className="text-xs text-muted">why it matched</p>
          <p className="mt-1 text-sm" style={{ color: 'var(--accent)' }}>
            {hotel.why}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {hotel.tags.map((t) => (
            <span key={t} className="rounded-full bg-white/5 px-3 py-1 text-xs text-mist/70">
              {t}
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-end justify-between pt-5">
          <div>
            <p className="font-display text-2xl text-mist">
              {symbol(hotel.currency)}
              {hotel.pricePerNight}
              <span className="text-sm text-mist/50"> / night</span>
            </p>
            <p className="text-xs text-mist/50">
              {hasDates ? `${dates.start} → ${dates.end}` : 'dates flexible'}
            </p>
          </div>
        </div>

        <button
          onClick={onConfirm}
          className="mt-4 w-full rounded-2xl py-4 font-display text-lg text-ink"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          book
        </button>
      </div>
    </motion.div>
  )
}
